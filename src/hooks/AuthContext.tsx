import { useState, useEffect, createContext, ReactNode } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { UserRole, UserProfile } from "./auth.types";

export interface AuthContextType {
  session: Session | null;
  user: import("@supabase/supabase-js").User | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  role: 'agent',
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

function buildProfile(data: Record<string, unknown>): UserProfile {
  return {
    id: data.id,
    user_id: data.user_id,
    full_name: data.full_name ?? null,
    email: data.email ?? null,
    phone: data.phone ?? null,
    avatar_url: data.avatar_url ?? null,
    role: (data.role as UserRole) || 'agent',
    status: (data.status as 'active' | 'inactive') || 'active',
    created_at: data.created_at,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id) {
      setProfile(null);
      return;
    }
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", session.user.id)
      .single()
      .then(({ data }) => {
        if (data) setProfile(buildProfile(data));
      });
  }, [session?.user?.id]);

  const refreshProfile = async () => {
    if (!session?.user?.id) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", session.user.id)
      .single();
    if (data) setProfile(buildProfile(data));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? 'agent',
      loading,
      signOut,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
