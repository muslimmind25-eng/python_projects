# AI Scale Studio — PRD

## Vision
A dark-themed web SaaS dashboard that automates the full long-form YouTube workflow for the **AI Scale Labs** faceless channel, targeting US viewers. Every step (topic → script → voice → captions → thumbnail → SEO) runs through the **Emergent universal LLM key** so there are no extra paid integrations to manage.

## Personas
- Solo creator running a faceless YouTube channel
- Needs to ship 4–15 min videos quickly with US-friendly American English

## Core Features Shipped (MVP)
1. **Dashboard** — KPI strip (videos, voiceovers, thumbnails, hours saved), quick-action cards, recent project list, free-stack hero.
2. **Topic Generator** — niche/audience/vibe/count form, returns SEO-scored ideas with search volume estimate, one-click hand-off to Script Studio.
3. **Script Studio** — generates structured HOOK/INTRO/MAIN/CTA/OUTRO script via `gpt-4o-mini`, displays as Badge-tagged sections, copy + go to Voiceover.
4. **Voiceover Lab** — `tts-1` / `tts-1-hd` via Emergent key, Onyx (male) / Nova (female) voices, speed control, MP3 download, in-browser player.
5. **Auto Captions** — `whisper-1` `verbose_json` transcription on the generated voiceover, returns segments + assembled SRT, one-click `.srt` download.
6. **Thumbnail Generator** — `gpt-image-1` via Emergent key, 1-4 variants, hero preview + thumbnail row, PNG download.
7. **SEO Pack** — title (≤70 chars), description (600-1200), 15-25 tags, 10-15 keywords, 5-8 hashtags. One-click copy on every field.
8. **Projects** — save full workflow as a project, list w/ status/feature badges, modal detail view, download mp3/srt/png, delete.

## Tech
- **Frontend**: Expo Router (web-targeted), dark Swiss high-contrast theme (Signal Red `#FA3232`), responsive sidebar shell, custom toast manager.
- **Backend**: FastAPI + Motor (Mongo). All AI endpoints use `emergentintegrations`:
  - `LlmChat` w/ `openai/gpt-4o-mini` — topics/scripts/SEO
  - `OpenAITextToSpeech` — TTS
  - `OpenAISpeechToText` — Whisper captions
  - `OpenAIImageGeneration` w/ `gpt-image-1` — thumbnails
- **Storage**: project metadata + base64 thumbs in MongoDB; voiceover/thumb files in `/tmp/ai_scale_studio` (served via `/api/voiceover/{id}/audio`).

## Routes
- Frontend: `/`, `/topics`, `/scripts`, `/voiceover`, `/thumbnails`, `/seo`, `/projects`
- Backend: `/api/{topics,scripts,seo}/generate`, `/api/voiceover/generate`, `/api/voiceover/{id}/audio`, `/api/captions/generate`, `/api/thumbnails/generate`, `/api/projects` CRUD, `/api/stats`

## Free / Paid Map
| Capability | Provider | Free via Emergent key? |
|---|---|---|
| Text gen | OpenAI gpt-4o-mini | Yes |
| TTS | OpenAI tts-1 / tts-1-hd | Yes |
| STT | OpenAI whisper-1 | Yes |
| Images | OpenAI gpt-image-1 | Yes |
| Video assembly (future) | ffmpeg server-side | Yes (deferred) |

## Out of Scope (v1)
- Full AI video generation (Sora 2 / fal.ai) — deferred; user opted for free MVP path.
- 4K export / multi-track timeline editor.
- YouTube direct upload integration.
- Multi-user auth (single-user studio for now).
