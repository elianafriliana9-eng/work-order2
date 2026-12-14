import { create } from "zustand";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { UserRole } from "@/constants/domain";

WebBrowser.maybeCompleteAuthSession();

export interface UserProfile {
  id: string;
  full_name: string | null;
  role: UserRole;
  division?: string | null;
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
  signOut: () => Promise<void>;
}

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
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, role, division")
      .eq("id", userId)
      .maybeSingle();

    if (data) {
      set({
        profile: {
          id: data.id,
          full_name: data.full_name,
          role: (data.role || "user") as UserRole,
          division: data.division,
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

    supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (nextSession?.user) {
        set({ user: nextSession.user });
        await get().refreshProfile(nextSession.user.id);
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
          if (exchErr) return { error: exchErr.message };
        } else if (access_token && refresh_token) {
          const { error: sessErr } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (sessErr) return { error: sessErr.message };
        }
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

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },
}));
