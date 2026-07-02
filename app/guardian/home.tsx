import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../../components/BottomNav";
import { auth, db } from "../../FirebaseConfig";

export default function GuardianHome() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);
  const [guardianName, setGuardianName] = useState("Guardian");

  const fetchGuardianData = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        setGuardianName(data.name || "Guardian");
        const mobile = data.mobile;
        if (mobile) {
          const q = query(
            collection(db, "guardian_requests"),
            where("guardian_phone", "==", mobile),
            where("status", "==", "pending"),
          );
          const querySnapshot = await getDocs(q);
          setPendingRequests(querySnapshot.size);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchGuardianData();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchGuardianData().then(() => setRefreshing(false));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Hello,</Text>
          <Text style={styles.userName}>{guardianName}</Text>
        </View>
        <TouchableOpacity
          style={styles.notificationBtn}
          onPress={() => router.push("/guardian/pendingrequest")}
        >
          <MaterialIcons name="notifications" size={24} color="#fff" />
          {pendingRequests > 0 && <View style={styles.badge} />}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#4CAF50"]}
          />
        }
      >
        <Text style={styles.sectionTitle}>Dashboard Options</Text>

        {/* Card 1: Watch Student */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/guardian/WatchStudents")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#4CAF50" }]}>
            <MaterialIcons name="visibility" size={26} color="#fff" />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Watch Students</Text>
            <Text style={styles.cardSubtitle}>
              Tap to see connected students
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>

        {/* Card 2: Pending Requests */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/guardian/pendingrequest")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#2196F3" }]}>
            <MaterialIcons name="person-add" size={26} color="#fff" />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Pending Requests</Text>
            <Text style={styles.cardSubtitle}>
              {pendingRequests} requests from students
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>

        {/* Card 3: Emergency Contacts */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/guardian/emergencycontact")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#FF5252" }]}>
            <MaterialIcons name="contacts" size={26} color="#fff" />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Emergency Contacts</Text>
            <Text style={styles.cardSubtitle}>
              Add or view emergency numbers
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>
      </ScrollView>

      <BottomNav activeTab="Home" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 25,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  welcomeText: { color: "#e8f5e9", fontSize: 16 },
  userName: { color: "#fff", fontSize: 24, fontWeight: "bold", marginTop: 2 },
  notificationBtn: { position: "relative", padding: 5 },
  badge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF5252",
    position: "absolute",
    top: 2,
    right: 2,
    borderWidth: 1,
    borderColor: "#4CAF50",
  },
  scrollContent: { padding: 20, paddingTop: 10 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
    marginTop: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#eee",
    elevation: 2,
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginRight: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#333" },
  cardSubtitle: { fontSize: 13, color: "#777", marginTop: 2 },
});
