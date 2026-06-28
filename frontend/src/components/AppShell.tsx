import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
  Modal,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, spacing, SIDEBAR_WIDTH, TOPBAR_HEIGHT } from "@/src/theme";

type NavItem = {
  href:
    | "/"
    | "/topics"
    | "/scripts"
    | "/voiceover"
    | "/thumbnails"
    | "/seo"
    | "/projects";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  group?: "main" | "library";
};

const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "grid-outline", group: "main" },
  { href: "/topics", label: "Topic Generator", icon: "sparkles-outline", group: "main" },
  { href: "/scripts", label: "Script Studio", icon: "document-text-outline", group: "main" },
  { href: "/voiceover", label: "Voiceover Lab", icon: "mic-outline", group: "main" },
  { href: "/thumbnails", label: "Thumbnails", icon: "image-outline", group: "main" },
  { href: "/seo", label: "SEO Pack", icon: "search-outline", group: "main" },
  { href: "/projects", label: "Projects", icon: "folder-outline", group: "library" },
];

export function AppShell({
  title,
  subtitle,
  children,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <View style={styles.shell}>
      {/* Sidebar (desktop) */}
      {isDesktop && (
        <View style={styles.sidebar} testID="sidebar">
          <Sidebar
            current={pathname}
            onNavigate={(href) => router.push(href as any)}
          />
        </View>
      )}

      {/* Mobile drawer */}
      {!isDesktop && (
        <Modal
          visible={drawerOpen}
          animationType="slide"
          transparent
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={styles.drawerBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setDrawerOpen(false)} />
            <View style={styles.drawer}>
              <Sidebar
                current={pathname}
                onNavigate={(href) => {
                  setDrawerOpen(false);
                  router.push(href as any);
                }}
                onClose={() => setDrawerOpen(false)}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Main column */}
      <View style={styles.main}>
        {/* Topbar */}
        <View style={[styles.topbar, { paddingTop: insets.top }]}>
          <View style={styles.topbarRow}>
            {!isDesktop && (
              <Pressable
                testID="open-drawer-btn"
                onPress={() => setDrawerOpen(true)}
                style={styles.iconBtn}
                hitSlop={10}
              >
                <Ionicons name="menu" size={22} color={colors.text} />
              </Pressable>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.pageTitle} numberOfLines={1} testID="page-title">
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.pageSubtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {rightSlot}
          </View>
        </View>

        {/* Content */}
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          testID="page-scroll"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

function Sidebar({
  current,
  onNavigate,
  onClose,
}: {
  current: string | null;
  onNavigate: (href: string) => void;
  onClose?: () => void;
}) {
  const mainItems = NAV.filter((n) => n.group === "main");
  const libItems = NAV.filter((n) => n.group === "library");

  return (
    <View style={styles.sidebarInner}>
      <View style={styles.brandRow}>
        <View style={styles.brandDot}>
          <Ionicons name="flash" size={16} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandName}>AI Scale Studio</Text>
          <Text style={styles.brandLabel}>by AI Scale Labs</Text>
        </View>
        {onClose ? (
          <Pressable onPress={onClose} hitSlop={10} testID="close-drawer-btn">
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.navGroup}>STUDIO</Text>
      {mainItems.map((item) => (
        <NavRow
          key={item.href}
          item={item}
          active={isActive(current, item.href)}
          onPress={() => onNavigate(item.href)}
        />
      ))}

      <Text style={[styles.navGroup, { marginTop: spacing.xl }]}>LIBRARY</Text>
      {libItems.map((item) => (
        <NavRow
          key={item.href}
          item={item}
          active={isActive(current, item.href)}
          onPress={() => onNavigate(item.href)}
        />
      ))}

      <View style={{ flex: 1 }} />

      <View style={styles.footerCard}>
        <Text style={styles.footerTitle}>Powered by</Text>
        <Text style={styles.footerSub}>Emergent LLM Key</Text>
        <View style={styles.footerPill}>
          <View style={styles.pulseDot} />
          <Text style={styles.footerPillText}>Live</Text>
        </View>
      </View>
    </View>
  );
}

function isActive(current: string | null, href: string) {
  if (!current) return false;
  if (href === "/") return current === "/" || current === "/index";
  return current === href || current.startsWith(href + "/");
}

function NavRow({
  item,
  active,
  onPress,
}: {
  item: NavItem;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={`nav-${item.href.replace("/", "") || "dashboard"}`}
      onPress={onPress}
      style={({ hovered }: any) => [
        styles.navRow,
        active && styles.navRowActive,
        hovered && !active && styles.navRowHover,
      ]}
    >
      <Ionicons
        name={item.icon}
        size={18}
        color={active ? colors.brand : colors.textSecondary}
      />
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.bg,
    ...(Platform.OS === "web"
      ? ({ minHeight: "100vh" as any } as any)
      : null),
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: colors.bg,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  sidebarInner: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  drawer: {
    width: SIDEBAR_WIDTH,
    backgroundColor: colors.bg,
    height: "100%",
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.lg,
  },
  brandDot: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  brandLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: colors.textMuted,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 1,
  },
  navGroup: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: colors.textMuted,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    marginBottom: 2,
  },
  navRowHover: {
    backgroundColor: colors.elevated,
  },
  navRowActive: {
    backgroundColor: colors.brandSubtle,
  },
  navLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  navLabelActive: {
    color: colors.text,
    fontWeight: "600",
  },
  footerCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  footerSub: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
    marginTop: 2,
  },
  footerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: "rgba(16,185,129,0.12)",
    marginTop: spacing.sm,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  footerPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.success,
  },

  main: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topbar: {
    height: TOPBAR_HEIGHT,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    justifyContent: "center",
  },
  topbarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textMuted,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl * 2,
    maxWidth: 1280,
    width: "100%",
    alignSelf: "center",
  },
});
