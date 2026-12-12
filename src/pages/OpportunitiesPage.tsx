import { useEffect, useMemo, useState } from 'react';
import { OPPORTUNITIES, OPPORTUNITY_CATEGORIES, FIELD_TAGS, fundingKinds, FUNDING_OPTIONS, type Opportunity } from '@/lib/opportunities';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Link } from '@/components/Link';
import { Search, ExternalLink, Bookmark, BookmarkCheck, Filter, Trophy, MapPin, DollarSign, Users, Gauge, CalendarClock, X } from 'lucide-react';

const LEVEL_FILTERS = ['high school', 'undergraduate', 'graduate', 'PhD'];
const COMPETITIVENESS_STYLES: Record<string, string> = {
  'Open to most': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Selective: 'bg-amber-50 text-amber-700 border-amber-200',
  'Very selective': 'bg-orange-50 text-orange-700 border-orange-200',
  Elite: 'bg-rose-50 text-rose-700 border-rose-200',
};

const CATEGORY_STYLES: Record<string, string> = {
  Competition: 'bg-sky-100 text-sky-800',
  Program: 'bg-teal-100 text-teal-800',
  Internship: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  Journal: 'bg-emerald-100 text-emerald-800',
  Camp: 'bg-amber-100 text-amber-800',
  Fair: 'bg-rose-100 text-rose-800',
};

function OppCard({ opp, saved, savedDeadline, onToggleSave, onSetDeadline, signedIn }: { opp: Opportunity; saved: boolean; savedDeadline?: string | null; onToggleSave: (o: Opportunity) => void; onSetDeadline: (o: Opportunity) => void; signedIn: boolean }) {
  return (
    <article className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CATEGORY_STYLES[opp.category] ?? 'bg-slate-100 text-slate-700'}`}>
            {opp.category}
          </span>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${COMPETITIVENESS_STYLES[opp.competitiveness]}`}>
            {opp.competitiveness}
          </span>
        </div>
        <button
          onClick={() => onToggleSave(opp)}
          title={signedIn ? (saved ? 'Saved' : 'Save to my list') : 'Sign in to save'}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition ${
            saved ? 'bg-amber-100 text-amber-600' : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'
          }`}
        >
          {saved ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
        </button>
      </div>

      {saved && signedIn && (
        <button
          onClick={() => onSetDeadline(opp)}
          className={`mt-2 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            savedDeadline
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-dashed border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          {savedDeadline ? `Deadline tracked: ${savedDeadline} — tap to change` : 'Track the application deadline'}
        </button>
      )}

      <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-slate-900">{opp.name}</h3>
      <p className="text-sm text-slate-500">{opp.organizer}</p>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{opp.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-500">
        <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" /><span>{opp.timing}</span></div>
        <div className="flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5 text-slate-400" /><span>{opp.cost}</span></div>
        <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-slate-400" /><span>{opp.teamSize}</span></div>
        <div className="flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5 text-slate-400" /><span>{opp.levels.join(', ')}</span></div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {opp.fields.slice(0, 4).map((f) => (
          <span key={f} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{f}</span>
        ))}
      </div>

      <a
        href={opp.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
      >
        Visit official site <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </article>
  );
}

export function OpportunitiesPage() {
  const { session } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [level, setLevel] = useState<string>('');
  const [field, setField] = useState<string>('');
  const [funding, setFunding] = useState<string>('');
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [savedRows, setSavedRows] = useState<Record<string, { deadline: string | null }>>({});
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [deadlineFor, setDeadlineFor] = useState<Opportunity | null>(null);
  const [deadlineValue, setDeadlineValue] = useState('');

  useEffect(() => {
    if (!session) return;
    supabase.from('saved_opportunities').select('slug, deadline').eq('user_id', session.user.id).then(({ data }) => {
      if (!data) return;
      setSavedSlugs(new Set(data.map((r) => r.slug)));
      const rows: Record<string, { deadline: string | null }> = {};
      for (const r of data) rows[r.slug] = { deadline: r.deadline };
      setSavedRows(rows);
    });
  }, [session]);

  async function toggleSave(opp: Opportunity) {
    if (!session) return;
    if (savedSlugs.has(opp.slug)) {
      await removeSaved(opp);
    } else {
      setSavedSlugs((prev) => new Set(prev).add(opp.slug));
      await supabase.from('saved_opportunities').insert({ slug: opp.slug, title: opp.name });
    }
  }

  async function saveDeadline() {
    if (!session || !deadlineFor) return;
    const slug = deadlineFor.slug;
    await supabase
      .from('saved_opportunities')
      .update({ deadline: deadlineValue || null })
      .eq('user_id', session.user.id)
      .eq('slug', slug);
    setSavedRows((prev) => ({ ...prev, [slug]: { deadline: deadlineValue || null } }));
    setDeadlineFor(null);
    setDeadlineValue('');
  }

  async function removeSaved(opp: Opportunity) {
    if (!session) return;
    setSavedSlugs((prev) => {
      const next = new Set(prev);
      next.delete(opp.slug);
      return next;
    });
    setSavedRows((prev) => {
      const next = { ...prev };
      delete next[opp.slug];
      return next;
    });
    await supabase.from('saved_opportunities').delete().eq('user_id', session.user.id).eq('slug', opp.slug);
  }

  function openDeadlineModal(opp: Opportunity) {
    setDeadlineFor(opp);
    setDeadlineValue(savedRows[opp.slug]?.deadline ?? '');
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OPPORTUNITIES.filter((o) => {
      if (category !== 'All' && o.category !== category) return false;
      if (level && !o.levels.includes(level)) return false;
      if (field && !o.fields.includes(field) && !o.fields.includes('Any field')) return false;
      if (showSavedOnly && !savedSlugs.has(o.slug)) return false;
      if (funding) {
        const kinds = fundingKinds(o);
        if (!kinds.length) return false;
        if (funding !== 'any' && !kinds.includes(funding as never)) return false;
      }
      if (q && !(`${o.name} ${o.organizer} ${o.description} ${o.fields.join(' ')}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [query, category, level, field, funding, showSavedOnly, savedSlugs]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-700">
          <Trophy className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-heading text-3xl font-black text-slate-900">Opportunities hub</h1>
          <p className="text-slate-600">{OPPORTUNITIES.length}+ competitions, programs, internships, journals, camps, and fairs.</p>
        </div>
      </div>

      <div className="sticky top-16 z-30 -mx-4 mt-8 border-b border-slate-100 bg-white/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-3xl sm:border sm:border-slate-200 sm:px-5 sm:shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-sky-400 focus-within:bg-white">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, organizer, or field…"
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-slate-400"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
            >
              <option value="">All levels</option>
              {LEVEL_FILTERS.map((l) => (
                <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>
              ))}
            </select>
            <select
              value={field}
              onChange={(e) => setField(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
            >
              <option value="">All fields</option>
              {FIELD_TAGS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <select
              value={funding}
              onChange={(e) => setFunding(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
            >
              {FUNDING_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
            {session && (
              <button
                onClick={() => setShowSavedOnly((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  showSavedOnly ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                Saved
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {OPPORTUNITY_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                category === c ? 'bg-sky-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {!session && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4">
          <p className="text-sm text-sky-950">
            <Filter className="mr-1.5 inline h-4 w-4" />
            Create a free account to bookmark opportunities and keep a personal shortlist.
          </p>
          <Link to="/auth?mode=signup" className="rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800">
            Sign up
          </Link>
        </div>
      )}

      <p className="mt-6 text-sm text-slate-500">
        Showing {filtered.length} of {OPPORTUNITIES.length} opportunities
      </p>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 p-16 text-center text-slate-500">
          Nothing matches those filters. Try widening your search.
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((opp) => (
            <OppCard
              key={opp.slug}
              opp={opp}
              saved={savedSlugs.has(opp.slug)}
              savedDeadline={savedRows[opp.slug]?.deadline}
              onToggleSave={toggleSave}
              onSetDeadline={openDeadlineModal}
              signedIn={!!session}
            />
          ))}
        </div>
      )}
      <DeadlineModal
        opp={deadlineFor}
        value={deadlineValue}
        onChange={setDeadlineValue}
        onSave={saveDeadline}
        onClose={() => setDeadlineFor(null)}
      />
    </div>
  );
}

function DeadlineModal({
  opp,
  value,
  onChange,
  onSave,
  onClose,
}: {
  opp: Opportunity | null;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  if (!opp) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-heading text-lg font-bold text-slate-900">Track application deadline</h3>
            <p className="mt-0.5 text-sm text-slate-500">{opp.name}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-600">
            When is your application due? It will show up in your workspace planner with a countdown.
          </span>
          <input
            type="date"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:bg-white"
          />
        </label>
        <div className="mt-4 flex gap-2">
          <button
            onClick={onSave}
            className="flex-1 rounded-xl bg-sky-900 py-2.5 text-sm font-bold text-white transition hover:bg-sky-800"
          >
            Save deadline
          </button>
          {value && (
            <button
              onClick={() => {
                onChange('');
                onSave();
              }}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
