import { MaterialIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter, useLocalSearchParams } from "expo-router"; 
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
} from "firebase/firestore";
import { auth, db } from "../../FirebaseConfig";

export default function SafeZone() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const [refreshing, setRefreshing] = useState(false);

  const params = useLocalSearchParams();
  const currentLat = params.currentLat ? parseFloat(params.currentLat as string) : null;
  const currentLon = params.currentLon ? parseFloat(params.currentLon as string) : null;

  const [region] = useState({
    latitude: 24.3745,
    longitude: 88.6042,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  });

  const [userLocation, setUserLocation] = useState({
    latitude: 24.3745,
    longitude: 88.6042,
  });

  const [zoneName, setZoneName] = useState("");
  const [radius, setRadius] = useState("500");

  interface SafetyZone {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    radius: number;
  }

  const [zones, setZones] = useState<SafetyZone[]>([]);

  const fetchZones = async () => {
    const currentUser = auth.currentUser;
    try {
      const querySnapshot = await getDocs(collection(db, "safe_zones"));
      const fetchedZones: SafetyZone[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (!data.userId || (currentUser && data.userId === currentUser.uid)) {
          fetchedZones.push({
            id: doc.id,
            name: data.name || "Unnamed Area",
            latitude: parseFloat(data.latitude),
            longitude: parseFloat(data.longitude),
            radius: parseFloat(data.radius) || 500,
          });
        }
      });
      setZones(fetchedZones);
    } catch (error) {
      console.error("Error fetching zones: ", error);
    }
  };

  useEffect(() => {
    const setupInitialPosition = async () => {
      if (currentLat && currentLon) {
        const targetLoc = { latitude: currentLat, longitude: currentLon };
        setUserLocation(targetLoc);
        if (mapRef.current) {
          mapRef.current.animateToRegion({
            ...targetLoc,
            latitudeDelta: 0.006,
            longitudeDelta: 0.006,
          }, 1200);
        }
      } else {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission Denied", "Location permissions are required.");
          return;
        }

        let location = await Location.getCurrentPositionAsync({});
        const loc = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };
        setUserLocation(loc);

        if (mapRef.current) {
          mapRef.current.animateToRegion({
            ...loc,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          });
        }
      }
    };

    setupInitialPosition();
    fetchZones();
  }, [currentLat, currentLon]);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchZones().then(() => setRefreshing(false));
  }, []);

  const handleAddZone = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert("Error", "Session missing.");
      return;
    }

    if (!zoneName.trim() || !radius.trim()) {
      Alert.alert("Error", "Please fill up fields properly.");
      return;
    }

    try {
      const newZone = {
        userId: currentUser.uid,
        name: zoneName,
        latitude: userLocation.latitude.toString(),
        longitude: userLocation.longitude.toString(),
        radius: radius,
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, "safe_zones"), newZone);
      Alert.alert("Success", "Safe Zone added successfully!");
      setZoneName("");
      fetchZones();
    } catch (error) {
      console.error("Error adding zone: ", error);
    }
  };

  const handleDeleteZone = async (id: string) => {
    try {
      await deleteDoc(doc(db, "safe_zones", id));
      Alert.alert("Success", "Removed successfully!");
      fetchZones();
    } catch (error) {
      console.error("Error deleting zone: ", error);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configure Safe Zones</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4CAF50"]} />
        }
      >
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Create New Safety Parameter</Text>

          <Text style={styles.label}>Zone Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Home, University, Office"
            placeholderTextColor="#999"
            value={zoneName}
            onChangeText={setZoneName}
          />

          <Text style={styles.label}>Radius (in Meters)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 200, 500"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={radius}
            onChangeText={setRadius}
          />

          <Text style={styles.label}>Center Point (Hold map down or drag pin to choose location)</Text>
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={region}
              showsUserLocation={true}
              /* CRITICAL FIX: Map panning dynamic lock sorie map e hold korle location catch korbe */
              onLongPress={(e) => {
                const coord = e.nativeEvent.coordinate;
                setUserLocation(coord);
                if (mapRef.current) {
                  mapRef.current.animateToRegion({
                    ...coord,
                    latitudeDelta: 0.008,
                    longitudeDelta: 0.008,
                  }, 400);
                }
              }}
            >
              <Marker
                coordinate={userLocation}
                draggable
                onDragEnd={(e) => setUserLocation(e.nativeEvent.coordinate)}
              />
              <Circle
                center={userLocation}
                radius={parseFloat(radius) || 0}
                strokeColor="rgba(76, 175, 80, 0.5)"
                fillColor="rgba(76, 175, 80, 0.2)"
              />
            </MapView>
          </View>

          <TouchableOpacity style={styles.addButton} onPress={handleAddZone}>
            <Text style={styles.addButtonText}>Save Safe Zone</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Your Active Zones</Text>
        {zones.length === 0 ? (
          <Text style={styles.emptyText}>No safe zones configured yet.</Text>
        ) : (
          zones.map((zone) => (
            <View key={zone.id} style={styles.zoneCard}>
              <View style={styles.zoneInfo}>
                <MaterialIcons name="verified-user" size={24} color="#4CAF50" />
                <View style={styles.zoneTextContainer}>
                  <Text style={styles.zoneNameText}>{zone.name}</Text>
                  <Text style={styles.zoneDetails}>Radius: {zone.radius}m</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleDeleteZone(zone.id)}>
                <MaterialIcons name="delete-outline" size={24} color="#D32F2F" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { backgroundColor: "#4CAF50", height: 70, flexDirection: "row", alignItems: "center", paddingHorizontal: 15 },
  backButton: { marginRight: 15 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  scrollContent: { padding: 15 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: "#eee", elevation: 3 },
  cardHeader: { fontSize: 16, fontWeight: "bold", marginBottom: 15, color: "#333" },
  label: { fontSize: 13, color: "#555", marginBottom: 5, fontWeight: "600" },
  input: { backgroundColor: "#f9f9f9", borderRadius: 8, padding: 12, marginBottom: 15, fontSize: 14, color: "#000", borderWidth: 1, borderColor: "#e0e0e0" },
  mapContainer: { height: 250, borderRadius: 10, overflow: "hidden", marginBottom: 15 },
  map: { flex: 1 },
  addButton: { backgroundColor: "#4CAF50", paddingVertical: 14, borderRadius: 8, alignItems: "center" },
  addButtonText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
  sectionTitle: { fontSize: 16, fontWeight: "bold", color: "#333", marginBottom: 10 },
  emptyText: { color: "#777", textAlign: "center", marginTop: 10, fontSize: 14 },
  zoneCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#fff", padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: "#eee" },
  zoneInfo: { flexDirection: "row", alignItems: "center" },
  zoneTextContainer: { marginLeft: 12 },
  zoneNameText: { fontSize: 15, fontWeight: "bold", color: "#333" },
  zoneDetails: { fontSize: 12, color: "#666", marginTop: 2 },
});