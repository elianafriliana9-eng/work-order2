import { useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

const CURATED_SWATCHES = [
  "#1A365D",
  "#0F2744",
  "#18181B",
  "#52525B",
  "#FFFFFF",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#FFD700",
  "#16A34A",
  "#0D9488",
  "#0284C7",
  "#2563EB",
  "#7C3AED",
  "#DB2777",
];

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = 60 * (((g - b) / d) % 6);
        break;
      case g:
        h = 60 * ((b - r) / d + 2);
        break;
      case b:
        h = 60 * ((r - g) / d + 4);
        break;
    }
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

interface ColorSliderProps {
  label: string;
  valueText: string;
  ratio: number; // 0..1
  segments: string[];
  thumbColor: string;
  onChangeRatio: (ratio: number) => void;
}

function ColorSlider({
  label,
  valueText,
  ratio,
  segments,
  thumbColor,
  onChangeRatio,
}: ColorSliderProps) {
  const trackWidthRef = useRef(1);
  const trackPageXRef = useRef(0);
  const trackRef = useRef<ComponentRef<typeof View>>(null);

  const updateFromPageX = (pageX: number) => {
    const w = trackWidthRef.current;
    if (w <= 0) return;
    const next = clamp((pageX - trackPageXRef.current) / w, 0, 1);
    onChangeRatio(next);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const pageX = evt.nativeEvent.pageX;
          trackRef.current?.measureInWindow((x, _y, width) => {
            if (width > 0) {
              trackPageXRef.current = x;
              trackWidthRef.current = width;
              updateFromPageX(pageX);
            }
          });
        },
        onPanResponderMove: (evt) => {
          updateFromPageX(evt.nativeEvent.pageX);
        },
      }),
    [onChangeRatio]
  );

  return (
    <View style={styles.sliderBlock}>
      <View style={styles.sliderLabelRow}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderVal}>{valueText}</Text>
      </View>
      <View
        ref={trackRef}
        style={styles.sliderTouchArea}
        onLayout={(e) => {
          trackWidthRef.current = e.nativeEvent.layout.width;
          trackRef.current?.measureInWindow((x, _y, width) => {
            if (width > 0) {
              trackPageXRef.current = x;
              trackWidthRef.current = width;
            }
          });
        }}
        {...panResponder.panHandlers}
      >
        <View style={styles.sliderTrack}>
          {segments.map((color, idx) => (
            <View
              key={idx}
              style={{ flex: 1, height: "100%", backgroundColor: color }}
            />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.sliderThumb,
            {
              left: `${clamp(ratio * 100, 0, 100)}%`,
              backgroundColor: thumbColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

interface ColorPickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export function ColorPickerField({
  value,
  onChange,
  placeholder,
}: ColorPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [hsl, setHsl] = useState<{ h: number; s: number; l: number }>({
    h: 215,
    s: 56,
    l: 23,
  });

  const trimmed = value.trim();
  const isValidHex = /^#[0-9A-Fa-f]{6}$/.test(trimmed);

  const openPicker = () => {
    if (isValidHex) {
      setHsl(hexToHsl(trimmed));
    } else {
      setHsl({ h: 215, s: 56, l: 23 });
    }
    setOpen(true);
  };

  const currentHex = useMemo(
    () => hslToHex(hsl.h, hsl.s, hsl.l),
    [hsl.h, hsl.s, hsl.l]
  );

  const hueSegments = useMemo(
    () => Array.from({ length: 36 }, (_, i) => hslToHex(i * 10, 100, 50)),
    []
  );

  const satSegments = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) =>
        hslToHex(hsl.h, Math.round((i / 19) * 100), hsl.l)
      ),
    [hsl.h, hsl.l]
  );

  const lightSegments = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) =>
        hslToHex(hsl.h, hsl.s, Math.round((i / 19) * 100))
      ),
    [hsl.h, hsl.s]
  );

  const previewTextColor = hsl.l > 58 ? "#18181b" : "#ffffff";

  const handleApply = () => {
    onChange(currentHex);
    setOpen(false);
  };

  return (
    <>
      <View style={styles.inputRow}>
        <TouchableOpacity
          onPress={openPicker}
          activeOpacity={0.8}
          style={[
            styles.previewBox,
            { backgroundColor: isValidHex ? trimmed : "#e4e4e7" },
          ]}
          accessibilityLabel="Buka Color Picker"
        >
          <View style={styles.previewBadge}>
            <Ionicons name="color-palette" size={11} color={COLORS.navy} />
          </View>
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor="#a1a1aa"
            autoCapitalize="characters"
          />
          <TouchableOpacity
            onPress={openPicker}
            style={styles.iconBtn}
            hitSlop={8}
          >
            <Ionicons name="color-fill-outline" size={18} color={COLORS.navy} />
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Warna</Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color="#71717a" />
              </TouchableOpacity>
            </View>

            {/* Live Color Preview */}
            <View
              style={[styles.livePreview, { backgroundColor: currentHex }]}
            >
              <Text style={[styles.liveHex, { color: previewTextColor }]}>
                {currentHex}
              </Text>
              <Text style={[styles.liveHsl, { color: previewTextColor }]}>
                HSL({hsl.h}°, {hsl.s}%, {hsl.l}%)
              </Text>
            </View>

            {/* Interactive HSL Sliders */}
            <View style={styles.slidersWrap}>
              <ColorSlider
                label="Hue (Warna)"
                valueText={`${hsl.h}°`}
                ratio={hsl.h / 360}
                segments={hueSegments}
                thumbColor={hslToHex(hsl.h, 100, 50)}
                onChangeRatio={(r) =>
                  setHsl((prev) => ({ ...prev, h: Math.round(r * 360) }))
                }
              />
              <ColorSlider
                label="Saturasi"
                valueText={`${hsl.s}%`}
                ratio={hsl.s / 100}
                segments={satSegments}
                thumbColor={currentHex}
                onChangeRatio={(r) =>
                  setHsl((prev) => ({ ...prev, s: Math.round(r * 100) }))
                }
              />
              <ColorSlider
                label="Kecerahan"
                valueText={`${hsl.l}%`}
                ratio={hsl.l / 100}
                segments={lightSegments}
                thumbColor={currentHex}
                onChangeRatio={(r) =>
                  setHsl((prev) => ({ ...prev, l: Math.round(r * 100) }))
                }
              />
            </View>

            {/* Curated Quick Swatches */}
            <Text style={styles.swatchTitle}>Palet Cepat</Text>
            <View style={styles.swatchGrid}>
              {CURATED_SWATCHES.map((hex) => {
                const active = currentHex === hex;
                return (
                  <TouchableOpacity
                    key={hex}
                    onPress={() => setHsl(hexToHsl(hex))}
                    style={[
                      styles.swatch,
                      { backgroundColor: hex },
                      active && styles.swatchActive,
                    ]}
                  />
                );
              })}
            </View>

            {/* Footer Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
                <Text style={styles.applyBtnText}>Gunakan {currentHex}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#d4d4d8",
    justifyContent: "flex-end",
    alignItems: "flex-end",
    padding: 3,
  },
  previewBadge: {
    width: 18,
    height: 18,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  inputContainer: {
    flex: 1,
    position: "relative",
    justifyContent: "center",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingRight: 40,
    paddingVertical: 11,
    fontSize: 14,
    color: "#18181b",
  },
  iconBtn: {
    position: "absolute",
    right: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 9, 11, 0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 18,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },
  livePreview: {
    height: 76,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  liveHex: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1,
  },
  liveHsl: {
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.85,
  },
  slidersWrap: {
    gap: 12,
  },
  sliderBlock: {
    gap: 6,
  },
  sliderLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#3f3f46",
  },
  sliderVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#71717a",
  },
  sliderTouchArea: {
    height: 30,
    justifyContent: "center",
    position: "relative",
  },
  sliderTrack: {
    height: 14,
    borderRadius: 99,
    overflow: "hidden",
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  sliderThumb: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
    borderWidth: 3,
    borderColor: "#ffffff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 3,
    elevation: 4,
  },
  swatchTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#52525b",
    marginTop: 2,
  },
  swatchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  swatchActive: {
    borderWidth: 2.5,
    borderColor: "#18181b",
    transform: [{ scale: 1.1 }],
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#52525b",
  },
  applyBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    alignItems: "center",
  },
  applyBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#ffffff",
  },
});
