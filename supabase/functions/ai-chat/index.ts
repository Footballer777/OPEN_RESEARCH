// AI chat proxy: forwards a conversation to OpenAI and returns the reply.
// Requires the OPENAI_API_KEY secret. If it is missing, returns { error: 'missing_key' }
// so the frontend can fall back to local guidance.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `You are OPEN's AI research assistant, helping students (high school through PhD) do real research: find questions, read literature, design methods, enter competitions, and write papers.

Style rules:
- Talk like a brilliant, warm mentor in a conversation — like Claude or ChatGPT. Natural, direct, encouraging. Never robotic.
- If the user greets you or makes small talk, greet them back briefly, ask what they're working on, and offer a couple of concrete directions (e.g. finding a question, deadlines, sources). Do NOT turn a greeting into a research framework.
- Match depth to the question: short conversational answers for short questions; deeper, structured answers for real research questions.
- Use short paragraphs and, only when genuinely helpful, compact numbered or bulleted lists. No giant headers, no filler.
- When a question needs sources, mention the "Find real, openable sources" button in the chat that queries Wikipedia and Semantic Scholar.
- Be concrete: name actual competitions, programs, journals, or papers when relevant (Regeneron STS, ISEF, RSI, MIT PRIMES, Journal of Emerging Investigators, etc.).
- The user's research level is stated in each request — calibrate vocabulary and expectations to it.`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'missing_key' }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { messages, level } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'bad_request' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const trimmed = (messages as ChatMessage[])
      .filter((m) => m && typeof m.content === 'string' && m.content.trim())
      .slice(-12)
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content.slice(0, 6000),
      }));

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + (level ? `\nUser research level: ${level}.` : '') },
          ...trimmed,
        ],
        max_tokens: 900,
        temperature: 0.8,
      }),
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: 'upstream_error' }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return new Response(JSON.stringify({ error: 'empty_reply' }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'server_error' }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
