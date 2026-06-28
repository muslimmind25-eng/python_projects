"""End-to-end backend tests for AI Scale Studio API.

Tests are ordered to share state across the full content pipeline:
health -> topics -> scripts -> SEO -> voiceover -> captions -> thumbnails -> projects CRUD -> stats.
"""

import base64
import os
import time

import pytest
import requests


# ---- Shared state across the test session ----
STATE = {
    "topic": None,
    "script": None,
    "voiceover_job_id": None,
    "project_id": None,
}

LONG_TIMEOUT = 90
TTS_TIMEOUT = 90
IMG_TIMEOUT = 180


# ---------- Health ----------
class TestHealth:
    def test_root(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/", timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("status") == "ok"
        assert data.get("app") == "AI Scale Studio"


# ---------- Topic Generator ----------
class TestTopics:
    def test_topics_generate(self, api_client, base_url):
        payload = {
            "niche": "AI tools",
            "audience": "US students and professionals",
            "vibe": "energetic, beginner-friendly",
            "count": 5,
        }
        r = api_client.post(f"{base_url}/api/topics/generate", json=payload, timeout=LONG_TIMEOUT)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "topics" in data and isinstance(data["topics"], list)
        assert len(data["topics"]) >= 3
        first = data["topics"][0]
        for f in ["title", "hook", "angle", "seo_score", "estimated_search_volume"]:
            assert f in first, f"Missing field: {f}"
        assert isinstance(first["seo_score"], int)
        STATE["topic"] = first["title"]


# ---------- Script Generator ----------
class TestScripts:
    def test_script_generate(self, api_client, base_url):
        topic = STATE.get("topic") or "Top 5 AI tools that save you 10 hours a week"
        payload = {"topic": topic, "target_length_min": 4}
        r = api_client.post(f"{base_url}/api/scripts/generate", json=payload, timeout=LONG_TIMEOUT)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data.get("script"), str) and len(data["script"]) > 100
        assert data.get("word_count", 0) > 0
        # Sections present
        sections = data.get("sections", {})
        for key in ["HOOK", "INTRO", "MAIN CONTENT", "CTA", "OUTRO"]:
            assert key in sections, f"Missing section: {key}"
        STATE["script"] = data["script"]


# ---------- SEO ----------
class TestSEO:
    def test_seo_generate(self, api_client, base_url):
        topic = STATE.get("topic") or "AI productivity tools"
        r = api_client.post(
            f"{base_url}/api/seo/generate", json={"topic": topic}, timeout=LONG_TIMEOUT
        )
        assert r.status_code == 200, r.text
        data = r.json()
        for f in ["title", "description", "tags", "keywords", "hashtags"]:
            assert f in data, f"Missing field: {f}"
        assert isinstance(data["tags"], list) and len(data["tags"]) >= 5
        assert isinstance(data["keywords"], list) and len(data["keywords"]) >= 3
        assert isinstance(data["hashtags"], list) and len(data["hashtags"]) >= 3


# ---------- Voiceover ----------
class TestVoiceover:
    def test_voiceover_generate_male_onyx(self, api_client, base_url):
        payload = {
            "text": "Hello and welcome to AI Scale Labs. Today we explore three AI tools that change everything.",
            "voice_gender": "male",
        }
        r = api_client.post(
            f"{base_url}/api/voiceover/generate", json=payload, timeout=TTS_TIMEOUT
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("job_id")
        assert data.get("voice") == "onyx", f"male should map to onyx, got {data.get('voice')}"
        assert data.get("audio_url", "").endswith(f"/api/voiceover/{data['job_id']}/audio")
        # Audio base64 must decode to >10KB
        raw = base64.b64decode(data["audio_base64"])
        assert len(raw) > 10 * 1024, f"audio too small: {len(raw)} bytes"
        STATE["voiceover_job_id"] = data["job_id"]

    def test_voiceover_generate_female_nova(self, api_client, base_url):
        payload = {"text": "Quick test.", "voice_gender": "female"}
        r = api_client.post(
            f"{base_url}/api/voiceover/generate", json=payload, timeout=TTS_TIMEOUT
        )
        assert r.status_code == 200, r.text
        assert r.json().get("voice") == "nova"

    def test_voiceover_audio_endpoint(self, api_client, base_url):
        jid = STATE.get("voiceover_job_id")
        assert jid, "voiceover_job_id missing — earlier test failed"
        r = api_client.get(f"{base_url}/api/voiceover/{jid}/audio", timeout=30)
        assert r.status_code == 200
        ct = r.headers.get("content-type", "")
        assert "audio/mpeg" in ct, f"unexpected content-type: {ct}"
        assert len(r.content) > 5 * 1024


# ---------- Captions ----------
class TestCaptions:
    def test_captions_generate(self, api_client, base_url):
        jid = STATE.get("voiceover_job_id")
        assert jid, "voiceover_job_id missing — earlier test failed"
        r = api_client.post(
            f"{base_url}/api/captions/generate",
            json={"voiceover_job_id": jid},
            timeout=LONG_TIMEOUT,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data.get("segments"), list)
        assert isinstance(data.get("srt"), str) and len(data["srt"]) > 0


# ---------- Thumbnails ----------
class TestThumbnails:
    def test_thumbnail_generate(self, api_client, base_url):
        payload = {
            "prompt": "Glowing brain made of circuits beside the text AI Tools 2026",
            "num_variants": 1,
        }
        r = api_client.post(
            f"{base_url}/api/thumbnails/generate", json=payload, timeout=IMG_TIMEOUT
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("job_id")
        imgs = data.get("images_base64", [])
        assert len(imgs) == 1
        raw = base64.b64decode(imgs[0])
        # PNG magic bytes
        assert raw[:4] == b"\x89PNG" or len(raw) > 10_000, "image not png or too small"
        assert len(raw) > 10_000


# ---------- Projects CRUD ----------
class TestProjectsCRUD:
    def test_create_project(self, api_client, base_url):
        payload = {
            "title": "TEST_AI Scale project",
            "topic": STATE.get("topic") or "AI Tools",
            "script": (STATE.get("script") or "")[:500],
            "status": "draft",
        }
        r = api_client.post(f"{base_url}/api/projects", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "_id" not in data, "Mongo _id leaked into response"
        assert data["id"] and data["title"] == "TEST_AI Scale project"
        assert data["status"] == "draft"
        STATE["project_id"] = data["id"]

    def test_list_projects(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/projects", timeout=30)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        if items:
            assert "_id" not in items[0]
        ids = [p["id"] for p in items]
        assert STATE["project_id"] in ids

    def test_get_project(self, api_client, base_url):
        pid = STATE["project_id"]
        r = api_client.get(f"{base_url}/api/projects/{pid}", timeout=30)
        assert r.status_code == 200
        assert "_id" not in r.json()

    def test_update_project(self, api_client, base_url):
        pid = STATE["project_id"]
        r = api_client.put(
            f"{base_url}/api/projects/{pid}",
            json={"status": "published"},
            timeout=30,
        )
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "published"
        # GET to verify
        g = api_client.get(f"{base_url}/api/projects/{pid}", timeout=30)
        assert g.json()["status"] == "published"

    def test_delete_project(self, api_client, base_url):
        pid = STATE["project_id"]
        r = api_client.delete(f"{base_url}/api/projects/{pid}", timeout=30)
        assert r.status_code == 200
        assert r.json().get("deleted") == 1
        g = api_client.get(f"{base_url}/api/projects/{pid}", timeout=30)
        assert g.status_code == 404


# ---------- Stats ----------
class TestStats:
    def test_stats(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/stats", timeout=30)
        assert r.status_code == 200
        data = r.json()
        for f in ["videos_generated", "voiceovers", "thumbnails", "hours_saved"]:
            assert f in data
            assert isinstance(data[f], int)
