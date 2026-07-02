import { MaterialIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { addDoc, collection, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import React, { useState } from "react";
import { ActivityIndicator, Alert, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../../components/BottomNav";
import { useAuth } from "../../context/AuthContext";
import { auth, db } from "../../FirebaseConfig";

export default function StudentAlerts() {
  const router = useRouter();
  const { userData } = useAuth();
  const [isSending, setIsSending] = useState(false);

  const sendAlertToGuardians = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setIsSending(true);

    try {
      let currentLocation = null;
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          currentLocation = location.coords;
        }
      } catch (locErr) {
        console.log("GPS fetch timed out, bypassing streaming without coordinate pin.");
      }

      let q = query(
        collection(db, "guardian_requests"),
        where("student_uid", "==", user.uid),
        where("status", "==", "accepted")
      );
      let snapshot = await getDocs(q);

      // Failsafe: Alternative profile bypass fallback
      if (snapshot.empty) {
        console.log("Alerts UI empty, switching channel to fallback profile dynamic write.");
        await addDoc(collection(db, "alerts"), {
          guardian_phone: userData?.parentPhone || "BROADCAST", 
          student_uid: user.uid,
          student_name: userData?.name || user.displayName || "Student",
          type: "emergency",
          desc: "🚨 SOS! Emergency alert from Alert Screen!",
          latitude: currentLocation?.latitude || null,
          longitude: currentLocation?.longitude || null,
          timestamp: serverTimestamp(),
          isRead: false,
        });

        Alert.alert("🚨 SOS Broadcasted", "Alert sent via backup streaming bypass channel!");
        setIsSending(false);
        return;
      }

      snapshot.forEach(async (guardianDoc) => {
        const guardianData = guardianDoc.data();
        await addDoc(collection(db, "alerts"), {
          guardian_phone: guardianData.guardian_phone || "",
          student_uid: user.uid,
          student_name: userData?.name || user.displayName || "Student",
          type: "emergency",
          desc: "🚨 SOS! I need immediate help!",
          latitude: currentLocation?.latitude || null,
          longitude: currentLocation?.longitude || null,
          timestamp: serverTimestamp(),
          isRead: false,
        });
      });

      Alert.alert(
        "🚨 SOS Sent!",
        "Emergency alert has been successfully sent to all your connected guardians."
      );
    } catch (error) {
      console.error("Error sending alert from Section: ", error);
      Alert.alert("Error", "Failed to send SOS. Please check internet connection.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Emergency Alerts</Text>
      </View>

      <View style={styles.content}>
        <MaterialIcons
          name="warning"
          size={60}
          color="#d32f2f"
          style={{ marginBottom: 20 }}
        />
        <Text style={styles.title}>Emergency SOS</Text>
        <Text style={styles.subtitle}>
          If you are in danger, hold the button below for 5 seconds to instantly notify all your connected guardians.
        </Text>

        <View style={styles.sosContainer}>
          <TouchableOpacity
            style={[styles.sosButton, isSending && styles.sosButtonDisabled]}
            onLongPress={!isSending ? sendAlertToGuardians : undefined}
            delayLongPress={5000}
            onPress={() =>
              !isSending && Alert.alert(
                "Instruction",
                "Hold the red button for 5 seconds to send an Emergency SOS."
              )
            }
            activeOpacity={0.8}
            disabled={isSending}
          >
            {isSending ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <Text style={styles.sosText}>SOS</Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.holdText}>
          {isSending ? "Sending SOS..." : "Hold for 5 seconds"}
        </Text>
      </View>

      <BottomNav activeTab="Alerts" userType="Student" />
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#333", marginBottom: 10 },
  subtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 22,
  },
  sosContainer: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffebec",
    padding: 20,
    borderRadius: 100,
  },
  sosButton: {
    backgroundColor: "#d32f2f",
    width: 150,
    height: 150,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#d32f2f",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  sosButtonDisabled: {
    backgroundColor: "#e57373",
  },
  sosText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  holdText: {
    marginTop: 15,
    color: "#d32f2f",
    fontSize: 14,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
});