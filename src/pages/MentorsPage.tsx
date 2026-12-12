import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Link } from '@/components/Link';
import { timeAgo } from '@/lib/utils';
import { Search, GraduationCap, CalendarClock, Send, X, CheckCircle2, Clock, Globe, MessageSquare } from 'lucide-react';

type Mentor = {
  id: string;
  name: string;
  title: string;
  institution: string;
  fields: string[];
  expertise: string;
  bio: string;
  session_format: string;
  availability: string;
  accent: string;
  contact_hint: string;
};

type Request = {
  id: string;
  mentor_id: string;
  message: string;
  status: string;
  created_at: string;
};

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  accepted: 'bg-emerald-100 text-emerald-800',
  declined: 'bg-rose-100 text-rose-800',
};

export function MentorsPage() {
  const { session } = useAuth();
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState<Mentor | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    load();
  }, [session]);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('mentors').select('*').order('name');
    setMentors((data ?? []) as never);
    if (session) {
      const { data: rData } = await supabase
        .from('mentor_requests')
        .select('*')
        .order('created_at', { ascending: false });
      setRequests((rData ?? []) as never);
    }
    setLoading(false);
  }

  async function submitRequest() {
    if (!session || !requesting || !message.trim()) return;
    setSending(true);
    const { error } = await supabase
      .from('mentor_requests')
      .insert({ mentor_id: requesting.id, message: message.trim() });
    if (!error) {
      setSent(true);
      setRequests((rs) => [
        {
          id: 'temp-' + Date.now(),
          mentor_id: requesting.id,
          message: message.trim(),
          status: 'pending',
          created_at: new Date().toISOString(),
        },
        ...rs,
      ]);
      setMessage('');
    }
    setSending(false);
  }

  const visible = mentors.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${m.name} ${m.institution} ${m.expertise} ${m.fields.join(' ')}`.toLowerCase().includes(q);
  });

  const mentorName = (id: string) => mentors.find((m) => m.id === id)?.name ?? 'Mentor';
  const requestedMentorIds = new Set(requests.map((r) => r.mentor_id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-700">
            <GraduationCap className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-heading text-3xl font-black text-slate-900">Mentor directory</h1>
            <p className="text-slate-600">
              Researchers and professors offering guidance — browse expertise, then request a virtual advising session.
            </p>
          </div>
        </div>
      </div>

      {!session && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4">
          <p className="text-sm text-sky-950">Sign in to request a virtual advising session with a mentor.</p>
          <Link to="/auth" className="rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800">
            Sign in
          </Link>
        </div>
      )}

      {session && requests.length > 0 && (
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MessageSquare className="h-4 w-4 text-violet-600" /> Your advising requests
          </h2>
          <ul className="mt-3 space-y-2">
            {requests.slice(0, 5).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5">
                <span className="text-sm font-semibold text-slate-800">{mentorName(r.mentor_id)}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_STYLES[r.status] ?? 'bg-slate-100 text-slate-600'}`}>
                  {r.status}
                </span>
                <span className="ml-auto text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                <p className="w-full truncate text-xs text-slate-500">"{r.message}"</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex items-center rounded-2xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-sky-400">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, field, or expertise — e.g. 'quantum', 'field study', 'history paper'"
          className="w-full bg-transparent px-3 py-3 text-sm outline-none placeholder:text-slate-400"
        />
      </div>

      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-3xl bg-slate-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 p-16 text-center text-slate-500">
          No mentors match that search. Try a broader term.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((m) => {
            const already = requestedMentorIds.has(m.id);
            return (
              <article key={m.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} accent={m.accent} size="lg" />
                  <div className="min-w-0">
                    <h3 className="truncate font-heading text-base font-bold text-slate-900">{m.name}</h3>
                    <p className="truncate text-xs text-slate-500">{m.title}</p>
                    <p className="truncate text-xs text-slate-500">{m.institution}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.fields.map((f) => (
                    <span key={f} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {f}
                    </span>
                  ))}
                </div>

                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{m.bio}</p>

                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-700">Can help with:</span> {m.expertise}
                </p>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-slate-400" /> {m.session_format}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock
                      className={`h-3.5 w-3.5 ${m.availability.toLowerCase().includes('waitlist') ? 'text-amber-500' : 'text-emerald-500'}`}
                    />
                    {m.availability}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-slate-400" /> Virtual — {m.contact_hint}
                  </p>
                </div>

                {session ? (
                  already ? (
                    <span className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-500">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Request sent
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setRequesting(m);
                        setSent(false);
                      }}
                      className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
                    >
                      Request advising
                    </button>
                  )
                ) : (
                  <Link
                    to="/auth"
                    className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    Sign in to request
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Request modal */}
      {requesting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={() => setRequesting(null)}>
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sent ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h3 className="mt-4 font-heading text-xl font-bold text-slate-900">Request sent</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                  {requesting.name} will see your request along with your message. Watch the workspace for a reply.
                </p>
                <button
                  onClick={() => setRequesting(null)}
                  className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar name={requesting.name} accent={requesting.accent} size="lg" />
                    <div>
                      <h3 className="font-heading text-lg font-bold text-slate-900">{requesting.name}</h3>
                      <p className="text-xs text-slate-500">
                        {requesting.title} · {requesting.institution}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setRequesting(null)} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-800">Session:</span> {requesting.session_format} ·{' '}
                    {requesting.availability}
                  </p>
                  <p className="mt-1">
                    <span className="font-semibold text-slate-800">Can help with:</span> {requesting.expertise}
                  </p>
                </div>

                <label className="mt-4 block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Your message — be specific about what you want help with
                  </span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. I am a junior working on a project about local water quality. I have a research question and rough data plan, and I would like feedback on the method before I start collecting samples."
                    className="min-h-[120px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-sky-400 focus:bg-white"
                  />
                </label>

                <button
                  onClick={submitRequest}
                  disabled={sending || !message.trim()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 py-3 text-sm font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> {sending ? 'Sending…' : 'Send request'}
                </button>
                <p className="mt-3 text-center text-[11px] text-slate-400">
                  Share your research context, not personal details. Requests go through OPEN, not your email.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
