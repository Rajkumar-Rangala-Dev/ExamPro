import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, signInWithGoogle } from "../lib/firebase";

interface AuthContextType {
  user: User | null;
  role: "admin" | "user" | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Check or create user profile
        const userDocRef = doc(db, "users", firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);

        try {
          if (!userDoc.exists()) {
            // New user - default to 'user' role
            // HARDCODE: rajkumar.rangala.dev@gmail.com is ADMIN
            const newRole = firebaseUser.email === "rajkumar.rangala.dev@gmail.com" ? "admin" : "user";
            const userData = {
              userId: firebaseUser.uid,
              email: firebaseUser.email,
              role: newRole,
              createdAt: serverTimestamp(),
            };
            await setDoc(userDocRef, userData);
            setRole(newRole);
          } else {
            setRole(userDoc.data().role as "admin" | "user");
          }
        } catch (error) {
          console.error("Error setting user role:", error);
          // Fallback if rules or something else fails
          setRole("user");
        }
      } else {
        setRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
