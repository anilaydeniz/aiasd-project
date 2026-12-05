# Week 10 — AI log

## 1. My assistants

| Assistant | Model | Free or paid | Plan |
|---|---|---|---|
| Antigravity | Gemini 2.5 Pro | paid | Google AI Pro |


## 2. Every use of an assistant this week

| What for | Assistant | What I asked, in short | How I checked it | What I did with it | Commit |
|---|---|---|---|---|---|
| AI chat gemini-flash-latest and keyboard layout | Antigravity | improve AI chat with gemini-flash-latest and keyboard layout | read diff; tested chat and keyboard layout on phone | kept gemini-flash-latest flow and keyboard layout fix | 174ab3a |
| KitchenOps Dashboard and vector icon set | Antigravity | build KitchenOps dashboard and 1.8px vector icon set | checked diff; inspected dashboard and icons on phone | kept dashboard layout and vector icon set | 124a1d8 |
| Live Inventory and barcode scanner | Antigravity | wire live inventory screen and barcode scanner | read diff; tested barcode scan and stock list on phone | kept live inventory and scanner flow | a6bab1b |
| FIFO and Shelf Tracker plus waste sheet | Antigravity | add FIFO shelf tracking and waste sheet flow | checked diff; tested shelf tracker and waste sheet on phone | kept FIFO tracker and waste sheet logic | eab3df1 |
| Goods Receiving and barcode scanner | Antigravity | add goods receiving screen and barcode scanning | read diff; tested receiving flow on phone | kept goods receiving and scanner handling | 844a044 |
| Audit and History timeline | Antigravity | add audit and history timeline view | checked diff; verified timeline entries on phone | kept audit and history timeline view | adca48c |
| Prep and Order screens plus 13-screen App.js | Antigravity | wire prep and order screens into 13-screen App.js | read diff; tested screen navigation on phone | kept screen routing and prep/order flows | d0905a1 |
| gemini-flash-lite-latest and timeout retry | Antigravity | add gemini-flash-lite-latest fallback and timeout retry | checked diff; tested retry and timeout behavior on phone | kept retry logic and flash-lite fallback | d8a848e |
| review_account.json for 1.0.6 (8) | Antigravity | prepare review_account.json for Play Console review | read diff; checked JSON fields and build config | kept review_account.json entry | 4eb710a |
| deployment_10.md, DESIGN.md, PROPOSAL.md | Antigravity | update deployment_10.md, DESIGN.md, and PROPOSAL.md | read diff; checked consistency across docs | kept updated markdown documentation | b0e2616 |
| Outside user UAT runs and redacted screenshots | Antigravity | check how to redact sensitive details in screenshots | checked redacted images and diff | kept redaction layout; wrote UAT runs myself | d1ec460 |
| uat_report_10.md | Antigravity | check markdown table formatting for report | checked rendered markdown and diff | kept table layout; wrote report findings myself | 3af10be |
| AI chat keyboard, language match and session reset | Antigravity | fix AI chat keyboard, language match, and session reset | read diff; tested language match and reset on phone | kept keyboard, language match, and session reset fixes | 927135c |
| Dashboard redesign, first-name sheet and glass cards | Antigravity | refine dashboard layout, first-name sheet, and glass cards | checked diff; tested UI and sheet on phone | kept dashboard redesign, sheet, and card styles | 5779520 |
| Scanner cancel flow, login feedback, store visuals and 1.0.7 APK | Antigravity | add scanner cancel flow, login feedback, and 1.0.7 APK prep | read diff; tested cancel flow and login on phone; built 1.0.7 APK | kept scanner cancel flow and login feedback; added own screenshots | 7c91688 |
| S5 status and 1.0.8 chat keyboard fix | Antigravity | fix 1.0.8 ChatScreen keyboard and button layout | read diff; tested 1.0.8 chat keyboard on phone | kept 1.0.8 keyboard fix; updated S5 myself | d633108 |


## 3. How I worked with assistants this week

I asked Antigravity when I worked on UI tweaks, chat and retry flows, or report organization during the week. Before keeping any suggestion, I read the diff, ran tests or tried the build on my phone, and compared notes against my actual files and commits. I kept parts that worked cleanly and changed or dropped suggestions that did not match the app behavior. It helped me move faster on routine edits, though I still had to verify edge cases and exact details myself.

## 4. What I did without an assistant

I ran the UAT sessions myself with the testers, decided which fixes and release steps to take for Play Console and builds, and wrote this log directly from my own work.

## 5. Next week

Next week, I will test every Antigravity suggestion on a real build first and keep my prompts narrower before accepting changes.

## 6. Before this course and now

Before this course, I used AI assistants more quickly and accepted code or text with less strict checking. Now I look closer at diffs, test results, and actual behavior before keeping something. For example, I check chat, keyboard, and stock flows on the device instead of assuming the first answer is right.