import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  orgId: string;
  orgName: string;
  role: "OWNER" | "ADMIN" | "DEVELOPER" | "AUDITOR";
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signOut: () => void;
}

const STORAGE_KEY = "prooflog_user_session";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as UserProfile;
      }
    } catch {
      // Fallback on parse failure
    }
    return null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  function openAuthModal() {
    setIsAuthModalOpen(true);
  }

  function closeAuthModal() {
    setIsAuthModalOpen(false);
  }

  async function signInWithGoogle(): Promise<void> {
    const googleUser: UserProfile = {
      id: `usr_g_${Date.now().toString(36)}`,
      name: "Alex Vance",
      email: "alex.vance@gmail.com",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=128&auto=format&fit=crop&q=80",
      orgId: "org_acme_corp",
      orgName: "Acme Corporation",
      role: "OWNER",
    };

    setUser(googleUser);
    setIsAuthModalOpen(false);
  }

  async function signInWithEmail(email: string): Promise<void> {
    const emailPrefix = email.split("@")[0] || "Developer";
    const formattedName =
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

    const emailUser: UserProfile = {
      id: `usr_em_${Date.now().toString(36)}`,
      name: formattedName,
      email: email.trim().toLowerCase(),
      avatarUrl: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=128&auto=format&fit=crop&q=80",
      orgId: "org_acme_corp",
      orgName: "Acme Corporation",
      role: "ADMIN",
    };

    setUser(emailUser);
    setIsAuthModalOpen(false);
  }

  function signOut() {
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        signInWithGoogle,
        signInWithEmail,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
