# KitchenOps — commercial kitchen inventory depletion and smart restock logistics

## Components

| Component | What it does | REQ |
|---|---|---|
| Server: login (`server/course_login.py`, `server/main.py`) | Sends a 4-digit code via Brevo HTTPS REST API (SMTP fallback), verifies it (plus review account bypass), and issues a Bearer session token | REQ-001 |
| Server: inventory & recipes (`server/prep.py`) | Depletes raw ingredient stocks based on recipe bills of materials when dish preparations are logged and serves live inventory levels | REQ-002, REQ-004 |
| Server: restock logistics (`server/orders.py`) | Monitors ingredient safety thresholds and manages replenishment purchase orders and supplier dispatch | REQ-003, REQ-005 |
| Server: AI chat & moderation (`server/chat.py`) | Answers chef pantry queries via Google Gemini API (`gemini-flash-latest`) with 20 msg/day quota and records user answer reports | REQ-009, REQ-010 |
| Persistent storage (`server/storage.py`) | Stores active stock counts, supplier purchase orders, daily chat quotas, and AI reports in `server/data/kitchenops_db.json` on the Render server disk | REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-009, REQ-010 |
| Mobile client (`mobile/`, via Google Play) | React Native / Expo 13-screen Android app providing login, dashboard, prep depletion, live inventory with camera barcode scanner, FIFO tracker, goods receiving, purchase orders, audit log, and AI chat | REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-009, REQ-010 |
| Web client (`web/`, mounted at `/web`) | Static HTML/CSS/JS client served by FastAPI on Render for manager login, live stock viewing, prep logging, and supplier purchase order dispatch | REQ-001, REQ-002, REQ-003, REQ-006, REQ-007 |

## Architecture

```mermaid
flowchart TB
    subgraph Clients["Presentation Layer (Clients)"]
        direction LR
        play_store["Google Play Store (com.anilaydeniz.kitchenops)"]
        chef_mobile["Mobile Client (React Native / Expo Android App)"]
        mgr_web["Web Client (Browser at /web)"]
    end

    subgraph Backend["Application Layer (FastAPI Server on Render)"]
        direction TB
        server_login["Server: Login (/auth/code, /auth/token, /auth/me)"]
        server_inventory["Server: Inventory & Recipes (/prep/portions, /inventory/levels)"]
        server_restock["Server: Restock Logistics (/orders/replenish, /orders/dispatch)"]
        server_chat["Server: AI Chat & Reporting (/chat, /chat/report)"]
    end

    subgraph Storage["Data & External Services Layer"]
        direction LR
        db[("Persistent Storage (server/data/kitchenops_db.json)")]
        email_svc["Brevo E-mail Service (HTTPS REST / SMTP fallback)"]
        llm_api["Google Gemini LLM API (gemini-flash-latest)"]
    end

    %% Store distribution
    play_store -.->|"Installs Android app"| chef_mobile

    %% Client to Server interactions
    chef_mobile -->|"1. Request code & submit OTP"| server_login
    chef_mobile -->|"2. Log prepared dish portions (REQ-002)"| server_inventory
    chef_mobile -->|"3. Scan & record received deliveries (REQ-005)"| server_inventory
    chef_mobile -->|"4. Ask kitchen questions (REQ-009)"| server_chat
    mgr_web -->|"1. Manager login & token verification"| server_login
    mgr_web -->|"2. Inspect real-time stock levels & burn rate"| server_inventory
    mgr_web -->|"3. Review & dispatch supplier purchase orders (REQ-003)"| server_restock

    %% Internal server engine interactions
    server_inventory -->|"Triggers restock check on threshold breach"| server_restock
    server_login -->|"Sends 4-digit OTP code"| email_svc
    server_chat -->|"Context-aware prompt dispatch"| llm_api

    %% Server to Database persistence
    server_login -->|"Persists sessions & tokens"| db
    server_inventory -->|"Deducts ingredient counts & updates FIFO lots"| db
    server_restock -->|"Appends items to pending POs"| db
    server_chat -->|"Reads stock context & records daily quotas"| db
```

## Component Responsibilities and Interface Contracts

### 1. Server: Login (`server/routes/auth.py` / `server/main.py`)
* **Responsibility:** Implements passwordless authentication under REQ-001. Dispatches temporary 4-digit verification codes to authorized restaurant personnel e-mail addresses, verifies submitted OTP codes within a 10-minute validity window, and issues Bearer session tokens.
* **Interfaces:** `POST /auth/code`, `POST /auth/token`, `GET /auth/me`.
* **Security Constraints:** Rate limits code requests to 1 request per minute (HTTP 429), strictly avoids storing plain passwords, and rejects expired codes with HTTP 401.

### 2. Server: Inventory & Recipes (`server/prep.py`)
* **Responsibility:** Houses the core Bill of Materials (BOM) stock depletion calculation engine under REQ-002 and REQ-004. When line chefs confirm dish completion on mobile, it calculates component ingredient weights, resolves active FIFO lot batches, and deducts the appropriate quantities in an atomic transaction.
* **FIFO Logic:** Perishable ingredients draw sequentially from the oldest unexpired lot to prevent kitchen spoilage waste. Emits audit logs with timestamp, operator ID, and exact depleted quantities.

### 3. Server: Restock Logistics (`server/orders.py`)
* **Responsibility:** Continuously evaluates inventory levels against configured safety thresholds under REQ-003 and REQ-005. When an ingredient's count falls below safety minimums (e.g., cooking cream dropping below 5 liters), it automatically appends calculated reorder increments (e.g., +20 liters) to the pending wholesale supplier purchase order sheet.
* **Supplier Dispatch:** Aggregates restock entries into itemized purchase orders for single-click manager approval and wholesale email dispatch.

### 4. Server: AI Chat Assistant & Content Reporting (`server/chat.py`)
* **Responsibility:** Implements the conversational kitchen assistant under REQ-009 and user answer reporting under REQ-010. Answers chef queries with current pantry levels, low-stock warnings, and recipe formulations using the Google Gemini REST API (`gemini-flash-latest`).
* **Security and Quota:** Requires authenticated Bearer token (HTTP 401), reads `LLM_API_KEY` solely from Render environment variables, limits each chef to 20 messages per calendar day (HTTP 429), persists answer reports via `POST /chat/report`, and handles upstream LLM failures within a strict 20-second timeout.

### 5. Server: Data Persistence Across Restarts (§5.2)
* **Persistent Storage File:** Server data persists across server process restarts in `server/data/kitchenops_db.json` on the Render server disk (ingredient stock inventory, active purchase orders, daily chat quota counters, and AI reports).

### 6. Mobile Client (`mobile/`)
* **Target Viewport:** Calibrated for Android mobile screens approximately 390 px wide under REQ-006, distributed via Google Play (`com.anilaydeniz.kitchenops`).
* **Screens:** `LoginScreen.js` (REQ-001 + Demo review login), `DashboardScreen.js`, `PrepScreen.js` (REQ-002 + Success & Revert), `InventoryScreen.js` (with `expo-camera` barcode scanner), `FifoScreen.js` (REQ-004 + Waste sheet), `ReceivingScreen.js` (REQ-005 + crate barcode scanner), `OrderScreen.js` (REQ-003 + Dispatched), `AuditScreen.js`, and `ChatScreen.js` (REQ-009, REQ-010) wired in `App.js`.

### 7. Web Client (`web/`)
* **Target Viewport:** Desktop and tablet dashboards for restaurant managers.
* **Usage Context:** Provides real-time visual pantry status, consumption analytics, recipe margin breakdowns, and supplier PO dispatch workflows under REQ-007.
