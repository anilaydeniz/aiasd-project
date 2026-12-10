"""server/account.py: In-app and web account deletion endpoint (Google Play User Data policy / REQ-001)."""

from fastapi import APIRouter, Depends

from server import chat, course_login
from server.course_login import current_user
from server.storage import load_db, save_state

router = APIRouter()


@router.post("/auth/delete-account")
def delete_account(user: str = Depends(current_user)) -> dict:
    """Permanently delete the authenticated user's session tokens and stored usage/report records."""
    normalized = user.strip().lower()

    # 1. Remove user's chat quota and submitted reports from memory and disk
    chat.USER_MESSAGE_COUNTS.pop(user, None)
    chat.USER_MESSAGE_COUNTS.pop(normalized, None)

    db = load_db()
    counts = db.get("user_message_counts", {})
    counts.pop(user, None)
    counts.pop(normalized, None)

    reports = [
        rep
        for rep in db.get("reports", [])
        if str(rep.get("user", "")).strip().lower() != normalized
    ]
    save_state(user_message_counts=counts, reports=reports)

    # 2. Revoke all active session tokens and login state for this email
    tokens_to_remove = [
        tok
        for tok, email in list(course_login._tokens.items())
        if email.strip().lower() == normalized
    ]
    for tok in tokens_to_remove:
        course_login._tokens.pop(tok, None)

    course_login._pending.pop(normalized, None)
    course_login._wrong.pop(normalized, None)
    course_login._locked_until.pop(normalized, None)

    return {
        "deleted": True,
        "email": user,
        "message": "Account and associated kitchen data have been permanently deleted.",
    }
