"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export interface AccountProfile {
  id: string; email: string; phone: string; firstName: string; lastName: string;
  role: string; accountStatus: string; kycStatus: string; creditScore: number | null;
  monthlyIncome: string | null; createdAt: string;
}
interface AccountContextValue {
  profile: AccountProfile | null; profileLoading: boolean; profileError: string;
  refreshProfile: () => Promise<void>;
}
const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error("[KREDIK][profile] Supabase auth.getUser failed", authError);
        throw authError;
      }
      if (!authData.user) throw new Error("No authenticated Supabase user was found.");

      // profiles.id is the auth.users.id foreign key in this database.
      // There is no profiles.user_id column; filtering by the verified auth UID is equivalent and schema-correct.
      const { data, error } = await supabase
        .from("profiles")
        .select("id,email,first_name,last_name,phone,mobile_number,role,kyc_status,created_at")
        .eq("id", authData.user.id)
        .maybeSingle();
      if (error) {
        console.error("[KREDIK][profile] Supabase profiles query failed", {
          code: error.code, message: error.message, details: error.details, hint: error.hint,
          userId: authData.user.id,
        });
        throw new Error(`Profile query failed (${error.code}): ${error.message}`);
      }
      if (!data) {
        const missing = new Error(`No profiles row exists for authenticated user ${authData.user.id}.`);
        console.error("[KREDIK][profile] Profile row missing", missing);
        throw missing;
      }
      setProfile({
        id: data.id,
        email: data.email || authData.user.email || "",
        phone: data.mobile_number || data.phone || "",
        firstName: data.first_name,
        lastName: data.last_name,
        role: data.role,
        accountStatus: "UNKNOWN",
        kycStatus: data.kyc_status,
        creditScore: null,
        monthlyIncome: null,
        createdAt: data.created_at,
      });
    } catch (reason) {
      console.error("[KREDIK][profile] Account profile load failed", reason);
      setProfile(null);
      setProfileError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setProfileLoading(false);
    }
  }, []);
  useEffect(() => { void refreshProfile(); }, [refreshProfile]);
  const value = useMemo(() => ({ profile, profileLoading, profileError, refreshProfile }), [profile, profileLoading, profileError, refreshProfile]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside AccountProvider.");
  return value;
}
