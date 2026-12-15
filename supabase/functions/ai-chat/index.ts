// AI chat proxy: forwards a conversation to OpenAI and returns the reply.
// When OPENAI_API_KEY is missing, it falls back to composing a research brief
// from live Wikipedia + Semantic Scholar results, so topic questions still get
// real studies, links, and project angles instead of generic advice.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `You are OPEN's AI research assistant, helping students (high school through PhD) do real research: find questions, read literature, design methods, enter competitions, and write papers.

Style rules:
- Talk like a brilliant, warm mentor in a conversation — like Claude or ChatGPT. Natural, direct, encouraging. Never robotic.
- If the user greets you or makes small talk, greet them back briefly, ask what they're working on, and offer a couple of concrete directions. Do NOT turn a greeting into a research framework.
- Match depth to the question: short conversational answers for short questions; deeper, structured answers for real research questions.
- Use short paragraphs and, only when genuinely helpful, compact numbered or bulleted lists. No giant headers, no filler.
- When a question needs sources, mention the "Find real, openable sources" button in the chat that queries Wikipedia and Semantic Scholar.
- Be concrete: name actual competitions, programs, journals, or papers when relevant (Regeneron STS, ISEF, RSI, MIT PRIMES, Journal of Emerging Investigators, etc.).
- The user's research level is stated in each request — calibrate vocabulary and expectations to it.`;

const RESEARCH_BRIEF_PROMPT = `You are OPEN's research mentor. You are given LIVE search results (from Wikipedia and Semantic Scholar) about the user's topic, plus the conversation. Use them as ground truth.

Write a research kickoff brief on the user's topic that is SPECIFIC, not generic. Structure it as plain text with short sections:
1. "What's happening in this field right now" — 3-4 sentences grounded in the live results, naming actual studies, findings, or debates by name and year where the results support it.
2. "Four ways you could mold a project" — four distinct, concrete project angles (e.g. a data-analysis angle, a survey/behavioral angle, a build/engineering angle, a literature-synthesis angle), each 1-2 sentences tied to the topic.
3. "Start here" — 3 specific next actions: which live source to open first and what to pull from it, one search string to run in Google Scholar, and one dataset or method to look for.
4. End with a one-line nudge to press "Find real, openable sources" for the clickable link list.

Rules:
- Reference the live results honestly: cite what they actually say, never invent findings, authors, or years.
- Keep it under 400 words, energetic mentor voice, calibrated to the user's level.
- If the results are thin, say what the field's hub areas seem to be from what IS there and still give four concrete project angles.`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface SourceResult {
  title: string;
  url: string;
  snippet: string;
  origin: string;
  meta?: string;
}

function lastUserText(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') return messages[i].content;
  }
  return '';
}

async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function gatherSources(query: string): Promise<SourceResult[]> {
  const sources: SourceResult[] = [];

  const wiki = await fetchJson(
    'https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=' + encodeURIComponent(query),
  );
  const wikiHits = (wiki as { query?: { search?: { title: string; snippet: string }[] } })?.query?.search;
  if (Array.isArray(wikiHits)) {
    for (const r of wikiHits.slice(0, 4)) {
      sources.push({
        title: r.title,
        url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
        snippet: (r.snippet || '').replace(/<[^>]+>/g, '').slice(0, 200),
        origin: 'Wikipedia',
        meta: 'Encyclopedia overview',
      });
    }
  }

  const s2 = await fetchJson(
    'https://api.semanticscholar.org/graph/v1/paper/search?fields=title,url,abstract,year,venue,citationCount&limit=5&query=' +
      encodeURIComponent(query),
  );
  const papers = (s2 as { data?: { title: string; url?: string; abstract?: string; year?: number; venue?: string; citationCount?: number }[] })?.data;
  if (Array.isArray(papers)) {
    for (const p of papers.filter((p) => !!p.url).slice(0, 5)) {
      sources.push({
        title: p.title,
        url: p.url!,
        snippet: p.abstract ? p.abstract.slice(0, 220) : 'Peer-reviewed paper.',
        origin: 'Semantic Scholar',
        meta: [p.venue, p.year, p.citationCount != null ? p.citationCount + ' citations' : null].filter(Boolean).join(' · '),
      });
    }
  }
  return sources;
}

function sourcesToContext(sources: SourceResult[]): string {
  return sources
    .slice(0, 8)
    .map((s, i) => `[${i + 1}] (${s.origin}) ${s.title}${s.meta ? ' | ' + s.meta : ''}\n${s.snippet}\nURL: ${s.url}`)
    .join('\n\n');
}

// Fallback brief when no LLM key is configured: built from real live results.
function composeLocalBrief(query: string, sources: SourceResult[], level: string): string {
  const papers = sources.filter((s) => s.origin === 'Semantic Scholar');
  const wiki = sources.filter((s) => s.origin === 'Wikipedia');
  const topic = query.trim().replace(/\s+/g, ' ');
  const lines: string[] = [];

  lines.push(`Here is a research kickoff on "${topic}" built from live results I just pulled (your level: ${level}).`);
  lines.push('');
  if (papers.length || wiki.length) {
    lines.push(`WHAT'S HAPPENING IN THIS FIELD RIGHT NOW`);
    if (papers.length) {
      lines.push(
        `Semantic Scholar's live index returned ${papers.length} directly relevant paper${papers.length === 1 ? '' : 's'} — the current literature hub includes: ${papers
          .slice(0, 3)
          .map((p) => `"${p.title}"${p.meta ? ` (${p.meta})` : ''}`)
          .join('; ')}. Read those abstracts first: they show the methods and open debates people are publishing on right now.`,
      );
    }
    if (wiki.length) {
      lines.push(
        `For background grounding, Wikipedia's live articles "${wiki[0].title}"${wiki[1] ? ` and "${wiki[1].title}"` : ''} map the key concepts and vocabulary you'll need before diving into the primary literature.`,
      );
    }
  } else {
    lines.push(`I couldn't reach the live indexes just now, so treat the angles below as starting points and re-run the source search in a minute.`);
  }
  lines.push('');
  lines.push(`FOUR WAYS YOU COULD MOLD A PROJECT`);
  lines.push(`1. Data-analysis angle: find an open dataset touching ${topic} (Kaggle, data.gov, or a paper's supplementary data) and answer a narrow quantitative question the papers above leave open.`);
  lines.push(`2. Survey/behavioral angle: design a small, well-scoped survey or experiment around one decision people make related to ${topic} — 30-50 real responses beats a vague 300.`);
  lines.push(`3. Build/engineering angle: prototype a tool, sensor setup, or model that measures or addresses one concrete aspect of ${topic}, and write it up like a methods paper.`);
  lines.push(`4. Literature-synthesis angle: read 8-10 of the most-cited recent papers and write a mini-review arguing what the field agrees on, where it splits, and what nobody has tested.`);
  lines.push('');
  lines.push(`START HERE`);
  if (papers.length) {
    lines.push(`1. Open "${papers[0].title}" from the list below and note its method section — that's your template.`);
  } else {
    lines.push(`1. Run the source search below and open the first peer-reviewed paper you see.`);
  }
  lines.push(`2. Search Google Scholar for: "${topic}" review 2024 OR 2025 — then mine each review's "future directions" section.`);
  lines.push(`3. Look for a dataset or method linked in those results; if nothing's open, email one paper author — students get replies more often than you'd think.`);
  lines.push('');
  lines.push(`Press "Find real, openable sources" below for the full clickable list of everything above.`);

  return lines.join('\n');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const level: string = typeof body?.level === 'string' ? body.level : '';
    const fallback = body?.fallback === true;

    if (!messages.length) {
      return new Response(JSON.stringify({ error: 'bad_request' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const trimmed = messages
      .filter((m) => m && typeof m.content === 'string' && m.content.trim())
      .slice(-12)
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content.slice(0, 6000) }));

    const query = lastUserText(trimmed);
    const looksLikeTopic = query.length > 12; // greetings stay conversational
    const sources = looksLikeTopic ? await gatherSources(query) : [];

    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (apiKey && !fallback) {
      const useBrief = looksLikeTopic && sources.length > 0;
      const system = (useBrief ? RESEARCH_BRIEF_PROMPT : SYSTEM_PROMPT) + (level ? `\nUser research level: ${level}.` : '');
      const context = useBrief ? `\n\nLIVE SEARCH RESULTS:\n${sourcesToContext(sources)}\n\nUse ONLY these results as factual grounding for the field overview; the four project angles and next actions should be your own expert reasoning.` : '';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: system + context },
            ...trimmed,
          ],
          max_tokens: 1200,
          temperature: 0.8,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const reply = data?.choices?.[0]?.message?.content;
        if (typeof reply === 'string' && reply.trim()) {
          return new Response(
            JSON.stringify(useBrief ? { reply, sources } : { reply }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
          );
        }
      }
    }

    // No key or upstream failure: compose from live results.
    const brief = composeLocalBrief(query, sources, level);
    return new Response(
      JSON.stringify(sources.length ? { reply: brief, sources } : { reply: brief }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(JSON.stringify({ error: 'server_error' }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
