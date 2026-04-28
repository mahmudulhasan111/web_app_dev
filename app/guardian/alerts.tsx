import { useRouter } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../../components/BottomNav";

export default function GuardianAlerts() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const alerts = [
    {
      id: 1,
      title: "SOS Alert: Saima",
      time: "2 minutes ago",
      desc: "Emergency trigger at University Road",
      type: "emergency",
    },
    {
      id: 2,
      title: "Zone Exit: Rujina",
      time: "1 hour ago",
      desc: "Exited Home Safe Zone",
      type: "zone",
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Guardian Alerts</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4CAF50"]} />
        }
      >
        {alerts.map((alert) => (
          <View key={alert.id} style={styles.alertCard}>
            <View style={styles.alertHeader}>
              <Text style={[styles.alertTitle, alert.type === 'emergency' && styles.emergencyText]}>
                {alert.title}
              </Text>
              <Text style={styles.alertTime}>{alert.time}</Text>
            </View>
            <Text style={styles.alertDesc}>{alert.desc}</Text>
          </View>
        ))}
      </ScrollView>

      <BottomNav activeTab="Alerts" userType="Guardian" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#4CAF50",
    height: 80,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  scrollContent: { padding: 20 },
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
    borderLeftColor: "#4CAF50"
  },
  alertHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 5 },
  alertTitle: { fontSize: 16, fontWeight: "bold" },
  emergencyText: { color: "#FF5252" },
  alertTime: { fontSize: 12, color: "#888" },
  alertDesc: { fontSize: 14, color: "#666" },
});
