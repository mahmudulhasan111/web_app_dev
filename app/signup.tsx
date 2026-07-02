import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../FirebaseConfig";

export default function SignupScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [userType, setUserType] = useState<"Student" | "Guardian">("Student");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const router = useRouter();

  const handleSignup = async () => {
    // Validation
    if (!firstName || !lastName || !email || !mobile || !password) {
      Alert.alert("Error", "Please fill all fields before creating an account.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Firebase Auth এ ইউজার তৈরি
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password.trim()
      );
      const user = userCredential.user;

      const fullName = `${firstName.trim()} ${lastName.trim()}`;

      // 2. ইউজারের প্রোফাইল আপডেট (Display Name সেট করা)
      await updateProfile(user, { displayName: fullName });

      // 3. ইমেইল ভেরিফিকেশন পাঠানো
      await sendEmailVerification(user);

      // 4. Firestore এ ইউজার ডাটা সেভ করা
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: fullName,
        email: email.trim(),
        mobile: mobile.trim(),
        userType: userType,
        createdAt: new Date().toISOString(),
      });

      Alert.alert(
        "Success", 
        "Account created! Please check your inbox and verify your email.",
        [{ text: "Go to Login", onPress: () => router.replace("/login") }]
      );
      
    } catch (error: any) {
      Alert.alert("Signup Failed", error.message || "Failed to create account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.container}>
        <MaterialIcons name="security" size={64} color="#2e7d32" />
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join SafeZone for better safety</Text>

        {/* First & Last Name Row */}
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="First Name"
            value={firstName}
            onChangeText={setFirstName}
          />
          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="Last Name"
            value={lastName}
            onChangeText={setLastName}
          />
        </View>

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Mobile Number"
          keyboardType="phone-pad"
          value={mobile}
          onChangeText={setMobile}
        />

        {/* Password Input with Visibility Toggle */}
        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            secureTextEntry={!passwordVisible}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
            <MaterialIcons
              name={passwordVisible ? "visibility" : "visibility-off"}
              size={24}
              color="#555"
            />
          </TouchableOpacity>
        </View>

        {/* User Type Selection */}
        <Text style={styles.label}>Register as a:</Text>
        <View style={styles.userTypeContainer}>
          <TouchableOpacity
            style={[
              styles.userTypeButton,
              userType === "Student" && styles.selectedButton,
            ]}
            onPress={() => setUserType("Student")}
          >
            <Text style={[styles.userTypeText, userType === "Student" && styles.selectedText]}>
              Student
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.userTypeButton,
              userType === "Guardian" && styles.selectedButton,
            ]}
            onPress={() => setUserType("Guardian")}
          >
            <Text style={[styles.userTypeText, userType === "Guardian" && styles.selectedText]}>
              Guardian
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.signUpButton, isSubmitting && { opacity: 0.7 }]}
          onPress={handleSignup}
          disabled={isSubmitting}
        >
          <Text style={styles.signUpText}>
            {isSubmitting ? "Processing..." : "Create Account"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.loginText}>
          Already have an account?{" "}
          <Text style={styles.loginLink} onPress={() => router.push("/login")}>
            Sign In
          </Text>
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { flexGrow: 1 },
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  title: { fontSize: 28, fontWeight: "bold", marginTop: 10, color: "#000" },
  subtitle: { fontSize: 14, color: "#555", marginBottom: 30 },
  row: { flexDirection: "row", justifyContent: "space-between", width: "100%" },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  halfInput: { width: "48.5%" },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
    width: "100%",
  },
  passwordInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
  label: {
    alignSelf: "flex-start",
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  userTypeContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 25,
    width: "100%",
  },
  userTypeButton: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    alignItems: "center",
  },
  selectedButton: {
    backgroundColor: "#2e7d32",
    borderColor: "#2e7d32",
  },
  userTypeText: { fontSize: 16, fontWeight: "600", color: "#555" },
  selectedText: { color: "#fff" },
  signUpButton: {
    backgroundColor: "#2e7d32",
    width: "100%",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  signUpText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  loginText: { fontSize: 14, color: "#555", marginTop: 10 },
  loginLink: { color: "#2e7d32", fontWeight: "bold" },
});