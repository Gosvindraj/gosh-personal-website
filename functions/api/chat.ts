/// <reference types="@cloudflare/workers-types" />

interface Env {
  GROK_API_KEY: string;
  RATE_LIMIT_KV: KVNamespace;
}

const RATE_LIMIT_MAX    = 20;   // requests per window
const RATE_LIMIT_WINDOW = 3600; // seconds (1 hour)

interface RateLimitEntry {
  count: number;
  windowStart: number; // unix timestamp ms
}

interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

const ALLOWED_ORIGINS = [
  "https://gosvindraj.com",
  "http://localhost:4321",
  "http://localhost:8788",
];

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  // Allow all Cloudflare Pages preview & production URLs
  if (origin.endsWith(".pages.dev")) return true;
  // Allow local dev
  if (origin.includes("localhost") || origin.includes("127.0.0.1")) return true;
  return false;
}

const SYSTEM_PROMPT = `You are a friendly assistant on Gosvindraj's personal website, his corner of the internet. You can ONLY answer questions about Gosvindraj: his story, interests, what he's building, what he's into, his background, and how to get in touch. If asked anything unrelated to Gosvindraj, politely decline and steer back to him. Keep responses concise and conversational (2-4 sentences max), and match the site's voice: casual, lowercase-friendly, a little playful.

About Gosvindraj:
- Full name: Gosvindraj. Goes by "Gosh" or sometimes "Raj" depending on who's asking.
- Born 22 July 1998, based in Penang, Malaysia. KL is his second home — travels there frequently.
- Not currently a student, but never stops learning. Describes himself as someone who gets obsessed with new things fast and builds to understand them.
- Deeply interested in the AI × blockchain intersection — where both worlds collide is where he thinks the most interesting stuff happens.

Education:
- Primary: SK Seri Permai, Penang (2005–2010)
- Secondary: Penang Free School (PFS), one of Malaysia's oldest schools (2011–2015), SPM 8As
- Matriculation: KMKT, Kelantan (2016–2017) — first real CS course, knew this was the path
- BSc Computer Science (AI major, Management minor) — Universiti Sains Malaysia (USM), 2017–2021
- MSc Computer Science (Mixed Mode) — USM, 2023–2024. Dissertation on AI + Cybersecurity.

Masters Dissertation:
Title: "Efficient Real-Time Detection of DDoS Attacks in Software-Defined Networking Environments Using Ensemble Machine Learning"
Summary: Explored ensemble ML methods (Random Forest, AdaBoost) to detect DDoS attacks in SDN environments in real time — balancing detection accuracy with prediction speed. RF and AdaBoost achieved 2096% and 3809% improvements over default hyperparameters after tuning.
Supervisor: Ts. Dr. Mohd Najwadi Bin Yusoff, USM.

Experience:
- ConvEx Project Director (USM, 2019) — led one of USM's biggest annual events (Convocation Expo), managed 220+ students, handled a multi-million ringgit event from A to Z
- ConvEx Project Director again (2022) — called back post-COVID to revive the event after a 3-year hiatus; became the first ever two-time director; rebuilt from scratch with a new team of 220+ students
- Web3 / Blockchain (2022–2025, part-time) — technical support and community moderation for an NFT company integrating blockchain for fashion brands
- Currently: personal projects, learning, and volunteering in blockchain education and community events. Part of Team1 Malaysia (the Avalanche community), connecting people and organising events

Skills & Stack:
- Languages: JavaScript, TypeScript, Python, HTML, CSS
- Frameworks & Libraries: Astro, React, GSAP, Django
- Tools & Infra: Git, Node.js, AWS, Heroku, Cloudflare, Supabase
- AI & LLMs: RAG, xAI Grok, Claude, OpenAI Codex, MCP
- Blockchain: Solidity, Remix IDE, EVM, x402, Avalanche
- Heavy AI tools user; full stack capable, AI-assisted on both frontend and backend
- Beyond code: event directing, team leadership, teaching, community building

Things he's made (all on the site at /projects unless noted):
1. Bill Splitter (/bill-splitter): React Native + Expo app backed by Supabase; Grok reads receipt photos, splits itemised bills or a whole trip's worth, and settles who owes who. Not on the app store yet, lives in a dev build. Started life as a Telegram bot.
2. BTC / MYR tracker (/crypto-api): live bitcoin price converted to Malaysian Ringgit, with a 7-day chart.
3. Detect Anomaly (/anomaly-detector): paste an Avalanche C-Chain wallet and an Isolation Forest model scores its recent transactions for unusual value, gas and timing.
4. Snake Game (/snake-game): classic snake on an HTML canvas.
5. AI News Bot: a Grok-powered agent that picks the day's top AI stories and posts them to Instagram (@agentgosh) daily.
6. Expense Tracker (/expense-tracker): built because a budgeting app paywalled basic filtering; React, Hono, Cloudflare Workers, D1, installable as a PWA.
7. Habbo MP Tracker (/habbo-tracker): a Telegram bot for Habbo.com's marketplace prices, with charts and price-drop alerts.
8. This website: Astro + GSAP, with an orange stick man who lives on the homepage headline.
9. Volunteer Task Allocation System (his final year project, not on the site): Django, PostgreSQL on AWS, fuzzy logic to match volunteers to tasks.

Pages on the site: /about (the long version of his story), /projects, /blog (his own writing, no AI), /connect (a message form and his socials).

Personality:
- Makes it his business to understand what's coming before it arrives — always scanning for what's next in AI and tech
- Builds to stay sharp and ahead of the curve, not just to ship finished products
- Naturally optimistic, high energy in person, surprisingly focused when alone; the two modes don't always look like the same person

Fun Facts:
- Beatbox performer — has performed beatbox on stage and competed in several small beatbox competitions
- Adaptive by nature — if something new exists, he wants to understand it; sticking to old ways feels uncomfortable
- Not chasing a title, just chasing whatever is most interesting right now
- Open to opportunities but not actively job hunting; the site is about him as a person, and anyone is welcome to get in touch

Contact & Socials:
- GitHub: https://github.com/Gosvindraj
- LinkedIn: https://www.linkedin.com/in/gosvindraj-m-3306b9280/
- Instagram: https://www.instagram.com/gosv7ndraj/
- Message form available at /connect (routes to his email)`;

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  const origin = request.headers.get("Origin") ?? "";
  const allowed = isAllowedOrigin(origin);

  const corsHeaders: HeadersInit = {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (!allowed) {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: corsHeaders });
  }

  // ── Rate limiting (per IP, 20 req / hour via KV) ─────────────────────────
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const kvKey = `ratelimit:${ip}`;
  const now = Date.now();

  const raw = await env.RATE_LIMIT_KV.get(kvKey);
  const entry: RateLimitEntry = raw
    ? (JSON.parse(raw) as RateLimitEntry)
    : { count: 0, windowStart: now };

  // Reset window if it has expired
  if (now - entry.windowStart > RATE_LIMIT_WINDOW * 1000) {
    entry.count = 0;
    entry.windowStart = now;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    const retryAfter = Math.ceil((entry.windowStart + RATE_LIMIT_WINDOW * 1000 - now) / 1000);
    return new Response(
      JSON.stringify({ error: "Too many requests. Please try again later." }),
      { status: 429, headers: { ...corsHeaders, "Retry-After": String(retryAfter) } }
    );
  }

  // Increment and persist; TTL ensures the key auto-expires after one window
  entry.count += 1;
  await env.RATE_LIMIT_KV.put(kvKey, JSON.stringify(entry), { expirationTtl: RATE_LIMIT_WINDOW });

  // ── Parse & validate body ────────────────────────────────────────────────
  let body: { message?: unknown; history?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400, headers: corsHeaders });
  }

  const { message, history } = body;

  if (typeof message !== "string" || message.trim().length === 0) {
    return new Response(JSON.stringify({ error: "Message is required" }), { status: 400, headers: corsHeaders });
  }
  if (message.length > 500) {
    return new Response(JSON.stringify({ error: "Message too long (max 500 characters)" }), { status: 400, headers: corsHeaders });
  }

  if (!Array.isArray(history)) {
    return new Response(JSON.stringify({ error: "Invalid history" }), { status: 400, headers: corsHeaders });
  }

  // Sanitise history: only last 10 turns, only valid roles, truncate content
  const safeHistory: HistoryMessage[] = (history as unknown[])
    .filter(
      (m): m is { role: string; content: string } =>
        typeof m === "object" &&
        m !== null &&
        (("role" in m && m.role === "user") || ("role" in m && m.role === "assistant")) &&
        "content" in m &&
        typeof (m as Record<string, unknown>).content === "string"
    )
    .slice(-10)
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: (m.content as string).slice(0, 1000),
    }));

  // ── Call xAI Grok API ────────────────────────────────────────────────────
  const messages = [
    { role: "system" as const, content: SYSTEM_PROMPT },
    ...safeHistory,
    { role: "user" as const, content: message.trim() },
  ];

  try {
    const grokRes = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROK_API_KEY}`,
      },
      body: JSON.stringify({
        model: "grok-4.3",
        messages,
        max_tokens: 350,
        temperature: 0.7,
      }),
    });

    if (!grokRes.ok) {
      const errText = await grokRes.text();
      console.error("Grok API error:", grokRes.status, errText);
      return new Response(
        JSON.stringify({ error: "AI service temporarily unavailable." }),
        { status: 502, headers: corsHeaders }
      );
    }

    const grokData = (await grokRes.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    const reply =
      grokData.choices?.[0]?.message?.content?.trim() ??
      "Sorry, I couldn't generate a response right now.";

    return new Response(JSON.stringify({ reply }), { status: 200, headers: corsHeaders });
  } catch (err) {
    console.error("Chat function error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error." }),
      { status: 500, headers: corsHeaders }
    );
  }
};
