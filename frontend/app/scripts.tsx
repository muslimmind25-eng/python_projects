import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, SectionHeader, TextField, Badge } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api } from "@/src/api/studio";
import { studioStore, useStudioState } from "@/src/store";

export default function ScriptsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const state = useStudioState();

  const [topic, setTopic] = useState(state.topic);
  const [lengthMin, setLengthMin] = useState(8);
  const [tone, setTone] = useState("friendly, energetic American English");
  const [audience, setAudience] = useState("US viewers interested in AI tools and productivity");
  const [loading, setLoading] = useState(false);

  // sync incoming topic on mount-ish
  React.useEffect(() => {
    if (state.topic && state.topic !== topic) setTopic(state.topic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.topic]);

  const generate = async () => {
    if (!topic.trim()) {
      toast.error("Add a topic first");
      return;
    }
    setLoading(true);
    studioStore.set({ topic });
    try {
      const res = await api.generateScript({
        topic,
        target_length_min: lengthMin,
        tone,
        audience,
      });
      studioStore.set({
        script: res.script,
        scriptSections: res.sections,
        scriptMinutes: res.estimated_minutes,
      });
      toast.success(`${res.word_count} words · ~${res.estimated_minutes} min`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate script");
    } finally {
      setLoading(false);
    }
  };

  const copyScript = async () => {
    if (!state.script) return;
    await Clipboard.setStringAsync(state.script);
    toast.success("Script copied to clipboard");
  };

  return (
    <AppShell title="Script Studio" subtitle="Long-form American English scripts, optimized for retention">
      <View style={[styles.split, !isWide && { flexDirection: "column" }]}>
        {/* Params */}
        <Card style={{ flex: 1, minWidth: 280 }}>
          <SectionHeader kicker="STEP 1" title="Script parameters" />
          <View style={{ gap: spacing.md }}>
            <TextField
              label="Topic / video title"
              testID="script-topic-input"
              multiline
              inputProps={{
                value: topic,
                onChangeText: setTopic,
                placeholder: "e.g. Top 10 free AI tools for students in 2026",
              }}
            />
            <TextField
              label="Tone"
              testID="script-tone-input"
              inputProps={{ value: tone, onChangeText: setTone }}
            />
            <TextField
              label="Audience"
              testID="script-audience-input"
              inputProps={{ value: audience, onChangeText: setAudience }}
            />
            <View>
              <Text style={styles.fieldLabel}>Target length (minutes)</Text>
              <View style={styles.chipsRow}>
                {[4, 6, 8, 10, 12, 15].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setLengthMin(n)}
                    style={[styles.chip, lengthMin === n && styles.chipActive]}
                    testID={`length-${n}`}
                  >
                    <Text style={[styles.chipText, lengthMin === n && styles.chipTextActive]}>{n}m</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Button
              testID="generate-script-btn"
              label={loading ? "Writing…" : "Generate script"}
              icon="document-text"
              loading={loading}
              onPress={generate}
              size="lg"
              fullWidth
            />
            <Text style={styles.helper}>
              Script will include Hook · Intro · Main · CTA · Outro sections, written in plain American English.
            </Text>
          </View>
        </Card>

        {/* Output */}
        <View style={{ flex: 1.6, minWidth: 280, gap: spacing.md }}>
          <SectionHeader
            kicker="STEP 2"
            title="Your script"
            subtitle={
              state.script
                ? `~${state.scriptMinutes ?? "?"} min read at conversational pace`
                : "Generate one to see it here."
            }
            right={
              state.script ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    label="Copy"
                    icon="copy-outline"
                    size="sm"
                    variant="secondary"
                    onPress={copyScript}
                    testID="copy-script-btn"
                  />
                  <Button
                    label="To Voiceover"
                    iconRight="arrow-forward"
                    size="sm"
                    onPress={() => router.push("/voiceover")}
                    testID="goto-voiceover-btn"
                  />
                </View>
              ) : null
            }
          />

          {loading && (
            <Card>
              <View style={styles.streamingRow}>
                <View style={styles.cursor} />
                <Text style={styles.streamingText}>Streaming script tokens…</Text>
              </View>
            </Card>
          )}

          {!loading && !state.script && (
            <Card>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="create-outline" size={20} color={colors.brand} />
                </View>
                <Text style={styles.emptyTitle}>Pick a topic and hit Generate</Text>
                <Text style={styles.emptyBody}>
                  We&apos;ll write a structured long-form script in seconds, with a strong hook and a clear CTA to AI Scale Labs.
                </Text>
              </View>
            </Card>
          )}

          {!loading && state.script && (
            <Card>
              {Object.entries(state.scriptSections).map(([k, v]) => (
                v && v.trim().length > 0 ? (
                  <View key={k} style={{ marginBottom: spacing.lg }}>
                    <View style={styles.sectionTagRow}>
                      <Badge label={k} tone="brand" />
                    </View>
                    <Text style={styles.scriptText}>{v}</Text>
                  </View>
                ) : null
              ))}
              {/* Fallback if no sections found */}
              {Object.values(state.scriptSections).every((v) => !v || !v.trim()) && (
                <Text style={styles.scriptText}>{state.script}</Text>
              )}
            </Card>
          )}
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.textSecondary, marginBottom: 6 },
  chipsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 12, fontWeight: "700", color: colors.textSecondary },
  chipTextActive: { color: "#fff" },
  helper: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },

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

  sectionTagRow: { flexDirection: "row", marginBottom: spacing.sm },
  scriptText: { fontSize: 14, color: colors.text, lineHeight: 22 },

  streamingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cursor: {
    width: 8,
    height: 16,
    backgroundColor: colors.brand,
    opacity: 0.9,
  },
  streamingText: { fontSize: 13, color: colors.textSecondary },
});
