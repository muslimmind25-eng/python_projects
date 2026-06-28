import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, SectionHeader, TextField } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api } from "@/src/api/studio";
import { studioStore, useStudioState } from "@/src/store";

export default function SeoScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const state = useStudioState();

  const [topic, setTopic] = useState(state.topic || "");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (state.topic && !topic) setTopic(state.topic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.topic]);

  const generate = async () => {
    if (!topic.trim()) {
      toast.error("Add a topic first");
      return;
    }
    setLoading(true);
    try {
      const res = await api.generateSeo({
        topic,
        script_excerpt: state.script?.slice(0, 1500),
      });
      studioStore.set({ seo: res });
      toast.success("SEO pack ready");
    } catch (e: any) {
      toast.error(e?.message || "SEO generation failed");
    } finally {
      setLoading(false);
    }
  };

  const copy = async (label: string, value: string) => {
    await Clipboard.setStringAsync(value);
    toast.success(`${label} copied`);
  };

  const saveProject = async () => {
    if (!state.seo) {
      toast.error("Generate SEO first");
      return;
    }
    setSaving(true);
    try {
      const proj = await api.createProject({
        title: state.seo.title || topic || "Untitled project",
        topic,
        script: state.script || null,
        seo: state.seo,
        voiceover_job_id: state.voiceJobId || null,
        captions_srt: state.captionsSrt || null,
        thumbnail_job_id: state.thumbnailJobId || null,
        thumbnail_base64: state.thumbnailBase64 || null,
        status: "complete",
      });
      toast.success("Saved to Projects");
      router.push(`/projects?focus=${proj.id}` as any);
    } catch (e: any) {
      toast.error(e?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const seo = state.seo;

  return (
    <AppShell title="SEO Pack" subtitle="Title, description, tags, keywords, hashtags — copy & ship">
      <View style={[styles.split, !isWide && { flexDirection: "column" }]}>
        {/* Left input */}
        <Card style={{ flex: 1, minWidth: 280 }}>
          <SectionHeader kicker="STEP 1" title="Generate SEO" />
          <View style={{ gap: spacing.md }}>
            <TextField
              label="Topic / planned title"
              testID="seo-topic-input"
              multiline
              inputProps={{
                value: topic,
                onChangeText: setTopic,
                placeholder: "e.g. Top 10 free AI tools for students in 2026",
              }}
            />
            <Text style={styles.helper}>
              {state.script
                ? "We&apos;ll include a 1500-char script excerpt for better relevance."
                : "Generate a script first for richer SEO output (optional)."}
            </Text>
            <Button
              testID="generate-seo-btn"
              label={loading ? "Generating…" : "Generate SEO pack"}
              icon="search"
              loading={loading}
              onPress={generate}
              size="lg"
              fullWidth
            />
            <View style={styles.divider} />
            <Button
              testID="save-project-btn"
              label={saving ? "Saving…" : "Save as project"}
              icon="bookmark-outline"
              variant="secondary"
              loading={saving}
              disabled={!seo}
              onPress={saveProject}
              fullWidth
            />
            <Text style={styles.helper}>
              Saving bundles your topic, script, voiceover, captions, thumbnail, and SEO into one record.
            </Text>
          </View>
        </Card>

        {/* Right SEO panel */}
        <View style={{ flex: 1.4, minWidth: 280, gap: spacing.md }}>
          <SectionHeader
            kicker="STEP 2"
            title="Copy and paste into YouTube"
            subtitle={seo ? "Each field has a one-click copy button." : "Generate to see metadata."}
          />
          {!loading && !seo && (
            <Card>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="search-outline" size={20} color={colors.brand} />
                </View>
                <Text style={styles.emptyTitle}>SEO pack not generated yet</Text>
                <Text style={styles.emptyBody}>
                  Enter a topic and click Generate to get a fully-formed YouTube SEO bundle.
                </Text>
              </View>
            </Card>
          )}

          {loading && (
            <Card>
              <Text style={styles.helper}>Generating title, description, tags, keywords, and hashtags…</Text>
            </Card>
          )}

          {seo && (
            <>
              <SeoField
                label="Title"
                testID="seo-title"
                value={seo.title}
                copy={() => copy("Title", seo.title)}
                meta={`${seo.title.length}/100 chars`}
              />
              <SeoField
                label="Description"
                testID="seo-desc"
                value={seo.description}
                copy={() => copy("Description", seo.description)}
                meta={`${seo.description.length}/5000 chars`}
                multiline
              />
              <Card>
                <View style={styles.headerRow}>
                  <Text style={styles.fieldHead}>Tags ({seo.tags.length})</Text>
                  <Button
                    label="Copy"
                    icon="copy-outline"
                    size="sm"
                    variant="secondary"
                    onPress={() => copy("Tags", seo.tags.join(", "))}
                    testID="copy-tags-btn"
                  />
                </View>
                <View style={styles.tagsWrap}>
                  {seo.tags.map((t) => (
                    <View key={t} style={styles.tag}>
                      <Text style={styles.tagText}>{t}</Text>
                    </View>
                  ))}
                </View>
              </Card>
              <Card>
                <View style={styles.headerRow}>
                  <Text style={styles.fieldHead}>Keywords ({seo.keywords.length})</Text>
                  <Button
                    label="Copy"
                    icon="copy-outline"
                    size="sm"
                    variant="secondary"
                    onPress={() => copy("Keywords", seo.keywords.join("\n"))}
                    testID="copy-keywords-btn"
                  />
                </View>
                <View style={styles.tagsWrap}>
                  {seo.keywords.map((k) => (
                    <View key={k} style={[styles.tag, { backgroundColor: colors.elevated }]}>
                      <Text style={styles.tagText}>{k}</Text>
                    </View>
                  ))}
                </View>
              </Card>
              <Card>
                <View style={styles.headerRow}>
                  <Text style={styles.fieldHead}>Hashtags ({seo.hashtags.length})</Text>
                  <Button
                    label="Copy"
                    icon="copy-outline"
                    size="sm"
                    variant="secondary"
                    onPress={() =>
                      copy("Hashtags", seo.hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" "))
                    }
                    testID="copy-hashtags-btn"
                  />
                </View>
                <View style={styles.tagsWrap}>
                  {seo.hashtags.map((h) => (
                    <View key={h} style={[styles.tag, { borderColor: colors.brand }]}>
                      <Text style={[styles.tagText, { color: colors.brand }]}>
                        #{h.replace(/^#/, "")}
                      </Text>
                    </View>
                  ))}
                </View>
              </Card>
            </>
          )}
        </View>
      </View>
    </AppShell>
  );
}

function SeoField({
  label,
  value,
  copy,
  meta,
  multiline,
  testID,
}: {
  label: string;
  value: string;
  copy: () => void;
  meta?: string;
  multiline?: boolean;
  testID?: string;
}) {
  return (
    <Card>
      <View style={styles.headerRow}>
        <Text style={styles.fieldHead}>{label}</Text>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          <Button
            label="Copy"
            icon="copy-outline"
            size="sm"
            variant="secondary"
            onPress={copy}
            testID={testID ? `${testID}-copy` : undefined}
          />
        </View>
      </View>
      <View
        style={[
          styles.readonly,
          multiline && { minHeight: 120 },
        ]}
        testID={testID}
      >
        <Text style={styles.readonlyText} selectable>
          {value}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
  helper: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },

  empty: { alignItems: "flex-start", gap: spacing.sm },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brandSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  emptyBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19, maxWidth: 440 },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  fieldHead: { fontSize: 13, fontWeight: "700", color: colors.text },
  meta: { fontSize: 11, color: colors.textMuted },

  readonly: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  readonlyText: { fontSize: 13, color: colors.text, lineHeight: 20 },

  tagsWrap: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  tagText: { fontSize: 11, fontWeight: "600", color: colors.textSecondary },
});
