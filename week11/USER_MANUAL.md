# KitchenOps — User Manual

Welcome to **KitchenOps**, a commercial kitchen inventory, dish preparation depletion, FIFO expiry tracking, and smart restock logistics mobile app (`com.anilaydeniz.kitchenops`).

---

## 1. Install the app

1. Open **Huawei AppGallery** (or **Google Play**) on your Android phone.
2. Search for **KitchenOps** (or open the official store link from the repository `README.md`).
3. Tap **Install** and wait for the download to finish.
4. Open **KitchenOps** from your home screen.

---

## 2. Log in

KitchenOps uses passwordless authentication — there is no password to remember.

![Login screen](manual/login.png)

### Option A — Sign in with your staff e-mail (4-digit code)
1. Enter your e-mail address in the **E-mail address** field.
2. Tap **Send code**. A 4-digit verification code will be sent to your inbox (valid for 10 minutes).
3. Enter the 4-digit code on the verification screen and tap **Log in**.
4. On your first login, enter your first name in the **Welcome to KitchenOps** prompt and tap **Continue**.

### Option B — Try immediately with the Demo button
1. On the login screen, tap **Demo**.
2. You will be signed in immediately with sample kitchen inventory, recipes, FIFO batches, and draft orders so you can explore every screen right away.

---

## 3. The features

### 3.1 Active Station Dashboard
The **Dashboard** gives a real-time overview of your kitchen station, storage zones (*Walk-in Chiller*, *Dry Pantry*, *Deep Freezer*), active operational alerts, quick actions (*Log Prepared Dishes*, *Receive Inbound Delivery*), pantry stock glance cards, and quick links to all management screens.

![Active Station Dashboard](manual/dashboard.png)

1. Tap the storage zone bar (e.g., **Walk-in Chiller +4°C**) to switch between zones.
2. Tap **Kitchen Operational Alerts** to expand critical 86-list, low-stock buffer, and 48-hour FIFO spoilage warnings.
3. Scroll to the bottom of the Dashboard to access **Privacy Policy**, **Delete Account**, and the installed app version.

### 3.2 Log Prepared Dishes (Automatic Stock Deduction)
1. Tap the **Prep** tab at the bottom navigation bar (or **Log Prepared Dishes** on the Dashboard).
2. Choose a recipe (such as **Rigatoni Pomodoro**).
3. Set the number of prepared portions using `+` / `-`, the quick chips (`+1`, `+5`, `+10`), or by typing directly.
4. Review the calculated ingredient bill of materials (BOM) and tap **Confirm & Deplete Stock**.
5. Raw ingredient balances deduct automatically on the server and update across the app.

![Log Prepared Dishes screen](manual/prep.png)

### 3.3 Live Inventory & Barcode Scanner
1. Tap the **Stock** tab to view all tracked pantry ingredients, storage locations, and safety buffers.
2. Use the search bar or category filters to locate an item, or tap the **camera barcode icon** to scan an ingredient crate barcode.
3. Items below their safety buffer display a red **Low Stock** badge; tap **+ Add to Restock PO** to open replenishment orders.

![Live Inventory screen](manual/inventory.png)

### 3.4 FIFO Expiry & Waste Tracker
1. From the Dashboard, tap **FIFO Expiry & Waste**.
2. Inspect perishable batches expiring within 48 hours (highlighted in amber) so staff always use the oldest lot first.
3. Tap **Verify Sound** to confirm a batch is safe to use, or tap **Log Waste / Fire** to record spoiled items and keep stock counts accurate.

![FIFO Expiry & Waste screen](manual/fifo.png)

### 3.5 Receive Inbound Delivery
1. From the Dashboard, tap **Receive Inbound Delivery**.
2. Enter or scan the delivered ingredient crate, quantity, and expiration lot date.
3. Confirm receipt to increment active warehouse stock and clear related 86-list alerts.

![Receive Inbound Delivery screen](manual/receiving.png)

### 3.6 Purchase Orders & Automatic Restock
1. From the Dashboard, tap **Purchase Orders** (or tap a low-stock **Restock** pill).
2. Review automatically generated replenishment drafts for ingredients below their safety threshold (for example, Cooking Cream 35% below 5.0 L).
3. Tap **Dispatch Purchase Order to Supplier** to submit the purchase order to the wholesale supplier and track order confirmation.

![Purchase Orders screen](manual/orders.png)

### 3.7 Movement History & Audit Log
1. Tap the **Audit** tab at the bottom navigation bar.
2. Browse the chronological trail of dish prep deductions, inbound deliveries, FIFO rotations, and purchase orders.

![Movement History & Audit screen](manual/audit.png)

### 3.8 Privacy Policy & Account Deletion
1. Scroll to the bottom of the **Dashboard** screen.
2. Tap **Privacy Policy** to open the full live privacy policy in your browser.
3. To delete your account and personal data, tap **Delete Account**, review the warning dialog, and confirm **Delete Account**. Your session tokens, local chef name, AI consent preference, chat quota counts, and report records are deleted immediately and you return to the Login screen.
4. You can also request deletion from any web browser at `https://kitchenops-api-ekg4.onrender.com/web/delete-account.html`.

![Account and privacy options](manual/account_privacy.png)

---

## 4. The chatbot

Tap the **AI Chat** tab to open the **KitchenOps AI Assistant**.

![AI Chat screen](manual/ai_chat.png)

### First-use AI data sharing permission
Before any message is sent, KitchenOps displays the **AI data sharing permission** sheet explaining that your question and referenced stock/recipe context are shared with **Google Gemini API (Google LLC)** to generate answers, while **your e-mail address is never shared**. Tap **Allow** to enable chat (or **Privacy Policy** to review the policy first). No message is sent without your permission.

### What the chatbot can do
- Answer questions about current live stock levels and safety buffer deficits.
- Highlight expiring FIFO lots and recent waste entries.
- Explain recipe portion requirements and draft supplier purchase order status.
- Provide general kitchen and cooking guidance in English or Turkish using quick suggestion chips or free-text input.

### What the chatbot cannot do
- It cannot directly modify your inventory, log prep portions, or place real supplier orders on its own.
- Each user is limited to **20 messages per day** (remaining quota is shown in the top badge).
- AI answers can be inaccurate — always verify physical stock counts and allergen details before acting.

### Reporting an AI answer
Every AI reply includes a **Report** button in the top-right corner of the response card. Tap **Report**, choose a reason (*Incorrect inventory balance or unit*, *Safety / Allergen hazard*, or *Wrong recipe portions or ingredients*), and wait for the confirmation banner.

---

## 5. If something goes wrong

| Problem | What to do |
|---|---|
| **Verification code did not arrive** | Check your Spam/Junk folder, verify the e-mail address has no typos, wait 60 seconds, and tap **Send a new code**. |
| **"Wrong code" or "Code expired"** | Codes expire after 10 minutes and work only once. Request a fresh code. After 3 wrong attempts, login locks for 15 minutes — wait 15 minutes and try again. |
| **App feels slow on first request** | The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. Wait 30–50 seconds for the server to wake up, then tap retry. |
| **Daily AI quota reached (0/20)** | You have used all 20 AI messages for the day. Your quota resets automatically the next day; all other inventory and order screens continue working normally. |
| **Camera does not open for barcode scan** | Open your phone's **Settings → Apps → KitchenOps → Permissions** and enable **Camera**, then return to the app. |
| **Need to delete account without the app** | Open `https://kitchenops-api-ekg4.onrender.com/web/delete-account.html` in a browser, verify your e-mail with a 4-digit code, and confirm deletion. |
