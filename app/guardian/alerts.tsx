import { useRouter } from "expo-router";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../../components/BottomNav";
import { auth, db } from "../../FirebaseConfig";

export default function GuardianAlerts() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    let unsubscribe: () => void;

    const setupAlertListener = async () => {
      try {
        const userSnap = await getDoc(doc(db, "users", user.uid));
        if (userSnap.exists()) {
          const guardianMobile = userSnap.data().mobile
            ? String(userSnap.data().mobile).trim()
            : "";

          if (guardianMobile) {
            const cleanGuardian = guardianMobile.replace(/[^0-9]/g, "");

            const alertsQuery = query(
              collection(db, "alerts"),
              orderBy("timestamp", "desc"),
            );

            unsubscribe = onSnapshot(alertsQuery, (snapshot) => {
              const fetchedAlerts: any[] = [];

              snapshot.forEach((doc) => {
                const data = doc.data();
                const dbPhone = data.guardian_phone
                  ? String(data.guardian_phone).trim()
                  : "";
                const cleanDBPhone = dbPhone.replace(/[^0-9]/g, "");

                const isMatch =
                  dbPhone === "ALL" ||
                  dbPhone === "BROADCAST" ||
                  cleanGuardian.includes(cleanDBPhone) ||
                  cleanDBPhone.includes(cleanGuardian) ||
                  dbPhone === guardianMobile;

                if (isMatch) {
                  let timeString = "Just Now";
                  if (data.timestamp) {
                    const date = data.timestamp.toDate();
                    timeString =
                      date.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      }) +
                      " - " +
                      date.toLocaleDateString();
                  }

                  fetchedAlerts.push({
                    id: doc.id,
                    title:
                      data.type === "emergency"
                        ? `🚨 SOS ALERT: ${data.student_name}`
                        : `⚠️ Zone Out: ${data.student_name}`,
                    time: timeString,
                    type: data.type || "emergency",
                    latitude: data.latitude,
                    longitude: data.longitude,
                  });
                }
              });

              setAlerts(fetchedAlerts);
              setLoading(false);
            });
          } else {
            setLoading(false);
          }
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error("Error loading notifications stream: ", err);
        setLoading(false);
      }
    };

    setupAlertListener();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Guardian Alerts</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>
            Connecting Realtime SOS Stream...
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {alerts.length === 0 ? (
            <Text style={styles.empty}>
              🚨 No active notifications or SOS alerts received yet.
            </Text>
          ) : (
            alerts.map((alert) => (
              <View
                key={alert.id}
                style={[
                  styles.alertCard,
                  alert.type === "emergency" && styles.emergencyCardBorder,
                ]}
              >
                <View style={styles.alertHeader}>
                  <Text
                    style={[
                      styles.alertTitle,
                      alert.type === "emergency" && styles.emergencyText,
                    ]}
                  >
                    {alert.title}
                  </Text>
                  <Text style={styles.alertTime}>{alert.time}</Text>
                </View>

                {/* Coordinates Block Only */}
                {alert.latitude && alert.longitude ? (
                  <View style={styles.coordinatesContainer}>
                    <Text style={styles.coordinatesTitle}>
                      📍 Incident Location Coordinates:
                    </Text>
                    <Text style={styles.coordinatesText}>
                      Latitude:{" "}
                      <Text style={styles.boldMetric}>
                        {Number(alert.latitude).toFixed(6)}
                      </Text>
                    </Text>
                    <Text style={styles.coordinatesText}>
                      Longitude:{" "}
                      <Text style={styles.boldMetric}>
                        {Number(alert.longitude).toFixed(6)}
                      </Text>
                    </Text>
                  </View>
                ) : (
                  <View style={styles.coordinatesContainer}>
                    <Text
                      style={[styles.coordinatesText, { color: "#d32f2f" }]}
                    >
                      ⚠️ GPS coordinates unavailable for this signal broadcast.
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}

      <BottomNav activeTab="Alerts" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#d32f2f",
    height: 80,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  scrollContent: { padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 10, color: "#666" },
  empty: {
    textAlign: "center",
    color: "#888",
    marginTop: 40,
    fontSize: 15,
    fontWeight: "500",
  },
  alertCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 5,
    borderLeftColor: "#FFA000",
  },
  emergencyCardBorder: {
    borderLeftColor: "#d32f2f",
    backgroundColor: "#FFF8F8",
  },
  alertHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
    marginRight: 10,
  },
  emergencyText: { color: "#d32f2f" },
  alertTime: { fontSize: 12, color: "#999" },

  coordinatesContainer: {
    marginTop: 6,
    padding: 10,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  coordinatesTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 4,
  },
  coordinatesText: {
    fontSize: 13,
    color: "#666",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  boldMetric: {
    fontWeight: "bold",
    color: "#111",
  },
});
