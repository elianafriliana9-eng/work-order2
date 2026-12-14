import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SectionHeader } from "@/components/atoms/SectionHeader";
import { COLORS, RADII } from "@/theme/tokens";
import type { PortfolioItem } from "../types/home.types";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 80, 240);
const FALLBACK_BG = [COLORS.navy, COLORS.primary, COLORS.navyDark, "#27272a"];

interface DesignPortfolioCarouselProps {
  items: PortfolioItem[];
}

export function DesignPortfolioCarousel({
  items,
}: DesignPortfolioCarouselProps) {
  if (!items.length) return null;

  return (
    <View>
      <SectionHeader title="Hasil Karya Tim Design" />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {items.map((item, index) => (
          <View key={item.id} style={[styles.card, { width: CARD_WIDTH }]}>
            {item.image_url ? (
              <Image
                source={{ uri: item.image_url }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.placeholderCover,
                  { backgroundColor: FALLBACK_BG[index % FALLBACK_BG.length] },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={28}
                  color="rgba(255,255,255,0.7)"
                />
                <Text style={styles.placeholderBrand}>
                  {item.brand || "Design"}
                </Text>
              </View>
            )}

            <View style={styles.body}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.brand} numberOfLines={1}>
                {item.brand || "Internal"}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  coverImage: {
    width: "100%",
    height: 132,
    backgroundColor: "#e4e4e7",
  },
  placeholderCover: {
    width: "100%",
    height: 132,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  placeholderBrand: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  body: {
    padding: 12,
    gap: 2,
  },
  title: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  brand: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
});
