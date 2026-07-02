import { MaterialIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../FirebaseConfig";
import BottomNav from "../../components/BottomNav";
import { useAuth } from "../../context/AuthContext";

export default function StudentHome() {
  const { userData } = useAuth();
  const router = useRouter();

  const [zoneCount, setZoneCount] = useState(0);
  const [locationStatus, setLocationStatus] = useState(
    "Initializing GPS Tracker...",
  );
  const [isInside, setIsInside] = useState<boolean | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // Alert trigger state to prevent spamming
  const [alertTriggered, setAlertTriggered] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  // 1km (1000 meters) fixed limit
  const SAFE_ZONE_LIMIT = 1000;

  // Haversine Formula for Distance Calculation
  const getDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ) => {
    const R = 6371000;
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) *
        Math.cos(phi2) *
        Math.sin(deltaLambda / 2) *
        Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const openGoogleMap = () => {
    if (!currentCoords) return;
    const { latitude, longitude } = currentCoords;
    const scheme = Platform.select({
      ios: "maps://0,0?q=",
      android: "geo:0,0?q=",
    });
    const latLng = `${latitude},${longitude}`;
    const label = "My Live Location";
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`,
      default: `https://www.google.com/maps/search/?api=1&query=${latLng}`,
    });
    Linking.openURL(url!).catch((err) => console.error(err));
  };

  // Send Alert Function with Location Data
  const sendAlertToGuardians = async (
    type: "emergency" | "zone",
    description: string,
  ) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const q = query(
        collection(db, "guardian_requests"),
        where("student_uid", "==", user.uid),
        where("status", "==", "accepted"),
      );
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        console.log("No connected guardians to notify.");
        return;
      }

      snapshot.forEach(async (guardianDoc) => {
        const guardianData = guardianDoc.data();
        await addDoc(collection(db, "alerts"), {
          guardian_phone: guardianData.guardian_phone,
          student_uid: user.uid,
          student_name: userData?.name || "Connected Student",
          type: type,
          desc: description,
          latitude: currentCoords?.latitude || null, // Location Data Attached
          longitude: currentCoords?.longitude || null, // Location Data Attached
          timestamp: serverTimestamp(),
          isRead: false,
        });
      });
      console.log("Alert with location sent successfully!");
    } catch (error) {
      console.error("Error sending alert: ", error);
    }
  };

  // 5 Seconds Hold SOS Button Logic
  const handleSOSPress = () => {
    Alert.alert(
      "SOS Sent!",
      "Emergency alert with your current location has been sent to your guardians.",
    );
    sendAlertToGuardians("emergency", "SOS! I need immediate help!");
  };

  useEffect(() => {
    let locationSubscription: any;

    const startTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setLocationStatus("GPS Permission denied");
          setLoadingStatus(false);
          return;
        }

        const user = auth.currentUser;
        if (!user) return;

        const querySnapshot = await getDocs(collection(db, "safe_zones"));
        const allZones = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as any[];
        const filteredZones = allZones.filter(
          (zone) => !zone.userId || zone.userId === user.uid,
        );
        setZoneCount(filteredZones.length);

        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 3000,
            distanceInterval: 1,
          },
          async (location) => {
            const { latitude, longitude } = location.coords;
            setCurrentCoords({ latitude, longitude });

            if (filteredZones.length > 0) {
              let isInside1km = false;
              let minDistance = Infinity;

              for (const zone of filteredZones) {
                const zoneLat = parseFloat(zone.latitude);
                const zoneLon = parseFloat(zone.longitude);
                if (isNaN(zoneLat) || isNaN(zoneLon)) continue;

                const distance = getDistance(
                  latitude,
                  longitude,
                  zoneLat,
                  zoneLon,
                );
                if (distance < minDistance) minDistance = distance;

                if (distance <= SAFE_ZONE_LIMIT) {
                  isInside1km = true;
                }
              }

              // Trigger Alert logic if outside 1km limit
              if (!isInside1km) {
                if (!alertTriggered) {
                  setAlertTriggered(true);
                  sendAlertToGuardians(
                    "zone",
                    `Exited 1km SafeZone limit! Currently ${Math.round(minDistance)}m away.`,
                  );
                }
                setIsInside(false);
                setLocationStatus(
                  `Alert! Outside Safe Zone (${Math.round(minDistance)}m)`,
                );
              } else {
                setIsInside(true);
                setAlertTriggered(false); // Reset alert when back inside
                setLocationStatus("Inside Safe Zone");
              }
            } else {
              setLocationStatus("No Safe Zones Configured");
            }
            setLoadingStatus(false);

            await updateDoc(doc(db, "users", user.uid), {
              currentLocation: { latitude, longitude },
              status: isInside ? "Inside Safe Zone" : "Outside Safe Zone",
              lastUpdated: new Date().toISOString(),
            });
          },
        );
      } catch (error) {
        console.error("Tracking Error: ", error);
        setLoadingStatus(false);
      }
    };

    const timeoutId = setTimeout(() => startTracking(), 1200);

    return () => {
      clearTimeout(timeoutId);
      if (locationSubscription) locationSubscription.remove();
    };
  }, [alertTriggered, currentCoords]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{userData?.name || "Student"}</Text>
        </View>

        {/* SOS Button: 5 Seconds Hold Logic */}
        <View style={styles.sosContainer}>
          <TouchableOpacity
            style={styles.sosButton}
            onLongPress={handleSOSPress}
            delayLongPress={5000}
            onPress={() =>
              Alert.alert(
                "Instruction",
                "Hold the button for 5 seconds to send an Emergency SOS.",
              )
            }
            activeOpacity={0.7}
          >
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>
          <Text
            style={{
              marginTop: 8,
              color: "#d32f2f",
              fontSize: 12,
              fontWeight: "bold",
            }}
          >
            Hold for 5 seconds
          </Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Live Status</Text>

          {loadingStatus ? (
            <View style={[styles.statusCard, styles.statusLoading]}>
              <ActivityIndicator size="small" color="#4CAF50" />
              <Text style={styles.statusLoadingText}>
                Syncing Coordinates...
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.statusCard,
                isInside ? styles.statusSafe : styles.statusAlert,
              ]}
              onPress={openGoogleMap}
              activeOpacity={0.8}
            >
              <View style={styles.statusHeader}>
                <MaterialIcons
                  name={isInside ? "check-circle" : "warning"}
                  size={20}
                  color={isInside ? "#2E7D32" : "#C62828"}
                />
                <Text
                  style={[
                    styles.statusTitle,
                    { color: isInside ? "#2E7D32" : "#C62828" },
                  ]}
                >
                  {isInside ? "SECURE STATUS" : "ALERT STATUS"}
                </Text>
              </View>
              <View style={styles.statusBody}>
                <Text style={styles.statusText}>{locationStatus}</Text>
                <View style={styles.mapBadge}>
                  <Text
                    style={[
                      styles.badgeText,
                      { color: isInside ? "#2E7D32" : "#C62828" },
                    ]}
                  >
                    View Map
                  </Text>
                  <MaterialIcons
                    name="map"
                    size={16}
                    color={isInside ? "#2E7D32" : "#C62828"}
                  />
                </View>
              </View>
            </TouchableOpacity>
          )}

          <Text style={styles.sectionTitle}>Dashboard Options</Text>
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/student/SafeZone")}
          >
            <View style={styles.cardIconContainer}>
              <MaterialIcons name="location-on" size={24} color="#4CAF50" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Set Safety Zone</Text>
              <Text style={styles.cardDesc}>{zoneCount} zones configured</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/student/EmergencyContact")}
          >
            <View style={styles.cardIconContainer}>
              <MaterialIcons name="contacts" size={24} color="#4CAF50" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Emergency Contacts</Text>
              <Text style={styles.cardDesc}>Manage contacts</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/student/AddGurdian")}
          >
            <View style={styles.cardIconContainer}>
              <MaterialIcons name="person-add" size={24} color="#4CAF50" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Add Guardian</Text>
              <Text style={styles.cardDesc}>Connect with guardians</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#ccc" />
          </TouchableOpacity>
        </View>
      </ScrollView>
      <BottomNav activeTab="Home" userType="Student" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  scrollContainer: { paddingBottom: 110 },
  header: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 25,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  welcomeText: { color: "#e8f5e9", fontSize: 14 },
  userName: { color: "#fff", fontSize: 22, fontWeight: "bold", marginTop: 2 },
  sosContainer: { alignItems: "center", marginVertical: 20 },
  sosButton: {
    backgroundColor: "#d32f2f",
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  sosText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  content: { paddingHorizontal: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
    marginTop: 10,
  },
  statusCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    elevation: 2,
  },
  statusSafe: { backgroundColor: "#E8F5E9", borderColor: "#C8E6C9" },
  statusAlert: { backgroundColor: "#FFEBEE", borderColor: "#FFCDD2" },
  statusLoading: {
    backgroundColor: "#F5F5F5",
    borderColor: "#E0E0E0",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 15,
  },
  statusLoadingText: {
    fontSize: 15,
    color: "#666",
    marginLeft: 10,
    fontWeight: "500",
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 5,
  },
  statusTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 0.5 },
  statusBody: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  statusText: { fontSize: 16, fontWeight: "bold", color: "#222", flex: 1 },
  mapBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { fontSize: 12, fontWeight: "bold" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#eee",
  },
  cardIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#e8f5e9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#333" },
  cardDesc: { fontSize: 13, color: "#777", marginTop: 2 },
});
