# Project memory

## Product intent & audience

- **"OPEN"** — a research facilitation platform for students: finding research opportunities, competitions, programs, managing the research workflow, and getting guidance.
- Multi-page React app (Vite + React): Home, Explore, Opportunities, AI Assistant, Community, Workspace, Mentors.
- Opportunities hub is the core value: 100+ real listings (competitions, summer programs, internships, journals, camps, fairs — e.g. Regeneron STS, ISEF, RSI, Simons, NASA SEES, USACO, MIT PRIMES, The Concord Review, Zooniverse) with search/filter (level, field, category, funding), selectivity indicators, and bookmarkable shortlists.
- AI Assistant page has three modes: chat, paper-check (reading-level stats, citation counter), and proposal self-check rubric (8 criteria, 4-point scale, % score with verdict plus targeted advice on the two weakest criteria).
- Deadline tracking: bookmarked opportunities get a tracked application deadline (date picker modal); Workspace shows an "Application deadlines" panel with day-countdown tiles (red = past due, amber = within 14 days with "due soon" badge), clearable/updatable, synced to account.
- Mentor Directory: seeded with 12 sample profiles (invented names, realistic expertise across bio, robotics, stats, marine ecology, physics, history, bioinformatics, psychology, etc.); search by name/field/expertise; advising requests via modal with personal message; student sees only their own requests with status.
- Community feels like Reddit + Instagram: upvote rails, Hot/New/Top sorting, topic tags (Question, Feedback wanted, Showcase, Resource, Opportunity), threaded comments, colored avatars/usernames.
- Workspace: planner with overdue/due-soon highlighting, focus timer, bookmarked opportunities, deadline countdowns.
- User wants it to feel human-crafted, not "AI-made," and distinctly cool/energy-driven.

## Brand personality & voice

- Identity: sky-blue OPEN branding, carried over from the original site — keep it consistent.
- Voice implied by user: energetic, ambitious, student-researcher focused ("lock in"), authentic over generic.

## Visual design & UX direction

- Aesthetic per `.bolt/prompt`: beautiful, non-cookie-cutter, production-worthy — avoid template-feel layouts.
- Sticky top navigation (seven sections incl. Mentors) with footer quick links.
- Opportunities filter bar: search + dropdowns (level, field, category, funding) that stack/combine; listing rows carry metadata (level, field, selectivity, cost).
- Deadline UI: countdown tiles with urgency color coding (red/amber) and a "due soon" badge count.
- Community: colored avatar circles per user; vote rails; tag chips.
- Rubric UI sits as a third section below the chat and paper-check grid on AI Assistant.
- Lucide React for icons/logos (no other icon/UI packages unless necessary).

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` path alias (per `.bolt/prompt`).
- Backend: Supabase — auth, community posts/votes/comments, planner tasks, saved opportunities, tracked deadlines, mentor advising requests.
- Full sign in/sign up required: username, research level, avatar color picked at signup; all user data syncs to account (no browser-only persistence for planner/bookmarks/deadlines).
- Row-level security enforced in Supabase (users can only edit own posts, votes, tasks, deadlines, mentoring requests); verified zero security warnings.
- Funding filter classifies free-text cost details into four buckets (funding support, pays you, financial aid, free to enter) via a helper normalizing varied cost strings; composes with other filters.
- Deadline data captured through an updated save flow on the Opportunities page; OppCard includes the deadline button.
- Mentors are seed data only, meant to be replaced with real researchers later.
- Single-file origin refactored into a proper multi-page app with clean router structure.
- **Deployment (GitHub Pages):** project contains a CNAME file (custom domain), so base path defaults to `/` — correct for a custom domain since Pages serves from root. Vite base is configurable via env (e.g. `BASE_PATH=/repo-name/` build) to support a `username.github.io/repo-name/` subpath deployment; typecheck and build both pass.

## Open questions & assumptions

- Unresolved: is the site served via the custom domain (CNAME) or a `username.github.io/repo-name` subpath? If subpath, wire the repo name into the build permanently.
- Not yet click-tested in preview: deadline save flow and mentor request modal — user should verify both.
- Funding filter parsing may mislabel unusual cost descriptions.
- Mentors are placeholder sample profiles; need real researcher listings eventually.
- Mentor request statuses exist in DB but no explicit status-change workflow (accept/decline) has been described.
- Moderation/anti-spam for community not yet addressed.
- No content pipeline for keeping opportunity listings current — may need periodic manual updates or user submissions.
- Rubric's 8 criteria and thresholds (e.g. 14-day amber window) are heuristic choices; user hasn't validated the scales.