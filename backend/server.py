import base64
import io
import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import Response
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai.text_to_speech import OpenAITextToSpeech
from emergentintegrations.llm.openai.speech_to_text import OpenAISpeechToText
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration

# ---------- Setup ----------
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

TMP_DIR = Path("/tmp/ai_scale_studio")
TMP_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="AI Scale Studio API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(message)s")
logger = logging.getLogger("ai-scale-studio")


# ---------- Models ----------
class TopicRequest(BaseModel):
    niche: str = Field(default="AI tools")
    audience: str = Field(default="US students and professionals")
    vibe: str = Field(default="informative, energetic, beginner-friendly")
    count: int = Field(default=8, ge=3, le=12)


class TopicIdea(BaseModel):
    title: str
    hook: str
    angle: str
    seo_score: int
    estimated_search_volume: str


class TopicResponse(BaseModel):
    topics: List[TopicIdea]


class ScriptRequest(BaseModel):
    topic: str
    target_length_min: int = Field(default=8, ge=3, le=15)
    tone: str = Field(default="friendly, energetic American English")
    audience: str = Field(default="US viewers interested in AI tools and productivity")


class ScriptResponse(BaseModel):
    script: str
    word_count: int
    estimated_minutes: float
    sections: dict


class SeoRequest(BaseModel):
    topic: str
    script_excerpt: Optional[str] = None


class SeoResponse(BaseModel):
    title: str
    description: str
    tags: List[str]
    keywords: List[str]
    hashtags: List[str]


class VoiceoverRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)
    voice_gender: Literal["male", "female"] = "male"
    speed: float = Field(default=1.0, ge=0.5, le=2.0)
    model: Literal["tts-1", "tts-1-hd"] = "tts-1"


class VoiceoverResponse(BaseModel):
    job_id: str
    audio_base64: str
    audio_url: str
    voice: str
    duration_estimate_seconds: float


class CaptionsRequest(BaseModel):
    voiceover_job_id: str


class CaptionSegment(BaseModel):
    id: int
    start: float
    end: float
    text: str


class CaptionsResponse(BaseModel):
    segments: List[CaptionSegment]
    srt: str


class ThumbnailRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=900)
    num_variants: int = Field(default=3, ge=1, le=4)


class ThumbnailResponse(BaseModel):
    job_id: str
    images_base64: List[str]


class ProjectCreate(BaseModel):
    title: str
    topic: Optional[str] = None
    script: Optional[str] = None
    seo: Optional[dict] = None
    voiceover_job_id: Optional[str] = None
    captions_srt: Optional[str] = None
    thumbnail_job_id: Optional[str] = None
    thumbnail_base64: Optional[str] = None
    status: str = "draft"


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    topic: Optional[str] = None
    script: Optional[str] = None
    seo: Optional[dict] = None
    voiceover_job_id: Optional[str] = None
    captions_srt: Optional[str] = None
    thumbnail_job_id: Optional[str] = None
    thumbnail_base64: Optional[str] = None
    status: Optional[str] = None


class Project(BaseModel):
    id: str
    title: str
    topic: Optional[str] = None
    script: Optional[str] = None
    seo: Optional[dict] = None
    voiceover_job_id: Optional[str] = None
    captions_srt: Optional[str] = None
    thumbnail_job_id: Optional[str] = None
    thumbnail_base64: Optional[str] = None
    status: str
    created_at: str
    updated_at: str


# ---------- Helpers ----------
def _check_key():
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")


def _extract_json(text: str) -> dict:
    """Pull the first JSON object/array out of a model reply."""
    fenced = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if fenced:
        text = fenced.group(1)
    start = text.find("{")
    start_arr = text.find("[")
    if start == -1 or (start_arr != -1 and start_arr < start):
        start = start_arr
    if start == -1:
        raise ValueError("No JSON object found in model output")
    depth = 0
    in_str = False
    esc = False
    open_ch = text[start]
    close_ch = "}" if open_ch == "{" else "]"
    for i in range(start, len(text)):
        ch = text[i]
        if esc:
            esc = False
            continue
        if ch == "\\":
            esc = True
            continue
        if ch == '"':
            in_str = not in_str
            continue
        if in_str:
            continue
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return json.loads(text[start : i + 1])
    raise ValueError("Unterminated JSON in model output")


def _new_chat(system: str, session_id: Optional[str] = None) -> LlmChat:
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id or f"session-{uuid.uuid4()}",
        system_message=system,
    ).with_model("openai", "gpt-4o-mini")


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _format_srt_timestamp(seconds: float) -> str:
    if seconds < 0:
        seconds = 0
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int(round((seconds - int(seconds)) * 1000))
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def _segments_to_srt(segments: List[dict]) -> str:
    lines: List[str] = []
    for idx, seg in enumerate(segments, start=1):
        start = _format_srt_timestamp(seg["start"])
        end = _format_srt_timestamp(seg["end"])
        text = (seg.get("text") or "").strip()
        lines.append(str(idx))
        lines.append(f"{start} --> {end}")
        lines.append(text)
        lines.append("")
    return "\n".join(lines)


# ---------- Routes ----------
@api.get("/")
async def root():
    return {"app": "AI Scale Studio", "status": "ok"}


# --- Topic Generator ---
@api.post("/topics/generate", response_model=TopicResponse)
async def generate_topics(req: TopicRequest):
    _check_key()
    system = (
        "You are a top-tier YouTube content strategist specialized in the US AI / tech / "
        "productivity / education / business / finance / coding / future-tech niches. "
        "Generate trending, click-worthy video ideas for a faceless long-form YouTube channel called "
        "'AI Scale Labs'. Always reply ONLY with strict JSON. American English."
    )
    user_msg = (
        f"Generate {req.count} fresh, trending YouTube video topic ideas for {datetime.now().year}.\n"
        f"Niche: {req.niche}\n"
        f"Audience: {req.audience}\n"
        f"Vibe: {req.vibe}\n\n"
        "Requirements:\n"
        "- US audience focus, plain American English\n"
        "- Each title should be SEO-optimized, 50-70 chars, click-worthy, no clickbait lies\n"
        "- Cover trending and evergreen ideas (AI tools, AI news, productivity, education, business, finance, coding, future tech)\n"
        "- Include a strong 1-line hook (curiosity, benefit, or pain point)\n"
        "- Include a unique angle/differentiator\n"
        "- seo_score: integer 1-100 (your honest estimate of CTR potential + search trend)\n"
        "- estimated_search_volume: one of 'Low', 'Medium', 'High', 'Very High'\n\n"
        "Return ONLY this JSON (no prose):\n"
        '{ "topics": [ { "title": "...", "hook": "...", "angle": "...", '
        '"seo_score": 85, "estimated_search_volume": "High" } ] }'
    )
    try:
        chat = _new_chat(system)
        resp = await chat.send_message(UserMessage(text=user_msg))
        data = _extract_json(resp)
        if "topics" not in data or not isinstance(data["topics"], list):
            raise ValueError("Bad model output")
        topics = [TopicIdea(**t) for t in data["topics"][: req.count]]
        return TopicResponse(topics=topics)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("topic generation failed")
        raise HTTPException(status_code=502, detail=f"Topic generation failed: {e}")


# --- Script Generator ---
@api.post("/scripts/generate", response_model=ScriptResponse)
async def generate_script(req: ScriptRequest):
    _check_key()
    target_words = req.target_length_min * 150  # ~150 wpm conversational
    system = (
        "You are an elite faceless YouTube scriptwriter for 'AI Scale Labs'. "
        "You write in simple American English with high retention. Use short, punchy sentences. "
        "Speak directly to the viewer. Use 'you' frequently. Add storytelling, concrete examples, "
        "and pattern interrupts. Optimize the first 30 seconds for retention. End with a clear "
        "subscribe + CTA. Always reply with the full script as plain readable prose, with "
        "clear section markers in [BRACKETS]."
    )
    user_msg = (
        f"Write a complete long-form YouTube script.\n"
        f"Topic: {req.topic}\n"
        f"Target length: ~{req.target_length_min} minutes (~{target_words} words)\n"
        f"Tone: {req.tone}\n"
        f"Audience: {req.audience}\n\n"
        "Structure (use ALL of these section labels exactly as shown, on their own line):\n"
        "[HOOK] - 2-4 sentences, curiosity/benefit hook, pattern interrupt\n"
        "[INTRO] - briefly introduce channel and what they'll learn, tease the payoff\n"
        "[MAIN CONTENT] - the bulk of the value. Use sub-points, examples, mini-stories, "
        "and analogies. Add 1-2 retention pattern interrupts.\n"
        "[CTA] - invite to subscribe to AI Scale Labs, like, and turn on notifications\n"
        "[OUTRO] - thank the viewer, tease the next video.\n\n"
        "Write the actual narration only. No camera notes, no scene directions. "
        "Avoid em-dashes. Avoid filler. Output the script as continuous prose."
    )
    try:
        chat = _new_chat(system)
        script = await chat.send_message(UserMessage(text=user_msg))
        script = script.strip()
        sections = _split_sections(script)
        wc = len(re.findall(r"\b\w+\b", script))
        return ScriptResponse(
            script=script,
            word_count=wc,
            estimated_minutes=round(wc / 150, 1),
            sections=sections,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("script generation failed")
        raise HTTPException(status_code=502, detail=f"Script generation failed: {e}")


def _split_sections(script: str) -> dict:
    labels = ["HOOK", "INTRO", "MAIN CONTENT", "CTA", "OUTRO"]
    sections = {l: "" for l in labels}
    indices: List[tuple] = []
    for l in labels:
        m = re.search(rf"\[{re.escape(l)}\]", script, re.IGNORECASE)
        if m:
            indices.append((l, m.start(), m.end()))
    indices.sort(key=lambda x: x[1])
    for i, (label, start, end) in enumerate(indices):
        text_start = end
        text_end = indices[i + 1][1] if i + 1 < len(indices) else len(script)
        sections[label] = script[text_start:text_end].strip()
    return sections


# --- SEO Generator ---
@api.post("/seo/generate", response_model=SeoResponse)
async def generate_seo(req: SeoRequest):
    _check_key()
    system = (
        "You are a YouTube SEO expert. Generate YouTube metadata that drives clicks and ranks. "
        "Always reply ONLY with strict JSON. American English. No clickbait lies."
    )
    excerpt = (req.script_excerpt or "")[:1500]
    user_msg = (
        f"Topic: {req.topic}\n"
        f"Script excerpt (optional context):\n{excerpt}\n\n"
        "Generate a complete YouTube SEO pack:\n"
        "- title: <= 70 chars, click-worthy + SEO keywords\n"
        "- description: 600-1200 chars. Start with a 2-3 sentence hook. Include chapters placeholder, "
        "links section placeholder, and 3-5 search-friendly paragraphs.\n"
        "- tags: 15-25 lowercase YouTube tags (specific + broad mix)\n"
        "- keywords: 10-15 SEO keywords / search queries (varied length)\n"
        "- hashtags: 5-8 hashtags (no #, just the word)\n\n"
        "Return ONLY this JSON:\n"
        '{ "title": "...", "description": "...", "tags": ["..."], '
        '"keywords": ["..."], "hashtags": ["..."] }'
    )
    try:
        chat = _new_chat(system)
        resp = await chat.send_message(UserMessage(text=user_msg))
        data = _extract_json(resp)
        return SeoResponse(
            title=data["title"],
            description=data["description"],
            tags=data.get("tags", []),
            keywords=data.get("keywords", []),
            hashtags=data.get("hashtags", []),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("seo generation failed")
        raise HTTPException(status_code=502, detail=f"SEO generation failed: {e}")


# --- Voiceover (TTS) ---
VOICE_MAP = {"male": "onyx", "female": "nova"}


@api.post("/voiceover/generate", response_model=VoiceoverResponse)
async def generate_voiceover(req: VoiceoverRequest):
    _check_key()
    voice = VOICE_MAP[req.voice_gender]
    try:
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        audio_bytes = await tts.generate_speech(
            text=req.text,
            model=req.model,
            voice=voice,
            speed=req.speed,
            response_format="mp3",
        )
        job_id = str(uuid.uuid4())
        path = TMP_DIR / f"voice-{job_id}.mp3"
        path.write_bytes(audio_bytes)
        b64 = base64.b64encode(audio_bytes).decode("ascii")
        word_count = len(re.findall(r"\b\w+\b", req.text))
        duration_est = (word_count / 150) * 60 / max(req.speed, 0.1)
        doc = {
            "id": job_id,
            "voice": voice,
            "voice_gender": req.voice_gender,
            "model": req.model,
            "speed": req.speed,
            "text": req.text,
            "path": str(path),
            "created_at": _now_iso(),
        }
        await db.voiceovers.insert_one(doc)
        return VoiceoverResponse(
            job_id=job_id,
            audio_base64=b64,
            audio_url=f"/api/voiceover/{job_id}/audio",
            voice=voice,
            duration_estimate_seconds=round(duration_est, 1),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("voiceover failed")
        raise HTTPException(status_code=502, detail=f"Voiceover failed: {e}")


@api.get("/voiceover/{job_id}/audio")
async def get_voiceover_audio(job_id: str):
    doc = await db.voiceovers.find_one({"id": job_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Voiceover not found")
    path = Path(doc["path"])
    if not path.exists():
        raise HTTPException(status_code=410, detail="Audio file expired")
    return Response(content=path.read_bytes(), media_type="audio/mpeg")


# --- Captions (Whisper) ---
@api.post("/captions/generate", response_model=CaptionsResponse)
async def generate_captions(req: CaptionsRequest):
    _check_key()
    doc = await db.voiceovers.find_one({"id": req.voiceover_job_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Voiceover not found")
    path = Path(doc["path"])
    if not path.exists():
        raise HTTPException(status_code=410, detail="Audio file expired")
    try:
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        with open(path, "rb") as f:
            resp = await stt.transcribe(
                file=f,
                model="whisper-1",
                response_format="verbose_json",
            )
        # litellm returns a dict-like
        if hasattr(resp, "model_dump"):
            data = resp.model_dump()
        elif hasattr(resp, "dict"):
            data = resp.dict()
        elif isinstance(resp, dict):
            data = resp
        else:
            data = json.loads(str(resp))
        raw_segments = data.get("segments") or []
        segments: List[CaptionSegment] = []
        for i, seg in enumerate(raw_segments):
            segments.append(
                CaptionSegment(
                    id=int(seg.get("id", i)),
                    start=float(seg.get("start", 0.0)),
                    end=float(seg.get("end", 0.0)),
                    text=(seg.get("text") or "").strip(),
                )
            )
        srt = _segments_to_srt([s.model_dump() for s in segments])
        return CaptionsResponse(segments=segments, srt=srt)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("captions failed")
        raise HTTPException(status_code=502, detail=f"Captions failed: {e}")


# --- Thumbnails ---
@api.post("/thumbnails/generate", response_model=ThumbnailResponse)
async def generate_thumbnails(req: ThumbnailRequest):
    _check_key()
    # Prepend YouTube-thumbnail-style guidance to drive higher CTR
    prompt = (
        "YouTube thumbnail, 16:9 widescreen composition, vibrant, ultra-bold, "
        "high contrast, dramatic lighting, eye-catching colors (signal red, electric blue, "
        "neon yellow), clean focal subject, oversized graphic elements, suitable for a tech / AI "
        "channel called AI Scale Labs. No text overlays unless requested. "
        f"Subject: {req.prompt}"
    )
    try:
        gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        # Generate variants by calling N times (gpt-image-1 returns one good image per call)
        image_bytes_list: List[bytes] = []
        for _ in range(req.num_variants):
            imgs = await gen.generate_images(
                prompt=prompt,
                model="gpt-image-1",
                number_of_images=1,
                quality="low",
            )
            if imgs:
                image_bytes_list.append(imgs[0])
        if not image_bytes_list:
            raise RuntimeError("No images returned")
        job_id = str(uuid.uuid4())
        b64_list = [base64.b64encode(b).decode("ascii") for b in image_bytes_list]
        # Save first variant to disk for downloads
        path = TMP_DIR / f"thumb-{job_id}.png"
        path.write_bytes(image_bytes_list[0])
        doc = {
            "id": job_id,
            "prompt": req.prompt,
            "num_variants": req.num_variants,
            "path": str(path),
            "created_at": _now_iso(),
        }
        await db.thumbnails.insert_one(doc)
        return ThumbnailResponse(job_id=job_id, images_base64=b64_list)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("thumbnail failed")
        raise HTTPException(status_code=502, detail=f"Thumbnail failed: {e}")


# --- Projects CRUD ---
@api.get("/projects", response_model=List[Project])
async def list_projects():
    docs = await db.projects.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api.post("/projects", response_model=Project)
async def create_project(req: ProjectCreate):
    pid = str(uuid.uuid4())
    now = _now_iso()
    doc = {
        "id": pid,
        "title": req.title,
        "topic": req.topic,
        "script": req.script,
        "seo": req.seo,
        "voiceover_job_id": req.voiceover_job_id,
        "captions_srt": req.captions_srt,
        "thumbnail_job_id": req.thumbnail_job_id,
        "thumbnail_base64": req.thumbnail_base64,
        "status": req.status,
        "created_at": now,
        "updated_at": now,
    }
    await db.projects.insert_one(doc)
    saved = await db.projects.find_one({"id": pid}, {"_id": 0})
    return saved


@api.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    doc = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    return doc


@api.put("/projects/{project_id}", response_model=Project)
async def update_project(project_id: str, req: ProjectUpdate):
    existing = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")
    patch = {k: v for k, v in req.model_dump().items() if v is not None}
    patch["updated_at"] = _now_iso()
    await db.projects.update_one({"id": project_id}, {"$set": patch})
    saved = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return saved


@api.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    res = await db.projects.delete_one({"id": project_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"deleted": 1}


# --- Dashboard stats ---
@api.get("/stats")
async def stats():
    total = await db.projects.count_documents({})
    voices = await db.voiceovers.count_documents({})
    thumbs = await db.thumbnails.count_documents({})
    hours_saved = total * 3  # rough estimate: 3 hours saved per generated project
    return {
        "videos_generated": total,
        "voiceovers": voices,
        "thumbnails": thumbs,
        "hours_saved": hours_saved,
    }


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
