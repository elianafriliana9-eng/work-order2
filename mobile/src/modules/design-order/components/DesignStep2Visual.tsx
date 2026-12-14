import { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ColorPickerField } from "@/components/molecules/ColorPickerField";
import { COLORS } from "@/theme/tokens";
import { designStepStyles as styles } from "./designStepStyles";

interface DesignStep2VisualProps {
  concept: string;
  onChangeConcept: (v: string) => void;
  primaryColor: string;
  onChangePrimaryColor: (v: string) => void;
  secondaryColor: string;
  onChangeSecondaryColor: (v: string) => void;
  tertiaryColor: string;
  onChangeTertiaryColor: (v: string) => void;
  description: string;
  onChangeDescription: (v: string) => void;
  wordCount: number;
  dimension: string;
  onChangeDimension: (v: string) => void;
}

export function DesignStep2Visual({
  concept,
  onChangeConcept,
  primaryColor,
  onChangePrimaryColor,
  secondaryColor,
  onChangeSecondaryColor,
  tertiaryColor,
  onChangeTertiaryColor,
  description,
  onChangeDescription,
  wordCount,
  dimension,
  onChangeDimension,
}: DesignStep2VisualProps) {
  const [showExample, setShowExample] = useState(false);

  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="color-palette-outline" size={20} color={COLORS.navy} />
        <Text style={styles.sectionTitle}>Detail Brief Design</Text>
      </View>

      <TouchableOpacity
        style={styles.exampleBox}
        onPress={() => setShowExample((v) => !v)}
        activeOpacity={0.8}
      >
        <View style={styles.exampleHeader}>
          <View style={styles.exampleTitleRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color={COLORS.navy}
            />
            <Text style={styles.exampleTitle}>
              Contoh Pengisian Detail Design
            </Text>
          </View>
          <Ionicons
            name={showExample ? "chevron-up" : "chevron-down"}
            size={16}
            color={COLORS.navy}
          />
        </View>
        {showExample && (
          <View style={styles.exampleBody}>
            <Text style={styles.exampleItem}>
              <Text style={styles.exampleStrong}>Konsep: </Text>
              Desain minimalis elegan dengan nuansa premium untuk banner promo
              akhir tahun. Menggabungkan elemen garis tipis dan tipografi
              modern.
            </Text>
            <Text style={styles.exampleItem}>
              <Text style={styles.exampleStrong}>Warna Primer: </Text>
              #1A365D (Biru Navy) — sebagai warna dominan background
            </Text>
            <Text style={styles.exampleItem}>
              <Text style={styles.exampleStrong}>Warna Sekunder: </Text>
              #FFD700 (Emas) — untuk aksen dan highlight
            </Text>
            <Text style={styles.exampleItem}>
              <Text style={styles.exampleStrong}>Brief / Materi: </Text>
              Pembuatan Video display untuk pricelist, orientasi portrait left,
              warna dominan terlampir dengan daftar produk A = 150.000, produk B
              = 200.000, setiap slide berdurasi 5-7 detik, slide pertama logo
              dan ucapan welcome.
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.field}>
        <Text style={styles.label}>Konsep *</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          multiline
          placeholder="Jelaskan konsep desain yang diinginkan. Contoh: Desain minimalis elegan dengan nuansa premium..."
          placeholderTextColor="#a1a1aa"
          value={concept}
          onChangeText={onChangeConcept}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Warna Primer *</Text>
        <ColorPickerField
          value={primaryColor}
          onChange={onChangePrimaryColor}
          placeholder="#1A365D atau Biru Navy"
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Warna Sekunder *</Text>
        <ColorPickerField
          value={secondaryColor}
          onChange={onChangeSecondaryColor}
          placeholder="#FFD700 atau Emas"
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>
          Warna Tersier <Text style={styles.optional}>(Opsional)</Text>
        </Text>
        <ColorPickerField
          value={tertiaryColor}
          onChange={onChangeTertiaryColor}
          placeholder="#FFFFFF atau Bebas"
        />
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Brief / Materi *</Text>
          <Text
            style={[
              styles.wordCount,
              wordCount >= 25
                ? styles.wordCountValid
                : styles.wordCountInvalid,
            ]}
          >
            {wordCount} / 25 kata
          </Text>
        </View>
        <TextInput
          style={[styles.input, styles.multilineLg]}
          multiline
          placeholder="Jelaskan secara detail materi/brief yang perlu dikerjakan. Sertakan informasi platform, dimensi, dan elemen-elemen yang harus ada..."
          placeholderTextColor="#a1a1aa"
          value={description}
          onChangeText={onChangeDescription}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>
          Dimensi / Ukuran <Text style={styles.optional}>(Opsional)</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: 1080x1080px (Instagram)"
          placeholderTextColor="#a1a1aa"
          value={dimension}
          onChangeText={onChangeDimension}
        />
      </View>
    </View>
  );
}
