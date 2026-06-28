import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppShell } from "@/src/components/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/src/components/ui";
import { colors, radius, spacing } from "@/src/theme";
import { api, Project } from "@/src/api/studio";

type Stats = {
  videos_generated: number;
  voiceovers: number;
  thumbnails: number;
  hours_saved: number;
};

const QUICK_ACTIONS: {
  href: "/topics" | "/scripts" | "/voiceover" | "/thumbnails" | "/seo";
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
}[] = [
  {
    href: "/topics",
    title: "Discover Topics",
    desc: "Trending US AI ideas",
    icon: "sparkles",
    accent: colors.brand,
  },
  {
    href: "/scripts",
    title: "Write Script",
    desc: "Hook → CTA in seconds",
    icon: "document-text",
    accent: colors.info,
  },
  {
    href: "/voiceover",
    title: "Record Voice",
    desc: "Natural US voiceover",
    icon: "mic",
    accent: colors.success,
  },
  {
    href: "/thumbnails",
    title: "Design Thumb",
    desc: "High-CTR variants",
    icon: "image",
    accent: colors.warning,
  },
];

export default function Dashboard() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const [stats, setStats] = useState<Stats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.stats(), api.listProjects()])
      .then(([s, p]) => {
        setStats(s);
        setProjects(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Welcome back to AI Scale Studio"
      rightSlot={
        <Button
          label="New Project"
          icon="add"
          onPress={() => router.push("/topics")}
          testID="new-project-btn"
        />
      }
    >
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroLeft}>
          <View style={styles.heroBadge}>
            <View style={styles.heroDot} />
            <Text style={styles.heroBadgeText}>AI SCALE LABS · 2026</Text>
          </View>
          <Text style={styles.heroTitle}>
            Ship long-form YouTube content{"\n"}in minutes, not weeks.
          </Text>
          <Text style={styles.heroSubtitle}>
            Topic, script, voice, thumbnail, captions, and SEO — all in one studio,
            tuned for US audience CTR and retention.
          </Text>
          <View style={styles.heroCtaRow}>
            <Button
              label="Generate topics"
              icon="sparkles"
              onPress={() => router.push("/topics")}
              testID="hero-topics-btn"
            />
            <Button
              label="Open script studio"
              variant="secondary"
              iconRight="arrow-forward"
              onPress={() => router.push("/scripts")}
              testID="hero-scripts-btn"
            />
          </View>
        </View>

        <View style={styles.heroRight}>
          <View style={styles.heroPanel}>
            <Text style={styles.heroPanelKicker}>POWERED BY</Text>
            <View style={styles.heroPanelRow}>
              <Ionicons name="flash" size={14} color={colors.brand} />
              <Text style={styles.heroPanelTitle}>gpt-4o-mini · tts-1 · whisper-1 · gpt-image-1</Text>
            </View>
            <View style={styles.heroPanelDivider} />
            <Text style={styles.heroPanelKicker}>FREE STACK</Text>
            <Text style={styles.heroPanelBody}>
              All AI services run through the Emergent universal LLM key — no extra API keys to manage.
            </Text>
          </View>
        </View>
      </View>

      {/* KPI Strip */}
      <View style={[styles.kpiRow, !isWide && styles.kpiRowMobile]}>
        <KpiCard label="Videos generated" value={stats?.videos_generated ?? "—"} icon="videocam" />
        <KpiCard label="Voiceovers" value={stats?.voiceovers ?? "—"} icon="mic" />
        <KpiCard label="Thumbnails" value={stats?.thumbnails ?? "—"} icon="image" />
        <KpiCard
          label="Hours saved"
          value={stats?.hours_saved ?? "—"}
          icon="time"
          accent={colors.brand}
        />
      </View>

      {/* Quick actions */}
      <SectionHeader
        kicker="QUICK START"
        title="Jump into a tool"
        subtitle="Mix and match — every output flows into the next."
      />
      <View style={styles.actionGrid}>
        {QUICK_ACTIONS.map((a) => (
          <Pressable
            key={a.href}
            onPress={() => router.push(a.href)}
            testID={`quick-${a.href.slice(1)}`}
            style={({ hovered, pressed }: any) => [
              styles.actionCard,
              hovered && styles.actionCardHover,
              pressed && { transform: [{ scale: 0.99 }] },
            ]}
          >
            <View style={[styles.actionIcon, { backgroundColor: a.accent + "22" }]}>
              <Ionicons name={a.icon} size={18} color={a.accent} />
            </View>
            <Text style={styles.actionTitle}>{a.title}</Text>
            <Text style={styles.actionDesc}>{a.desc}</Text>
            <View style={styles.actionFooter}>
              <Text style={styles.actionLink}>Open</Text>
              <Ionicons name="arrow-forward" size={12} color={colors.brand} />
            </View>
          </Pressable>
        ))}
      </View>

      {/* Recent projects */}
      <View style={{ marginTop: spacing.xxxl }}>
        <SectionHeader
          kicker="LIBRARY"
          title="Recent projects"
          subtitle="Your latest scripts, voices, and thumbnails."
          right={
            <Button
              label="View all"
              variant="ghost"
              iconRight="arrow-forward"
              onPress={() => router.push("/projects")}
              testID="see-all-projects-btn"
            />
          }
        />
        {loading ? (
          <Card>
            <Text style={styles.muted}>Loading projects…</Text>
          </Card>
        ) : projects.length === 0 ? (
          <Card>
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="folder-open" size={20} color={colors.brand} />
              </View>
              <Text style={styles.emptyTitle}>No projects yet</Text>
              <Text style={styles.emptyBody}>
                Generate a topic, write a script, and save it as your first project.
              </Text>
              <Button
                label="Get started"
                icon="sparkles"
                onPress={() => router.push("/topics")}
                testID="empty-get-started-btn"
              />
            </View>
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {projects.slice(0, 5).map((p) => (
              <ProjectRow key={p.id} project={p} onOpen={() => router.push(`/projects?focus=${p.id}` as any)} />
            ))}
          </View>
        )}
      </View>
    </AppShell>
  );
}

function KpiCard({
  label,
  value,
  icon,
  accent = colors.text,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: string;
}) {
  return (
    <View style={styles.kpiCard} testID={`kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <View style={styles.kpiHead}>
        <Ionicons name={icon} size={14} color={colors.textMuted} />
        <Text style={styles.kpiLabel}>{label}</Text>
      </View>
      <Text style={[styles.kpiValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

function ProjectRow({ project, onOpen }: { project: Project; onOpen: () => void }) {
  return (
    <Pressable
      onPress={onOpen}
      testID={`project-row-${project.id}`}
      style={({ hovered }: any) => [styles.projectRow, hovered && { borderColor: colors.borderHover }]}
    >
      <View style={styles.projectThumb}>
        {project.thumbnail_base64 ? (
          // @ts-ignore web-only img tag
          <img
            src={`data:image/png;base64,${project.thumbnail_base64}`}
            style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 } as any}
          />
        ) : (
          <Ionicons name="film-outline" size={18} color={colors.textMuted} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.projectTitle} numberOfLines={1}>
          {project.title}
        </Text>
        <Text style={styles.projectMeta} numberOfLines={1}>
          {(project.topic || "Untitled topic") + " · " + new Date(project.updated_at).toLocaleDateString()}
        </Text>
      </View>
      <Badge label={project.status} tone={project.status === "complete" ? "success" : "neutral"} />
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    gap: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.xxl,
    marginBottom: spacing.xl,
    flexWrap: "wrap",
  },
  heroLeft: { flex: 2, minWidth: 280 },
  heroRight: { flex: 1, minWidth: 240 },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSubtle,
    marginBottom: spacing.md,
  },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brand },
  heroBadgeText: { fontSize: 11, fontWeight: "800", color: colors.brand, letterSpacing: 1 },
  heroTitle: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.6,
    marginBottom: spacing.md,
  },
  heroSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.xl,
    maxWidth: 560,
  },
  heroCtaRow: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  heroPanel: {
    backgroundColor: colors.elevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  heroPanelKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.textMuted,
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  heroPanelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroPanelTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
    fontFamily: undefined,
  },
  heroPanelDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  heroPanelBody: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  kpiRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.xl },
  kpiRowMobile: { flexWrap: "wrap" },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  kpiHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.sm },
  kpiLabel: { fontSize: 11, color: colors.textMuted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6 },
  kpiValue: { fontSize: 26, fontWeight: "800", color: colors.text },

  actionGrid: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  actionCard: {
    flexGrow: 1,
    flexBasis: 220,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  actionCardHover: { borderColor: colors.borderHover, backgroundColor: colors.elevated },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  actionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  actionDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actionFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.lg,
  },
  actionLink: { fontSize: 12, fontWeight: "700", color: colors.brand },

  projectRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  projectThumb: {
    width: 56,
    height: 32,
    borderRadius: 6,
    backgroundColor: colors.elevated,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  projectTitle: { fontSize: 13, fontWeight: "600", color: colors.text },
  projectMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  empty: { alignItems: "flex-start", gap: spacing.md, padding: spacing.md },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brandSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  emptyBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 18, maxWidth: 420 },

  muted: { color: colors.textMuted, fontSize: 13 },
});
