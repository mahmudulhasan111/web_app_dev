// context/AuthContext.tsx
import { User, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { auth, db } from "../FirebaseConfig";

type UserType = "Student" | "Guardian" | null;

type AuthContextType = {
  user: User | null;
  loading: boolean;
  userType: UserType;
  userData: any;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userType: null,
  userData: null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userType, setUserType] = useState<UserType>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // 🔴 FIX: ইউজার লগিন হওয়ার সাথে সাথে ডাটাবেস চেক করা পর্যন্ত অ্যাপকে wait করাবে
        setLoading(true);
        setUser(firebaseUser);

        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

          if (userDoc.exists()) {
            const data = userDoc.data();
            setUserData(data);
            // 🟢 FIX: userType বা role যে নামেই ডাটাবেসে সেভ হোক না কেন, সেটা ঠিকমতো সেট করবে
            setUserType(data.userType || data.role || "Student");
          } else {
            setUserType("Student");
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setUserType("Student");
        } finally {
          // 🟢 FIX: ডাটাবেস থেকে userType (Guardian) পাওয়া হয়ে গেলে তারপর loading অফ করবে
          setLoading(false);
        }
      } else {
        setUser(null);
        setUserType(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, userType, userData }}>
      {children}
    </AuthContext.Provider>
  );
};
