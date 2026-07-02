import { MaterialIcons } from "@expo/vector-icons";
import * as Contacts from "expo-contacts";
import { useRouter } from "expo-router";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../FirebaseConfig";

export default function AddGuardianScreen() {
  const router = useRouter();
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Phone book theke contact anar function
  const loadContacts = async () => {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status === "granted") {
      const contact = await Contacts.presentContactPickerAsync();
      if (contact) {
        setParentName(contact.name || "");
        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
          // Number clean kora (kono space ba dash thakle)
          let number = contact.phoneNumbers[0].number || "";
          // Note: Number format Guardian-er registered number-er moto same hote hobe
          setParentPhone(number);
        } else {
          Alert.alert(
            "No Phone Number",
            "This contact does not have a phone number.",
          );
        }
      }
    } else {
      Alert.alert(
        "Permission Denied",
        "Please allow contacts permission to use this feature.",
      );
    }
  };

  // Firebase a request pathanor function
  const sendRequest = async () => {
    if (!parentName || !parentPhone || !relationship) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "You must be logged in to add a guardian.");
      return;
    }

    setIsLoading(true);
    try {
      // 1. Student er nijer nam fetch kora
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const studentName = userSnap.exists() ? userSnap.data().name : "Student";

      // 2. Request database-e push kora
      await addDoc(collection(db, "guardian_requests"), {
        student_id: user.uid,
        student_name: studentName,
        guardian_name: parentName,
        guardian_phone: parentPhone,
        relationship: relationship,
        status: "pending", // 🔥 Guardian ekhono accept koreni
        createdAt: serverTimestamp(),
      });

      Alert.alert("Success!", "Request sent to guardian successfully.");
      setParentName("");
      setParentPhone("");
      setRelationship("");
      router.back();
    } catch (error) {
      console.error("Add Guardian Error:", error);
      Alert.alert("Error", "Failed to send request.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Guardian</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Guardian Details</Text>
          <Text style={styles.cardSubHeader}>
            Send a request to your parents or trusted guardian to monitor your
            safety.
          </Text>

          {/* Contact Picker Button */}
          <TouchableOpacity
            style={styles.contactsButton}
            onPress={loadContacts}
          >
            <MaterialIcons name="contacts" size={24} color="#4CAF50" />
            <Text style={styles.contactsButtonText}>Choose from Contacts</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Guardian Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. John Doe"
            value={parentName}
            onChangeText={setParentName}
          />

          <Text style={styles.label}>Guardian Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. +8801700000000"
            keyboardType="phone-pad"
            value={parentPhone}
            onChangeText={setParentPhone}
          />

          <Text style={styles.label}>Relationship</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Father, Mother, Sister"
            value={relationship}
            onChangeText={setRelationship}
          />

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.saveButton, isLoading && { opacity: 0.7 }]}
            onPress={sendRequest}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Send Request</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    backgroundColor: "#4CAF50",
    height: 70,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  backButton: { padding: 5 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  content: { padding: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  cardHeader: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  cardSubHeader: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
    lineHeight: 20,
  },
  contactsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#4CAF50",
    borderStyle: "dashed",
    marginBottom: 25,
    backgroundColor: "#f0fdf4",
  },
  contactsButtonText: {
    color: "#4CAF50",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
  },
  label: { fontSize: 14, fontWeight: "bold", color: "#333", marginBottom: 8 },
  input: {
    backgroundColor: "#f9f9f9",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#eee",
    color: "#333",
  },
  saveButton: {
    backgroundColor: "#4CAF50",
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#4CAF50",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
