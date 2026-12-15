# Project report — KitchenOps

## 1. The product

**KitchenOps** (`com.anilaydeniz.kitchenops`) is a mobile and web operations platform built for commercial restaurant and cafe kitchens serving roughly 100 to 400 covers per day. In a September 2026 field survey of 20 independent kitchens in Istanbul, 18 relied on manual clipboards or late-night WhatsApp messages for stock checks, and 16 had experienced emergency ingredient stockouts during live service in the previous two weeks, losing an estimated 8% to 12% of monthly revenue to spoilage and unrecorded portioning.

KitchenOps serves line chefs, kitchen managers, and purchasing staff. Line chefs log prepared dish portions on mobile so raw ingredients deduct automatically from pantry stock based on recipe bills of materials, check 48-hour First-In First-Out (FIFO) spoilage alerts, record inbound deliveries via camera barcode scanning, and ask an AI kitchen assistant about stock levels and recipes. Managers monitor inventory, review draft replenishment purchase orders, and verify audit trails on both mobile and web.

- **Store status / link:** Primary release target is **Huawei AppGallery** (`S1` developer verification applied `2026-12-14`, `Developer ID 30090000040484983`), with Google Play Closed Testing (`1.0.11 (13)`) active in parallel; the public store link will be finalized here upon S6 publication.

## 2. The requirements

Ten requirements were defined and tracked in `week02/requirements.json`: six `must`, three `should`, and one `could`.

- **Built `must` requirements:**
  - `REQ-001` — Passwordless authentication using an e-mail address and a 4-digit OTP code (no stored passwords), plus a one-tap Demo review login.
  - `REQ-002` — Mobile dish portion logging (`POST /prep/portions`) with automatic recipe BOM ingredient deduction and audit tracking.
  - `REQ-003` — Automatic replenishment purchase order generation (`GET /orders/replenish`, `POST /orders/dispatch`) whenever stock falls below its safety buffer (e.g., Cooking Cream 35% below 5.0 L).
  - `REQ-006` — Responsive mobile usability at ~390 px screen width without horizontal scrolling.
  - `REQ-009` — Authenticated AI kitchen assistant chatbot (`POST /chat`) with a 20-message daily user quota.
  - `REQ-010` — In-app reporting of inaccurate or harmful AI assistant answers (`POST /chat/report`).
- **Built `should` and `could` requirements:** `REQ-004` (FIFO batch expiry tracking with 48-hour spoilage warnings), `REQ-005` (mobile inbound goods receiving with barcode camera intake), `REQ-007` (mobile-to-web stock synchronization), and `REQ-008` (fast stock and catalog API responses).
- **Changes and why (`PROPOSAL.md` Change log):**
  - `CR-01` (2026-10-28): Classified all test cases by execution mode (`server`, `web`, `manual`) to align automated server testing with live endpoints.
  - `CR-02` (2026-11-17): Added `REQ-009` (`POST /chat`) to give chefs natural-language stock and recipe assistance.
  - `CR-03` (2026-11-28): Added four mock-LLM server chatbot tests (`TC-009-02` to `TC-009-05`) for deterministic CI verification.
  - `CR-04` (2026-11-28): Added `REQ-010` (`POST /chat/report`) to comply with Google Play's AI-generated content reporting policy.
  - Week 11 pre-review additions (2026-12-11 to 2026-12-13): Added authenticated account deletion (`POST /auth/delete-account`), standalone web deletion (`/web/delete-account.html`), an in-app Privacy Policy link, and a first-use AI data-sharing permission sheet (`1.0.11 (13)`).

## 3. The architecture

```mermaid
flowchart LR
  store["App Store / Closed Test<br/>(com.anilaydeniz.kitchenops)"] -.->|installs Android app| phone["Phone: KitchenOps Mobile App<br/>(React Native / Expo, 13 screens)"]
  browser["Web Browser<br/>(Manager Web Client & Web Deletion)"] -->|HTTPS| server["Server: FastAPI Backend<br/>(Render Free: kitchenops-api-ekg4.onrender.com)"]
  phone -->|HTTPS, JSON + Bearer Token| server
  server -->|File I/O, JSON| db[("Storage: server/data/kitchenops_db.json<br/>(Render ephemeral disk)")]
  server -->|HTTPS, JSON| llm["LLM API: Google Gemini<br/>(gemini-flash-lite-latest / gemini-flash-latest)"]
  server -->|HTTPS REST / SMTP fallback| mail["E-mail Service: Brevo<br/>(api.brevo.com/v3/smtp/email)"]
```

- **Backend host:** Python 3.13 FastAPI API (`course_login.py`, `prep.py`, `orders.py`, `chat.py`, `account.py`) running on **Render Free** (`https://kitchenops-api-ekg4.onrender.com`). It also mounts the static web client at `/web` (including `/web/delete-account.html`).
- **Storage:** JSON state file (`server/data/kitchenops_db.json`) managed by `server/storage.py`. Because Render's free tier uses an ephemeral disk, restarting the instance resets modified data back to initial seed inventory.
- **LLM API:** **Google Gemini API** (Google LLC) called server-side from `server/chat.py`. Only the user's question and non-personal kitchen stock/recipe context are sent; e-mail addresses and bearer tokens are never forwarded, and `LLM_API_KEY` stays strictly in Render's encrypted environment variables.
- **E-mail service:** **Brevo HTTPS REST API** on port 443 (with SMTP fallback) delivers 4-digit OTP login codes reliably despite Render Free blocking ports 587 and 465.

## 4. The tests

The baseline suite in `week04/test_cases.json` defines **20 test cases** (15 `server`, 2 `web`, 3 `manual`). Combined with the 10 course login contract tests and 3 account deletion tests, **42 pytest tests** pass automatically in CI (`course_tests` and `server/tests`), reaching **85% server code coverage** in Week 9.

During the **Week 9 beta test** (`1.0.1 (2)` and `1.0.2 (3)`), **11 testers** (5 classmates in lecture and 6 outside testers) logged **48 test runs** in `week09/beta_runs.json` across two rounds (`44 pass`, `4 fail`, `0 blocked`; 40 pass and 4 fail in Round 1, followed by 4 passing re-tests in Round 2). All **4 logged bugs** in `week09/bug_list.json` (`2 medium`, `2 low`) were fixed:
1. `BUG-01` (low): System navigation bar overlapped bottom action buttons on older 16:9 small screens — fixed with safe-area bottom padding (`af917a3`).
2. `BUG-02` (medium): Virtual soft keyboard partially covered the AI Chat message input bar — fixed with keyboard-aware padding in `mobile/ChatScreen.js` (`af917a3`).
3. `BUG-03` (medium): AI Chat failed with HTTP 503 when the upstream Gemini API timed out — fixed with timeout handling and fallback kitchen heuristics (`af917a3`, `c9c1202`).
4. `BUG-04` (low): Portion stepper counter did not reset back to 1 pax after confirming a preparation batch — fixed in `mobile/PrepScreen.js` (`af917a3`, `c9c1202`).

In **Week 11**, my checklist (`§A`), critical reviewer analysis (`§B`), and peer pre-review (`#19`, by `220504031`) identified missing in-app/web account deletion, missing in-app privacy policy link, and incomplete Play Console Data safety declarations. All were resolved in `1.0.9 (11)` (`#22`), followed by the mandatory first-use AI data-sharing permission sheet and Android card shadow polish in `1.0.11 (13)` (`#24`).

## 5. The user acceptance

In **Week 10**, UAT was conducted with **4 participants** (`week10/uat_report_10.md`): 1 in-person rehearsal (Özge on `1.0.4 (6)`) and 3 external testers via video call (Ali A., Selahattin A., and Gönül Y. on Google Play `1.0.6 (8)`). Across **6 UAT scenarios** (`UAT-01` to `UAT-06`), **12 total runs** completed with **11 `done`**, **1 `done with help`** (`UAT-05`, locating the AI Report button), and **0 `not done`**.

- **Decisions:** All five functional `must` requirements (`REQ-001`, `REQ-002`, `REQ-003`, `REQ-009`, `REQ-010`) were **accepted**.
- Between rehearsal (`1.0.4 (6)`) and external UAT (`1.0.6 (8)`), all placeholder screens were replaced with the full 13-screen mobile client (including `expo-camera` barcode scanning and refined Prep/Order screens). External users praised the live portion-to-stock tracking (*"Stok takibi kısmı çok kullanışlı, özellikle yoğun saatlerde hayat kurtarır"*).

## 6. The store

- **S1 (2026-10-14):** Verified my personal Google Play developer account (`Anil Aydeniz`).
- **S2 (2026-10-29):** Registered `KitchenOps` (`com.anilaydeniz.kitchenops`) in Play Console.
- **S3 (2026-11-21):** Published first closed testing build `1.0.0 (1)` with 12 testers (6 classmates and 6 outside testers) and live GitHub Gist privacy policy.
- **S4 (2026-11-28):** Ran structured beta testing on `1.0.1 (2)` and shipped all 4 bug fixes in `1.0.2 (3)`.
- **S5 (2026-12-05 to 2026-12-13):** Completed the 14-day closed testing requirement across builds `1.0.8 (10)`, `1.0.9 (11)` (account deletion, privacy link, Data safety updates — `#22`), and `1.0.11 (13)` (AI data-sharing permission sheet — `#24`). Applied for Google Play production access on `2026-12-13` (day 14/14).
- **Store refusal & fallback (2026-12-14):** Google Play refused the initial production access request. To ensure public availability before the deadline, I initiated individual developer verification on **Huawei AppGallery** (`Developer ID 30090000040484983`, no 14-day closed test requirement) on `2026-12-14` while keeping Google Play closed testing active. S6 will be recorded once the public listing goes live.

## 7. My use of AI assistants

I used Antigravity while building the FastAPI routes, the 13-screen Expo app, the Gemini and Brevo parts, and the Week 11 account deletion and privacy changes. To check its work, I ran pytest and ruff, looked through EAS build logs, installed builds on my Galaxy J7 Prime and Tecno Spark 7, and checked official Google and Render pages myself. In Week 11 it told me Google Play wanted an apk under Apple rule 5.1.2(i) instead of an aab, and an early 1.0.9 build also failed with a duplicate JSX SyntaxError in LoginScreen.js.

## 8. What I learned

Starting over on KitchenOps, I would connect PostgreSQL or Supabase right away instead of using a JSON file, put in account deletion and AI consent earlier, and check a backup store like Huawei AppGallery sooner. Right now it still sleeps on Render Free and resets kitchenops_db.json on restart because of ephemeral disk, needs internet with no offline support, and does not have real ERP/POS integrations or role-based permissions. Real phone testing showed me how easily a small store rule or hosting limit can hold up a working app.



