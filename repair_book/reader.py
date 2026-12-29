"""Reads the handwriting: one picture and one question to Claude, with the shop's own key from Repair Book Settings.
Without a key, or when anything goes wrong, there is no answer and staff name the lines themselves."""
from __future__ import annotations

import base64
import json
import re

import frappe
from frappe.utils import cint, nowdate

SETTINGS, SECONDS = "Repair Book Settings", 50


def _key() -> str:
    return frappe.get_cached_doc(SETTINGS).get_password("claude_key", raise_exception=False) or ""


def ready() -> bool:
    return bool(cint(frappe.get_cached_doc(SETTINGS).read_handwriting) and _key())


def _one_more() -> bool:
    """Counts today's pictures, so that a mistake cannot cost more than a day's limit. 0 = no limit."""
    most = cint(frappe.get_cached_doc(SETTINGS).reads_a_day)
    key = frappe.cache.make_key(f"repair_book_reads:{nowdate()}")
    now = frappe.cache.incr(key)
    frappe.cache.expire(key, 100_000)
    return not most or now <= most


def read(jpeg: bytes, prompt: str) -> dict | None:
    if not _one_more():
        frappe.log_error("Repair book: the limit of handwriting pictures for today is reached")
        return None
    import anthropic
    picture = {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(jpeg).decode()}}
    try:
        answer = anthropic.Anthropic(api_key=_key(), timeout=SECONDS / 2, max_retries=1).messages.create(
            model=frappe.get_cached_doc(SETTINGS).model or "claude-sonnet-5-5", max_tokens=6000, system=prompt,
            messages=[{"role": "user", "content": [picture, {"type": "text", "text": "Read this page and answer with the JSON object only."}]}],
            thinking={"type": "adaptive"}, output_config={"effort": "low"})
    except Exception as exc:   # no credit, a wrong key, no internet: the office sees why, the tablet goes on without it
        frappe.log_error("Repair book: the handwriting was not read", f"{type(exc).__name__} {getattr(exc, 'status_code', '')}")
        return None
    return parse_json("\n".join(b.text for b in answer.content if b.type == "text"))


def parse_json(text: str) -> dict | None:
    """The JSON object of the answer; a model sometimes puts it in a code fence or a word before it."""
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", str(text or "").strip())
    at = text.find("{")
    try:
        value = json.JSONDecoder().raw_decode(text[at:])[0] if at >= 0 else None
    except ValueError:
        return None
    return value if isinstance(value, dict) else None
