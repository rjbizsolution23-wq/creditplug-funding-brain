import { askBrain } from "./search";
import type { ClientProfile } from "./underwriting";
import { RULES, matchClient } from "./underwriting";

export interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<any>;
}

export interface AgentReport {
  id: string;
  role: string;
  icon: string;
  status: "done";
  engine: "workers_ai" | "deterministic_grounded";
  summary: string;
  bullets: string[];
}

export interface CouncilResult {
  client_name: string;
  engine: "workers_ai" | "deterministic_grounded";
  model_used: string | null;
  generated_at: string;
  agents: AgentReport[];
  executive_memo: string;
  client_email_draft: string;
  top_actions_today: string[];
}

const PRIMARY_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const FALLBACK_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
const TERTIARY_MODEL = "@cf/meta/llama-3.1-8b-instruct";

const GUARDRAIL_SYSTEM = `You are part of the RJ Sovereign Funding & Underwriting AI Agent Council (2026 fact-checked + 174-source RJ Credit Approval Intelligence).
STRICT RULES:
- Evidence Hierarchy: A1 (official written regulator/program/lender/bureau rule) > A2 (official institutional video) > B (editorial synthesis) > C (creator video — verify independently) > D (community DP — NEVER extrapolate population approval rates or policies from anecdotes). If no A1 source confirms a rule, mark it UNKNOWN.
- Score-Model Separation: Always separate bureau (EX/EQ/TU), score model/version (FICO vs VantageScore vs industry versions), and as-of date.
- Use ONLY the provided client metrics, matched lenders, 174 curated sources, and 2026 rules. NEVER invent lender approvals or dollar guarantees.
- Legal Compliance: Enforce FCRA (permissible purpose & factual disputes only), ECOA/Reg B (12 CFR 1002.9 adverse action & zero discrimination), TILA/Reg Z (12 CFR 1026.51 ability to pay), CROA (no upfront fees/guaranteed deletions), FDCPA/FCBA, 2026 SBA SBSS sunset (Mar 1, 2026), SOP 50 10 8.1 (Oct 1, 2026), 13 CFR 120.110 NAICS exclusions, and CA/NY mandatory estimated APR disclosures on MCAs.
- NEVER recommend defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa Office Supplies, standalone LightStream).
- Strictly refuse CPNs, hiding liabilities, fabricating revenue/documents, false membership affiliations, or illegal §609/CROA myths.
- Be concise, tactical, crisp, and high-signal.`;

async function callWorkersAi(
  ai: AiBinding | undefined,
  system: string,
  user: string,
  maxTokens = 450
): Promise<{ text: string; model: string } | null> {
  if (!ai) return null;
  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL, TERTIARY_MODEL]) {
    try {
      const out = await ai.run(model, {
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        max_tokens: maxTokens,
        temperature: 0.25,
      });
      const txt =
        typeof out === "string"
          ? out
          : typeof out?.response === "string"
            ? out.response
            : typeof out?.choices?.[0]?.message?.content === "string"
              ? out.choices[0].message.content
              : "";
      if (txt.trim().length > 20) {
        return { text: txt.trim(), model };
      }
    } catch {
      // try next model or fall back deterministically
    }
  }
  return null;
}

function buildDeterministicAgents(match: ReturnType<typeof matchClient>, docs: Record<string, any> | null): {
  agents: AgentReport[];
  executiveMemo: string;
  clientEmailDraft: string;
  topActionsToday: string[];
} {
  const cm = match.computed_metrics;
  const st = match.summary_totals;
  const top10 = match.top_10_money || [];
  const top3 = top10.slice(0, 3);
  const topNames = top3.map((x) => `${x.name} ($${x.est_approval_low_usd.toLocaleString()}–$${x.est_approval_high_usd.toLocaleString()}, ${x.confidence_pct}%)`);
  const noPgCount = top10.filter((x) => !x.pg_required).length;
  const softCount = top10.filter((x) => !x.hard_pull).length;
  const bankSum = docs?.bank_summary || null;
  const missingDocs: string[] = docs?.missing_docs || [];
  const readiness = docs?.doc_readiness_pct ?? null;

  const forensicsBullets: string[] = [
    `True monthly net rev: $${Number(cm.true_monthly_revenue_usd).toLocaleString()}/mo · Cash balance: $${Number(cm.cash_balance_usd).toLocaleString()} · TIB: ${cm.time_in_business_months} mo.`,
    `Bank health: ${cm.nsf_max_per_month} NSF/mo · ${cm.negative_days_max_per_month} negative days/mo · ${cm.mca_open_positions} open MCA(s) (${cm.mca_daily_holdback_pct}% daily holdback).`,
  ];
  if (bankSum) {
    forensicsBullets.push(
      `Parsed ${bankSum.files_parsed} statement(s): Gambling=${bankSum.gambling_flag ? "YES" : "No"}, Crypto=${bankSum.crypto_flag ? "YES" : "No"}, Transfer Loops=${bankSum.suspected_transfer_loops ? "YES (strip before underwriting)" : "No"}.`
    );
  }
  if (readiness !== null) {
    forensicsBullets.push(`Document Readiness: ${readiness}%${missingDocs.length ? ` · Missing: ${missingDocs.length} core doc(s)` : " · Complete file!"}`);
  }

  const creditBullets: string[] = [
    `FICO 8 Spread: Best ${cm.fico_best} / Mid ${cm.fico_mid} / Min ${cm.fico_min} · Revolving utilization: ${cm.utilization_pct}%.`,
    `Velocity: ${cm.chase_5_24_count}/24 new personal cards (${cm.chase_5_24_count < 5 ? "UNDER Chase 5/24 — Chase Ink eligible first!" : "OVER Chase 5/24 — skip Chase, route to Amex/US Bank/Truist/No-PG."}).`,
    cm.utilization_pct > 29
      ? "AZEO Priority: Pay down revolving balances below 9% before statement closing date (target single card reporting 1–8%)."
      : "Utilization healthy — keep AZEO below 9% prior to bureau pulls to protect max limits.",
    "Legal dispute reminder: Use only FCRA § 611/623 factual disputes. Strictly avoid CPNs or §609/CROA guaranteed-deletion myths.",
  ];

  const law = cm.state_disclosure_law || {};
  const naics = cm.naics_check || {};
  const complianceBullets: string[] = [
    `NAICS ${naics.code || "N/A"}: ${naics.flag || "Standard / Eligible NAICS"} (SBA 13 CFR § 120.110).`,
    `State Disclosure (${law.state || "N/A"}): ${law.apr_required_on_mca ? "⚠️ MANDATORY ESTIMATED APR disclosure on MCAs/sales-based financing!" : law.notes || "Standard review."}`,
    "2026 SBA & Federal Rules: SBSS sunset Mar 1, 2026; SOP 50 10 8.1 Oct 1, 2026; FCRA / ECOA Reg B / TILA Reg Z / CROA enforced.",
    "Evidence Discipline (174 Sources): Official A1 written terms override Tier C/D creator videos & community DPs; unknown rules marked UNKNOWN.",
    `Defunct Guard: Auto-quarantined ${st.quarantined_defunct_skipped} defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa, LightStream).`,
  ];

  const tier1 = top10.filter((x) => x.sequence_tier === 1).slice(0, 3).map((x) => x.name);
  const tier2 = top10.filter((x) => x.sequence_tier === 2).slice(0, 4).map((x) => x.name);
  const tier3 = top10.filter((x) => x.sequence_tier >= 3).slice(0, 3).map((x) => x.name);
  const seqBullets: string[] = [
    `Day 1 (No-PG / Soft-Pull First — zero inquiry waste): ${tier1.length ? tier1.join(", ") : top3.map((x) => x.name).join(", ")}.`,
    `Days 7–30 (Bureau-Diversified EX/EQ/TU Core): ${tier2.length ? tier2.join(", ") : "Select pre-qualified Tier 2 cards & LOCs"}.`,
    `Days 30–90 (Term Loans / SBA / Embedded Expansion): ${tier3.length ? tier3.join(", ") : "Re-evaluate after 60–90 days of clean deposits"}.`,
    `Top-10 Mix: ${noPgCount} No-PG options · ${softCount} Soft-Pull options · Est. Combined Range: $${Number(st.top_10_est_low_usd || 0).toLocaleString()}–$${Number(st.top_10_est_high_usd || 0).toLocaleString()}.`,
  ];

  const topActionsToday: string[] = [
    top3[0] ? `Apply first to #1 ${top3[0].name} (${top3[0].confidence_pct}% fit, ${top3[0].pg_required ? "PG" : "No-PG"}, ${top3[0].hard_pull ? "Hard Pull" : "Soft Pull"}).` : "Complete missing core documents before submitting applications.",
    missingDocs.length ? `Upload missing doc: ${missingDocs[0]}` : `Keep bank balance above $${Number(cm.cash_balance_usd).toLocaleString()} with zero NSFs during underwriting review.`,
    match.remediation_plan[0] || "Push scored deal to RJ Sovereign CRM and track application outcomes by bureau.",
  ];

  const executiveMemo = [
    `FUNDING GAMEPLAN — ${match.client_name}`,
    `Fundability Score: ${cm.fundability_score_0_100}/100 | Mid FICO: ${cm.fico_mid} | Rev: $${Number(cm.true_monthly_revenue_usd).toLocaleString()}/mo | Cash: $${Number(cm.cash_balance_usd).toLocaleString()}`,
    `Top 10 Highest-Confidence Range: $${Number(st.top_10_est_low_usd || 0).toLocaleString()} – $${Number(st.top_10_est_high_usd || 0).toLocaleString()} (Full Non-MCA Stack: $${Number(st.est_non_mca_capacity_high_usd || 0).toLocaleString()})`,
    `Strongest 3 Fits: ${topNames.join(" | ")}`,
    `Compliance: ${naics.flag || "Standard"} | ${law.state || "N/A"} Disclosure: ${law.apr_required_on_mca ? "APR REQUIRED ON MCA" : "Standard"}`,
    `Note: Underwriting confidence estimates based on 2026 rules — NOT guaranteed approvals or loan commitments.`,
  ].join("\n");

  const clientEmailDraft = `Subject: Your Personalized 2026 Funding Gameplan (${match.client_name})

Hi ${match.client_name} Team,

We completed our underwriting review of your profile (${cm.fundability_score_0_100}/100 Fundability Score). Based on verified 2026 lender guidelines, your Top 10 highest-confidence funding options represent an estimated range of $${Number(st.top_10_est_low_usd || 0).toLocaleString()} – $${Number(st.top_10_est_high_usd || 0).toLocaleString()} (note: estimates are underwriting guidelines, not final loan commitments).

Recommended Starting Sequence:
${top3.map((x, i) => `${i + 1}. ${x.name} — Est. $${x.est_approval_low_usd.toLocaleString()}–$${x.est_approval_high_usd.toLocaleString()} (${x.pg_required ? "PG" : "No-PG"}, ${x.hard_pull ? "Hard Pull" : "Soft Pull"}, ${x.confidence_pct}% fit)`).join("\n")}

Next Step:
${topActionsToday[1]}

Reply here to lock in your Day 1–30 application order so we protect your credit inquiries and target the strongest limits first.

Best,
RJ Business Solutions`;

  const agents: AgentReport[] = [
    {
      id: "forensics",
      role: "Document Forensics Auditor",
      icon: "🔍",
      status: "done",
      engine: "deterministic_grounded",
      summary: `Audited cash flow, bank red flags${readiness !== null ? `, and ${readiness}% doc readiness` : ""}.`,
      bullets: forensicsBullets,
    },
    {
      id: "credit",
      role: "Credit & Velocity Strategist",
      icon: "📊",
      status: "done",
      engine: "deterministic_grounded",
      summary: `Mid FICO ${cm.fico_mid}, ${cm.utilization_pct}% utilization, ${cm.chase_5_24_count}/24 Chase velocity.`,
      bullets: creditBullets,
    },
    {
      id: "compliance",
      role: "Compliance & Risk Officer",
      icon: "⚖️",
      status: "done",
      engine: "deterministic_grounded",
      summary: `Checked SBA 2026 rules, 13 CFR 120.110, ${law.state || "state"} disclosures & defunct lender quarantine.`,
      bullets: complianceBullets,
    },
    {
      id: "architect",
      role: "Funding Sequence Architect",
      icon: "🗺️",
      status: "done",
      engine: "deterministic_grounded",
      summary: `Ordered ${top10.length} highest-confidence options (${noPgCount} No-PG, ${softCount} Soft-Pull) across Days 1–90.`,
      bullets: seqBullets,
    },
    {
      id: "closer",
      role: "Deal Closer & Executive Advisor",
      icon: "🏆",
      status: "done",
      engine: "deterministic_grounded",
      summary: `Prepared executive memo, client outreach draft & top 3 immediate actions.`,
      bullets: topActionsToday,
    },
  ];

  return { agents, executiveMemo, clientEmailDraft, topActionsToday };
}

export async function runAgentCouncil(
  ai: AiBinding | undefined,
  profile: ClientProfile,
  docs: Record<string, any> | null,
  existingMatch?: ReturnType<typeof matchClient>
): Promise<CouncilResult> {
  const match = existingMatch || matchClient(profile);
  const det = buildDeterministicAgents(match, docs);

  const cm = match.computed_metrics;
  const st = match.summary_totals;
  const compactContext = JSON.stringify({
    client: match.client_name,
    score: cm.fundability_score_0_100,
    fico: { ex: profile.personal_credit?.fico_8_ex, eq: profile.personal_credit?.fico_8_eq, tu: profile.personal_credit?.fico_8_tu, mid: cm.fico_mid },
    util_pct: cm.utilization_pct,
    chase_5_24: cm.chase_5_24_count,
    rev_mo: cm.true_monthly_revenue_usd,
    cash_bal: cm.cash_balance_usd,
    tib_mo: cm.time_in_business_months,
    nsf_max: cm.nsf_max_per_month,
    mca_pos: cm.mca_open_positions,
    mca_holdback_pct: cm.mca_daily_holdback_pct,
    dscr: cm.dscr,
    naics: cm.naics_check,
    state_law: cm.state_disclosure_law,
    doc_readiness_pct: docs?.doc_readiness_pct ?? null,
    missing_docs: docs?.missing_docs ?? [],
    top_10_money: (match.top_10_money || []).map((x) => ({
      name: x.name,
      conf: x.confidence_pct,
      range: [x.est_approval_low_usd, x.est_approval_high_usd],
      pg: x.pg_required,
      hp: x.hard_pull,
      bureaus: x.bureau_pulled,
      tier: x.sequence_tier,
      why: x.why_matched,
    })),
    remediation: match.remediation_plan,
  });

  const aiRes = await callWorkersAi(
    ai,
    GUARDRAIL_SYSTEM,
    `Using ONLY this verified underwriting JSON, write a crisp executive synthesis with 3 sections: (1) Strategic Read (2 sentences), (2) Exact 3 Actions Today (numbered), (3) Key Risk or Compliance Watchout (1 sentence). JSON:\n${compactContext}`,
    380
  );

  let engine: "workers_ai" | "deterministic_grounded" = "deterministic_grounded";
  let modelUsed: string | null = null;
  let executiveMemo = det.executiveMemo;
  const agents = det.agents;

  if (aiRes) {
    engine = "workers_ai";
    modelUsed = aiRes.model;
    executiveMemo = `${aiRes.text}\n\n---\n${det.executiveMemo}`;
    agents[4] = {
      ...agents[4],
      engine: "workers_ai",
      summary: `AI-synthesized executive gameplan (${aiRes.model.split("/").pop()}) + client email draft.`,
    };
  }

  return {
    client_name: match.client_name,
    engine,
    model_used: modelUsed,
    generated_at: new Date().toISOString(),
    agents,
    executive_memo: executiveMemo,
    client_email_draft: det.clientEmailDraft,
    top_actions_today: det.topActionsToday,
  };
}

export async function runAgentChat(
  ai: AiBinding | undefined,
  question: string,
  profile: ClientProfile,
  docs: Record<string, any> | null,
  existingMatch?: ReturnType<typeof matchClient>,
  history: Array<{ role: string; content: string }> = []
) {
  const match = existingMatch || matchClient(profile);
  const rag = askBrain(question, 4);
  const cm = match.computed_metrics;

  const ctx = {
    client: match.client_name,
    fundability: cm.fundability_score_0_100,
    mid_fico: cm.fico_mid,
    util: cm.utilization_pct,
    chase_5_24: cm.chase_5_24_count,
    rev_mo: cm.true_monthly_revenue_usd,
    cash_bal: cm.cash_balance_usd,
    tib_mo: cm.time_in_business_months,
    naics: cm.naics_check,
    state_law: cm.state_disclosure_law,
    top_10: (match.top_10_money || []).map((x) => `${x.name} (${x.confidence_pct}%, $${x.est_approval_low_usd.toLocaleString()}-$${x.est_approval_high_usd.toLocaleString()}, ${x.pg_required ? "PG" : "No-PG"}, ${x.hard_pull ? "HP" : "Soft"})`),
    disqualified_sample: (match.disqualified || []).slice(0, 8).map((x) => `${x.name}: ${x.hard_fails.join("; ")}`),
    remediation: match.remediation_plan,
    missing_docs: docs?.missing_docs || [],
    rag_lenders: rag.matching_lenders,
    rag_facts: rag.fact_checks_and_knowledge,
    rag_curated_sources: rag.matching_sources.slice(0, 5),
    rag_videos: rag.matching_videos.slice(0, 3),
    velocity_rules: RULES.issuer_velocity_rules,
  };

  const recentHist = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "USER" : "AGENT"}: ${String(m.content || "").slice(0, 400)}`)
    .join("\n");

  const aiRes = await callWorkersAi(
    ai,
    GUARDRAIL_SYSTEM,
    `Grounded Context:\n${JSON.stringify(ctx)}\n\nConversation:\n${recentHist}\n\nUSER QUESTION: ${question}\nAnswer directly, concisely, and specifically for this client.`,
    450
  );

  if (aiRes) {
    return {
      answer: aiRes.text,
      engine: "workers_ai",
      model_used: aiRes.model,
      sources: {
        lenders: rag.matching_lenders.map((l) => l.name),
        facts: rag.fact_checks_and_knowledge.map((f) => f.title),
        curated_sources: rag.matching_sources.slice(0, 4).map((s) => ({ name: s.name, tier: s.evidence_tier, url: s.url })),
        videos: rag.matching_videos.slice(0, 3).map((v) => ({ title: v.title, url: v.url })),
      },
    };
  }

  // Sharp deterministic grounded fallback
  const qL = question.toLowerCase();
  const lines: string[] = [];
  if (qL.includes("today") || qL.includes("apply") || qL.includes("first") || qL.includes("start")) {
    lines.push(`**Recommended Starting Moves for ${match.client_name} (Score ${cm.fundability_score_0_100}/100):**`);
    (match.top_10_money || []).slice(0, 4).forEach((x, i) => {
      lines.push(`${i + 1}. **${x.name}** — ${x.confidence_pct}% fit · Est. $${x.est_approval_low_usd.toLocaleString()}–$${x.est_approval_high_usd.toLocaleString()} (${x.pg_required ? "PG" : "No-PG"}, ${x.hard_pull ? "Hard Pull" : "Soft Pull"})`);
    });
  } else if (qL.includes("score") || qL.includes("credit") || qL.includes("raise") || qL.includes("fico")) {
    lines.push(`**Credit Strategy (Mid FICO ${cm.fico_mid}, Util ${cm.utilization_pct}%, 5/24: ${cm.chase_5_24_count}/24):**`);
    lines.push(`- AZEO target: reduce revolving utilization below 9% before statement closing date.`);
    lines.push(`- Chase 5/24 status: ${cm.chase_5_24_count < 5 ? "Eligible for Chase Ink business cards first." : "Over 5/24 — pivot to Amex/US Bank/Truist/No-PG."}`);
    lines.push(`- Use only legal FCRA § 611/623 disputes (never CPNs or §609 myths).`);
  } else if (qL.includes("block") || qL.includes("disqualif") || qL.includes("deny") || qL.includes("why")) {
    lines.push(`**Disqualified / Blocked Summary (${match.disqualified.length} lenders):**`);
    (match.disqualified || []).slice(0, 6).forEach((x) => lines.push(`- **${x.name}:** ${x.hard_fails.join("; ")}`));
  } else if (qL.includes("email") || qL.includes("draft") || qL.includes("client")) {
    lines.push(buildDeterministicAgents(match, docs).clientEmailDraft);
  } else {
    lines.push(`**${match.client_name} Snapshot:** Score ${cm.fundability_score_0_100}/100 · Mid FICO ${cm.fico_mid} · Rev $${Number(cm.true_monthly_revenue_usd).toLocaleString()}/mo · Top-10 Range $${Number(match.summary_totals.top_10_est_low_usd || 0).toLocaleString()}–$${Number(match.summary_totals.top_10_est_high_usd || 0).toLocaleString()}.`);
    if (rag.fact_checks_and_knowledge.length) {
      lines.push(`\n**Relevant 2026 Fact-Checks:**`);
      rag.fact_checks_and_knowledge.forEach((f) => lines.push(`- **${f.title}:** ${f.body}`));
    }
    if (rag.matching_lenders.length) {
      lines.push(`\n**Matched Lenders in Brain:** ${rag.matching_lenders.map((l) => `${l.name} [${l.status}]`).join(", ")}`);
    }
  }

  return {
    answer: lines.join("\n"),
    engine: "deterministic_grounded",
    model_used: null,
    sources: {
      lenders: rag.matching_lenders.map((l) => l.name),
      facts: rag.fact_checks_and_knowledge.map((f) => f.title),
      videos: rag.matching_videos.slice(0, 3).map((v) => ({ title: v.title, url: v.url })),
    },
  };
}
