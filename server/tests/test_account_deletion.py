"""server/tests/test_account_deletion.py: tests for POST /auth/delete-account and web deletion page."""

from fastapi.testclient import TestClient

from server import chat, course_login
from server.main import app

client = TestClient(app)


def _login_helper(email: str) -> str:
    course_login._pending.clear()
    course_login._wrong.clear()
    course_login._locked_until.clear()
    res_code = client.post("/auth/code", json={"email": email})
    assert res_code.status_code == 200
    code = course_login._pending[email.lower()].code
    res_tok = client.post("/auth/token", json={"email": email, "code": code})
    assert res_tok.status_code == 200
    return res_tok.json()["token"]


def test_delete_account_requires_auth():
    res = client.post("/auth/delete-account")
    assert res.status_code == 401


def test_delete_account_revokes_session_and_clears_user_data():
    email = "delete_test_chef@kitchenops.internal"
    token = _login_helper(email)
    chat.USER_MESSAGE_COUNTS[email] = 5

    res = client.post(
        "/auth/delete-account",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["deleted"] is True
    assert body["email"] == email
    assert email not in chat.USER_MESSAGE_COUNTS

    # Token must immediately be revoked after account deletion
    res_me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 401


def test_web_delete_account_page_served():
    res = client.get("/web/delete-account.html")
    assert res.status_code == 200
    assert "Delete Your KitchenOps Account" in res.text
