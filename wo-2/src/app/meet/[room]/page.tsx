"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { LiveKitRoom } from "@livekit/components-react";
import "@livekit/components-styles";
import { ArrowLeft, RefreshCw, Video, WifiOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import CustomVideoConference from "@/components/custom-video-conference";

const LIVEKIT_SERVER_URL =
  process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://203.194.114.155:7880";

function notifyMobileWebView(type: string) {
  if (typeof window !== "undefined" && (window as any).ReactNativeWebView) {
    (window as any).ReactNativeWebView.postMessage(JSON.stringify({ type }));
  }
}

export default function MobileEmbedMeetingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomName = String(params?.room || "").trim();
  const queryUsername = searchParams.get("username")?.trim() || "";
  const queryUserId = searchParams.get("userId")?.trim() || "";

  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasConnected, setHasConnected] = useState(false);

  useEffect(() => {
    async function prepareMeeting() {
      try {
        let resolvedName = queryUsername;
        let resolvedUserId = queryUserId;

        if (!resolvedName || !resolvedUserId) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            resolvedName =
              resolvedName ||
              user.user_metadata?.full_name ||
              user.email?.split("@")[0] ||
              "User";
            resolvedUserId = resolvedUserId || user.id;
          }
        }

        if (!resolvedName || !resolvedUserId) {
          throw new Error(
            "Sesi pengguna tidak ditemukan. Buka meeting melalui aplikasi DigiCare."
          );
        }

        const resp = await fetch(
          `/api/livekit?room=${encodeURIComponent(
            roomName
          )}&username=${encodeURIComponent(
            resolvedName
          )}&userId=${encodeURIComponent(resolvedUserId)}`
        );
        const data = await resp.json();

        if (data.token) {
          setToken(data.token);
        } else {
          throw new Error(data.error || "Gagal mendapatkan token meeting");
        }
      } catch (err: any) {
        console.error("Mobile Embed Meeting Error:", err);
        setError(err?.message || "Gagal memuat meeting");
      }
    }

    if (roomName) prepareMeeting();
  }, [roomName, queryUsername, queryUserId]);

  const handleClose = () => {
    notifyMobileWebView("MEETING_ENDED");
    if (typeof window !== "undefined" && !(window as any).ReactNativeWebView) {
      router.back();
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
        <div className="max-w-sm w-full bg-zinc-900 border border-red-500/20 rounded-3xl p-7 text-center space-y-4">
          <div className="w-14 h-14 mx-auto bg-red-500/10 rounded-2xl flex items-center justify-center">
            <WifiOff size={28} className="text-red-500" />
          </div>
          <h2 className="text-lg font-black text-white">Koneksi Meeting Gagal</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">{error}</p>
          <div className="flex gap-2 justify-center pt-2">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 bg-white text-black rounded-xl font-bold text-xs inline-flex items-center gap-1.5"
            >
              <RefreshCw size={14} /> Coba Lagi
            </button>
            <button
              onClick={handleClose}
              className="px-4 py-2.5 bg-zinc-800 text-zinc-200 rounded-xl font-bold text-xs inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} /> Tutup
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-700 mb-5">
          <Video size={28} className="text-white animate-pulse" />
        </div>
        <p className="text-white font-bold text-base">Menyiapkan Ruangan Meeting</p>
        <p className="text-zinc-500 text-xs mt-1">
          Menghubungkan ke server LiveKit...
        </p>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-zinc-950 overflow-hidden">
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={LIVEKIT_SERVER_URL}
        data-lk-theme="default"
        style={{ height: "100%", width: "100%" }}
        onConnected={() => setHasConnected(true)}
        onDisconnected={() => {
          if (hasConnected) {
            handleClose();
          }
        }}
        onError={(err) => {
          console.error("LiveKit Room Error:", err);
          setError(err?.message || "Koneksi LiveKit terputus");
        }}
      >
        <CustomVideoConference />
      </LiveKitRoom>
    </div>
  );
}
