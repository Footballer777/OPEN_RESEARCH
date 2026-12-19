import { useMemo, useState } from 'react';
import { ClipboardCheck, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';

type Criterion = {
  id: string;
  label: string;
  hint: string;
};

const CRITERIA: Criterion[] = [
  { id: 'question', label: 'The research question is specific and testable', hint: '"How does X affect Y in [specific context]?" — not "Why is X important?"' },
  { id: 'gap', label: 'It names what is already known and the gap it fills', hint: 'You can point to a review paper and say "studies cover A and B, but not C."' },
  { id: 'method', label: 'The method can actually answer the question', hint: 'The data or experiment you propose maps onto the claim you want to make.' },
  { id: 'feasibility', label: 'You can do it with what you have', hint: 'Time, equipment, access, and skills are realistic within your deadline.' },
  { id: 'variables', label: 'Variables and controls are defined', hint: 'Independent, dependent, and controlled variables are named explicitly.' },
  { id: 'sample', label: 'The data or sample is enough to support the claim', hint: 'Sample size, number of trials, or corpus size is justified, not incidental.' },
  { id: 'ethics', label: 'Ethics and safety are addressed', hint: 'Human subjects, privacy, hazards, or biosecurity concerns are considered.' },
  { id: 'impact', label: 'You can say why the result matters', hint: 'Who cares about the answer, and what changes if it goes either way?' },
];

const SCALE = [
  { value: 0, label: 'Not yet', color: 'bg-rose-500' },
  { value: 1, label: 'Somewhat', color: 'bg-amber-500' },
  { value: 2, label: 'Mostly', color: 'bg-sky-500' },
  { value: 3, label: 'Strongly', color: 'bg-emerald-600' },
];

const ADVICE: Record<string, string> = {
  question: 'Narrow with this template: "How does [X] affect [Y] in [specific context]?" If you cannot imagine the data table that would answer it, it is still a topic, not a question.',
  gap: 'Read two or three recent review papers on your topic and write one sentence on what they cover. Your gap statement is what they leave out — cite them by name.',
  method: 'Write the method as steps another student could follow without you. If a step requires a measurement you cannot name, the method needs work.',
  feasibility: 'Cut scope until the timeline fits with a month to spare. A small completed study beats an ambitious half-done one every time.',
  variables: 'Make a three-column table: what you change, what you measure, what you hold constant. Everything in column three is a controlled variable — name them all.',
  sample: 'State a number: how many trials, participants, or data points, and why that number is defensible. "More than a few" is not an answer.',
  ethics: 'If people, animals, personal data, or hazardous materials are involved, check your school\u2019s or a mentor\u2019s approval process before you collect anything.',
  impact: 'Write the two endings: "If the answer is yes, then…; if no, then…". If both endings are uninteresting, rethink the question.',
};

export function ProposalRubric({ dark = false }: { dark?: boolean }) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [proposalTitle, setProposalTitle] = useState('');

  const answered = CRITERIA.filter((c) => scores[c.id] !== undefined).length;
  const total = answered * 3;
  const earned = CRITERIA.reduce((a, c) => a + (scores[c.id] ?? 0), 0);
  const pct = total ? Math.round((earned / total) * 100) : 0;
  const weakest = useMemo(
    () =>
      CRITERIA.filter((c) => scores[c.id] !== undefined)
        .sort((a, b) => (scores[a.id] ?? 0) - (scores[b.id] ?? 0))
        .slice(0, 2)
        .map((c) => ({ ...c, score: scores[c.id] ?? 0 }))
        .filter((c) => c.score < 3),
    [scores],
  );

  const verdict =
    !answered
      ? null
      : pct >= 85
        ? { text: 'Submission-ready', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200', icon: CheckCircle2 }
        : pct >= 60
          ? { text: 'Close — tighten the weak spots', tone: 'bg-sky-50 text-sky-800 border-sky-200', icon: CheckCircle2 }
          : { text: 'Needs work before submitting', tone: 'bg-amber-50 text-amber-800 border-amber-200', icon: AlertTriangle };

  const panel = dark
    ? 'rounded-3xl border border-white/10 bg-slate-900/70 shadow-xl shadow-indigo-950/50 backdrop-blur'
    : 'rounded-3xl border border-slate-200 bg-white shadow-sm';
  const headingText = dark ? 'text-white' : 'text-slate-900';
  const subText = dark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = dark ? 'border-white/10 bg-white/5' : 'border-slate-100 bg-slate-50/60';
  const inputCls = dark
    ? 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-teal-400/60 focus:bg-white/10'
    : 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-teal-400 focus:bg-white';

  return (
    <section className={panel}>
      <div className={`border-b px-5 py-3.5 ${dark ? 'border-white/10' : 'border-slate-100'}`}>
        <h2 className={`flex items-center gap-2 text-sm font-bold ${headingText}`}>
          <ClipboardCheck className={`h-4 w-4 ${dark ? 'text-teal-300' : 'text-teal-600'}`} /> Proposal self-check rubric
        </h2>
        <p className={`mt-1 text-xs ${subText}`}>
          Rate each statement honestly before you submit a proposal or start a peer review. Weak scores come with
          concrete fixes.
        </p>
      </div>

      <div className="p-5">
        <input
          value={proposalTitle}
          onChange={(e) => setProposalTitle(e.target.value)}
          placeholder="Proposal title (optional) — e.g. 'Effect of screen timing on sleep quality in teens'"
          className={inputCls}
        />

        <div className="mt-4 space-y-4">
          {CRITERIA.map((c, i) => (
            <div key={c.id} className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className={`text-sm font-semibold ${dark ? 'text-slate-100' : 'text-slate-800'}`}>
                  <span className={`mr-1.5 ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{i + 1}.</span>
                  {c.label}
                </p>
                {scores[c.id] !== undefined && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold text-white ${SCALE[scores[c.id]].color}`}>
                    {SCALE[scores[c.id]].label}
                  </span>
                )}
              </div>
              <p className={`mt-1 text-xs ${subText}`}>{c.hint}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {SCALE.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setScores((prev) => ({ ...prev, [c.id]: s.value }))}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      scores[c.id] === s.value
                        ? dark
                          ? 'border-transparent bg-teal-400 text-slate-950'
                          : 'border-transparent bg-slate-900 text-white'
                        : dark
                          ? 'border-white/15 bg-transparent text-slate-400 hover:border-teal-400/50 hover:text-teal-200'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400 hover:text-slate-800'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {answered > 0 && (
          <div className={`mt-5 rounded-2xl border p-5 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-sm font-semibold ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                {proposalTitle.trim() || 'Your proposal'}
              </span>
              <span className={`font-heading text-xl font-black ${dark ? 'text-white' : 'text-slate-900'}`}>{pct}%</span>
            </div>
            <div className={`mt-2 h-2 overflow-hidden rounded-full ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  pct >= 85 ? 'bg-emerald-500' : pct >= 60 ? 'bg-sky-500' : 'bg-amber-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {verdict && (
              <p className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${verdict.tone}`}>
                <verdict.icon className="h-3.5 w-3.5" /> {verdict.text}
              </p>
            )}

            {weakest.length > 0 && (
              <div className="mt-4">
                <p className={`text-xs font-bold uppercase tracking-wider ${dark ? 'text-slate-500' : 'text-slate-400'}`}>Fix these first</p>
                <ul className="mt-2 space-y-2.5">
                  {weakest.map((c) => (
                    <li key={c.id} className={`text-sm leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                      <span className={`font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>{c.label}:</span> {ADVICE[c.id]}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {answered > 0 && (
          <button
            onClick={() => {
              setScores({});
              setProposalTitle('');
            }}
            className={`mt-4 flex items-center gap-1.5 text-xs font-medium transition ${dark ? 'text-slate-500 hover:text-rose-400' : 'text-slate-400 hover:text-rose-500'}`}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset rubric
          </button>
        )}
      </div>
    </section>
  );
}
