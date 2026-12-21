import { create } from "zustand";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { UserRole } from "@/constants/domain";
import {
  exchangeSobatSsoCodeForSession,
  loginWithSobatCredentials,
} from "@/modules/auth/sobatSso.service";

WebBrowser.maybeCompleteAuthSession();

export interface UserProfile {
  id: string;
  full_name: string | null;
  role: UserRole;
  division?: string | null;
  sobat_user_id?: number | null;
  employee_code?: string | null;
  phone?: string | null;
  position?: string | null;
  company_name?: string | null;
  outlet_name?: string | null;
  track_type?: string | null;
  employment_status?: string | null;
  avatar_url?: string | null;
  sobat_synced_at?: string | null;
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  initialized: boolean;
  loading: boolean;
  init: () => Promise<void>;
  refreshProfile: (userId: string) => Promise<void>;
  signInWithGoogleWebAuth: () => Promise<{ error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithSobatCredentials: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  completeSobatSso: (code: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const FULL_PROFILE_SELECT =
  "id, full_name, role, division, sobat_user_id, employee_code, phone, position, company_name, outlet_name, track_type, employment_status, avatar_url, sobat_synced_at";
const BASIC_PROFILE_SELECT = "id, full_name, role, division";

function parseTokensFromUrl(url: string) {
  const fragment = url.includes("#") ? url.split("#")[1] : "";
  const query = url.includes("?") ? url.split("?")[1].split("#")[0] : "";
  const params = new URLSearchParams(fragment || query);
  return {
    access_token: params.get("access_token"),
    refresh_token: params.get("refresh_token"),
    code: params.get("code"),
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  initialized: false,
  loading: false,

  refreshProfile: async (userId: string) => {
    let { data, error } = await supabase
      .from("profiles")
      .select(FULL_PROFILE_SELECT)
      .eq("id", userId)
      .maybeSingle();

    // Graceful fallback if the Sobat-HR profile columns migration hasn't been applied yet
    if (error) {
      const fallback = await supabase
        .from("profiles")
        .select(BASIC_PROFILE_SELECT)
        .eq("id", userId)
        .maybeSingle();
      data = fallback.data as typeof data;
    }

    if (data) {
      set({
        profile: {
          id: data.id,
          full_name: data.full_name,
          role: (data.role || "user") as UserRole,
          division: data.division ?? null,
          sobat_user_id: data.sobat_user_id ?? null,
          employee_code: data.employee_code ?? null,
          phone: data.phone ?? null,
          position: data.position ?? null,
          company_name: data.company_name ?? null,
          outlet_name: data.outlet_name ?? null,
          track_type: data.track_type ?? null,
          employment_status: data.employment_status ?? null,
          avatar_url: data.avatar_url ?? null,
          sobat_synced_at: data.sobat_synced_at ?? null,
        },
      });
    } else {
      set({
        profile: {
          id: userId,
          full_name: null,
          role: "user",
        },
      });
    }
  },

  init: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      set({ user: session.user });
      await get().refreshProfile(session.user.id);
    } else {
      set({ user: null, profile: null });
    }
    set({ initialized: true });

    supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.user) {
        set({ user: nextSession.user });
        // Defer profile query outside onAuthStateChange callback to avoid Supabase JS v2 auth lock deadlock
        setTimeout(() => {
          get().refreshProfile(nextSession.user.id);
        }, 0);
      } else {
        set({ user: null, profile: null });
      }
    });
  },

  signInWithGoogleWebAuth: async () => {
    try {
      set({ loading: true });
      const redirectTo = Linking.createURL("auth/callback");

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error || !data?.url) {
        return { error: error?.message || "Gagal membuat URL login Google" };
      }

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo
      );

      if (result.type === "success" && result.url) {
        const { access_token, refresh_token, code } = parseTokensFromUrl(
          result.url
        );

        if (code) {
          const { error: exchErr } = await supabase.auth.exchangeCodeForSession(
            code
          );
          if (exchErr) {
            const { data: existing } = await supabase.auth.getSession();
            if (!existing.session) return { error: exchErr.message };
          }
        } else if (access_token && refresh_token) {
          const { error: sessErr } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (sessErr) return { error: sessErr.message };
        }
        return {};
      }

      const { data: postSession } = await supabase.auth.getSession();
      if (postSession.session?.user) {
        return {};
      }

      return { error: "Login dibatalkan" };
    } catch (err: any) {
      return { error: err?.message || "Terjadi kesalahan saat login" };
    } finally {
      set({ loading: false });
    }
  },

  signInWithEmail: async (email: string, password: string) => {
    try {
      set({ loading: true });
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      return {};
    } catch (err: any) {
      return { error: err?.message || "Login gagal" };
    } finally {
      set({ loading: false });
    }
  },

  signInWithSobatCredentials: async (email: string, password: string) => {
    try {
      set({ loading: true });
      const res = await loginWithSobatCredentials(email, password);
      if (res.error || !res.data) {
        return { error: res.error || "Login Sobat-HR gagal." };
      }

      const { error: sessErr } = await supabase.auth.setSession({
        access_token: res.data.access_token,
        refresh_token: res.data.refresh_token,
      });
      if (sessErr) return { error: sessErr.message };
      return {};
    } catch (err: any) {
      return { error: err?.message || "Login Sobat-HR gagal." };
    } finally {
      set({ loading: false });
    }
  },

  completeSobatSso: async (code: string) => {
    try {
      set({ loading: true });
      const res = await exchangeSobatSsoCodeForSession(code);
      if (res.error || !res.data) {
        return { error: res.error || "Verifikasi SSO Sobat-HR gagal." };
      }

      const { error: sessErr } = await supabase.auth.setSession({
        access_token: res.data.access_token,
        refresh_token: res.data.refresh_token,
      });
      if (sessErr) return { error: sessErr.message };
      return {};
    } catch (err: any) {
      return { error: err?.message || "Verifikasi SSO Sobat-HR gagal." };
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },
}));
