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
