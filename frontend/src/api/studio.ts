// Centralized backend API client for AI Scale Studio
const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

async function jsonPost<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${txt.slice(0, 240)}`);
  }
  return res.json();
}

async function jsonGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const txt = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${txt.slice(0, 240)}`);
  }
  return res.json();
}

async function jsonPut<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${txt.slice(0, 240)}`);
  }
  return res.json();
}

async function jsonDelete(path: string): Promise<void> {
  const res = await fetch(`${BASE}${path}`, { method: "DELETE" });
  if (!res.ok) {
    const txt = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${txt.slice(0, 240)}`);
  }
}

export type TopicIdea = {
  title: string;
  hook: string;
  angle: string;
  seo_score: number;
  estimated_search_volume: string;
};

export type ScriptSections = {
  HOOK?: string;
  INTRO?: string;
  "MAIN CONTENT"?: string;
  CTA?: string;
  OUTRO?: string;
};

export type Project = {
  id: string;
  title: string;
  topic?: string | null;
  script?: string | null;
  seo?: any;
  voiceover_job_id?: string | null;
  captions_srt?: string | null;
  thumbnail_job_id?: string | null;
  thumbnail_base64?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export const api = {
  generateTopics: (b: {
    niche: string;
    audience: string;
    vibe: string;
    count: number;
  }) => jsonPost<{ topics: TopicIdea[] }>("/api/topics/generate", b),

  generateScript: (b: {
    topic: string;
    target_length_min: number;
    tone: string;
    audience: string;
  }) =>
    jsonPost<{
      script: string;
      word_count: number;
      estimated_minutes: number;
      sections: ScriptSections;
    }>("/api/scripts/generate", b),

  generateSeo: (b: { topic: string; script_excerpt?: string }) =>
    jsonPost<{
      title: string;
      description: string;
      tags: string[];
      keywords: string[];
      hashtags: string[];
    }>("/api/seo/generate", b),

  generateVoiceover: (b: {
    text: string;
    voice_gender: "male" | "female";
    speed?: number;
    model?: "tts-1" | "tts-1-hd";
  }) =>
    jsonPost<{
      job_id: string;
      audio_base64: string;
      audio_url: string;
      voice: string;
      duration_estimate_seconds: number;
    }>("/api/voiceover/generate", b),

  generateCaptions: (b: { voiceover_job_id: string }) =>
    jsonPost<{
      segments: { id: number; start: number; end: number; text: string }[];
      srt: string;
    }>("/api/captions/generate", b),

  generateThumbnails: (b: { prompt: string; num_variants: number }) =>
    jsonPost<{ job_id: string; images_base64: string[] }>(
      "/api/thumbnails/generate",
      b
    ),

  listProjects: () => jsonGet<Project[]>("/api/projects"),

  getProject: (id: string) => jsonGet<Project>(`/api/projects/${id}`),

  createProject: (b: Partial<Project>) =>
    jsonPost<Project>("/api/projects", b),

  updateProject: (id: string, b: Partial<Project>) =>
    jsonPut<Project>(`/api/projects/${id}`, b),

  deleteProject: (id: string) => jsonDelete(`/api/projects/${id}`),

  stats: () =>
    jsonGet<{
      videos_generated: number;
      voiceovers: number;
      thumbnails: number;
      hours_saved: number;
    }>("/api/stats"),
};
