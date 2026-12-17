"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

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
    setProfileLoading(true); setProfileError("");
    try {
      const result = await api<AccountProfile | null>("/users/me");
      if (!result) throw new Error("No account profile is linked to this sign-in.");
      setProfile(result);
    } catch (reason) {
      setProfile(null);
      setProfileError(reason instanceof Error ? reason.message : "Your account details could not be loaded.");
    } finally { setProfileLoading(false); }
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
