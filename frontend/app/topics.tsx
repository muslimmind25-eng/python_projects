import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, SectionHeader, TextField, Badge } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api, TopicIdea } from "@/src/api/studio";
import { studioStore } from "@/src/store";

export default function TopicsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;

  const [niche, setNiche] = useState("AI tools, AI news, productivity");
  const [audience, setAudience] = useState("US students, professionals, creators");
  const [vibe, setVibe] = useState("informative, energetic, beginner-friendly");
  const [count, setCount] = useState(8);
  const [topics, setTopics] = useState<TopicIdea[]>([]);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    setTopics([]);
    try {
      const res = await api.generateTopics({ niche, audience, vibe, count });
      setTopics(res.topics);
      toast.success(`${res.topics.length} topics generated`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate topics");
    } finally {
      setLoading(false);
    }
  };

  const selectTopic = (t: TopicIdea) => {
    studioStore.set({
      topic: t.title,
      topicMeta: {
        hook: t.hook,
        angle: t.angle,
        seo_score: t.seo_score,
        estimated_search_volume: t.estimated_search_volume,
      },
    });
    toast.success(`Selected: ${t.title}`);
    router.push("/scripts");
  };

  return (
    <AppShell
      title="Topic Generator"
      subtitle="Trending US AI ideas with SEO-ready titles"
    >
      <View style={[styles.split, !isWide && { flexDirection: "column" }]}>
        {/* Left: inputs */}
        <Card style={{ flex: 1, minWidth: 280 }}>
          <SectionHeader kicker="STEP 1" title="Generation parameters" />
          <View style={{ gap: spacing.md }}>
            <TextField
              label="Niche"
              testID="niche-input"
              inputProps={{ value: niche, onChangeText: setNiche }}
            />
            <TextField
              label="Audience"
              testID="audience-input"
              inputProps={{ value: audience, onChangeText: setAudience }}
            />
            <TextField
              label="Vibe / tone"
              testID="vibe-input"
              inputProps={{ value: vibe, onChangeText: setVibe }}
            />
            <View>
              <Text style={styles.fieldLabel}>How many ideas?</Text>
              <View style={styles.chipsRow}>
                {[5, 8, 10, 12].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setCount(n)}
                    style={[styles.chip, count === n && styles.chipActive]}
                    testID={`count-${n}`}
                  >
                    <Text style={[styles.chipText, count === n && styles.chipTextActive]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Button
              testID="generate-topics-btn"
              label={loading ? "Generating…" : "Generate topics"}
              icon="sparkles"
              loading={loading}
              onPress={generate}
              size="lg"
              fullWidth
            />
          </View>
        </Card>

        {/* Right: results */}
        <View style={{ flex: 1.4, minWidth: 280, gap: spacing.md }}>
          <SectionHeader
            kicker="STEP 2"
            title={topics.length > 0 ? `${topics.length} ideas` : "Your ideas appear here"}
            subtitle="Tap an idea to drop it into the Script Studio."
          />
          {loading && (
            <Card>
              <Text style={styles.loadingText}>Calling the model… analyzing trending US queries…</Text>
            </Card>
          )}
          {!loading && topics.length === 0 && (
            <Card>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="bulb-outline" size={22} color={colors.brand} />
                </View>
                <Text style={styles.emptyTitle}>Tweak the inputs and hit Generate</Text>
                <Text style={styles.emptyBody}>
                  We&apos;ll surface trending, SEO-ready video ideas tailored to your niche, vibe, and US viewer profile.
                </Text>
              </View>
            </Card>
          )}
          {topics.map((t, i) => (
            <TopicCard key={i} idea={t} onSelect={() => selectTopic(t)} />
          ))}
        </View>
      </View>
    </AppShell>
  );
}

function TopicCard({ idea, onSelect }: { idea: TopicIdea; onSelect: () => void }) {
  const volTone =
    idea.estimated_search_volume === "Very High"
      ? "success"
      : idea.estimated_search_volume === "High"
      ? "info"
      : idea.estimated_search_volume === "Medium"
      ? "warning"
      : "neutral";
  return (
    <View style={styles.topicCard} testID={`topic-card-${idea.title.slice(0, 20)}`}>
      <View style={styles.topicMetaRow}>
        <View style={styles.scorePill}>
          <Text style={styles.scoreText}>SEO {idea.seo_score}</Text>
        </View>
        <Badge label={idea.estimated_search_volume} tone={volTone as any} />
      </View>
      <Text style={styles.topicTitle}>{idea.title}</Text>
      <Text style={styles.topicHook}>{idea.hook}</Text>
      <Text style={styles.topicAngle}>
        <Text style={styles.topicAngleLabel}>Angle: </Text>
        {idea.angle}
      </Text>
      <View style={styles.topicActions}>
        <Button
          label="Use in Script Studio"
          icon="arrow-forward"
          size="sm"
          onPress={onSelect}
          testID="use-topic-btn"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 6,
  },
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

  loadingText: { color: colors.textSecondary, fontSize: 13 },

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

  topicCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  topicMetaRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  scorePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  scoreText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  topicTitle: { fontSize: 16, fontWeight: "700", color: colors.text, lineHeight: 22 },
  topicHook: { fontSize: 13, color: colors.textSecondary, fontStyle: "italic" },
  topicAngle: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  topicAngleLabel: { color: colors.text, fontWeight: "700" },
  topicActions: { flexDirection: "row", marginTop: 6, gap: 8 },
});
