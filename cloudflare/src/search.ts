import corpusRaw from "../../data/corpus_compact.json";
import recent2026Raw from "../../data/recent_2026_videos.json";
import { LENDERS, RULES } from "./underwriting";

interface VideoEntry {
  video_id: string;
  tab?: string;
  title: string;
  views?: number;
  duration_string?: string;
  url: string;
}

interface DeepVideoEntry {
  video_id: string;
  title?: string;
  upload_date?: string;
  description?: string;
  url?: string;
}

const corpus = corpusRaw as {
  channel: { total_items: number; total_views_sum: number };
  all_videos: VideoEntry[];
  deep_metadata?: DeepVideoEntry[];
  extracted_links?: Array<{ url: string; title?: string }>;
};

const deepMap = new Map<string, DeepVideoEntry>();
for (const dv of corpus.deep_metadata || []) {
  deepMap.set(dv.video_id, dv);
}

const recent2026Count = Array.isArray((recent2026Raw as { videos?: unknown[] }).videos)
  ? (recent2026Raw as { videos: unknown[] }).videos.length
  : Array.isArray(recent2026Raw)
    ? recent2026Raw.length
    : 47;

const FACT_CHECKS = [
  {
    kind: "sba_2026",
    title: "SBA Mandatory FICO SBSS Sunset (Mar 1, 2026)",
    body: "Per SBA Procedural Notices 5000-875701 and 5000-876777, mandatory FICO SBSS scoring was sunset effective March 1, 2026. Lenders underwrite directly using cash flow, credit history, and DSCR.",
  },
  {
    kind: "sba_2026",
    title: "SBA SOP 50 10 8.1 (Oct 1, 2026) & 13 CFR 120.110",
    body: "Current SOP 50 10 8.1 effective Oct 1, 2026 strictly enforces 13 CFR 120.110 exclusions (passive landlords, lending/investing, speculative, gambling >1/3 revenue, adult entertainment, MLMs, nonprofits, life insurance).",
  },
  {
    kind: "seed_video",
    title: "Cashera Instant (xM9yT8fdtxk) — Gig Worker MCA Fact-Check",
    body: "Cashera Instant offers up to $5,000 for 1099/gig workers (Uber/DoorDash/Lyft/eCom/truckers; W-2-only excluded). It is a high-cost MCA (factor rate ~1.10-1.50x, daily/weekly ACH holdback), soft pull, 3 mo bank statements, 6+ mo activity. Mandatory estimated APR disclosure in CA and NY.",
  },
  {
    kind: "compliance",
    title: "11-State Commercial Financing Disclosure Laws",
    body: "States with commercial financing disclosure laws: CA, NY, FL, GA, VA, UT, CT, KS, MO, TX, LA. California (DFPI) and New York (NYDFS) mandate estimated APR disclosures on MCAs/sales-based financing.",
  },
  {
    kind: "quarantine",
    title: "6 Quarantined Defunct Lenders",
    body: "Never recommend: Sable, BlockFi, SeedFi, TomoCredit, Summa Office Supplies, or standalone LightStream. Verified rebrands: Tillful -> Nav Prime, Divvy -> BILL Spend & Expense, Parafin -> Stripe-owned, Brex -> Capital One integration, LendingClub -> Happen Bank.",
  },
  {
    kind: "velocity",
    title: "Issuer Velocity Rules (Chase 5/24, Amex 2/90, BofA 3/12, Citi 8/65, NFCU 91/3)",
    body: Object.entries(RULES.issuer_velocity_rules)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" | "),
  },
  {
    kind: "compliance",
    title: "Prohibited Illegal Credit Schemes",
    body: RULES.prohibited_illegal_practices.join(" | "),
  },
];

function tokenize(raw: string): string[] {
  const stop = new Set(["the", "a", "an", "is", "are", "to", "for", "of", "in", "on", "with", "and", "or", "how", "do", "i", "my", "can", "get", "what", "about"]);
  return (raw.toLowerCase().match(/[a-z0-9_/-]+/g) || []).filter((t) => t.length >= 2 && !stop.has(t));
}

function scoreText(haystack: string, tokens: string[], rawLower: string): number {
  const h = haystack.toLowerCase();
  let score = 0;
  if (rawLower.length >= 3 && h.includes(rawLower)) score += 6;
  for (const t of tokens) {
    if (h.includes(t)) score += 2;
  }
  return score;
}

export function getBrainStats() {
  const active = LENDERS.filter((l) => l.status === "active").length;
  return {
    videos: corpus.all_videos.length,
    deep_videos: deepMap.size,
    recent_2026_videos: recent2026Count,
    extracted_links: (corpus.extracted_links || []).length,
    lenders_total: LENDERS.length,
    lenders_active: active,
    lenders_defunct_quarantined: LENDERS.length - active,
    fact_checks: FACT_CHECKS.length,
    verified_date: RULES.verified_date,
  };
}

export function askBrain(query: string, limit = 6) {
  const rawLower = query.trim().toLowerCase();
  const tokens = tokenize(query);
  const cap = Math.min(20, Math.max(1, limit));

  const matchingLenders = LENDERS.map((l) => ({
    item: l,
    score: scoreText(
      `${l.name} ${l.category} ${l.status} ${l.notes || ""} ${l.pricing || ""} ${(l.bureau_pulled || []).join(" ")}`,
      tokens,
      rawLower
    ),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, cap)
    .map(({ item }) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      status: item.status,
      pg_required: item.pg_required ?? true,
      max_amount_usd: item.max_amount_usd ?? 0,
      notes: item.notes || "",
    }));

  const factChecks = FACT_CHECKS.map((f) => ({
    item: f,
    score: scoreText(`${f.kind} ${f.title} ${f.body}`, tokens, rawLower),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, cap)
    .map(({ item }) => item);

  const matchingVideos = corpus.all_videos
    .map((v) => {
      const dv = deepMap.get(v.video_id);
      const hay = `${v.title} ${dv?.description || ""} ${dv?.upload_date || ""}`;
      return { v, dv, score: scoreText(hay, tokens, rawLower) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.v.views || 0) - (a.v.views || 0))
    .slice(0, cap)
    .map(({ v, dv }) => ({
      video_id: v.video_id,
      title: v.title,
      url: v.url,
      views: v.views || 0,
      upload_date: dv?.upload_date || "",
      duration: v.duration_string || "",
    }));

  return {
    query,
    matching_lenders: matchingLenders,
    fact_checks_and_knowledge: factChecks,
    matching_videos: matchingVideos,
  };
}
