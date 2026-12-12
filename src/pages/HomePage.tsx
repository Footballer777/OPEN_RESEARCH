import { useState } from 'react';
import { Link, navigate } from '@/components/Link';
import { Search, Trophy, Bot, Users, Atom, LayoutGrid, ArrowRight, FlaskConical, Microscope, BookOpen, GraduationCap } from 'lucide-react';

const LEVELS = ['high school', 'undergraduate', 'graduate', 'PhD'];

const FEATURES = [
  {
    to: '/explore',
    icon: Atom,
    title: 'Topic explorer',
    desc: 'Type any research topic and get an overview: key ideas, debates, what is still unsettled, and where to look next.',
    cta: 'Explore a topic',
  },
  {
    to: '/opportunities',
    icon: Trophy,
    title: 'Opportunities hub',
    desc: 'Well over a hundred competitions, summer programs, internships, and journals — filterable by level, field, and cost.',
    cta: 'Browse opportunities',
  },
  {
    to: '/assistant',
    icon: Bot,
    title: 'AI research assistant',
    desc: 'A dedicated page for working with AI: chat through a problem, or upload a paper and get honest, line-level feedback.',
    cta: 'Open the assistant',
  },
  {
    to: '/community',
    icon: Users,
    title: 'Community',
    desc: 'A research forum with the feel of Reddit and a feed like Instagram. Ask questions, upvote good answers, share your work.',
    cta: 'Join the discussion',
  },
  {
    to: '/workspace',
    icon: LayoutGrid,
    title: 'Workspace',
    desc: 'A private planner with deadlines that surface themselves, plus a focus timer built around deep work sessions.',
    cta: 'Open your workspace',
  },
];

const LEVEL_CARDS = [
  { icon: BookOpen, level: 'high school', label: 'High school', desc: 'Science fairs, first papers, finding a mentor' },
  { icon: FlaskConical, level: 'undergraduate', label: 'Undergraduate', desc: 'Lab positions, REUs, first publications' },
  { icon: Microscope, level: 'graduate', label: 'Graduate', desc: 'Fellowships, conferences, doctoral research' },
  { icon: GraduationCap, level: 'PhD', label: 'PhD and beyond', desc: 'Grants, postdoc positions, collaborations' },
];

export function HomePage() {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('high school');

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-b from-sky-100 via-sky-200 to-sky-400 pb-24 pt-20 sm:pb-32 sm:pt-28">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-white/40 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 text-xs font-semibold text-sky-900 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            For students from high school to PhD
          </div>
          <h1 className="font-heading text-4xl font-black leading-tight text-sky-950 sm:text-6xl">
            Research, made navigable.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-sky-950/80 sm:text-lg">
            Find opportunities, understand any topic, get honest feedback on your writing, and meet people doing the
            same thing you are.
          </p>

          <form
            className="mx-auto mt-9 flex max-w-xl items-center rounded-2xl bg-white p-1.5 shadow-2xl shadow-sky-900/20"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) navigate(`/explore?q=${encodeURIComponent(q.trim())}&level=${level}`);
            }}
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you researching?"
              className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-sky-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Explore</span>
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className={`rounded-full border px-4 py-1.5 text-sm transition ${
                  level === l
                    ? 'border-white bg-white font-semibold text-sky-900 shadow'
                    : 'border-white/60 bg-white/20 text-sky-950 hover:bg-white/40'
                }`}
              >
                {l.charAt(0).toUpperCase() + l.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-12 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ to, icon: Icon, title, desc, cta }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-xl"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-50 text-sky-700 transition group-hover:bg-sky-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-700">
                {cta}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <h2 className="text-center font-heading text-3xl font-black text-slate-900">Built for your level</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-slate-600">
          The same tools, tuned to where you are right now.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEVEL_CARDS.map(({ icon: Icon, level: lv, label, desc }) => (
            <button
              key={lv}
              onClick={() => navigate(`/explore?level=${lv}`)}
              className="rounded-3xl border border-slate-200 bg-white p-6 text-left transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-lg"
            >
              <Icon className="h-6 w-6 text-sky-600" />
              <h3 className="mt-3 font-bold text-slate-900">{label}</h3>
              <p className="mt-1 text-sm text-slate-500">{desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
