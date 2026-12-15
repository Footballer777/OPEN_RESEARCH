# Project memory

## Product intent & audience

- **"OPEN"** — a research facilitation platform for students: finding research opportunities, competitions, programs, managing the research workflow, and getting guidance.
- Multi-page React app (Vite + React): Home, Explore, Opportunities, AI Assistant, Community, Workspace, Mentors.
- Opportunities hub is the core value: ~150 real listings (Regeneron STS, ISEF, RSI, Simons, NASA SEES, MIT PRIMES, USACO, The Concord Review, etc.) with search/filter (level, field, category, funding), selectivity indicators, real website links, bookmarkable shortlists.
- AI Assistant has chat, paper-check (reading-level stats, citation counter), and proposal rubric (8 criteria, 4-point scale, % score + advice on two weakest).
  - Chat runs on a real LLM through a secure server function, prompted to converse naturally (match energy, remember conversation, adapt depth to research level).
  - Graceful fallback if the AI service is unreachable: local engine detecting greetings/small talk.
  - **Topic-depth requirement (user-critical):** generic overviews are unacceptable — topic questions must yield real substance. Implemented: every topic question triggers live Wikipedia + Semantic Scholar searches; reply is built from actual results (current field activity naming real papers/years/citation counts, four project-molding angles — data-analysis, survey/behavioral, build/engineering, literature-synthesis — and a "start here" list with which paper to open first, an exact Google Scholar query string, and dataset/method guidance). Clickable links render below the reply.
  - Source-finder button queries Wikipedia + Semantic Scholar live for real, clickable sources.
  - Daily token meter (100k tokens/day, resets daily, amber→red, blocked at limit).
- Profile pictures: upload at signup, resized client-side, shown on Community posts/comments.
- Direct messages: "Message" button on posts opens private chat; Messages tab with conversation list, unread badges, read receipts.
- Deadline tracking: bookmarked opportunities get tracked deadlines (date picker modal); Workspace shows countdown tiles (red = past due, amber = within 14 days + "due soon" badge).
- Mentor Directory: 12 seeded sample profiles; search by name/field/expertise; advising requests via modal; students see only their own requests.
- Community feels like Reddit + Instagram: upvote rails, Hot/New/Top sorting, topic tags, threaded comments.
- Workspace: planner with overdue/due-soon highlighting, focus timer, bookmarks, deadline countdowns.
- Must feel human-crafted, not "AI-made," and distinctly cool/energy-driven.

## Brand personality & voice

- Sky-blue OPEN branding — keep consistent.
- Voice: energetic, ambitious, student-researcher focused ("lock in"), authentic over generic.

## Visual design & UX direction

- Beautiful, non-cookie-cutter, production-worthy (per `.bolt/prompt`); avoid template-feel layouts.
- Sticky top nav (seven sections incl. Mentors) with footer quick links.
- Opportunities filter bar: search + stacking dropdowns (level, field, category, funding).
- Deadline UI: countdown tiles with red/amber urgency coding.
- Token meter above chat with progressive amber→red fill; source/topic results render as clickable citation lists beneath replies.
- Community: avatar (photo or colored circle); vote rails; tag chips; Feed/Messages tab switcher; DM threads with unread badges.
- Lucide React for icons/logos (no other icon/UI packages unless necessary).

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` path alias (per `.bolt/prompt`).
- Backend: Supabase — auth, community posts/votes/comments, DMs, planner tasks, saved opportunities, tracked deadlines, mentor advising requests, avatar_url on profiles.
- Full sign in/sign up required; all user data syncs to account (no browser-only persistence). Row-level security enforced; zero security warnings.
- **AI chat architecture:** server function holds the API key as a server secret (never in client code or memory). When key is present, uses **GPT-4o** (upgraded from GPT-4o-mini for quality, per user demand) with live search results injected as ground truth. When missing/unreachable, falls back to a local engine that composes research briefs itself from live Wikipedia/Semantic Scholar results. Source finder uses public APIs.
- **Key not yet configured:** only default Supabase secrets exist; adding `OPENAI_API_KEY` to project secrets activates the stronger model instantly with no redeploy. Fallback already delivers real studies/links.
- Funding filter normalizes cost details into four buckets; composes with other filters.
- Mentors are seed data, to be replaced with real researchers later.
- **Deployment (GitHub Pages — resolved):** earlier blank page was root-based asset paths on a subpath. Fixed: Actions workflow builds with repo name as Vite base and copies main page to a 404-style fallback so inner-route refreshes work. User must enable Pages with "GitHub Actions" source and push to `main`.

## Open questions & assumptions

- **`OPENAI_API_KEY` still not in secrets** — confirm user adds it and that GPT-4o responses feel like a "good chatbot/AI helper" (user's explicit bar); also validate the fallback brief quality end-to-end.
- Custom-domain CNAME exists but deployment assumes `username.github.io/repo-name` subpath; clarify if custom domain will be used (would require base back to `/`).
- Not click-tested by user yet: new topic-brief depth, DM unread badges (needs two accounts), source-finder output, deadline save flow, mentor request modal, live Pages deployment.
- Funding filter parsing may mislabel unusual cost descriptions.
- Token-limit reset uses daily timestamp — confirm timezone behavior.
- Mentors are placeholders; need real researcher listings eventually.
- Mentor request statuses exist in DB but no accept/decline workflow.
- Moderation/anti-spam for community and DMs not addressed.
- No content pipeline for keeping opportunity listings current.
- Rubric criteria, 14-day amber window, and 100k token cap are heuristic; unvalidated by user.