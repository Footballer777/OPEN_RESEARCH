# Project memory

## Product intent & audience

- **"OPEN"** — a research facilitation platform for students: finding research opportunities, competitions, programs, managing the research workflow, and getting guidance.
- Multi-page React app (Vite + React): Home, Explore, Opportunities, AI Assistant, Community, Workspace, Mentors.
- Opportunities hub is the core value: ~150 real listings (competitions, summer programs, internships, journals, camps, fairs — Regeneron STS, ISEF, RSI, Simons, NASA SEES, MIT PRIMES, USACO, Jackson Laboratory, Goldwater Scholarship, NSF GRFP, The Concord Review, John Locke, FIRST Robotics, Earthwatch, etc.) with search/filter (level, field, category, funding), selectivity indicators, real website links, and bookmarkable shortlists.
- AI Assistant has chat, paper-check (reading-level stats, citation counter), and proposal rubric (8 criteria, 4-point scale, % score + advice on two weakest).
  - Chat runs on a real LLM (GPT-4o-mini via OpenAI) through a secure server function. Prompted to converse like Claude/ChatGPT/Grok: match energy, remember conversation, short answers to casual questions, deep answers to real research questions. User's research level selection is sent with each message to pitch advice depth.
  - Graceful fallback if the AI service is unreachable: improved local engine that detects greetings/small talk instead of over-analyzing them.
  - **Source-finder button** queries Wikipedia + Semantic Scholar live and lists real, clickable article links — user explicitly wants genuine exact sources.
  - **Daily token meter** (100,000 tokens/day, resets daily, amber→red usage colors, blocked at limit) tracks real AI usage.
- Profile pictures: upload at signup, resized client-side, shown on Community posts/comments.
- Direct messages: "Message" button on every post opens a private chat; Community has a Messages tab with conversation list, unread-count badges, read receipts.
- Deadline tracking: bookmarked opportunities get a tracked application deadline (date picker modal); Workspace shows countdown tiles (red = past due, amber = within 14 days with "due soon" badge), synced to account.
- Mentor Directory: 12 seeded sample profiles (placeholder names, realistic expertise); search by name/field/expertise; advising requests via modal; students see only their own requests.
- Community feels like Reddit + Instagram: upvote rails, Hot/New/Top sorting, topic tags, threaded comments, colored avatars/photos.
- Workspace: planner with overdue/due-soon highlighting, focus timer, bookmarked opportunities, deadline countdowns.
- User wants it to feel human-crafted, not "AI-made," and distinctly cool/energy-driven.

## Brand personality & voice

- Identity: sky-blue OPEN branding — keep consistent.
- Voice: energetic, ambitious, student-researcher focused ("lock in"), authentic over generic.

## Visual design & UX direction

- Beautiful, non-cookie-cutter, production-worthy (per `.bolt/prompt`); avoid template-feel layouts.
- Sticky top nav (seven sections incl. Mentors) with footer quick links.
- Opportunities filter bar: search + stacking dropdowns (level, field, category, funding); listing rows carry metadata.
- Deadline UI: countdown tiles with red/amber urgency coding and "due soon" badge count.
- Token meter sits above chat with progressive amber→red fill; source results render as clickable citation list.
- Community: avatar (photo if uploaded, else colored circle); vote rails; tag chips; tab switcher (Feed/Messages); DM thread view with unread badges.
- Lucide React for icons/logos (no other icon/UI packages unless necessary).

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` path alias (per `.bolt/prompt`).
- Backend: Supabase — auth, community posts/votes/comments, direct messages, planner tasks, saved opportunities, tracked deadlines, mentor advising requests, avatar_url on profiles.
- Full sign in/sign up required: username, research level, avatar color/photo at signup; all user data syncs to account (no browser-only persistence).
- Row-level security enforced in Supabase; verified zero security warnings.
- **AI chat architecture:** OpenAI GPT-4o-mini called via a server function (API key stored as a server secret — never in client code or memory). No key configured yet; when missing/unreachable, app falls back to an improved local guidance engine with greeting/small-talk detection. Source finder uses public APIs (Wikipedia, Semantic Scholar).
- Funding filter normalizes free-text cost details into four buckets (funding support, pays you, financial aid, free to enter); composes with other filters.
- Token limit (100k/day) is an app-enforced meter tracking real AI usage.
- Mentors are seed data only, meant to be replaced with real researchers later.
- **Deployment (GitHub Pages — resolved):** the earlier blank page was caused by root-based asset paths (`/assets/...`) on a subpath-served Pages project. Fixed: GitHub Actions deploy workflow now auto-builds with the repo name as the Vite base path, and copies the main page to a fallback file (404-style redirect) so refreshing on inner routes doesn't 404. User still needs to enable Pages with "GitHub Actions" as source in repo settings and push to `main`. No extra HTML/Python files required.

## Open questions & assumptions

- **OpenAI API key not yet added to project secrets** — chat will show an error notice until it is; confirm user adds it and that responses feel natural enough.
- Custom-domain CNAME exists but deployment is wired for `username.github.io/repo-name` subpath via Actions; clarify whether custom domain will actually be used (would require base back to `/`).
- Not click-tested by user yet: real-LLM chat quality, DM unread badges (needs two accounts), source-finder output quality, deadline save flow, mentor request modal, and the live Pages deployment itself.
- Funding filter parsing may mislabel unusual cost descriptions.
- Token-limit reset uses daily timestamp — confirm timezone behavior is acceptable.
- Mentors are placeholder sample profiles; need real researcher listings eventually.
- Mentor request statuses exist in DB but no accept/decline workflow described.
- Moderation/anti-spam for community and DMs not yet addressed.
- No content pipeline for keeping opportunity listings current.
- Rubric criteria, 14-day amber window, and 100k token cap are heuristic; user hasn't validated them.