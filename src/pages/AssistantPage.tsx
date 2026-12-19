import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2, FileText, Paperclip, Sparkles, Loader2, ExternalLink, Zap, ShieldQuestion, Link2, Search } from 'lucide-react';
import { ProposalRubric } from '@/components/ProposalRubric';
import { findSources, type Source } from '@/lib/sources';
import { askAI, type ChatTurn } from '@/lib/aiClient';
import { getTokenUsage, spendTokens, tokensLeft } from '@/lib/tokens';

type Msg = { role: 'user' | 'assistant'; text: string; sources?: Source[] };

const LEVELS = ['high school', 'undergraduate', 'graduate', 'PhD'];
const QUICK_PROMPTS = [
  'Explain my topic like I am new to it',
  'Help me find a research question',
  'Critique my thesis statement',
  'What keywords should I search for?',
  'How do I structure a literature review?',
];

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = trimmed.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

function textStats(t: string) {
  const words = t.match(/[A-Za-z\u2019'-]+/g) ?? [];
  const sentences = Math.max(t.split(/(?<=[.!?])\s+/).filter((s) => s.length > 1).length, 1);
  const syl = words.reduce((a, w) => a + syllables(w), 0);
  const grade = Math.max(0, 0.39 * (words.length / sentences) + 11.8 * (syl / Math.max(words.length, 1)) - 15.59);
  const cites = (t.match(/\([A-Z][A-Za-z-]+[^)]*\d{4}[a-z]?\)|\[\d+(?:[,\u2013-]\d+)*\]/g) ?? []).length;
  return { words: words.length, sentences, wps: (words.length / sentences).toFixed(1), grade: grade.toFixed(1), cites };
}

function SourceList({ sources }: { sources: Source[] }) {
  return (
    <div className="mt-3 rounded-2xl border border-teal-400/20 bg-cyan-400/5 p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
        <Link2 className="h-3.5 w-3.5" /> Real sources found for this topic
      </p>
      <ul className="mt-2 space-y-2">
        {sources.map((s) => (
          <li key={s.url}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-xl bg-slate-900/70 px-3 py-2 ring-1 ring-white/5 transition hover:ring-teal-400/40"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-teal-300 group-hover:underline">{s.title}</span>
                <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-cyan-400">{s.origin}{s.meta ? ` · ${s.meta}` : ''}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">{s.snippet}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AssistantPage() {
  const [level, setLevel] = useState('high school');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [paperText, setPaperText] = useState('');
  const [rubric, setRubric] = useState('');
  const [feedback, setFeedback] = useState('');
  const [paperBusy, setPaperBusy] = useState(false);
  const [usage, setUsage] = useState(getTokenUsage());
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const pct = Math.min(100, Math.round((usage.used / usage.limit) * 100));

  async function handleFile(f: File | undefined) {
    if (!f) return;
    const name = f.name.toLowerCase();
    if (name.endsWith('.docx')) {
      try {
        // @ts-expect-error global mammoth loaded from CDN
        const mammoth = window.mammoth;
        if (!mammoth) {
          setPaperText('Could not load the Word reader. Paste your text directly instead.');
          return;
        }
        const buf = await f.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer: buf });
        setPaperText(res.value);
      } catch {
        setPaperText('Could not read that file. Paste your text instead.');
      }
    } else {
      const text = await f.text();
      setPaperText(text);
    }
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    if (tokensLeft() <= 0) {
      setMessages((m) => [
        ...m,
        { role: 'user', text: q },
        { role: 'assistant', text: 'Daily limit reached — the meter resets tomorrow. Until then, use the source finder below or the community for feedback.' },
      ]);
      return;
    }
    setInput('');
    const history: ChatTurn[] = [...messages, { role: 'user' as const, text: q }].map((m) => ({
      role: m.role,
      content: m.text,
    }));
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setBusy(true);

    const result = await askAI(history, level);
    const reply = result.reply ?? buildReply(q, level);
    setMessages((m) => [...m, { role: 'assistant', text: reply, sources: result.sources as Source[] | undefined }]);
    setUsage(spendTokens(reply.length));
    setBusy(false);
  }

  async function runSourceSearch() {
    const q = input.trim() || (messages.length ? '' : '');
    const topic = q || paperText.slice(0, 80);
    if (!topic.trim()) return;
    setSearching(true);
    setSearchError('');
    const { sources, error } = await findSources(topic);
    setMessages((m) => [
      ...m,
      { role: 'user', text: `Find real sources on: ${topic}` },
      { role: 'assistant', text: `Here are genuine, openable pages matching "${topic}". Open each and read it yourself before citing.`, sources },
    ]);
    if (error) setSearchError(error);
    setSearching(false);
    setInput('');
  }

  function getFeedback() {
    if (!paperText.trim()) return;
    setPaperBusy(true);
    setFeedback('');
    setTimeout(() => {
      const s = textStats(paperText);
      setFeedback(
        [
          'OVERALL ASSESSMENT',
          `Your draft runs ${s.words} words across ${s.sentences} sentences, with a reading level around grade ${s.grade} and ${s.cites} in-text citation${s.cites === 1 ? '' : 's'} detected.`,
          `A full AI review is not connected yet, so treat what follows as a structural checklist rather than a critique of your argument.`,
          ``,
          `WHAT TO CHECK YOURSELF`,
          `1. Thesis: can a reader state your central claim after reading only your first and last paragraphs? If not, sharpen it.`,
          `2. Structure: does each paragraph advance exactly one idea? Read topic sentences alone in order — they should form a summary of the whole paper.`,
          `3. Evidence: circle every factual claim. Does it have a citation? Flag anything you "remember reading" but cannot locate.`,
          `4. Clarity: sentences averaging over ${s.wps} words per sentence is high; break up the longest sentences.`,
          `5. Sources: ${s.cites === 0 ? 'No in-text citations were detected. Add them in the style your field expects (APA, MLA, or number brackets).' : `${s.cites} in-text citation patterns found. Check each entry appears in your bibliography.`}`,
          ``,
          `TOP NEXT STEPS`,
          `• Verify every citation by opening the source yourself — never cite a paper you have not read.`,
          `• Read the draft aloud; stumble points are usually clarity problems.`,
          `• Ask a peer in the Community page for feedback on the section you are least sure about.`,
        ].join('\n'),
      );
      setUsage(spendTokens(1200));
      setPaperBusy(false);
    }, 900);
  }

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-slate-950">
      {/* Star field + nebula glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,0.9) 50%, transparent 51%), radial-gradient(1px 1px at 28% 64%, rgba(255,255,255,0.7) 50%, transparent 51%), radial-gradient(1.5px 1.5px at 44% 12%, rgba(165,243,252,0.9) 50%, transparent 51%), radial-gradient(1px 1px at 58% 38%, rgba(255,255,255,0.6) 50%, transparent 51%), radial-gradient(1px 1px at 72% 78%, rgba(255,255,255,0.8) 50%, transparent 51%), radial-gradient(1.5px 1.5px at 86% 24%, rgba(94,234,212,0.8) 50%, transparent 51%), radial-gradient(1px 1px at 92% 58%, rgba(255,255,255,0.7) 50%, transparent 51%), radial-gradient(1px 1px at 8% 86%, rgba(255,255,255,0.6) 50%, transparent 51%), radial-gradient(1px 1px at 36% 90%, rgba(165,243,252,0.7) 50%, transparent 51%), radial-gradient(1px 1px at 64% 6%, rgba(255,255,255,0.8) 50%, transparent 51%)',
        }}
      />
      <div aria-hidden className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-teal-500/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-teal-400 text-white shadow-lg shadow-teal-500/20">
            <Bot className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-heading text-4xl font-black tracking-tight text-white sm:text-5xl">AI research assistant</h1>
            <p className="mt-1 text-slate-400">Chat, real source search, paper feedback, and a proposal rubric.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                level === l
                  ? 'border-teal-400 bg-teal-400 text-slate-950 shadow shadow-teal-400/30'
                  : 'border-white/15 text-slate-300 hover:border-teal-400/50 hover:text-white'
              }`}
            >
              {l.charAt(0).toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Token meter */}
      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
        <Zap className={`h-4 w-4 ${pct >= 100 ? 'text-rose-400' : pct > 70 ? 'text-amber-400' : 'text-teal-300'}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Daily usage</span>
            <span className="tabular-nums">
              {usage.used.toLocaleString()} / {usage.limit.toLocaleString()} tokens
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                pct >= 100 ? 'bg-rose-400' : pct > 70 ? 'bg-amber-400' : 'bg-teal-300'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <span className="shrink-0 text-[11px] text-slate-500">resets daily</span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Chat */}
        <section className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-xl shadow-indigo-950/50 backdrop-blur">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-teal-300" /> Ask anything
            </h2>
            {messages.length > 0 && (
              <button onClick={() => setMessages([])} className="flex items-center gap-1 text-xs text-slate-500 transition hover:text-rose-400">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          <div ref={logRef} className="flex min-h-[420px] flex-1 flex-col gap-3 overflow-y-auto p-5 lg:max-h-[560px]">
            {messages.length === 0 && (
              <div className="my-auto text-center">
                <p className="text-sm text-slate-400">Start with one of these, adapted to the {level} level:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => send(p)}
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-300 transition hover:border-teal-400/60 hover:bg-teal-400/10 hover:text-teal-200"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'self-end rounded-br-sm bg-gradient-to-br from-indigo-500 to-teal-500 text-white'
                    : 'self-start w-full max-w-full rounded-bl-sm border border-white/10 bg-white/5 text-slate-100'
                }`}
              >
                {m.role === 'assistant' ? (
                  <div className="whitespace-pre-wrap">{m.text}</div>
                ) : (
                  <span className="whitespace-pre-wrap">{m.text}</span>
                )}
                {m.sources && <SourceList sources={m.sources} />}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 self-start text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking at the {level} level…
              </div>
            )}
            {searching && (
              <div className="flex items-center gap-2 self-start text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching Wikipedia and Semantic Scholar…
              </div>
            )}
          </div>

          <form
            className="border-t border-white/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about your research…"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-teal-400/60 focus:bg-white/10"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-teal-500 text-white transition hover:brightness-110 disabled:opacity-40"
                title="Ask"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={runSourceSearch}
              disabled={searching || (!input.trim() && !messages.length)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-400/30 bg-teal-400/10 py-2.5 text-xs font-semibold text-teal-200 transition hover:bg-teal-400/20 disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              Find real, openable sources on this topic
            </button>
            {searchError && <p className="mt-1.5 text-center text-[11px] text-rose-400">{searchError}</p>}
          </form>
        </section>

        {/* Paper check */}
        <section className="rounded-3xl border border-white/10 bg-slate-900/70 shadow-xl shadow-indigo-950/50 backdrop-blur">
          <div className="border-b border-white/10 px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <FileText className="h-4 w-4 text-teal-300" /> Paper check
            </h2>
          </div>
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:border-teal-400/50 hover:bg-teal-400/10 hover:text-teal-200">
                <Paperclip className="h-4 w-4" /> Upload .docx, .txt or .md
                <input
                  type="file"
                  accept=".docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>
              <input
                value={rubric}
                onChange={(e) => setRubric(e.target.value)}
                placeholder="Assignment or rubric (optional)"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-teal-400/60 focus:bg-white/10"
              />
            </div>
            <textarea
              value={paperText}
              onChange={(e) => setPaperText(e.target.value)}
              placeholder="Paste your paper here, or upload a file above."
              className="mt-3 min-h-[170px] w-full resize-y rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-white outline-none placeholder:text-slate-500 focus:border-teal-400/60 focus:bg-white/10"
            />

            {(() => {
              const s = paperText.trim() ? textStats(paperText) : null;
              if (!s) return null;
              return (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {[
                    [s.words, 'words'],
                    [s.sentences, 'sentences'],
                    [s.wps, 'words/sentence'],
                    [s.grade, 'reading grade'],
                    [s.cites, 'citations'],
                  ].map(([v, label]) => (
                    <div key={label as string} className="rounded-xl bg-white/5 p-2.5 text-center ring-1 ring-white/10">
                      <b className="block font-heading text-base text-white">{v}</b>
                      <span className="text-[11px] text-slate-400">{label}</span>
                    </div>
                  ))}
                </div>
              );
            })()}

            <button
              onClick={getFeedback}
              disabled={paperBusy || !paperText.trim()}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
            >
              {paperBusy ? 'Reading your paper…' : 'Get detailed feedback'}
            </button>

            {feedback && (
              <pre className="mt-4 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-teal-400/20 bg-teal-400/5 p-4 font-body text-sm leading-relaxed text-slate-100">
                {feedback}
              </pre>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6">
        <ProposalRubric dark />
      </div>

      <p className="mx-auto mt-8 flex max-w-3xl items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs leading-relaxed text-slate-400">
        <ShieldQuestion className="h-4 w-4 shrink-0" />
        Every source in a "real sources" result is a genuine page you can open. Read sources yourself before citing.
      </p>
      </div>
    </div>
  );
}

function buildReply(q: string, level: string): string {
  const l = q.toLowerCase().trim();

  // Small talk: answer like a person, not a research framework.
  if (/^(hi|hey|hello|yo|sup|hola|hiya|good (morning|afternoon|evening))\b[\s!.?]*$/.test(l) || /^(hi|hey|hello)\b[\s!.?]*$/.test(l)) {
    return [
      `Hey! Good to see you. What are you working on right now?`,
      ``,
      `A few things I can jump into with you:`,
      `• Hunting for a research question or a topic that actually excites you`,
      `• Finding competitions, programs, or internships that fit your level (${level})`,
      `• Reviewing a draft, thesis, or proposal you've already started`,
      ``,
      `Or just tell me what's on your mind — I'll take it from there.`,
    ].join('\n');
  }
  if (l.includes('how are you') || l.includes('what can you do') || l.includes('who are you') || l.includes('help me') === false && l.includes('help') && l.split(' ').length <= 4) {
    return [
      `I'm OPEN's research assistant — think of me as a mentor who's always around.`,
      ``,
      `I'm best at: sharpening research questions, planning literature searches, giving feedback on drafts and proposals, and pointing you toward competitions or programs worth your time.`,
      ``,
      `What are you trying to move forward?`,
    ].join('\n');
  }
  if (l.includes('thank')) {
    return `Anytime. Come back when you hit the next snag — that's what I'm here for.`;
  }
  if (l.includes('research question') || l.includes('topic')) {
    return [
      `A good research question for a ${level} student sits at the edge of what is known — specific enough to investigate, broad enough to matter.`,
      ``,
      `A reliable recipe:`,
      `1. Pick a topic you can tolerate thinking about for months.`,
      `2. Read two or three recent review papers on it (search "<topic> review" on Google Scholar).`,
      `3. In each review, find the "future directions" or "open questions" section. Those are donated project ideas.`,
      `4. Narrow with this template: "How does [X] affect [Y] in [specific context]?" The narrower the context, the more feasible.`,
      ``,
      `Test your question: could someone answer it with data or experiments you can realistically access this year? If not, narrow again.`,
      ``,
      `Tip: press "Find real, openable sources" below to pull actual pages on your topic instead of relying on this summary.`,
    ].join('\n');
  }
  if (l.includes('thesis') || l.includes('argument')) {
    return [
      `Share the thesis in the chat and I will be more specific, but here is the checklist I would apply:`,
      ``,
      `• Is it arguable? If reasonable people cannot disagree, it is a fact, not a thesis.`,
      `• Is it falsifiable? Could evidence in principle change your mind?`,
      `• Is it specific? "Social media is bad" fails; "limiting notifications reduced study interruption in a 2024 dorm study" works.`,
      `• Does the paper's structure actually defend THIS claim, or an earlier version of it? Thesis drift is the most common revision problem.`,
    ].join('\n');
  }
  if (l.includes('keyword') || l.includes('search') || l.includes('source') || l.includes('find')) {
    return [
      `Keyword strategy for ${level} level work:`,
      ``,
      `• Start with the jargon you already have, then let papers teach you more. Every relevant paper's title, abstract, and "keywords" field are new search terms.`,
      `• Use Boolean moves: "gut microbiome" AND (depression OR anxiety) NOT review.`,
      `• Search review articles first — they map the field and cite the important primary work.`,
      `• Try Google Scholar, PubMed (biomed), arXiv (physics/CS/math), and Semantic Scholar. Each indexes a different world.`,
      `• When you find one great paper, mine its bibliography AND look up papers that cited it (Scholar's "cited by"). That is how you trace a debate forward in time.`,
      ``,
      `Or press "Find real, openable sources" below — that queries live Wikipedia and Semantic Scholar indexes and gives you the actual links.`,
    ].join('\n');
  }
  if (l.includes('literature review') || l.includes('structure')) {
    return [
      `A literature review is not a list — it is an argument about what the field collectively knows and lacks.`,
      ``,
      `Structure that works:`,
      `1. Open with the state of the field in two or three sentences.`,
      `2. Organize by theme or debate, NOT paper by paper. ("Two camps disagree about X...")`,
      `3. End each section with what remains unsettled.`,
      `4. Close by naming the gap your work addresses — the review earns your right to the research question.`,
      ``,
      `Signal of a strong review: a reader unfamiliar with the field could state the main debate after reading it.`,
    ].join('\n');
  }
  return [
    `Here is how I would approach that at the ${level} level:`,
    ``,
    `1. Break "${q.trim()}" into the specific fact or decision you actually need first.`,
    `2. Identify what kind of source would settle it: a textbook for background, a review paper for the field's shape, a primary paper for the claim itself.`,
    `3. Write down what you already believe about it, and what evidence would change your mind. That habit is the core of doing research well.`,
    ``,
    `Want actual pages rather than advice? Press "Find real, openable sources" below and I will pull real links.`,
  ].join('\n');
}
