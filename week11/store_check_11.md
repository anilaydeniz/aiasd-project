# Week 11 — Store pre-review

Store: Google Play Store
Version tested: 1.0.8(10)
Phone: Samsung Galaxy J7 Prime,8.1

## A. The checklist

| # | Item | Result | Note |
|---|---|---|---|
| 1 | Launch and completeness | ok | Opened the app on the phone and checked Dashboard, Stock, FIFO, Receiving, Prep, Orders, Audit, and AI Chat with no crashes, blank screens, or placeholder text. |
| 2 | Review account (Demo, console) | ok | Tested the Demo login button in the app and verified the review account entry in Play Console with no issues. |
| 3 | Account deletion | problem | Checked the app and Play Console Data Safety setup and saw there is no in-app account deletion option or deletion web link yet. |
| 4 | Privacy policy (store page and app) | problem | Verified the privacy policy link on the store page, but there is no link to the privacy policy inside the app yet. |
| 5 | Data sent to AI (disclosure and permission) | n/a | Checked AI Chat and saw a note that AI answers can be inaccurate, but there is no consent prompt stating which data goes to a third party before sending; since this is an App Store rule rather than a Google Play rule, I marked it n/a. |
| 6 | Reporting AI content | ok | Opened AI Chat, tapped Report on a response, submitted the report, and saw the confirmation feedback without any problem. |
| 7 | Privacy forms | problem | Checked Data safety in Play Console and saw it currently says data is not collected or shared and not encrypted, even though the app uses email sign-in and sends chat messages to the Gemini API. |
| 8 | Store page (and Turkey) | ok | Checked the store listing and screenshots with no outside brand logos and confirmed Turkey is selected. |
| 9 | Permissions | ok | Checked app permissions on the phone and confirmed only Camera is used with no extra permissions. |
| 10 | Technical condition | ok | Checked the 1.0.8(10) package details in Play Console and confirmed the target API level is 36. |

## B. The critical reviewer

### B.1 What I asked

I asked for the top 3 store rejection reasons for KitchenOps acting as a Google Play reviewer.

### B.2 The assistant's three reasons, word for word

1. Missing Account Deletion Flow and Inconsistent Data Safety Form: KitchenOps creates user accounts via email OTP login and transmits user prompts to a third-party Gemini API, yet the app does not provide an in-app account deletion path or web deletion URL, and the Play Console Data safety form currently declares no data collection, sharing, or encryption in transit. Under Google Play's User Data and Account Deletion policy, this mismatch is a direct ground for rejection.

2. Generative AI Content Controls and In-App Privacy Policy Access: KitchenOps embeds a live generative AI chatbot (`ChatScreen`) that can produce inaccurate or unsafe kitchen advice. Under Google Play's AI-Generated Content policy and User Data policy, the app must include an in-app feature to report offensive or harmful AI outputs without leaving the app, and the privacy policy must be linked both on the store listing and directly inside the app.

3. Mandatory Per-Prompt Third-Party AI Consent (Guideline 5.1.2(i)) and APK Packaging Requirement: Because KitchenOps sends user messages to an external LLM API, Google Play requires a mandatory third-party AI data-sharing consent dialog before sending data under Guideline 5.1.2(i), and requires commercial apps uploaded to Google Play's production track to be submitted as a standalone APK rather than an Android App Bundle (.aab).

### B.3 My checks

| Reason | The guideline page I read (link) | What I found |
|---|---|---|
| 1 | https://support.google.com/googleplay/android-developer/answer/13327111 | Looked at the page and saw that apps with account creation need an in-app account deletion option plus a deletion link, and Data safety disclosures have to match actual data collection and sharing. |
| 2 | https://support.google.com/googleplay/android-developer/answer/13985936 | Checked the page and saw that generative AI features need in-app reporting for AI responses, and the privacy policy has to cover user data and be reachable. |
| 3 | https://developer.android.com/guide/app-bundle | Checked the page and saw that Google Play uses Android App Bundles (.aab) rather than requiring a standalone APK, and Guideline 5.1.2(i) is an Apple App Store rule rather than a Google Play rule. |

Answered: Reason 1 and Reason 2 — reporting AI answers already works in AI Chat, and I noted the missing in-app account deletion flow, in-app privacy policy link, and Data safety updates to handle in section D.

Wrong: Reason 3 — Google Play uses Android App Bundles (.aab) instead of requiring a standalone APK, and Guideline 5.1.2(i) belongs to Apple's App Store guidelines rather than Google Play.

## C. The host

| Part | Host | Plan | Ends on | Where I read it (link) | Checked on |
|---|---|---|---|---|---|
| Server | Render | Free | No fixed end date (free tier limits apply) | https://render.com/docs/free | 2026-12-08 |
| Database | JSON file on Render disk | Free (included) | Ephemeral disk (resets on restart) | https://render.com/docs/free | 2026-12-08 |

Data after a restart: lost — restarted kitchenops-api on Render Free and saw ephemeral disk reset server/data/kitchenops_db.json back to initial values (checked week11/server_check.png on SIM-less Samsung Galaxy J7 Prime tethered to my phone hotspot outside campus Wi-Fi).

## D. Decisions (by Saturday)

<!--
One row for every finding: from the checklist (A3), the critical reviewer (B2), or a classmate (issue #).
Decision: fixed / not fixed. If fixed: the version of the new build and the number of your issue. If not fixed: why.

Her bulgu için bir satır: kontrol listesinden (A3), eleştirel gözden geçirenden (B2) ya da bir sınıf arkadaşından (issue #).
Decision: fixed / not fixed. Düzelttiysen: yeni build'in sürümü ve issue'nun numarası. Düzeltmediysen: neden.
-->

| Finding | Source | Decision | New version / issue, or why not |
|---|---|---|---|
|  |  |  |  |
