import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { COLORS, RADII } from "@/theme/tokens";

interface HomeHeroCardProps {
  pendingBast: number;
  activeTickets: number;
  onSignBast: () => void;
  onCreateTicket: () => void;
}

/**
 * The hero states the one action that matters most right now:
 * a pending BAST signature outranks creating a new ticket.
 */
export function HomeHeroCard({
  pendingBast,
  activeTickets,
  onSignBast,
  onCreateTicket,
}: HomeHeroCardProps) {
  const hasBast = pendingBast > 0;

  const title = hasBast
    ? `${pendingBast} BAST menunggu tanda tangan Anda`
    : "Butuh desain, aplikasi, atau perbaikan aset?";
  const subtitle = hasBast
    ? "Serah terima aset baru selesai setelah semua pihak menandatangani."
    : activeTickets > 0
    ? `${activeTickets} tiket Anda sedang diproses. Ajukan kebutuhan baru kapan saja.`
    : "Ajukan tiket ke Tim IT & Creative dalam beberapa langkah.";
  const cta = hasBast ? "Tanda Tangan" : "Buat Tiket";

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <View style={styles.textCol}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <TouchableOpacity
            style={styles.cta}
            onPress={hasBast ? onSignBast : onCreateTicket}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>{cta}</Text>
          </TouchableOpacity>
        </View>

        <Image
          source={require("../../../../assets/images/man-working-computer.png")}
          style={styles.illustration}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: COLORS.navy,
    borderRadius: RADII.xl,
    paddingLeft: 18,
    paddingTop: 18,
    paddingBottom: 18,
    overflow: "hidden",
    minHeight: 168,
  },
  textCol: {
    flex: 1,
    gap: 8,
    paddingRight: 4,
    alignSelf: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: "#ffffff",
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.78)",
    lineHeight: 17,
  },
  cta: {
    alignSelf: "flex-start",
    marginTop: 6,
    backgroundColor: "#ffffff",
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
  },
  ctaText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.navy,
  },
  illustration: {
    width: 156,
    height: 128,
    marginBottom: -10,
    marginRight: -4,
  },
});
