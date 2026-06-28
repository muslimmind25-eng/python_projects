// Tiny client-side workflow store so the user can chain tools
// (Topic → Script → Voice → Captions → Thumbnails → SEO) and save them
// together as a Project at the end.

import { useEffect, useState } from "react";

export type StudioState = {
  topic: string;
  topicMeta?: {
    hook?: string;
    angle?: string;
    seo_score?: number;
    estimated_search_volume?: string;
  };
  script: string;
  scriptSections: Record<string, string>;
  scriptMinutes?: number;
  voiceJobId?: string;
  voiceBase64?: string;
  voiceGender?: "male" | "female";
  captionsSrt?: string;
  thumbnailJobId?: string;
  thumbnailBase64?: string;
  thumbnailVariants?: string[];
  seo?: {
    title: string;
    description: string;
    tags: string[];
    keywords: string[];
    hashtags: string[];
  };
};

const initial: StudioState = {
  topic: "",
  script: "",
  scriptSections: {},
};

let _state: StudioState = { ...initial };
const subs = new Set<(s: StudioState) => void>();

function notify() {
  for (const fn of subs) fn(_state);
}

export const studioStore = {
  get(): StudioState {
    return _state;
  },
  set(patch: Partial<StudioState>) {
    _state = { ..._state, ...patch };
    notify();
  },
  reset() {
    _state = { ...initial };
    notify();
  },
};

export function useStudioState(): StudioState {
  const [s, setS] = useState<StudioState>(_state);
  useEffect(() => {
    subs.add(setS);
    return () => {
      subs.delete(setS);
    };
  }, []);
  return s;
}
