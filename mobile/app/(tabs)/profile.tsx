import { useCallback, useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/stores/authStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatSyncTime(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTrackType(track?: string | null): string | null {
  if (!track) return null;
  if (track === "operational") return "Operasional";
  if (track === "head_office" || track === "office") return "Head Office";
  return track;
}

interface InfoRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconBox}>
        <Ionicons name={icon} size={17} color={COLORS.navy} />
      </View>
      <View style={styles.infoBody}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, profile, refreshProfile, signOut } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      await refreshProfile(user.id);
    } finally {
      setRefreshing(false);
    }
  }, [user?.id, refreshProfile]);

  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || "Pengguna";
  const initials = getInitials(profile?.full_name, user?.email);
  const syncedLabel = formatSyncTime(profile?.sobat_synced_at);
  const trackLabel = formatTrackType(profile?.track_type);
  const isSobatSynced = Boolean(profile?.sobat_user_id || syncedLabel);

  const detailItems: InfoRowProps[] = [
    {
      icon: "mail-outline",
      label: "Email",
      value: user?.email || "-",
    },
    ...(profile?.employee_code
      ? [
          {
            icon: "card-outline" as const,
            label: "NIP / Kode Karyawan",
            value: profile.employee_code,
          },
        ]
      : []),
    ...(profile?.phone
      ? [
          {
            icon: "call-outline" as const,
            label: "No. HP / WhatsApp",
            value: profile.phone,
          },
        ]
      : []),
    ...(profile?.position
      ? [
          {
            icon: "briefcase-outline" as const,
            label: "Jabatan",
            value: profile.position,
          },
        ]
      : []),
    ...(profile?.division
      ? [
          {
            icon: "people-outline" as const,
            label: "Divisi",
            value: profile.division,
          },
        ]
      : []),
    ...(profile?.company_name
      ? [
          {
            icon: "business-outline" as const,
            label: "Perusahaan",
            value: profile.company_name,
          },
        ]
      : []),
    ...(profile?.outlet_name
      ? [
          {
            icon: "storefront-outline" as const,
            label: "Outlet / Lokasi Kerja",
            value: profile.outlet_name,
          },
        ]
      : []),
    ...(trackLabel
      ? [
          {
            icon: "layers-outline" as const,
            label: "Jalur Kerja",
            value: trackLabel,
          },
        ]
      : []),
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.navy}
        />
      }
    >
      {/* Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.avatarWrap}>
          {profile?.avatar_url ? (
            <Image
              source={{ uri: profile.avatar_url }}
              style={styles.avatarImg}
            />
          ) : (
            <Text style={styles.avatarInitials}>{initials}</Text>
          )}
        </View>

        <Text style={styles.name}>{displayName}</Text>

        {profile?.position || profile?.employee_code ? (
          <Text style={styles.subtitle}>
            {[profile.position, profile.employee_code]
              .filter(Boolean)
              .join(" • ")}
          </Text>
        ) : (
          <Text style={styles.subtitle}>{user?.email}</Text>
        )}

        <View style={styles.pillRow}>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>
              {(profile?.role || "user").replace("_", " ").toUpperCase()}
            </Text>
          </View>
          {profile?.employment_status ? (
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>
                {profile.employment_status.toUpperCase()}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Sobat-HR Sync Banner */}
      {isSobatSynced ? (
        <View style={styles.syncBanner}>
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={COLORS.navy}
          />
          <View style={styles.syncTextWrap}>
            <Text style={styles.syncTitle}>
              Data disinkronkan dari Sobat-HR
            </Text>
            {syncedLabel ? (
              <Text style={styles.syncSub}>
                Sinkronisasi terakhir: {syncedLabel}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Employee Details Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Informasi Karyawan</Text>
        <View style={styles.infoList}>
          {detailItems.map((item, idx) => (
            <View key={item.label}>
              <InfoRow
                icon={item.icon}
                label={item.label}
                value={item.value}
              />
              {idx < detailItems.length - 1 ? (
                <View style={styles.rowDivider} />
              ) : null}
            </View>
          ))}
        </View>
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={signOut}
        activeOpacity={0.85}
      >
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>Keluar dari Akun</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: 112,
    gap: SPACING.md,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xxl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.navySoft,
    borderWidth: 2,
    borderColor: COLORS.navyBorder,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 12,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarInitials: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.navy,
  },
  name: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: "center",
  },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
  },
  rolePill: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  roleText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  statusPill: {
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  statusText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "700",
  },
  syncBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  syncTextWrap: {
    flex: 1,
  },
  syncTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.navyDark,
  },
  syncSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.navy,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  infoList: {
    gap: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 9,
  },
  infoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.navySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoBody: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  infoValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: "700",
    marginTop: 1,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.surfaceMuted,
    marginLeft: 46,
  },
  logoutBtn: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: RADII.md,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: "700",
    fontSize: 14,
  },
});
