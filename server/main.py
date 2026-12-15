"""
server/main.py: the server of your project (FastAPI).
AIASD · Atlas University · Fall 2026-27 · Week 5

Run it from the root of your repository:

    uvicorn server.main:app --reload

then open http://127.0.0.1:8000/docs in the browser: FastAPI lists every endpoint there,
and you can try each one. Stop the server with Ctrl+C.

The rule of this file: every endpoint here is a row of week05/api.md, with the same method
and the same path, and every row of week05/api.md is an endpoint here. The checker
compares the two.
"""

import json
import os
import secrets
import urllib.request
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles

from server import account, chat, course_login, orders, prep

# --- Brevo HTTPS Email Delivery Bridge (REQ-001) ---
_orig_deliver = course_login._deliver


def _send_brevo_api(email: str, code: str, app_name: str) -> bool:
    api_key = os.environ.get("BREVO_API_KEY")
    if not api_key:
        return False
    url = "https://api.brevo.com/v3/smtp/email"
    headers = {
        "accept": "application/json",
        "api-key": api_key.strip(),
        "content-type": "application/json",
    }
    sender_email = os.environ.get("SMTP_FROM") or "anilaydeniz76@gmail.com"
    payload = {
        "sender": {"name": app_name, "email": sender_email},
        "to": [{"email": email}],
        "subject": f"Your login code for {app_name}",
        "htmlContent": (
            f"<p>Your login code for <strong>{app_name}</strong> is <strong>{code}</strong>. "
            "It is valid for 10 minutes.</p>"
        ),
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return resp.status in (200, 201)


def _custom_deliver(email: str, code: str) -> None:
    # 1. During course tests / CI: write to code file
    if os.environ.get("AIASD_CODE_FILE"):
        return _orig_deliver(email, code)

    # 2. Try Brevo HTTPS REST API (guaranteed delivery across cloud / Render free tier):
    if os.environ.get("BREVO_API_KEY"):
        try:
            app_name = course_login._field("app_name", "KitchenOps")
            if _send_brevo_api(email, code, app_name):
                return
        except Exception:
            pass

    # 3. Fallback to standard SMTP:
    try:
        return _orig_deliver(email, code)
    except Exception:
        pass


course_login._deliver = _custom_deliver

app = FastAPI(title="KitchenOps")


@app.middleware("http")
async def _legacy_review_code_bridge(request: Request, call_next):
    """Allow the previous store build's review code until a new build is live (Issue #29)."""
    if request.method == "POST" and request.url.path == "/auth/token":
        review_email = os.environ.get("AIASD_REVIEW_EMAIL", "").strip().lower()
        review_code = os.environ.get("AIASD_REVIEW_CODE", "").strip()
        prev_code = os.environ.get("AIASD_REVIEW_CODE_PREV", "").strip()
        if review_email and review_code and prev_code and prev_code != review_code:
            raw_body = await request.body()
            try:
                payload = json.loads(raw_body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                payload = None
            if isinstance(payload, dict):
                req_email = str(payload.get("email", "")).strip().lower()
                req_code = str(payload.get("code", "")).strip()
                if req_email == review_email and secrets.compare_digest(
                    req_code.encode("utf-8"), prev_code.encode("utf-8")
                ):
                    payload["code"] = review_code
                    rewritten = json.dumps(payload).encode("utf-8")
                    request._body = rewritten

                    async def _receive() -> dict:
                        return {"type": "http.request", "body": rewritten, "more_body": False}

                    request._receive = _receive
    return await call_next(request)


app.include_router(course_login.router)
app.include_router(account.router)
app.include_router(prep.router)
app.include_router(orders.router)
app.include_router(chat.router)


class _WebStaticFiles(StaticFiles):
    """Serves static web files and exposes runtime review credentials to web/login.html."""

    async def get_response(self, path: str, scope) -> Response:
        if path == "demo-config.js":
            email = os.environ.get("AIASD_REVIEW_EMAIL", "").strip().lower()
            code = os.environ.get("AIASD_REVIEW_CODE", "").strip()
            body = f"window.__KITCHENOPS_DEMO__ = {json.dumps({'email': email, 'code': code})};\n"
            return Response(
                content=body,
                media_type="application/javascript",
                headers={"Cache-Control": "no-store"},
            )
        return await super().get_response(path, scope)


WEB = Path(__file__).resolve().parent.parent / "web"
if WEB.is_dir():
    app.mount("/web", _WebStaticFiles(directory=WEB, html=True), name="web")


@app.get("/health")
def health() -> dict:
    """The server is running. A technical endpoint: it serves no requirement."""
    return {"status": "ok"}
