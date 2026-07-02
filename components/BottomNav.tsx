import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface BottomNavProps {
  activeTab: "Home" | "Alerts" | "Profile" | "Helpline";
  userType: "Student" | "Guardian";
}

export default function BottomNav({ activeTab, userType }: BottomNavProps) {
  const router = useRouter();

  const handleNav = (target: string) => {
    if (userType === "Guardian") {
      if (target === "Home") router.replace("/guardian/home");
      else if (target === "Alerts") router.replace("/guardian/alerts");
      else if (target === "Profile") router.replace("/guardian/profile");
    } else {
      if (target === "Home") router.replace("/student/home");
      else if (target === "Alerts") router.replace("/student/alerts");
      else if (target === "Profile") router.replace("/student/profile");
      else if (target === "Helpline") router.replace("/student/Helpline");
    }
  };

  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => handleNav("Home")}
      >
        <MaterialIcons
          name="home"
          size={24}
          color={activeTab === "Home" ? "#4CAF50" : "#ccc"}
        />
        <Text
          style={[styles.navText, activeTab === "Home" && styles.activeNavText]}
        >
          Home
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => handleNav("Alerts")}
      >
        <MaterialIcons
          name="notifications"
          size={24}
          color={activeTab === "Alerts" ? "#4CAF50" : "#ccc"}
        />
        <Text
          style={[
            styles.navText,
            activeTab === "Alerts" && styles.activeNavText,
          ]}
        >
          Alerts
        </Text>
      </TouchableOpacity>

      {userType === "Student" && (
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNav("Helpline")}
        >
          <MaterialIcons
            name="phone"
            size={24}
            color={activeTab === "Helpline" ? "#4CAF50" : "#ccc"}
          />
          <Text
            style={[
              styles.navText,
              activeTab === "Helpline" && styles.activeNavText,
            ]}
          >
            Helpline
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => handleNav("Profile")}
      >
        <MaterialIcons
          name="person"
          size={24}
          color={activeTab === "Profile" ? "#4CAF50" : "#ccc"}
        />
        <Text
          style={[
            styles.navText,
            activeTab === "Profile" && styles.activeNavText,
          ]}
        >
          Profile
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    height: 65,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    justifyContent: "space-around",
    alignItems: "center",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 8,
    paddingBottom: 5,
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    height: "100%",
  },
  navText: { fontSize: 11, color: "#ccc", marginTop: 4, fontWeight: "500" },
  activeNavText: { color: "#4CAF50", fontWeight: "bold" },
});
