from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ---------- Curated AI Tools dataset ----------
TOOLS_DATA = [
    {
        "id": "notebooklm",
        "rank": 1,
        "name": "NotebookLM",
        "tagline": "Turn your own notes into a personal AI study coach.",
        "category": "Study",
        "categories": ["Study", "Notes", "Research"],
        "initials": "NL",
        "brandColor": "#4F86F7",
        "gradient": ["#A7C7FF", "#E9D8FF"],
        "url": "https://notebooklm.google.com",
        "description": "Upload your lecture notes, PDFs, or study materials, and NotebookLM helps summarize them, answer questions, and even explain difficult concepts based on your own documents. For students, this can completely change the way you study.",
        "whyStudentsLove": "It only uses YOUR materials, so answers stay grounded in your syllabus — perfect for exam prep.",
        "features": [
            "Upload lecture PDFs and notes",
            "Ask questions grounded in your sources",
            "Auto-generate study guides and FAQs",
            "Listen to AI-narrated audio overviews",
        ],
        "isTopPick": True,
    },
    {
        "id": "claude",
        "rank": 2,
        "name": "Claude",
        "tagline": "Thoughtful AI for long reads, essays, and reports.",
        "category": "Writing",
        "categories": ["Writing", "Research", "Study"],
        "initials": "Cl",
        "brandColor": "#D97757",
        "gradient": ["#FFD7B5", "#FFE9A8"],
        "url": "https://claude.ai",
        "description": "Claude is one of the best AI assistants for reading long documents and giving thoughtful explanations. It's excellent for studying, summarizing PDFs, and writing reports. Many students prefer Claude because of its detailed responses.",
        "whyStudentsLove": "Detailed, nuanced answers and huge context windows make it ideal for long PDFs and textbooks.",
        "features": [
            "Summarize long PDFs and articles",
            "Write structured essays and reports",
            "Explain complex topics step-by-step",
            "Project files for ongoing research",
        ],
        "isTopPick": False,
    },
    {
        "id": "elevenlabs",
        "rank": 3,
        "name": "ElevenLabs",
        "tagline": "Realistic AI voices for presentations and videos.",
        "category": "Audio",
        "categories": ["Audio", "Presentations"],
        "initials": "11",
        "brandColor": "#1C1C1C",
        "gradient": ["#E5E5E5", "#FFD9DE"],
        "url": "https://elevenlabs.io",
        "description": "ElevenLabs creates natural AI voices that sound incredibly human. It's perfect for YouTube creators, presentations, and educational content.",
        "whyStudentsLove": "Lifelike voiceovers in seconds — great for class projects, videos, and reading study material aloud.",
        "features": [
            "Studio-quality AI voiceovers",
            "29+ languages supported",
            "Voice cloning for creators",
            "Free plan with monthly credits",
        ],
        "isTopPick": False,
    },
    {
        "id": "gamma",
        "rank": 4,
        "name": "Gamma",
        "tagline": "Generate beautiful presentations from a prompt.",
        "category": "Presentations",
        "categories": ["Presentations", "Design"],
        "initials": "Ga",
        "brandColor": "#7C5CFC",
        "gradient": ["#E0D6FF", "#FFE0F0"],
        "url": "https://gamma.app",
        "description": "Creating presentations can take hours. Gamma lets you generate beautiful presentations from just a simple prompt. Type your topic, and it creates slides with text, layouts, and visuals automatically.",
        "whyStudentsLove": "Skip the slide-design grind — go from topic to polished deck in under a minute.",
        "features": [
            "Prompt-to-deck in seconds",
            "Auto layouts, images, and icons",
            "Export to PDF or PPT",
            "Free credits every month",
        ],
        "isTopPick": False,
    },
    {
        "id": "notion-ai",
        "rank": 5,
        "name": "Notion AI",
        "tagline": "Your smart digital notebook for class.",
        "category": "Notes",
        "categories": ["Notes", "Study", "Writing"],
        "initials": "No",
        "brandColor": "#1C1C1C",
        "gradient": ["#F0F0F0", "#FFE9A8"],
        "url": "https://www.notion.so/product/ai",
        "description": "Notion AI can summarize class notes, organize information, create study plans, and even help brainstorm project ideas. It's like having a smart digital notebook.",
        "whyStudentsLove": "All your notes, study plans, and to-dos in one place — with an AI that summarizes everything.",
        "features": [
            "Summarize and rewrite notes",
            "Create study plans and trackers",
            "Brainstorm project ideas",
            "Sync across devices",
        ],
        "isTopPick": False,
    },
    {
        "id": "grammarly",
        "rank": 6,
        "name": "Grammarly",
        "tagline": "Catch every grammar slip in essays and emails.",
        "category": "Writing",
        "categories": ["Writing"],
        "initials": "Gr",
        "brandColor": "#15C39A",
        "gradient": ["#B8F2DC", "#E9F7C5"],
        "url": "https://www.grammarly.com",
        "description": "Even great ideas can lose impact because of grammar mistakes. Grammarly checks your spelling, grammar, punctuation, and writing clarity instantly. It's a must-have for essays, emails, and assignments.",
        "whyStudentsLove": "Polish essays and emails instantly — clarity, tone, and grammar in one click.",
        "features": [
            "Real-time grammar and spell check",
            "Clarity and tone suggestions",
            "Plagiarism checker (premium)",
            "Works in browsers and docs",
        ],
        "isTopPick": False,
    },
    {
        "id": "canva-ai",
        "rank": 7,
        "name": "Canva AI",
        "tagline": "Design presentations, posters, and resumes in minutes.",
        "category": "Design",
        "categories": ["Design", "Presentations"],
        "initials": "Ca",
        "brandColor": "#00C4CC",
        "gradient": ["#B5F0F2", "#D6E8FF"],
        "url": "https://www.canva.com",
        "description": "Need to design a presentation, resume, poster, or social media graphic? Canva AI makes it incredibly easy. Just type what you want, and Canva helps generate professional-looking designs in minutes.",
        "whyStudentsLove": "Drag, drop, prompt — professional-looking designs without any design experience.",
        "features": [
            "Magic Design from a prompt",
            "Thousands of free templates",
            "AI image and text tools",
            "Free for students and teachers",
        ],
        "isTopPick": False,
    },
    {
        "id": "perplexity",
        "rank": 8,
        "name": "Perplexity AI",
        "tagline": "An AI search engine that gives you real sources.",
        "category": "Research",
        "categories": ["Research", "Study"],
        "initials": "Px",
        "brandColor": "#1FB8CD",
        "gradient": ["#BDEFF5", "#D6F0E8"],
        "url": "https://www.perplexity.ai",
        "description": "Imagine having an AI search engine that actually gives you sources. That's exactly what Perplexity AI does. Instead of searching through dozens of websites, it provides clear answers along with references, making it perfect for research projects.",
        "whyStudentsLove": "Cited sources for every answer — research projects just got 10x faster.",
        "features": [
            "Cited answers with links",
            "Follow-up questions in context",
            "Focus modes (Academic, YouTube, Reddit)",
            "Free unlimited quick searches",
        ],
        "isTopPick": False,
    },
    {
        "id": "gemini",
        "rank": 9,
        "name": "Google Gemini",
        "tagline": "Google's AI built into your workflow.",
        "category": "Research",
        "categories": ["Research", "Writing", "Study"],
        "initials": "Gm",
        "brandColor": "#4285F4",
        "gradient": ["#C9DDFF", "#FFE0F0"],
        "url": "https://gemini.google.com",
        "description": "Gemini is Google's AI assistant. It's great for research, summarizing long articles, answering questions, and helping students understand complex concepts. If you already use Google Workspace, Gemini fits right into your workflow.",
        "whyStudentsLove": "Works inside Docs, Gmail, and Drive — perfect if your school uses Google Workspace.",
        "features": [
            "Research and summaries",
            "Image and document understanding",
            "Workspace integration",
            "Free tier with generous limits",
        ],
        "isTopPick": False,
    },
    {
        "id": "chatgpt",
        "rank": 10,
        "name": "ChatGPT",
        "tagline": "The all-rounder AI assistant for every subject.",
        "category": "Writing",
        "categories": ["Writing", "Study", "Research"],
        "initials": "Ch",
        "brandColor": "#10A37F",
        "gradient": ["#C5F1E0", "#D9F0FF"],
        "url": "https://chat.openai.com",
        "description": "Whether you need help understanding difficult topics, solving math problems, writing essays, or brainstorming ideas, ChatGPT is one of the most powerful AI assistants available. Just remember: use it to learn, not to copy homework.",
        "whyStudentsLove": "It does a bit of everything — explanations, math, essays, brainstorming, and study prep.",
        "features": [
            "Step-by-step explanations",
            "Essay and code help",
            "Voice and image input",
            "Free tier with GPT-4o mini",
        ],
        "isTopPick": False,
    },
]

CATEGORIES = ["All", "Writing", "Research", "Study", "Notes", "Design", "Presentations", "Audio"]


# ---------- Models ----------
class Tool(BaseModel):
    id: str
    rank: int
    name: str
    tagline: str
    category: str
    categories: List[str]
    initials: str
    brandColor: str
    gradient: List[str]
    url: str
    description: str
    whyStudentsLove: str
    features: List[str]
    isTopPick: bool


class FavoriteCreate(BaseModel):
    device_id: str
    tool_id: str


class FavoriteOut(BaseModel):
    id: str
    device_id: str
    tool_id: str
    created_at: str


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "AI Tools for Students 2026 API", "tools_count": len(TOOLS_DATA)}


@api_router.get("/tools", response_model=List[Tool])
async def list_tools(category: Optional[str] = None, q: Optional[str] = None):
    tools = TOOLS_DATA
    if category and category != "All":
        tools = [t for t in tools if category in t["categories"]]
    if q:
        ql = q.lower().strip()
        tools = [
            t for t in tools
            if ql in t["name"].lower()
            or ql in t["tagline"].lower()
            or ql in t["description"].lower()
            or any(ql in c.lower() for c in t["categories"])
        ]
    # Always sorted by rank ascending (#1 first)
    return sorted(tools, key=lambda x: x["rank"])


@api_router.get("/tools/countdown", response_model=List[Tool])
async def list_tools_countdown():
    """Returns tools in countdown order (#10 -> #1)."""
    return sorted(TOOLS_DATA, key=lambda x: -x["rank"])


@api_router.get("/categories", response_model=List[str])
async def list_categories():
    return CATEGORIES


@api_router.get("/tools/{tool_id}", response_model=Tool)
async def get_tool(tool_id: str):
    tool = next((t for t in TOOLS_DATA if t["id"] == tool_id), None)
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")
    return tool


@api_router.get("/favorites/{device_id}", response_model=List[str])
async def list_favorites(device_id: str):
    docs = await db.favorites.find({"device_id": device_id}, {"_id": 0, "tool_id": 1}).to_list(1000)
    return [d["tool_id"] for d in docs]


@api_router.post("/favorites", response_model=FavoriteOut)
async def add_favorite(payload: FavoriteCreate):
    tool = next((t for t in TOOLS_DATA if t["id"] == payload.tool_id), None)
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")
    import uuid
    doc = {
        "id": str(uuid.uuid4()),
        "device_id": payload.device_id,
        "tool_id": payload.tool_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.favorites.update_one(
        {"device_id": payload.device_id, "tool_id": payload.tool_id},
        {"$setOnInsert": doc},
        upsert=True,
    )
    existing = await db.favorites.find_one(
        {"device_id": payload.device_id, "tool_id": payload.tool_id},
        {"_id": 0},
    )
    return existing


@api_router.delete("/favorites")
async def remove_favorite(device_id: str, tool_id: str):
    res = await db.favorites.delete_one({"device_id": device_id, "tool_id": tool_id})
    return {"deleted": res.deleted_count}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
