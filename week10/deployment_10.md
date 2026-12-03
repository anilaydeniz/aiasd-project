# Week 10 — Deployment diagram

## The diagram

```mermaid
flowchart LR
  store["Google Play Store<br/>(com.anilaydeniz.kitchenops)"] -.->|installs Android app| phone["Phone: KitchenOps Mobile App<br/>(React Native / Expo)"]
  browser["Web Browser<br/>(Manager Web Client)"] -->|HTTPS| server["Server: FastAPI Backend<br/>(Render: kitchenops-api-ekg4.onrender.com)"]
  phone -->|HTTPS, JSON + Bearer Token| server
  server -->|File I/O, JSON| db[("Persistent Storage:<br/>server/data/kitchenops_db.json<br/>on Render disk")]
  server -->|HTTPS, JSON| llm["LLM API: Google Gemini<br/>(gemini-flash-latest)"]
  server -->|HTTPS REST / SMTP fallback| mail["E-mail Service: Brevo<br/>(api.brevo.com/v3/smtp/email)"]
```

## The nodes

| Node | What runs there |
|---|---|
| Google Play Store | Distributes the signed KitchenOps Android bundle (`com.anilaydeniz.kitchenops`) to closed testers and production users. |
| Phone: KitchenOps Mobile App | Runs the 13-screen React Native / Expo client for passwordless OTP login, dish prep depletion, live inventory with camera barcode scanning, FIFO shelf tracking, goods receiving, purchase orders, audit history, and AI chat. |
| Web Browser | Loads the static HTML/CSS/JS manager web client mounted at `/web` on the FastAPI server for login, pantry overview, prep logging, and order dispatch. |
| Server: FastAPI Backend (Render) | Hosts the Python 3.13 FastAPI REST API (`course_login.py`, `prep.py`, `orders.py`, `chat.py`) 24/7 over HTTPS, handling authentication, BOM stock deductions, replenishment orders, AI chat quotas, and answer reports. |
| Persistent Storage (`kitchenops_db.json`) | Stores active ingredient inventory levels, supplier purchase orders, per-user daily AI message counts, and submitted AI answer reports on the Render server filesystem via `server/storage.py`. |
| LLM API: Google Gemini | Processes authenticated chef kitchen queries forwarded by `server/chat.py` using the `gemini-flash-latest` model over HTTPS. |
| E-mail Service: Brevo | Delivers 4-digit passwordless login verification codes to staff e-mail addresses over Brevo's HTTPS REST API (`api.brevo.com/v3/smtp/email`), with standard SMTP configured as a fallback. |

## The key of the LLM API

The Gemini API key (`LLM_API_KEY`) is never stored in source code, mobile builds, or the Git repository; it is kept exclusively in Render's encrypted Environment Variables dashboard on the backend server and read at runtime by `server/chat.py` via `os.getenv("LLM_API_KEY")`.
