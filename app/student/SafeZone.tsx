import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SafeZone() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [region, setRegion] = useState({
    latitude: 24.3745,
    longitude: 88.6042,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  });

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      
      {/* Header (page9 style) */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Safe Zones</Text>
        <TouchableOpacity style={styles.notificationBtn}>
          <MaterialIcons name="notifications" size={24} color="#fff" />
          <View style={styles.badge} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4CAF50"]} />
        }
      >
        {/* Add New Safe Zone Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Add New Safe Zone</Text>
          
          <Text style={styles.label}>Zone Name (e.g., Home, School)</Text>
          <TextInput placeholder="Zone Name" style={styles.input} placeholderTextColor="#666" />
          
          <Text style={styles.label}>Radius (meters)</Text>
          <TextInput placeholder="Radius" style={styles.input} keyboardType="numeric" placeholderTextColor="#666" />
          
          <Text style={styles.label}>Alert Time</Text>
          <TextInput placeholder="Alert Time" style={styles.input} placeholderTextColor="#666" />

          <TouchableOpacity style={styles.addButton}>
            <Text style={styles.addButtonText}>Add Zone</Text>
          </TouchableOpacity>
        </View>

        {/* Map View Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Map View</Text>
          <View style={styles.mapContainer}>
            <MapView 
              style={styles.map} 
              region={region} 
              onRegionChangeComplete={(r) => setRegion(r)}
            >
              <Marker coordinate={{ latitude: 24.3745, longitude: 88.6042 }} title="Rajshahi University" />
              <Circle 
                center={{ latitude: 24.3745, longitude: 88.6042 }} 
                radius={300} 
                strokeColor="rgba(0,128,0,0.5)" 
                fillColor="rgba(0,128,0,0.2)" 
              />
            </MapView>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#4CAF50",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold", textAlign: "center", flex: 1 },
  backBtn: { width: 40 },
  notificationBtn: { width: 40, alignItems: "flex-end" },
  badge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF5252",
    position: "absolute",
    top: 0,
    right: 0,
    borderWidth: 1.5,
    borderColor: "#4CAF50",
  },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#eee",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: { fontSize: 16, fontWeight: "bold", marginBottom: 15, color: "#000" },
  label: { fontSize: 13, color: "#333", marginBottom: 5, fontWeight: "600" },
  input: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  addButton: {
    backgroundColor: "#4CAF50",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 5,
  },
  addButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  mapContainer: {
    height: 250,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 5,
  },
  map: { flex: 1 },
});
