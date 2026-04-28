import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../../components/BottomNav";
import { auth, db } from "../../FirebaseConfig";

export default function GuardianHome() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);

  const fetchGuardianData = async () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));
      if (userSnap.exists()) {
        const mobile = userSnap.data().mobile;
        if (mobile) {
          const q = query(
            collection(db, "guardian_requests"), 
            where("guardian_phone", "==", mobile),
            where("status", "==", "pending")
          );
          const querySnapshot = await getDocs(q);
          setPendingRequests(querySnapshot.size);
        }
      }
    } catch (err) {
      console.error("Guardian Home fetch error:", err);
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Guardian Portal</Text>
        <TouchableOpacity style={styles.notificationBtn}>
          <MaterialIcons name="notifications" size={24} color="#fff" />
          {pendingRequests > 0 && <View style={styles.badge} />}
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4CAF50"]} />
        }
      >
        <TouchableOpacity 
          style={styles.card}
          onPress={() => router.push("/guardian/WatchStudents")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#4CAF50" }]}>
            <MaterialIcons name="visibility" size={28} color="#fff" />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Watch Students</Text>
            <Text style={styles.cardSubtitle}>Track live location</Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.card}
          onPress={() => router.push("/guardian/GuardianRequests")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#2196F3" }]}>
            <MaterialIcons name="person-add" size={28} color="#fff" />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Guardian Requests</Text>
            <Text style={styles.cardSubtitle}>{pendingRequests} pending requests</Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>
      </ScrollView>

      <BottomNav activeTab="Home" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#4CAF50",
    height: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "500" },
  notificationBtn: { position: "absolute", right: 20, top: 45 },
  badge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF5252",
    position: "absolute",
    top: 0,
    right: 0,
    borderWidth: 1,
    borderColor: "#4CAF50",
  },
  scrollContent: { padding: 20, paddingTop: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#333" },
  cardSubtitle: { fontSize: 12, color: "#999", marginTop: 2 },
});
