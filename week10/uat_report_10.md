# Week 10 — UAT report

## 1. The participants

| Participant | How they took part (in person / video call) | The version they installed |
|---|---|---|
| Özge | in person | 1.0.4 (6) |
| Ali A. | video call | Google Play 1.0.6 (8) |
| Selahattin A. | video call | Google Play 1.0.6 (8) |
| Gönül Y. | video call | Google Play 1.0.6 (8) |

## 2. The results

| Scenario | Requirement | done | done with help | not done |
|---|---|---|---|---|
| UAT-01 | REQ-002 | 4 | 0 | 0 |
| UAT-02 | REQ-001 | 2 | 0 | 0 |
| UAT-03 | REQ-003 | 2 | 0 | 0 |
| UAT-04 | REQ-009 | 2 | 0 | 0 |
| UAT-05 | REQ-010 | 0 | 1 | 0 |
| UAT-06 | REQ-001 | 1 | 0 | 0 |

## 3. The decision for each requirement

| Requirement | Decision | Why |
|---|---|---|
| REQ-001 | accepted | Özge and Selahattin completed sign-in with a 4-digit email code without blockers, and Selahattin saw a clear error response when entering an incorrect code. |
| REQ-002 | accepted | All four testers logged 10 portions of Rigatoni Pomodoro and observed immediate stock reduction, noting how helpful live tracking is during busy service hours. |
| REQ-003 | accepted | Özge and Gönül located low-stock Cooking Cream and submitted a supplier order with clear confirmation feedback. |
| REQ-009 | accepted | Ali and Gönül asked the assistant about cream stock and order needs and saw both the answer and remaining daily quota, while Ali noted that some wording could sound more natural. |
| REQ-010 | accepted | Ali reported an assistant response with a brief reason after a quick pointer on where to tap and confirmed the report was saved. |

## 4. What I changed

Between the rehearsal build (`1.0.4 (6)`) and external testing (`1.0.6 (8)`), I applied the following changes:

- **Commits `174ab3a` and `d8a848e` (`REQ-009`, `UAT-04`, `UAT-05`):** Updated the chat service (`server/chat.py`) to use `gemini-flash-lite-latest` with timeout retry handling, synchronized the daily quota display in `ChatScreen.js` with backend state, and adjusted Android keyboard spacing.
- **Commits `124a1d8`, `a6bab1b`, `eab3df1`, `844a044`, and `adca48c` (`REQ-002`–`REQ-006`):** Replaced placeholder *"Coming soon"* screens from `1.0.4 (6)` and built out the Dashboard, Live Inventory (including `expo-camera` barcode scanning), FIFO & Shelf Tracker, Goods Receiving, and Audit & History screens.
- **Commit `d0905a1` (`UAT-01`, `UAT-03`):** Refined `PrepScreen.js` (direct portion input, perforated BOM card, low-stock warning), `OrderScreen.js` (3-step order status bar, card spacing, Android bottom inset), and `App.js` (hiding the tab bar when the keyboard opens and sharing live stock updates across 13 screens), then published `1.0.6 (8)` on Google Play.

After external UAT (`1.0.6 (8)`), I did not make any code changes or requirement revisions (`CR-`) because all six scenarios were completed without functional blockers; Ali's feedback on raw markdown markers/phrasing and Gönül's minor polish remarks were kept for the next release cycle.

## 5. What the users said

"Stok takibi kısmı çok kullanışlı, özellikle yoğun saatlerde hayat kurtarır."

This feedback highlighted that during peak kitchen hours, speed and reliability matter far more than multi-step navigation or extra options. When staff are preparing orders under time pressure, seeing stock drop accurately right after recording portions—and checking remaining quantities without friction—is what makes the app genuinely useful in a real kitchen. It also reminded me that small improvements like clearer assistant phrasing and clean formatting help keep the experience effortless during busy shifts.