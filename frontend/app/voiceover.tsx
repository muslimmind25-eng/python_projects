import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppShell } from "@/src/components/AppShell";
import { Button, Card, SectionHeader, TextField, Badge } from "@/src/components/ui";
import { toast } from "@/src/components/Toast";
import { colors, radius, spacing } from "@/src/theme";
import { api } from "@/src/api/studio";
import { studioStore, useStudioState } from "@/src/store";

export default function VoiceoverScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const state = useStudioState();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [text, setText] = useState(state.script || "");
  const [voiceGender, setVoiceGender] = useState<"male" | "female">(state.voiceGender || "male");
  const [speed, setSpeed] = useState(1.0);
  const [model, setModel] = useState<"tts-1" | "tts-1-hd">("tts-1");
  const [loading, setLoading] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(
    state.voiceBase64 ? `data:audio/mp3;base64,${state.voiceBase64}` : null
  );
  const [duration, setDuration] = useState<number | null>(null);
  const [generatingCaptions, setGeneratingCaptions] = useState(false);

  // sync from store
  useEffect(() => {
    if (state.script && state.script !== text) setText(state.script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.script]);

  const generate = async () => {
    if (!text.trim()) {
      toast.error("Add some text to narrate");
      return;
    }
    // OpenAI TTS hard cap is 4096 chars
    const safe = text.slice(0, 3900);
    setLoading(true);
    try {
      const res = await api.generateVoiceover({
        text: safe,
        voice_gender: voiceGender,
        speed,
        model,
      });
      const src = `data:audio/mp3;base64,${res.audio_base64}`;
      setAudioSrc(src);
      setDuration(res.duration_estimate_seconds);
      studioStore.set({
        voiceJobId: res.job_id,
        voiceBase64: res.audio_base64,
        voiceGender,
      });
      toast.success("Voiceover ready");
    } catch (e: any) {
      toast.error(e?.message || "Voiceover failed");
    } finally {
      setLoading(false);
    }
  };

  const playPause = () => {
    if (Platform.OS !== "web") {
      toast.error("Playback supported on web preview");
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) el.play();
    else el.pause();
  };

  const downloadMp3 = () => {
    if (!audioSrc || Platform.OS !== "web") {
      toast.error("Download supported on web");
      return;
    }
    const a = document.createElement("a");
    a.href = audioSrc;
    a.download = "voiceover.mp3";
    a.click();
  };

  const generateCaptions = async () => {
    if (!state.voiceJobId) {
      toast.error("Generate the voiceover first");
      return;
    }
    setGeneratingCaptions(true);
    try {
      const res = await api.generateCaptions({ voiceover_job_id: state.voiceJobId });
      studioStore.set({ captionsSrt: res.srt });
      toast.success(`${res.segments.length} caption segments`);
    } catch (e: any) {
      toast.error(e?.message || "Captions failed");
    } finally {
      setGeneratingCaptions(false);
    }
  };

  const downloadSrt = () => {
    if (!state.captionsSrt || Platform.OS !== "web") return;
    const blob = new Blob([state.captionsSrt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "captions.srt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Voiceover Lab" subtitle="Natural American English narration · MP3 export · auto captions">
      <View style={[styles.split, !isWide && { flexDirection: "column" }]}>
        {/* Left: params */}
        <Card style={{ flex: 1, minWidth: 280 }}>
          <SectionHeader kicker="STEP 1" title="Voice + script" />
          <View style={{ gap: spacing.md }}>
            <View>
              <Text style={styles.fieldLabel}>Voice</Text>
              <View style={styles.voiceRow}>
                <VoicePill
                  testID="voice-male"
                  icon="man"
                  label="Onyx (M)"
                  desc="Deep · confident"
                  active={voiceGender === "male"}
                  onPress={() => setVoiceGender("male")}
                />
                <VoicePill
                  testID="voice-female"
                  icon="woman"
                  label="Nova (F)"
                  desc="Warm · energetic"
                  active={voiceGender === "female"}
                  onPress={() => setVoiceGender("female")}
                />
              </View>
            </View>

            <View>
              <Text style={styles.fieldLabel}>Quality</Text>
              <View style={styles.chipsRow}>
                {(["tts-1", "tts-1-hd"] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setModel(m)}
                    style={[styles.chip, model === m && styles.chipActive]}
                    testID={`model-${m}`}
                  >
                    <Text style={[styles.chipText, model === m && styles.chipTextActive]}>
                      {m === "tts-1" ? "Standard" : "HD"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={styles.fieldLabel}>Speed</Text>
              <View style={styles.chipsRow}>
                {[0.9, 1.0, 1.1, 1.2].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setSpeed(n)}
                    style={[styles.chip, speed === n && styles.chipActive]}
                    testID={`speed-${n}`}
                  >
                    <Text style={[styles.chipText, speed === n && styles.chipTextActive]}>{n}x</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <TextField
              label={`Narration text · ${text.length}/3900 chars`}
              testID="voice-text-input"
              multiline
              inputProps={{
                value: text,
                onChangeText: setText,
                placeholder: "Paste the script or any narration text…",
              }}
            />

            <Button
              testID="generate-voice-btn"
              label={loading ? "Generating…" : "Generate voiceover"}
              icon="mic"
              loading={loading}
              onPress={generate}
              size="lg"
              fullWidth
            />
            <Text style={styles.helper}>OpenAI TTS via Emergent key · max ~3900 chars per call.</Text>
          </View>
        </Card>

        {/* Right: player + captions */}
        <View style={{ flex: 1.2, minWidth: 280, gap: spacing.md }}>
          <SectionHeader
            kicker="STEP 2"
            title="Listen, download, caption"
            subtitle={audioSrc ? `Estimated ${duration ?? "?"}s` : "Your voiceover appears here."}
          />

          {audioSrc ? (
            <Card>
              <View style={styles.playerRow}>
                <Pressable onPress={playPause} style={styles.playBtn} testID="play-voice-btn">
                  <Ionicons name="play" size={20} color="#fff" />
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerTitle}>Voiceover preview</Text>
                  <Text style={styles.playerMeta}>
                    {voiceGender === "male" ? "Onyx" : "Nova"} · {model} · {speed}x
                  </Text>
                </View>
                <Button
                  label="MP3"
                  variant="secondary"
                  icon="download-outline"
                  size="sm"
                  onPress={downloadMp3}
                  testID="download-mp3-btn"
                />
              </View>
              {Platform.OS === "web" && (
                // @ts-ignore — web only audio element
                <audio
                  ref={(el) => {
                    audioRef.current = el as any;
                  }}
                  src={audioSrc}
                  controls
                  style={{ width: "100%", marginTop: 12 } as any}
                />
              )}
            </Card>
          ) : (
            <Card>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="mic-outline" size={20} color={colors.brand} />
                </View>
                <Text style={styles.emptyTitle}>No voiceover yet</Text>
                <Text style={styles.emptyBody}>
                  Pick a voice, paste a script, and generate. The MP3 plays right here and downloads in one click.
                </Text>
              </View>
            </Card>
          )}

          {/* Captions */}
          {audioSrc && (
            <Card>
              <View style={styles.captionsHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.captionsTitle}>Auto captions (.srt)</Text>
                  <Text style={styles.captionsSub}>
                    Whisper transcribes your voiceover into timestamped segments.
                  </Text>
                </View>
                {state.captionsSrt ? (
                  <Badge label="Ready" tone="success" />
                ) : null}
              </View>
              <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
                <Button
                  label={generatingCaptions ? "Transcribing…" : "Generate captions"}
                  icon="closed-captioning-outline"
                  loading={generatingCaptions}
                  onPress={generateCaptions}
                  testID="generate-captions-btn"
                />
                <Button
                  label="Download .srt"
                  variant="secondary"
                  icon="download-outline"
                  onPress={downloadSrt}
                  disabled={!state.captionsSrt}
                  testID="download-srt-btn"
                />
              </View>
              {state.captionsSrt ? (
                <View style={styles.srtPreview}>
                  <Text style={styles.srtText} numberOfLines={8}>
                    {state.captionsSrt}
                  </Text>
                </View>
              ) : null}
            </Card>
          )}

          {audioSrc && (
            <Button
              label="Next: Generate thumbnail"
              iconRight="arrow-forward"
              onPress={() => router.push("/thumbnails")}
              testID="goto-thumbnails-btn"
            />
          )}
        </View>
      </View>
    </AppShell>
  );
}

function VoicePill({
  icon,
  label,
  desc,
  active,
  onPress,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  desc: string;
  active: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable onPress={onPress} testID={testID} style={[styles.voicePill, active && styles.voicePillActive]}>
      <View style={[styles.voiceIcon, active && { backgroundColor: colors.brand }]}>
        <Ionicons name={icon} size={20} color={active ? "#fff" : colors.textSecondary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.voiceLabel, active && { color: colors.text }]}>{label}</Text>
        <Text style={styles.voiceDesc}>{desc}</Text>
      </View>
      {active ? <Ionicons name="checkmark-circle" size={18} color={colors.brand} /> : null}
    </Pressable>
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

  voiceRow: { flexDirection: "row", gap: spacing.sm },
  voicePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  voicePillActive: { borderColor: colors.brand, backgroundColor: colors.brandSubtle },
  voiceIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.elevated,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceLabel: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  voiceDesc: { fontSize: 11, color: colors.textMuted, marginTop: 1 },

  playerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  playerTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  playerMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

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

  captionsHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  captionsTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  captionsSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  srtPreview: {
    backgroundColor: colors.elevated,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  srtText: {
    fontFamily: Platform.OS === "web" ? ("ui-monospace, monospace" as any) : undefined,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
});
