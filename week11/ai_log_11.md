# Week 11 — AI log

## 1. My assistants

| Assistant | Model | Free or paid | Plan |
|---|---|---|---|
| Antigravity | Gemini 2.5 Pro | paid | Google AI Pro |

## 2. Every use of an assistant this week

| What for | Assistant | What I asked, in short | How I checked it | What I did with it | Commit |
|---|---|---|---|---|---|
| critical reviewer rejection points | Antigravity (Gemini 2.5 Pro) | draft three store rejection reasons as a critical reviewer | looked up Play policy docs and saw the third reason made no sense | kept the first two points and marked the third rule invalid for Google Play | d01ac1b |
| account deletion endpoint and page | Antigravity (Gemini 2.5 Pro) | add account deletion route, web page, and privacy updates | checked account.py, main.py, test_account_deletion.py, delete-account.html, api.md, and PRIVACY.md | kept the delete endpoint, web page, and privacy edits, and tweaked the text | f7e5806 |
| privacy link, delete UI, and assets | Antigravity (Gemini 2.5 Pro) | add privacy link, delete UI, icon/assets, and bump to 1.0.9 (11) | checked PRIVACY.md, App.js, ChatScreen.js, DashboardScreen.js, Icon.js, LoginScreen.js, app.json, and tested on phone | kept the screen updates and 1.0.9 (11) bump, and cut wordy lines | ae65b00 |
| LoginScreen JSX build fix | Antigravity (Gemini 2.5 Pro) | fix LoginScreen.js JSX error breaking the Android build and EAS builds | ran the Android build, checked LoginScreen.js, and verified EAS builds | kept the JSX fix and got the build through | 9573483 |
| review account link update | Antigravity (Gemini 2.5 Pro) | update the 1.0.9 (11) apk link in review_account.json | checked the updated link inside week10/review_account.json | kept the new apk link in review_account.json | 1273125 |
| Play Console Data safety Q&A | Antigravity (Gemini 2.5 Pro) | ask about options in the Play Console Data safety form | compared options against my app's real data flow and privacy policy | only took what matched my app and ignored the rest | not kept |

## 3. How I worked with assistants this week

I used Antigravity when I wanted a quick starting point for mock review feedback, account deletion code, UI updates, build errors, or checking Data safety options. I did not just trust what came back; I checked the files, build, policy pages, and my phone myself first. I kept fixes that worked in the build, adjusted wording to sound like my own, and dropped suggestions that did not fit Google Play or my app. It helped speed up routine coding and drafting, though it sometimes gave overly polished text or advice that needed checking against real behavior.

## 4. What I did without an assistant

I pulled and pushed the course files (`eaf5833`), tested `1.0.8 (10)` for §A (`159c70e`), and checked two classmates' apps and peer reviews (`63ba4f7`). I also did the mobile data and restart check for §C (`1e314fd`), the `1.0.9 (11)` `.aab` release, issue #22, `store.json` (S5), `store_s5.png`, §D (`1273125`), and this AI log myself.

## 5. Next week

Next week I will check what the assistant says against the real code, rules, and build first instead of wasting time on it

## 6. Before this course and now

Before this course, I mostly asked AI assistants for quick code snippets or explanations and kept what worked without doing structured checks. Now I check real app behavior, files, and rules myself first instead of relying on an assistant's answer right away. For example, when the JSON reset on restart, I tested how closed testing ran and left the Render setup as it was.