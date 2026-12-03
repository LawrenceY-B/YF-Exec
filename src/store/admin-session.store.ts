import { SessionUser, StaffRole } from "@/models/admin";
import { setUnauthorizedHandler } from "@/services/api/http";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Reads the (unverified) JWT payload for display only; the server enforces every permission. */
export function decodeSession(token: string): SessionUser | null {
  try {
    const payload = token.split(".")[1];
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return {
      userId: json.userId ?? json.user_id ?? "",
      name: json.name ?? "",
      email: json.email ?? "",
      role: (json.role ?? "USER") as StaffRole,
      exp: Number(json.exp) || 0,
    };
  } catch {
    return null;
  }
}

export const isStaff = (role?: StaffRole) => role === "SUPER_ADMIN" || role === "ADMIN";

type State = {
  token: string | null;
  user: SessionUser | null;
  expired: boolean;
  hydrated: boolean;
};
type Actions = {
  signIn: (token: string) => SessionUser | null;
  signOut: (expired?: boolean) => void;
  isValid: () => boolean;
  setHydrated: () => void;
};

export const useAdminSession = create<State & Actions>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      expired: false,
      hydrated: false,

      signIn: (token) => {
        const user = decodeSession(token);
        set({ token, user, expired: false });
        return user;
      },
      signOut: (expired = false) => set({ token: null, user: null, expired }),
      setHydrated: () => set({ hydrated: true }),
      isValid: () => {
        const { token, user } = get();
        return !!token && !!user && user.exp * 1000 > Date.now();
      },
    }),
    {
      name: "yf-admin-session",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ token, user }) => ({ token, user }),
      // Runs while the store is being created, so use the state it's handed (not useAdminSession).
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    }
  )
);

setUnauthorizedHandler(() => useAdminSession.getState().signOut(true));
