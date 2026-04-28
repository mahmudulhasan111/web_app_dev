import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../FirebaseConfig";
import BottomNav from "../../components/BottomNav";

export default function WatchStudents() {
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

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
            where("status", "==", "accepted")
          );
          const querySnapshot = await getDocs(q);
          const list = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          setStudents(list);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConnectedStudents();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchConnectedStudents().then(() => setRefreshing(false));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Watch Students</Text>
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.studentCard}>
            <View style={styles.avatar}>
              <MaterialIcons name="person" size={30} color="#4CAF50" />
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{item.student_name}</Text>
              <Text style={styles.status}>Track Location</Text>
            </View>
            <MaterialIcons name="location-on" size={24} color="#4CAF50" />
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No students connected yet.</Text>}
        contentContainerStyle={styles.listContent}
      />

      <BottomNav activeTab="Home" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: { backgroundColor: "#4CAF50", height: 80, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  backBtn: { marginRight: 15 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  listContent: { padding: 20 },
  studentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10, marginBottom: 15 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e8f5e9', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: 'bold' },
  status: { fontSize: 12, color: '#666' },
  empty: { textAlign: 'center', marginTop: 50, color: '#999' }
});
