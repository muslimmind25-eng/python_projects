import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, spacing } from "@/src/theme";

// ----- Button -----
type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  testID?: string;
  style?: ViewStyle;
  fullWidth?: boolean;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  icon,
  iconRight,
  testID,
  style,
  fullWidth,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const sizeStyle = SIZE_MAP[size];
  return (
    <Pressable
      testID={testID}
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed, hovered }: any) => [
        styles.btn,
        VARIANT_MAP[variant],
        sizeStyle.container,
        fullWidth && { alignSelf: "stretch" },
        isDisabled && styles.btnDisabled,
        pressed && !isDisabled && styles.btnPressed,
        hovered && !isDisabled && styles.btnHover,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : colors.text} size="small" />
      ) : (
        <>
          {icon && (
            <Ionicons name={icon} size={sizeStyle.iconSize} color={variantTextColor(variant)} />
          )}
          <Text style={[styles.btnLabel, sizeStyle.label, { color: variantTextColor(variant) }]}>
            {label}
          </Text>
          {iconRight && (
            <Ionicons name={iconRight} size={sizeStyle.iconSize} color={variantTextColor(variant)} />
          )}
        </>
      )}
    </Pressable>
  );
}

function variantTextColor(v: ButtonProps["variant"]) {
  if (v === "primary" || v === "danger") return "#fff";
  return colors.text;
}

const VARIANT_MAP: Record<NonNullable<ButtonProps["variant"]>, ViewStyle> = {
  primary: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  secondary: {
    backgroundColor: colors.elevated,
    borderColor: colors.border,
    borderWidth: 1,
  },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  danger: {
    backgroundColor: colors.error,
    borderColor: colors.error,
  },
};

const SIZE_MAP: Record<
  NonNullable<ButtonProps["size"]>,
  { container: ViewStyle; label: any; iconSize: number }
> = {
  sm: {
    container: { paddingHorizontal: spacing.md, height: 32 },
    label: { fontSize: 12 },
    iconSize: 14,
  },
  md: {
    container: { paddingHorizontal: spacing.lg, height: 40 },
    label: { fontSize: 13 },
    iconSize: 16,
  },
  lg: {
    container: { paddingHorizontal: spacing.xl, height: 48 },
    label: { fontSize: 14 },
    iconSize: 18,
  },
};

// ----- TextField -----
export function TextField({
  label,
  hint,
  testID,
  inputProps,
  multiline,
}: {
  label?: string;
  hint?: string;
  testID?: string;
  inputProps: TextInputProps;
  multiline?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        testID={testID}
        placeholderTextColor={colors.textMuted}
        {...inputProps}
        multiline={multiline}
        style={[
          styles.input,
          multiline && { minHeight: 120, textAlignVertical: "top", paddingTop: 12 },
          inputProps.style as any,
        ]}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

// ----- Card -----
export function Card({
  children,
  style,
  testID,
  padded = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
  padded?: boolean;
}) {
  return (
    <View
      testID={testID}
      style={[styles.card, padded && { padding: spacing.xl }, style]}
    >
      {children}
    </View>
  );
}

// ----- Badge / Pill -----
export function Badge({
  label,
  tone = "neutral",
  testID,
}: {
  label: string;
  tone?: "neutral" | "brand" | "success" | "warning" | "error" | "info";
  testID?: string;
}) {
  const toneColors: Record<string, { bg: string; fg: string }> = {
    neutral: { bg: colors.elevated, fg: colors.textSecondary },
    brand: { bg: colors.brandSubtle, fg: colors.brand },
    success: { bg: "rgba(16,185,129,0.12)", fg: colors.success },
    warning: { bg: "rgba(245,158,11,0.12)", fg: colors.warning },
    error: { bg: "rgba(239,68,68,0.12)", fg: colors.error },
    info: { bg: "rgba(59,130,246,0.12)", fg: colors.info },
  };
  const t = toneColors[tone];
  return (
    <View testID={testID} style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

// ----- Section header -----
export function SectionHeader({
  kicker,
  title,
  subtitle,
  right,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        {kicker ? <Text style={styles.sectionKicker}>{kicker}</Text> : null}
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "transparent",
  },
  btnDisabled: { opacity: 0.5 },
  btnPressed: { opacity: 0.85 },
  btnHover: { opacity: 0.92 },
  btnLabel: { fontWeight: "600" as const },

  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    letterSpacing: 0.2,
  },
  fieldHint: {
    fontSize: 11,
    color: colors.textMuted,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 40,
    color: colors.text,
    fontSize: 14,
    // @ts-expect-error web only
    outlineStyle: "none",
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },

  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase" as const,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionKicker: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.brand,
    letterSpacing: 1.6,
    textTransform: "uppercase" as const,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
