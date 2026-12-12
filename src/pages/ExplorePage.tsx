import { useState } from 'react';
import { Search, Sparkles, Compass, ShieldCheck, HelpCircle, ListFilter as ListSearch } from 'lucide-react';

type Props = {
  initialQuery?: string;
  initialLevel?: string;
};

const LEVELS = ['high school', 'undergraduate', 'graduate', 'PhD'];

const SECTIONS = [
  { key: 'What it is', hint: 'A plain-language grounding in the topic' },
  { key: 'Key ideas and findings', hint: 'The established results everyone builds on' },
  { key: 'Main debates or different viewpoints', hint: 'Where experts genuinely disagree' },
  { key: 'What is still uncertain or disputed', hint: 'Open questions — often where a project lives' },
  { key: 'How to judge whether a source on this is trustworthy', hint: 'Field-specific quality signals' },
  { key: '5 good search terms to find real papers', hint: 'Move from overview to literature' },
  { key: '3 research questions a student could explore', hint: 'Concrete starting points for your own work' },
];

const DEMO_TOPICS = ['CRISPR gene editing', 'Dark matter detection', 'Large language models', 'Coral reef restoration', 'Graphene batteries'];

export function ExplorePage({ initialQuery = '', initialLevel = 'high school' }: Props) {
  const [q, setQ] = useState(initialQuery);
  const [level, setLevel] = useState(initialLevel);
  const [result, setResult] = useState<string>('');
  const [busy, setBusy] = useState(false);

  function runSearch(topic: string, lv: string) {
    if (!topic.trim()) return;
    setBusy(true);
    setResult('');
    // Placeholder overview: a real AI call can be wired through the assistant page's connection later.
    setTimeout(() => {
      setResult(
        [
          `Research overview: ${topic}`,
          ``,
          `Tuned for a ${lv} researcher. Open the AI Assistant page and ask "Give me a research overview of ${topic}" to generate a full briefing with the sections below.`,
          ``,
          `A good overview covers:`,
          ...SECTIONS.map((s) => `  • ${s.key} — ${s.hint}`),
          ``,
          `Tip: save search terms from the assistant, then take them to a real index (Google Scholar, PubMed, arXiv) rather than trusting any single summary.`,
        ].join('\n'),
      );
      setBusy(false);
    }, 600);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-700">
          <Compass className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-heading text-3xl font-black text-slate-900">Explore a topic</h1>
          <p className="text-slate-600">Get oriented before you dive into the literature.</p>
        </div>
      </div>

      <form
        className="mt-8 flex items-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm focus-within:border-sky-300 focus-within:ring-4 focus-within:ring-sky-100"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(q, level);
        }}
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. gut microbiome and mood"
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={busy || !q.trim()}
          className="flex items-center gap-2 rounded-xl bg-sky-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {busy ? 'Working…' : 'Explore'}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {LEVELS.map((l) => (
          <button
            key={l}
            onClick={() => {
              setLevel(l);
              if (result) runSearch(q, l);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
              level === l
                ? 'border-sky-600 bg-sky-600 font-semibold text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300'
            }`}
          >
            {l.charAt(0).toUpperCase() + l.slice(1)}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="text-sm text-slate-500">Try:</span>
        {DEMO_TOPICS.map((t) => (
          <button
            key={t}
            onClick={() => {
              setQ(t);
              runSearch(t, level);
            }}
            className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600 transition hover:bg-sky-100 hover:text-sky-800"
          >
            {t}
          </button>
        ))}
      </div>

      {busy && (
        <div className="mt-8 animate-pulse space-y-3 rounded-3xl border border-slate-200 bg-white p-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-4 rounded bg-slate-100" style={{ width: `${90 - i * 9}%` }} />
          ))}
        </div>
      )}

      {result && !busy && (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white shadow-sm">
          <pre className="overflow-x-auto whitespace-pre-wrap p-6 font-body text-[15px] leading-relaxed text-slate-800">
            {result}
          </pre>
          <div className="border-t border-slate-100 p-4">
            <a
              href="/assistant"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/assistant');
                window.dispatchEvent(new PopStateEvent('popstate'));
                window.scrollTo({ top: 0 });
              }}
              className="inline-flex items-center gap-2 rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
            >
              Continue with the AI assistant
            </a>
          </div>
        </div>
      )}

      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: 'Never trust one source', desc: 'Every overview is a starting point. Read the actual papers it points to.' },
          { icon: ListSearch, title: 'Search terms matter', desc: 'The right keywords are the difference between finding the field and missing it.' },
          { icon: HelpCircle, title: 'Look for open questions', desc: 'Unsettled debates are where a student project can contribute.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-3xl border border-slate-200 bg-white p-5">
            <Icon className="h-5 w-5 text-sky-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
