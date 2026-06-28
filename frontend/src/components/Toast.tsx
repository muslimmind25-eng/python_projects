// Lightweight toast manager — no global provider needed.
// Usage: import { toast } from "@/src/components/Toast"; toast.show("Saved");

import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, spacing } from "@/src/theme";

type ToastItem = {
  id: number;
  message: string;
  kind: "info" | "success" | "error";
};

const listeners = new Set<(items: ToastItem[]) => void>();
let _items: ToastItem[] = [];
let _id = 1;

function emit() {
  for (const l of listeners) l([..._items]);
}

export const toast = {
  show(message: string, kind: ToastItem["kind"] = "info") {
    const item = { id: _id++, message, kind };
    _items = [..._items, item];
    emit();
    setTimeout(() => {
      _items = _items.filter((i) => i.id !== item.id);
      emit();
    }, 3200);
  },
  success(m: string) {
    this.show(m, "success");
  },
  error(m: string) {
    this.show(m, "error");
  },
};

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>(_items);
  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  return (
    <View style={styles.host} testID="toast-host">
      {items.map((it) => (
        <ToastRow key={it.id} item={it} />
      ))}
    </View>
  );
}

function ToastRow({ item }: { item: ToastItem }) {
  const opacity = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [opacity]);
  const tone =
    item.kind === "success"
      ? { bg: "rgba(16,185,129,0.12)", border: colors.success, icon: "checkmark-circle" as const }
      : item.kind === "error"
      ? { bg: "rgba(239,68,68,0.14)", border: colors.error, icon: "alert-circle" as const }
      : { bg: colors.elevated, border: colors.border, icon: "information-circle" as const };

  return (
    <Animated.View style={[styles.toast, { opacity, borderColor: tone.border, backgroundColor: tone.bg }]}>
      <Ionicons name={tone.icon} size={16} color={tone.border} />
      <Text style={styles.toastText}>{item.message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: 80,
    right: spacing.lg,
    gap: spacing.sm,
    zIndex: 9999,
    maxWidth: 360,
    // @ts-expect-error RN Web supports pointerEvents in style
    pointerEvents: "box-none",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
});
