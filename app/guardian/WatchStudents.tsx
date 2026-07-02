import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../FirebaseConfig";
import BottomNav from "../../components/BottomNav";

export default function WatchStudents() {
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchConnectedStudents = async () => {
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
            where("status", "==", "accepted"),
          );
          const querySnapshot = await getDocs(q);
          setStudents(
            querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
          );
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConnectedStudents();
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await fetchConnectedStudents();
    setRefreshing(false);
  }, []);

  const handleDisconnectStudent = (requestId: string, studentName: string) => {
    Alert.alert(
      "Disconnect Student",
      `Are you sure you want to remove ${studentName || "this student"} from your network?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setDeletingId(requestId);
            try {
              await deleteDoc(doc(db, "guardian_requests", requestId));
              Alert.alert("Success", "Student link successfully removed.");
              fetchConnectedStudents();
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Could not remove student connection.");
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const openInGoogleMaps = async (studentUid: string) => {
    try {
      const studentSnap = await getDoc(doc(db, "users", studentUid));
      if (studentSnap.exists()) {
        const studentData = studentSnap.data();
        const lat = studentData.latitude;
        const lon = studentData.longitude;

        if (lat && lon) {
          const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
          const supported = await Linking.canOpenURL(url);
          if (supported) {
            await Linking.openURL(url);
          } else {
            Alert.alert(
              "Error",
              "Google Maps cannot be opened on this device.",
            );
          }
        } else {
          Alert.alert(
            "Location Not Found",
            "No live location coordinates available for this student.",
          );
        }
      } else {
        Alert.alert("Error", "Student profile could not be found.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to retrieve live location data.");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Connected Students</Text>
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={({ item }) => (
          <View style={styles.studentCard}>
            <TouchableOpacity
              style={styles.studentInfoContainer}
              onPress={() => openInGoogleMaps(item.student_id)}
            >
              <View style={styles.avatar}>
                <MaterialIcons name="person" size={30} color="#4CAF50" />
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>
                  {item.student_name || "Student"}
                </Text>
                <Text style={styles.status}>
                  Tap to view live location on Google Maps
                </Text>
              </View>
              <MaterialIcons
                name="map"
                size={24}
                color="#4CAF50"
                style={{ marginRight: 10 }}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() =>
                handleDisconnectStudent(item.id, item.student_name)
              }
              disabled={deletingId !== null}
            >
              {deletingId === item.id ? (
                <ActivityIndicator size="small" color="#d32f2f" />
              ) : (
                <MaterialIcons name="person-remove" size={24} color="#d32f2f" />
              )}
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No students connected yet.</Text>
        }
        contentContainerStyle={styles.listContent}
      />
      <BottomNav activeTab="Home" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#4CAF50",
    height: 80,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  backBtn: { marginRight: 15 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  listContent: { padding: 20 },
  studentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#eee",
    justifyContent: "space-between",
    paddingRight: 15,
  },
  studentInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    padding: 15,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#e8f5e9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  info: { flex: 1 },
  name: { fontSize: 18, fontWeight: "bold", color: "#333" },
  status: { fontSize: 13, color: "#666", marginTop: 3 },
  empty: { textAlign: "center", color: "#888", marginTop: 40, fontSize: 16 },
  deleteBtn: {
    padding: 5,
    justifyContent: "center",
    alignItems: "center",
  },
});
