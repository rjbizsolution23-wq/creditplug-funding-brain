import corpusRaw from "../../data/corpus_compact.json";
import recent2026Raw from "../../data/recent_2026_videos.json";
import sourceRegistryRaw from "../../data/rj_source_registry.json";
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

export interface CuratedSource {
  id: string;
  category: string;
  name: string;
  format: string;
  source_type: string;
  evidence_tier: string;
  url: string;
  observed_source_url?: string;
  focus: string;
  retrieved_on: string;
  verification?: string;
  claim_validation?: string;
}

const corpus = corpusRaw as {
  channel: { total_items: number; total_views_sum: number };
  all_videos: VideoEntry[];
  deep_metadata?: DeepVideoEntry[];
  extracted_links?: Array<{ url: string; title?: string }>;
};

const registry = sourceRegistryRaw as {
  as_of: string;
  scope: string;
  tiers: Record<string, string>;
  sources: CuratedSource[];
};

export const CURATED_SOURCES: CuratedSource[] = registry.sources || [];
export const EVIDENCE_TIERS: Record<string, string> = registry.tiers || {
  A1: "Published regulator/program rule, lender disclosure, bureau or score-provider explanation",
  A2: "Official institutional video (verify against current written counterpart)",
  B: "Editorial synthesis (Doctor of Credit, Frequent Miler, TPG)",
  C: "Creator videos or commercial training (disclose sponsorships; verify independently)",
  D: "Community self-report (never extrapolate population approval rates from anecdotes)",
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

const tierCounts: Record<string, number> = {};
const formatCounts: Record<string, number> = {};
for (const s of CURATED_SOURCES) {
  tierCounts[s.evidence_tier] = (tierCounts[s.evidence_tier] || 0) + 1;
  formatCounts[s.format] = (formatCounts[s.format] || 0) + 1;
}

const FACT_CHECKS = [
  {
    kind: "evidence_hierarchy",
    title: "Evidence Hierarchy (A1 → A2 → B → C → D) — RJ Credit Approval Playbook",
    body: "A1: official written regulator/program/lender/bureau rule (authoritative). A2: official institutional video. B: editorial synthesis (Doctor of Credit, Frequent Miler, TPG). C: creator videos/commercial training (reverify promotional claims). D: community self-report (never treat one approval as policy or approval probability). If a product lacks A1 official evidence, display UNKNOWN.",
  },
  {
    kind: "legal_compliance",
    title: "Legal Boundaries: FCRA · ECOA/Reg B · TILA/Reg Z · CROA · FDCPA/FCBA",
    body: "FCRA: permissible purpose & factual disputes only (CFPB guidance). ECOA/Reg B (12 CFR 1002.9): never score protected characteristics; read adverse-action notices if denied. TILA/Reg Z (12 CFR 1026.51): ability-to-pay & disclosures. CROA: no upfront fees or guaranteed deletions. FDCPA/FCBA: factual billing/collection disputes only.",
  },
  {
    kind: "score_models",
    title: "Score-Model Separation Rule (FICO vs VantageScore vs Industry Versions)",
    body: "Always distinguish bureau (EX/EQ/TU), score model/version (FICO 8/9/10T, bankcard/auto industry versions, mortgage classic, VantageScore 3/4, internal risk scores), source, and as-of date. Never treat VantageScore as FICO or assume one universal utilization threshold.",
  },
  {
    kind: "adverse_action",
    title: "Adverse-Action & Reconsideration Protocol (After Any Denial)",
    body: "Obtain and read the actual adverse-action notice, verify report accuracy, fix factual errors through bureau/furnisher channels, contact the lender's official reconsideration channel with accurate info, and never spam repeated applications as a substitute for curing the denial reason.",
  },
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
    body: "States with commercial financing disclosure laws: CA, NY, FL, GA, VA, UT, CT, KS, MO, TX, LA. California (DFPI — SB 1235 & SB 362) and New York (NYDFS) mandate estimated APR disclosures on MCAs/sales-based financing.",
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
  {
    kind: "freshness",
    title: "Freshness Review Cadence (30 / 90 / 180 Days)",
    body: "Recheck official terms before decisions: 30-day review for offers/prequal/fees, 90-day review for inferred application rules, 180-day review for general educational sources; event-based policy changes override immediately.",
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
    curated_sources: CURATED_SOURCES.length,
    source_tiers: tierCounts,
    source_formats: formatCounts,
    lenders_total: LENDERS.length,
    lenders_active: active,
    lenders_defunct_quarantined: LENDERS.length - active,
    fact_checks: FACT_CHECKS.length,
    verified_date: RULES.verified_date,
    registry_as_of: registry.as_of,
  };
}

export function listSources(opts: { q?: string; tier?: string; format?: string; category?: string; limit?: number } = {}) {
  const tier = (opts.tier || "").trim().toUpperCase();
  const format = (opts.format || "").trim().toLowerCase();
  const category = (opts.category || "").trim().toLowerCase();
  const q = (opts.q || "").trim();
  const tokens = q ? tokenize(q) : [];
  const rawLower = q.toLowerCase();
  const cap = Math.min(200, Math.max(1, opts.limit || 200));

  let rows = CURATED_SOURCES.filter((s) => {
    if (tier && s.evidence_tier.toUpperCase() !== tier) return false;
    if (format && s.format.toLowerCase() !== format) return false;
    if (category && !s.category.toLowerCase().includes(category)) return false;
    return true;
  });

  if (q) {
    rows = rows
      .map((s) => ({
        s,
        score: scoreText(`${s.id} ${s.name} ${s.category} ${s.source_type} ${s.evidence_tier} ${s.focus}`, tokens, rawLower),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
  }

  return {
    as_of: registry.as_of,
    total_registry: CURATED_SOURCES.length,
    count: Math.min(rows.length, cap),
    tiers: EVIDENCE_TIERS,
    tier_counts: tierCounts,
    format_counts: formatCounts,
    categories: Array.from(new Set(CURATED_SOURCES.map((s) => s.category))).sort(),
    sources: rows.slice(0, cap),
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

  const matchingSources = CURATED_SOURCES.map((s) => ({
    item: s,
    score: scoreText(`${s.name} ${s.category} ${s.source_type} ${s.evidence_tier} ${s.focus}`, tokens, rawLower),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => {
      const tierOrder: Record<string, number> = { A1: 0, A2: 1, B: 2, C: 3, D: 4 };
      return b.score - a.score || (tierOrder[a.item.evidence_tier] ?? 9) - (tierOrder[b.item.evidence_tier] ?? 9);
    })
    .slice(0, cap)
    .map(({ item }) => ({
      id: item.id,
      name: item.name,
      evidence_tier: item.evidence_tier,
      source_type: item.source_type,
      format: item.format,
      category: item.category,
      url: item.url,
      focus: item.focus,
    }));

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
    matching_sources: matchingSources,
    matching_videos: matchingVideos,
  };
}
