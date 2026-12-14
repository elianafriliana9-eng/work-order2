import { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

export type DateTimeFieldMode = "date" | "time" | "datetime";

interface DateTimeFieldProps {
  mode: DateTimeFieldMode;
  /** "YYYY-MM-DD" | "HH:mm" | "YYYY-MM-DD HH:mm" */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const pad = (n: number) => String(n).padStart(2, "0");

function toDateString(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeString(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function serialize(d: Date, mode: DateTimeFieldMode) {
  if (mode === "date") return toDateString(d);
  if (mode === "time") return toTimeString(d);
  return `${toDateString(d)} ${toTimeString(d)}`;
}

function parse(value: string, mode: DateTimeFieldMode): Date | null {
  const v = value.trim();
  if (!v) return null;

  if (mode === "time") {
    const m = v.match(/^(\d{2}):(\d{2})$/);
    if (!m) return null;
    const d = new Date();
    d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return d;
  }

  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  return new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    m[4] ? Number(m[4]) : 9,
    m[5] ? Number(m[5]) : 0
  );
}

function formatDisplay(d: Date, mode: DateTimeFieldMode) {
  const datePart = `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${
    MONTH_NAMES[d.getMonth()]
  } ${d.getFullYear()}`;
  if (mode === "date") return datePart;
  if (mode === "time") return `${toTimeString(d)} WIB`;
  return `${datePart} • ${toTimeString(d)} WIB`;
}

function getDefaultDate(minimumDate?: Date) {
  const d = minimumDate ? new Date(minimumDate) : new Date();
  d.setHours(10, 0, 0, 0);
  return d;
}

export function DateTimeField({
  mode,
  value,
  onChange,
  placeholder = "Pilih tanggal",
  minimumDate,
  maximumDate,
}: DateTimeFieldProps) {
  const parsed = parse(value, mode);
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(
    parsed || getDefaultDate(minimumDate)
  );

  const iconName =
    mode === "time" ? "time-outline" : "calendar-outline";

  const openAndroid = () => {
    const initial = parsed || getDefaultDate(minimumDate);

    if (mode === "datetime") {
      DateTimePickerAndroid.open({
        value: initial,
        mode: "date",
        minimumDate,
        maximumDate,
        onChange: (event, selectedDate) => {
          if (event.type !== "set" || !selectedDate) return;
          DateTimePickerAndroid.open({
            value: selectedDate,
            mode: "time",
            is24Hour: true,
            onChange: (timeEvent, selectedTime) => {
              if (timeEvent.type !== "set" || !selectedTime) return;
              const merged = new Date(selectedDate);
              merged.setHours(
                selectedTime.getHours(),
                selectedTime.getMinutes(),
                0,
                0
              );
              onChange(serialize(merged, mode));
            },
          });
        },
      });
      return;
    }

    DateTimePickerAndroid.open({
      value: initial,
      mode,
      is24Hour: true,
      minimumDate,
      maximumDate,
      onChange: (event, selectedDate) => {
        if (event.type !== "set" || !selectedDate) return;
        onChange(serialize(selectedDate, mode));
      },
    });
  };

  const openPicker = () => {
    if (Platform.OS === "android") {
      openAndroid();
      return;
    }
    setDraft(parsed || getDefaultDate(minimumDate));
    setIosOpen(true);
  };

  const handleIosChange = (_e: DateTimePickerEvent, d?: Date) => {
    if (d) setDraft(d);
  };

  const confirmIos = () => {
    onChange(serialize(draft, mode));
    setIosOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.trigger}
        onPress={openPicker}
        activeOpacity={0.8}
      >
        <View style={styles.iconWrap}>
          <Ionicons name={iconName} size={18} color={COLORS.navy} />
        </View>
        <Text
          style={[styles.triggerText, !parsed && styles.placeholder]}
          numberOfLines={1}
        >
          {parsed ? formatDisplay(parsed, mode) : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={COLORS.textMuted} />
      </TouchableOpacity>

      {Platform.OS === "ios" && (
        <Modal
          visible={iosOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setIosOpen(false)}
        >
          <Pressable
            style={styles.backdrop}
            onPress={() => setIosOpen(false)}
          >
            <Pressable
              style={styles.sheet}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setIosOpen(false)}>
                  <Text style={styles.cancelText}>Batal</Text>
                </TouchableOpacity>
                <Text style={styles.sheetTitle}>
                  {mode === "time"
                    ? "Pilih Waktu"
                    : mode === "datetime"
                    ? "Pilih Tanggal & Waktu"
                    : "Pilih Tanggal"}
                </Text>
                <TouchableOpacity onPress={confirmIos}>
                  <Text style={styles.doneText}>Selesai</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.pickerWrap}>
                <DateTimePicker
                  value={draft}
                  mode={mode}
                  display={mode === "time" ? "spinner" : "inline"}
                  onChange={handleIosChange}
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  locale="id-ID"
                  is24Hour
                  minuteInterval={mode === "date" ? undefined : 15}
                  accentColor={COLORS.navy}
                  themeVariant="light"
                />
              </View>

              <View style={styles.previewRow}>
                <Text style={styles.previewText}>
                  {formatDisplay(draft, mode)}
                </Text>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.navySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  placeholder: {
    fontWeight: "400",
    color: COLORS.textMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 9, 11, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  doneText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.navy,
  },
  pickerWrap: {
    paddingHorizontal: 10,
    paddingTop: 6,
    alignItems: "center",
  },
  previewRow: {
    marginHorizontal: 18,
    marginTop: 4,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.navySoft,
    alignItems: "center",
  },
  previewText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.navy,
  },
});
