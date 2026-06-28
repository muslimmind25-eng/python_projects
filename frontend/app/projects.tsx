import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image,
  Platform,
  Modal,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, Badge } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api, Project } from "@/src/api/studio";

export default function ProjectsScreen() {
  const params = useLocalSearchParams<{ focus?: string }>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState<Project | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.listProjects();
      setProjects(list);
      if (params.focus) {
        const p = list.find((x) => x.id === params.focus);
        if (p) setFocus(p);
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, [params.focus]);

  useEffect(() => {
    load();
  }, [load]);

  const onDelete = async (p: Project) => {
    if (Platform.OS === "web") {
      const ok = window.confirm(`Delete "${p.title}"? This can't be undone.`);
      if (!ok) return;
    }
    try {
      await api.deleteProject(p.id);
      toast.success("Project deleted");
      setProjects((prev) => prev.filter((x) => x.id !== p.id));
      if (focus?.id === p.id) setFocus(null);
    } catch (e: any) {
      toast.error(e?.message || "Delete failed");
    }
  };

  return (
    <AppShell
      title="Projects"
      subtitle="Your saved scripts, voiceovers, captions, thumbnails, and SEO"
      rightSlot={
        <Button
          label="Refresh"
          variant="secondary"
          icon="refresh"
          size="sm"
          onPress={load}
          testID="refresh-projects-btn"
        />
      }
    >
      {loading ? (
        <Card>
          <Text style={styles.muted}>Loading…</Text>
        </Card>
      ) : projects.length === 0 ? (
        <Card>
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="folder-outline" size={22} color={colors.brand} />
            </View>
            <Text style={styles.emptyTitle}>No saved projects yet</Text>
            <Text style={styles.emptyBody}>
              Once you generate a script and SEO pack, hit &quot;Save as project&quot; on the SEO page and it&apos;ll land here.
            </Text>
          </View>
        </Card>
      ) : (
        <View style={styles.grid}>
          {projects.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => setFocus(p)}
              testID={`project-card-${p.id}`}
              style={({ hovered }: any) => [
                styles.projCard,
                hovered && { borderColor: colors.borderHover },
              ]}
            >
              <View style={styles.projThumb}>
                {p.thumbnail_base64 ? (
                  <Image
                    source={{ uri: `data:image/png;base64,${p.thumbnail_base64}` }}
                    style={{ width: "100%", height: "100%" }}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="film-outline" size={28} color={colors.textMuted} />
                )}
              </View>
              <View style={styles.projBody}>
                <Text style={styles.projTitle} numberOfLines={2}>
                  {p.title}
                </Text>
                <Text style={styles.projMeta}>
                  {new Date(p.updated_at).toLocaleString()}
                </Text>
                <View style={styles.badgeRow}>
                  <Badge label={p.status} tone={p.status === "complete" ? "success" : "neutral"} />
                  {p.script ? <Badge label="Script" tone="info" /> : null}
                  {p.voiceover_job_id ? <Badge label="Voice" tone="brand" /> : null}
                  {p.thumbnail_job_id ? <Badge label="Thumb" tone="warning" /> : null}
                  {p.captions_srt ? <Badge label="SRT" tone="neutral" /> : null}
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Detail modal */}
      <Modal visible={!!focus} transparent animationType="fade" onRequestClose={() => setFocus(null)}>
        {focus && (
          <ProjectModal project={focus} onClose={() => setFocus(null)} onDelete={() => onDelete(focus)} />
        )}
      </Modal>
    </AppShell>
  );
}

function ProjectModal({
  project,
  onClose,
  onDelete,
}: {
  project: Project;
  onClose: () => void;
  onDelete: () => void;
}) {
  const copy = async (label: string, value: string) => {
    await Clipboard.setStringAsync(value);
    toast.success(`${label} copied`);
  };
  const downloadAudio = () => {
    if (Platform.OS !== "web" || !project.voiceover_job_id) return;
    const url = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/voiceover/${project.voiceover_job_id}/audio`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.title}.mp3`;
    a.click();
  };
  const downloadSrt = () => {
    if (!project.captions_srt || Platform.OS !== "web") return;
    const blob = new Blob([project.captions_srt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.title}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const downloadThumb = () => {
    if (!project.thumbnail_base64 || Platform.OS !== "web") return;
    const a = document.createElement("a");
    a.href = `data:image/png;base64,${project.thumbnail_base64}`;
    a.download = `${project.title}.png`;
    a.click();
  };

  return (
    <View style={styles.modalBackdrop}>
      <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={styles.modal}>
        <View style={styles.modalHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.modalKicker}>PROJECT</Text>
            <Text style={styles.modalTitle} numberOfLines={2}>
              {project.title}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} testID="close-project-modal" style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView style={styles.modalBody} contentContainerStyle={{ gap: spacing.md, padding: spacing.lg }}>
          {project.thumbnail_base64 && (
            <View style={styles.modalThumb}>
              <Image
                source={{ uri: `data:image/png;base64,${project.thumbnail_base64}` }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            </View>
          )}

          <View style={styles.actionRow}>
            <Button
              label="Download .mp3"
              icon="musical-notes-outline"
              variant="secondary"
              size="sm"
              disabled={!project.voiceover_job_id}
              onPress={downloadAudio}
              testID="dl-mp3-btn"
            />
            <Button
              label="Download .srt"
              icon="document-text-outline"
              variant="secondary"
              size="sm"
              disabled={!project.captions_srt}
              onPress={downloadSrt}
              testID="dl-srt-btn"
            />
            <Button
              label="Download .png"
              icon="image-outline"
              variant="secondary"
              size="sm"
              disabled={!project.thumbnail_base64}
              onPress={downloadThumb}
              testID="dl-png-btn"
            />
            <Button
              label="Delete"
              icon="trash-outline"
              variant="danger"
              size="sm"
              onPress={onDelete}
              testID="del-project-btn"
            />
          </View>

          {project.script ? (
            <Card>
              <View style={styles.headerRow}>
                <Text style={styles.fieldHead}>Script</Text>
                <Button
                  label="Copy"
                  variant="secondary"
                  size="sm"
                  icon="copy-outline"
                  onPress={() => copy("Script", project.script || "")}
                  testID="copy-script-modal-btn"
                />
              </View>
              <Text style={styles.bodyText}>{project.script}</Text>
            </Card>
          ) : null}

          {project.seo ? (
            <Card>
              <Text style={styles.fieldHead}>SEO pack</Text>
              <Text style={styles.kvLabel}>Title</Text>
              <Text style={styles.kvValue}>{project.seo.title}</Text>
              <Text style={styles.kvLabel}>Description</Text>
              <Text style={styles.kvValue}>{project.seo.description}</Text>
              <Text style={styles.kvLabel}>Tags</Text>
              <Text style={styles.kvValue}>{(project.seo.tags || []).join(", ")}</Text>
              <Text style={styles.kvLabel}>Hashtags</Text>
              <Text style={styles.kvValue}>
                {(project.seo.hashtags || []).map((h: string) => `#${h.replace(/^#/, "")}`).join(" ")}
              </Text>
            </Card>
          ) : null}

          {project.captions_srt ? (
            <Card>
              <View style={styles.headerRow}>
                <Text style={styles.fieldHead}>Captions (.srt preview)</Text>
              </View>
              <Text style={styles.srtText} numberOfLines={12}>
                {project.captions_srt}
              </Text>
            </Card>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  projCard: {
    flexBasis: 280,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  projThumb: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: colors.elevated,
    alignItems: "center",
    justifyContent: "center",
  },
  projBody: { padding: spacing.md, gap: 6 },
  projTitle: { fontSize: 14, fontWeight: "700", color: colors.text, lineHeight: 20 },
  projMeta: { fontSize: 11, color: colors.textMuted },
  badgeRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 6 },

  empty: { alignItems: "flex-start", gap: spacing.md },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.brandSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  emptyBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19, maxWidth: 480 },

  muted: { color: colors.textMuted, fontSize: 13 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modal: {
    width: "100%",
    maxWidth: 760,
    maxHeight: "90%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  modalHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.brand,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text, lineHeight: 24 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: { maxHeight: "100%" },
  modalThumb: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.elevated,
  },

  actionRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  fieldHead: { fontSize: 13, fontWeight: "700", color: colors.text },
  bodyText: { fontSize: 13, color: colors.text, lineHeight: 21 },
  kvLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: spacing.md,
  },
  kvValue: { fontSize: 13, color: colors.text, lineHeight: 20, marginTop: 4 },
  srtText: {
    fontFamily: Platform.OS === "web" ? ("ui-monospace, monospace" as any) : undefined,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
});
