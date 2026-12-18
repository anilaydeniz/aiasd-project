"""Tests for web client Demo button and review account code transition (Issue #29)."""

from fastapi.testclient import TestClient

from server import course_login
from server.main import app

client = TestClient(app)


def test_web_login_has_demo_button_and_runtime_config(monkeypatch):
    monkeypatch.setenv("AIASD_REVIEW_EMAIL", "demo@example.test")
    monkeypatch.setenv("AIASD_REVIEW_CODE", "1234")

    page = client.get("/web/login.html")
    assert page.status_code == 200
    assert 'id="btn-demo"' in page.text
    assert ">Demo<" in page.text
    assert "demo@example.test" not in page.text
    assert "1234" not in page.text

    cfg = client.get("/web/demo-config.js")
    assert cfg.status_code == 200
    assert "demo@example.test" in cfg.text
    assert "1234" in cfg.text


def test_review_account_accepts_1234_and_previous_store_code(monkeypatch):
    course_login.reset_for_tests()
    monkeypatch.setenv("AIASD_REVIEW_EMAIL", "demo@example.test")
    monkeypatch.setenv("AIASD_REVIEW_CODE", "1234")
    monkeypatch.setenv("AIASD_REVIEW_CODE_PREV", "2468")

    # New standard code 1234 works
    res_new = client.post("/auth/token", json={"email": "demo@example.test", "code": "1234"})
    assert res_new.status_code == 200
    token_new = res_new.json()["token"]
    me_new = client.get("/auth/me", headers={"Authorization": f"Bearer {token_new}"})
    assert me_new.status_code == 200
    assert me_new.json()["email"] == "demo@example.test"

    # Previous store build code still works until next build is live
    res_prev = client.post("/auth/token", json={"email": "demo@example.test", "code": "2468"})
    assert res_prev.status_code == 200
    assert "token" in res_prev.json()

    # Wrong code for review account still fails with 401
    res_wrong = client.post("/auth/token", json={"email": "demo@example.test", "code": "9999"})
    assert res_wrong.status_code == 401

    # Non-review user cannot log in with 1234
    res_other = client.post("/auth/token", json={"email": "other@example.test", "code": "1234"})
    assert res_other.status_code == 401


def test_web_client_parity_chat_delete_account_and_privacy():
    login_html = client.get("/web/login.html")
    assert login_html.status_code == 200
    assert "Privacy Policy" in login_html.text

    home_html = client.get("/web/home.html")
    assert home_html.status_code == 200
    assert "chat.html" in home_html.text
    assert "Delete Account" in home_html.text
    assert "/auth/delete-account" in home_html.text
    assert "Privacy Policy" in home_html.text
    assert "stock-cream" in home_html.text

    chat_html = client.get("/web/chat.html")
    assert chat_html.status_code == 200
    assert "AI Data Sharing Permission" in chat_html.text
    assert "AI answer" in chat_html.text
    assert "/chat/report" in chat_html.text
    assert "Privacy Policy" in chat_html.text


def test_prep_all_recipes_sync_inventory_and_unique_tx_ids():
    from server.course_login import current_user
    from server.prep import INVENTORY

    INVENTORY["pasta"] = 50.0
    INVENTORY["tomato_sauce"] = 30.0
    INVENTORY["cooking_cream"] = 3.5
    app.dependency_overrides[current_user] = lambda: "chef@kitchenops.internal"
    try:
        r1 = client.post("/prep/portions", json={"recipe_id": "penne_arrabbiata", "portions": 2})
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["inventory"]["pasta"] == 49.78
        assert d1["inventory"]["tomato_sauce"] == 29.82

        r2 = client.post("/prep/portions", json={"recipe_id": "creamy_fettuccine", "portions": 2})
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["audit_log_id"] != d1["audit_log_id"]
        assert d2["inventory"]["cooking_cream"] == 3.4

        levels = client.get("/inventory/levels")
        assert levels.status_code == 200
        assert levels.json()["items"]["pasta"] == d2["inventory"]["pasta"]
        assert levels.json()["items"]["cooking_cream"] == 3.4
    finally:
        app.dependency_overrides.clear()


def test_chat_what_expires_soon_answers_with_fifo_batches(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    headers = course_login.auth_header_for_tests(client, "chef_fifo_check@example.edu.tr")
    r = client.post("/chat", json={"message": "What expires soon?"}, headers=headers)
    assert r.status_code == 200
    reply = r.json()["reply"]
    assert "LOT-8821" in reply
    assert "36 hours" in reply
    assert "Mozzarella" in reply
