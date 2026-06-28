import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  Image,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, SectionHeader, TextField } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api } from "@/src/api/studio";
import { studioStore, useStudioState } from "@/src/store";

export default function ThumbnailsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const state = useStudioState();

  const [prompt, setPrompt] = useState(
    state.topic || "AI tools 2026, dramatic red and electric blue, bold shocked expression placeholder"
  );
  const [count, setCount] = useState(3);
  const [variants, setVariants] = useState<string[]>(state.thumbnailVariants || []);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (state.topic && !state.thumbnailVariants?.length) {
      setPrompt(state.topic);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.topic]);

  const generate = async () => {
    if (!prompt.trim()) {
      toast.error("Add a prompt first");
      return;
    }
    setLoading(true);
    setVariants([]);
    try {
      const res = await api.generateThumbnails({ prompt, num_variants: count });
      setVariants(res.images_base64);
      setSelectedIdx(0);
      studioStore.set({
        thumbnailJobId: res.job_id,
        thumbnailBase64: res.images_base64[0],
        thumbnailVariants: res.images_base64,
      });
      toast.success(`${res.images_base64.length} thumbnails ready`);
    } catch (e: any) {
      toast.error(e?.message || "Thumbnail generation failed");
    } finally {
      setLoading(false);
    }
  };

  const pickVariant = (idx: number) => {
    setSelectedIdx(idx);
    studioStore.set({ thumbnailBase64: variants[idx] });
  };

  const download = () => {
    if (!variants.length || Platform.OS !== "web") {
      toast.error("Download supported on web");
      return;
    }
    const a = document.createElement("a");
    a.href = `data:image/png;base64,${variants[selectedIdx]}`;
    a.download = "thumbnail.png";
    a.click();
  };

  return (
    <AppShell title="Thumbnail Generator" subtitle="High-CTR YouTube thumbnails · gpt-image-1 via Emergent">
      <View style={[styles.split, !isWide && { flexDirection: "column" }]}>
        {/* Left controls */}
        <Card style={{ flex: 1, minWidth: 280 }}>
          <SectionHeader kicker="STEP 1" title="Prompt + variants" />
          <View style={{ gap: spacing.md }}>
            <TextField
              label="Thumbnail concept"
              testID="thumb-prompt-input"
              multiline
              inputProps={{
                value: prompt,
                onChangeText: setPrompt,
                placeholder:
                  "e.g. AI vs human chess board, bold red lighting, dramatic, no text overlay",
              }}
            />
            <View>
              <Text style={styles.fieldLabel}>Variants</Text>
              <View style={styles.chipsRow}>
                {[1, 2, 3, 4].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setCount(n)}
                    style={[styles.chip, count === n && styles.chipActive]}
                    testID={`variant-${n}`}
                  >
                    <Text style={[styles.chipText, count === n && styles.chipTextActive]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Button
              testID="generate-thumbs-btn"
              label={loading ? "Generating…" : "Generate thumbnails"}
              icon="image"
              loading={loading}
              onPress={generate}
              size="lg"
              fullWidth
            />
            <Text style={styles.helper}>
              Each variant is a fresh GPT-Image-1 generation. Cost scales with variants — start with 2-3.
            </Text>
          </View>
        </Card>

        {/* Right preview + variants */}
        <View style={{ flex: 1.4, minWidth: 280, gap: spacing.md }}>
          <SectionHeader
            kicker="STEP 2"
            title="Preview + pick winner"
            subtitle={variants.length ? `${variants.length} options · tap to select` : "Variants appear here."}
            right={
              variants.length ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    label="Download PNG"
                    variant="secondary"
                    icon="download-outline"
                    size="sm"
                    onPress={download}
                    testID="download-thumb-btn"
                  />
                  <Button
                    label="Next: SEO"
                    iconRight="arrow-forward"
                    size="sm"
                    onPress={() => router.push("/seo")}
                    testID="goto-seo-btn"
                  />
                </View>
              ) : null
            }
          />
          {loading && (
            <Card>
              <View style={styles.skeletonRow}>
                {Array.from({ length: count }).map((_, i) => (
                  <View key={i} style={styles.skeleton} />
                ))}
              </View>
              <Text style={[styles.helper, { marginTop: 12 }]}>Compositing variants… this can take 15–30 seconds.</Text>
            </Card>
          )}

          {!loading && variants.length === 0 && (
            <Card>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="image-outline" size={20} color={colors.brand} />
                </View>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptyBody}>
                  Describe the concept (subject, mood, colors, props). We&apos;ll generate {count} high-CTR variants.
                </Text>
              </View>
            </Card>
          )}

          {!loading && variants.length > 0 && (
            <>
              <View style={styles.heroThumb}>
                <Image
                  testID="hero-thumb"
                  source={{ uri: `data:image/png;base64,${variants[selectedIdx]}` }}
                  style={styles.heroThumbImage}
                  resizeMode="cover"
                />
              </View>
              <View style={styles.variantRow}>
                {variants.map((b64, i) => (
                  <Pressable
                    key={i}
                    onPress={() => pickVariant(i)}
                    style={[styles.variant, selectedIdx === i && styles.variantActive]}
                    testID={`variant-thumb-${i}`}
                  >
                    <Image
                      source={{ uri: `data:image/png;base64,${b64}` }}
                      style={styles.variantImage}
                      resizeMode="cover"
                    />
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.textSecondary, marginBottom: 6 },
  chipsRow: { flexDirection: "row", gap: 6 },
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

  heroThumb: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: colors.elevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  heroThumbImage: { width: "100%", height: "100%" },

  variantRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  variant: {
    width: 152,
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: "hidden",
    backgroundColor: colors.elevated,
  },
  variantActive: { borderColor: colors.brand },
  variantImage: { width: "100%", height: "100%" },

  skeletonRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  skeleton: {
    width: 152,
    aspectRatio: 16 / 9,
    backgroundColor: colors.elevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
