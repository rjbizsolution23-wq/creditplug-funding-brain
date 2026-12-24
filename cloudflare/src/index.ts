import { runAgentChat, runAgentCouncil, type AiBinding } from "./agents";
import { calculateCommercialDisclosure, type DisclosureInput } from "./disclosures";
import { PORTAL_HTML } from "./html";
import { renderIntakeHtml } from "./intake_html";
import { askBrain, getBrainStats, listSources } from "./search";
import {
  createIntakeLink,
  listAudit,
  listDeals,
  listOutcomes,
  logAudit,
  newId,
  recordOutcome,
  saveDealRecord,
  type D1DatabaseLike,
  type R2BucketLike,
} from "./storage";
import {
  LENDERS,
  RULES,
  aggregateBankStatements,
  analyzeAllDocuments,
  matchClient,
  parseBankStatementText,
  parseCreditReportText,
  type ClientProfile,
} from "./underwriting";

export interface AiFullBinding extends AiBinding {
  toMarkdown?: (files: Array<{ name: string; blob: Blob }>) => Promise<Array<{ name: string; data: string; tokens?: number }>>;
}

export interface Env {
  ENVIRONMENT: string;
  BRAND_NAME: string;
  RJ_CRM_URL: string;
  WEBHOOK_SECRET?: string;
  AI?: AiFullBinding;
  DB?: D1DatabaseLike;
  VAULT_R2?: R2BucketLike;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Webhook-Secret",
};

const SEC_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
};

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS, ...SEC_HEADERS },
  });
}

function buildCrmPayload(matchResult: Record<string, any>, email = "", phone = "") {
  const cm = matchResult.computed_metrics || {};
  const st = matchResult.summary_totals || {};
  const seq = Array.isArray(matchResult.recommended_sequence) ? matchResult.recommended_sequence : [];
  const topLenders = seq.slice(0, 5).map((r: any) => r.name);
  const dealValue = Number(st.est_non_mca_capacity_high_usd || 0);
  const account = String(matchResult.client_name || "Inbound Funding Lead");
  const score = Number(cm.fundability_score_0_100 || 0);
  const stage = score >= 65 ? "DISCOVERY" : "LEAD_INGEST";
  const aprFlag = Boolean((cm.state_disclosure_law || {}).apr_required_on_mca);

  return {
    account,
    account_name: account,
    contact_email: email || "lead@funding-portal.local",
    phone,
    deal_value: dealValue,
    stage,
    pipeline_stage: stage,
    deal_source: "Funding Brain Cloudflare Portal",
    assigned_broker: "Rick Jefferson",
    channel: "FUNDING_BRAIN",
    actor: "CreditPlug Funding Brain (Edge)",
    title: `Underwritten Funding Lead: ${account} (Score ${score}/100)`,
    summary: `Fundability ${score}/100 | FICO ${cm.fico_mid || 0} | Rev $${Number(cm.true_monthly_revenue_usd || 0).toLocaleString()}/mo | Top-10 $${Number(st.top_10_est_low_usd || 0).toLocaleString()}-$${Number(st.top_10_est_high_usd || 0).toLocaleString()} | Pre-Qual: ${st.pre_qualified_count || 0} | Top: ${topLenders.join(", ")}`,
    custom_fields: {
      fundability_score: score,
      mid_fico: cm.fico_mid || 0,
      true_monthly_rev: cm.true_monthly_revenue_usd || 0,
      cash_balance_usd: cm.cash_balance_usd || 0,
      naics_code: (cm.naics_check || {}).code || "",
      sba_eligible: (cm.naics_check || {}).sba_eligible ?? true,
      mca_holdback_pct: cm.mca_daily_holdback_pct || 0,
      operating_state: (cm.state_disclosure_law || {}).state || "",
      apr_disclosure_required: aprFlag,
      pre_qualified_lenders: topLenders,
      remediation_count: Array.isArray(matchResult.remediation_plan) ? matchResult.remediation_plan.length : 0,
    },
  };
}

async function pushToCrmLive(env: Env, matchResult: Record<string, any>, email = "", phone = "") {
  const crmBase = (env.RJ_CRM_URL || "https://crm.rjbusinesssolutions.org").replace(/\/+$/, "");
  if (!env.WEBHOOK_SECRET) {
    return { ok: false, status: 503, error: "WEBHOOK_SECRET is not configured on this Worker." };
  }
  const payload = buildCrmPayload(matchResult, email, phone);
  const resp = await fetch(`${crmBase}/api/webhook/activity`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Webhook-Secret": env.WEBHOOK_SECRET },
    body: JSON.stringify(payload),
  });
  const text = await resp.text();
  let parsed: any = text.slice(0, 300);
  try { parsed = JSON.parse(text); } catch { /* keep text */ }
  return { ok: resp.ok, status: resp.status, target: `${crmBase}/api/webhook/activity`, parsed, payload };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      // Main Portal UI
      if (pathname === "/" && method === "GET") {
        return new Response(PORTAL_HTML, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8", ...SEC_HEADERS },
        });
      }

      // Client Magic-Link Intake UI
      if (pathname.startsWith("/intake/") && method === "GET") {
        const token = pathname.replace("/intake/", "").trim();
        if (!env.DB) return new Response("Intake storage unavailable", { status: 503 });
        const row = await env.DB.prepare(`SELECT token, label, status, expires_at FROM intake_links WHERE token = ?`).bind(token).first<any>();
        if (!row) return new Response("Intake link not found or expired.", { status: 404 });
        if (new Date(row.expires_at).getTime() < Date.now()) {
          return new Response("This intake link has expired. Please request a fresh link from RJ Business Solutions.", { status: 410 });
        }
        return new Response(renderIntakeHtml(row.token, row.label), {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8", ...SEC_HEADERS },
        });
      }

      if (pathname === "/health" && method === "GET") {
        return jsonResp({
          status: "ok",
          service: "funding_brain_portal_cf",
          runtime: "cloudflare-workers",
          environment: env.ENVIRONMENT,
          crm_configured: Boolean(env.RJ_CRM_URL && env.WEBHOOK_SECRET),
          workers_ai_bound: Boolean(env.AI),
          d1_bound: Boolean(env.DB),
          r2_bound: Boolean(env.VAULT_R2),
          ocr_available: Boolean(env.AI?.toMarkdown),
          stats: getBrainStats(),
        });
      }

      if (pathname === "/api/lenders" && method === "GET") {
        return jsonResp({ count: LENDERS.length, lenders: LENDERS });
      }

      if (pathname === "/api/rules" && method === "GET") {
        return jsonResp(RULES);
      }

      // 174 Curated Sources Registry (Tiers A1 / A2 / B / C / D)
      if (pathname === "/api/sources" && method === "GET") {
        return jsonResp(
          listSources({
            q: url.searchParams.get("q") || undefined,
            tier: url.searchParams.get("tier") || undefined,
            format: url.searchParams.get("format") || undefined,
            category: url.searchParams.get("category") || undefined,
            limit: parseInt(url.searchParams.get("limit") || "200", 10) || 200,
          })
        );
      }

      // Canonical 60-column DP Capture Template CSV download
      if (pathname === "/api/sources/template.csv" && method === "GET") {
        const hdr = "observation_id,source_id,source_url,source_locator,published_date,retrieved_on,application_date,lender_legal_name,brand,product_name,product_family,state,stage,outcome,data_point_type,evidence_tier,score_model,score_source,score_as_of,score_range,reported_bureaus,hard_inquiries_30d,hard_inquiries_90d,hard_inquiries_180d,hard_inquiries_365d,new_accounts_30d,new_accounts_90d,new_accounts_180d,new_accounts_365d,new_accounts_730d,revolving_utilization_pct,highest_card_utilization_pct,oldest_age_months,avg_age_months,derogatory_summary,loan_amount_requested,loan_amount_approved,credit_limit,apr_pct,term_months,fees_usd,annual_income_bracket,monthly_debt_bracket,dti_pct,membership_status,relationship_age_months,business_age_months,annual_business_revenue_bracket,pg_required,collateral,ltv_pct,prequal_inquiry_type,formal_inquiry_type,adverse_action_reason,documented_policy_url,consent_basis,dedup_key,review_status,next_review_date,uncertainty_notes\n";
        return new Response(hdr, {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="RJ-Credit-Approval-Data-Point-Template.csv"',
            ...CORS_HEADERS,
            ...SEC_HEADERS,
          },
        });
      }

      // Structured 60-field Data-Point Observations (D1)
      if (pathname === "/api/observations" && method === "GET") {
        if (!env.DB) return jsonResp({ count: 0, observations: [] });
        const rows = await env.DB.prepare(
          `SELECT observation_id, brand, product_name, state, stage, outcome, evidence_tier, score_model, reported_bureaus, loan_amount_approved, credit_limit, apr_pct, created_at
           FROM dp_observations ORDER BY created_at DESC LIMIT 100`
        ).all();
        return jsonResp({ count: (rows.results || []).length, observations: rows.results || [] });
      }
      if (pathname === "/api/observations" && method === "POST") {
        if (!env.DB) return jsonResp({ error: "D1 database unavailable" }, 503);
        const body = (await request.json()) as Record<string, any>;
        const oid = body.observation_id || newId("obs");
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT OR REPLACE INTO dp_observations (
            observation_id, source_id, source_url, application_date, lender_legal_name, brand,
            product_name, product_family, state, stage, outcome, evidence_tier, score_model,
            reported_bureaus, revolving_utilization_pct, loan_amount_requested, loan_amount_approved,
            credit_limit, apr_pct, term_months, dti_pct, business_age_months, pg_required,
            prequal_inquiry_type, formal_inquiry_type, adverse_action_reason, payload_json, dedup_key, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            oid,
            body.source_id || null,
            body.source_url || null,
            body.application_date || null,
            body.lender_legal_name || null,
            body.brand || null,
            body.product_name || null,
            body.product_family || null,
            body.state || null,
            body.stage || "formal_application",
            body.outcome || "unknown",
            body.evidence_tier || "D",
            body.score_model || null,
            body.reported_bureaus || null,
            body.revolving_utilization_pct ?? null,
            body.loan_amount_requested ?? null,
            body.loan_amount_approved ?? null,
            body.credit_limit ?? null,
            body.apr_pct ?? null,
            body.term_months ?? null,
            body.dti_pct ?? null,
            body.business_age_months ?? null,
            body.pg_required || null,
            body.prequal_inquiry_type || null,
            body.formal_inquiry_type || null,
            body.adverse_action_reason || null,
            JSON.stringify(body),
            body.dedup_key || null,
            now
          )
          .run();
        await logAudit(env.DB, "DP_OBSERVATION_LOGGED", "broker", `Logged DP observation ${oid} (${body.brand || "lender"} / Tier ${body.evidence_tier || "D"})`);
        return jsonResp({ status: "saved", observation_id: oid });
      }

      // Edge OCR for scanned PDFs / phone photos via Workers AI toMarkdown()
      if (pathname === "/api/ocr" && method === "POST") {
        if (!env.AI?.toMarkdown) {
          return jsonResp({ error: "Workers AI toMarkdown() OCR binding not available." }, 503);
        }
        const fd = await request.formData();
        const uploaded = fd.getAll("files");
        const single = fd.get("file");
        const list = uploaded.length ? uploaded : single ? [single] : [];
        if (!list.length) return jsonResp({ error: "Upload one or more PDF/image files in field 'files' or 'file'." }, 400);

        const batch: Array<{ name: string; blob: Blob }> = [];
        for (const item of list) {
          if (typeof item === "object" && item !== null && "arrayBuffer" in item) {
            const f = item as File;
            const buf = await f.arrayBuffer();
            batch.push({ name: f.name || "scan.pdf", blob: new Blob([buf], { type: f.type || "application/pdf" }) });
          }
        }
        const results = await env.AI.toMarkdown(batch);
        await logAudit(env.DB, "EDGE_OCR", "portal", `OCR converted ${results.length} scanned file(s) via toMarkdown`);
        return jsonResp({
          files_converted: results.length,
          files: results.map((r) => ({ filename: r.name, text: r.data || "", tokens: r.tokens || 0 })),
        });
      }

      // What-If Scenario Simulator
      if (pathname === "/api/what-if" && method === "POST") {
        const body = (await request.json()) as { base_profile?: ClientProfile; sim_profile?: ClientProfile };
        if (!body.base_profile || !body.sim_profile) {
          return jsonResp({ error: "Provide base_profile and sim_profile" }, 400);
        }
        const baseMatch = matchClient(body.base_profile);
        const simMatch = matchClient(body.sim_profile);
        const baseIds = new Set(baseMatch.recommended_sequence.map((r) => r.id));
        const unlocked = simMatch.recommended_sequence.filter((r) => !baseIds.has(r.id));
        const scoreDelta = simMatch.computed_metrics.fundability_score_0_100 - baseMatch.computed_metrics.fundability_score_0_100;
        const top10Delta = (simMatch.summary_totals.top_10_est_high_usd || 0) - (baseMatch.summary_totals.top_10_est_high_usd || 0);
        const fullDelta = (simMatch.summary_totals.est_non_mca_capacity_high_usd || 0) - (baseMatch.summary_totals.est_non_mca_capacity_high_usd || 0);
        return jsonResp({
          score_before: baseMatch.computed_metrics.fundability_score_0_100,
          score_after: simMatch.computed_metrics.fundability_score_0_100,
          score_delta: scoreDelta,
          top_10_high_delta_usd: top10Delta,
          full_non_mca_delta_usd: fullDelta,
          pre_qual_before: baseMatch.summary_totals.pre_qualified_count,
          pre_qual_after: simMatch.summary_totals.pre_qualified_count,
          newly_unlocked: unlocked.map((u) => ({
            id: u.id,
            name: u.name,
            category: u.category,
            est_high_usd: u.est_approval_high_usd,
            confidence_pct: u.confidence_pct,
          })),
          simulated_match: simMatch,
        });
      }

      // Commercial Financing Disclosure & True APR Calculator + R2/D1 archive
      if (pathname === "/api/disclosure/calculate" && method === "POST") {
        const input = (await request.json()) as DisclosureInput & { save?: boolean };
        const calc = calculateCommercialDisclosure(input);
        let disclosureId: string | null = null;
        let r2Key: string | null = null;
        if (input.save) {
          disclosureId = newId("disc");
          r2Key = `disclosures/${disclosureId}.json`;
          if (env.VAULT_R2) {
            await env.VAULT_R2.put(r2Key, JSON.stringify({ id: disclosureId, ...calc }, null, 2), {
              httpMetadata: { contentType: "application/json" },
            });
          }
          if (env.DB) {
            await env.DB.prepare(
              `INSERT INTO disclosures (id, deal_id, client_name, state_code, product_type, amount_financed_usd, total_repayment_usd, finance_charge_usd, estimated_apr_pct, r2_key, payload_json, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
              .bind(
                disclosureId,
                input.deal_id || null,
                input.client_name || "",
                calc.state_code,
                calc.product_type,
                calc.net_amount_provided_to_recipient_usd,
                calc.total_repayment_amount_usd,
                calc.total_finance_charge_usd,
                calc.estimated_apr_pct,
                r2Key,
                JSON.stringify(calc),
                calc.generated_at
              )
              .run();
            await logAudit(env.DB, "DISCLOSURE_ARCHIVED", "broker", `Archived ${calc.state_code} disclosure (${calc.estimated_apr_pct}% APR)`, { disclosure_id: disclosureId, r2_key: r2Key });
          }
        }
        return jsonResp({ ...calc, archived_id: disclosureId, r2_key: r2Key });
      }

      // Deal Vault (D1 + R2)
      if (pathname === "/api/deals" && method === "GET") {
        const deals = await listDeals(env.DB, 30);
        return jsonResp({ count: deals.length, deals });
      }
      if (pathname === "/api/deals" && method === "POST") {
        const body = (await request.json()) as {
          client_email?: string;
          doc_readiness_pct?: number;
          profile: ClientProfile;
          match?: ReturnType<typeof matchClient>;
          council_memo?: string;
        };
        const match = body.match || matchClient(body.profile || {});
        const saved = await saveDealRecord(env.DB, env.VAULT_R2, {
          client_email: body.client_email,
          doc_readiness_pct: body.doc_readiness_pct,
          profile: (body.profile || {}) as Record<string, any>,
          match: match as Record<string, any>,
          council_memo: body.council_memo,
        });
        return jsonResp(saved);
      }

      // Magic-Link Client Intake
      if (pathname === "/api/intake/create" && method === "POST") {
        const body = (await request.json()) as { label?: string; client_email?: string; expires_days?: number };
        const link = await createIntakeLink(env.DB, body.label || "Client Funding Intake", body.client_email || "", body.expires_days || 7);
        return jsonResp({ ...link, url: `${url.origin}/intake/${link.token}` });
      }

      if (pathname.startsWith("/api/intake/") && pathname.endsWith("/submit") && method === "POST") {
        const token = pathname.replace("/api/intake/", "").replace("/submit", "").trim();
        if (!env.DB) return jsonResp({ error: "Database unavailable" }, 503);
        const row = await env.DB.prepare(`SELECT token, label, status, expires_at FROM intake_links WHERE token = ?`).bind(token).first<any>();
        if (!row) return jsonResp({ error: "Invalid intake link" }, 404);
        if (new Date(row.expires_at).getTime() < Date.now()) return jsonResp({ error: "Intake link expired" }, 410);

        const body = (await request.json()) as { client_name?: string; email?: string; files?: Array<{ filename?: string; text?: string }> };
        if (!Array.isArray(body.files) || !body.files.length) return jsonResp({ error: "No documents submitted" }, 400);

        const docs = analyzeAllDocuments(body.files.map((f) => ({ filename: String(f.filename || "doc.txt"), text: String(f.text || "") })));
        const merged: ClientProfile = {
          ...docs.extracted_profile,
          client_name: body.client_name || docs.extracted_profile.client_name || row.label,
        };
        const match = matchClient(merged);
        const council = await runAgentCouncil(env.AI, merged, docs, match);
        const saved = await saveDealRecord(env.DB, env.VAULT_R2, {
          client_email: body.email || "",
          doc_readiness_pct: docs.doc_readiness_pct,
          profile: merged as Record<string, any>,
          match: match as Record<string, any>,
          council_memo: council.executive_memo,
          crm_status: "intake_submitted",
        });
        await env.DB.prepare(`UPDATE intake_links SET status = 'submitted', deal_id = ?, submitted_at = ? WHERE token = ?`)
          .bind(saved.id, new Date().toISOString(), token)
          .run();
        const crm = await pushToCrmLive(env, match as Record<string, any>, body.email || "");
        await logAudit(env.DB, "INTAKE_SUBMITTED", "client", `Client ${merged.client_name} submitted ${docs.total_files} doc(s) via magic link`, { deal_id: saved.id, crm_ok: crm.ok });
        return jsonResp({ status: "submitted", deal_id: saved.id, doc_readiness_pct: docs.doc_readiness_pct, crm_pushed: crm.ok });
      }

      // Closed-loop outcomes & audit logs
      if (pathname === "/api/outcomes" && method === "GET") {
        const outcomes = await listOutcomes(env.DB, 50);
        return jsonResp({ count: outcomes.length, outcomes });
      }
      if (pathname === "/api/outcomes" && method === "POST") {
        const body = (await request.json()) as {
          deal_id?: string;
          lender_id: string;
          lender_name: string;
          decision: string;
          approved_amount_usd?: number;
          apr_or_factor?: string;
          bureau_pulled?: string;
          notes?: string;
        };
        if (!body.lender_id || !body.decision) return jsonResp({ error: "lender_id and decision required" }, 400);
        const saved = await recordOutcome(env.DB, body);
        return jsonResp({ status: "logged", ...saved });
      }
      if (pathname === "/api/audit" && method === "GET") {
        const logs = await listAudit(env.DB, 40);
        return jsonResp({ count: logs.length, logs });
      }

      // 5-Agent Council & Copilot
      if (pathname === "/api/agent/run" && method === "POST") {
        const body = (await request.json()) as {
          profile?: ClientProfile;
          docs?: Record<string, any> | null;
          match_result?: ReturnType<typeof matchClient>;
        };
        const council = await runAgentCouncil(env.AI, body.profile || {}, body.docs || null, body.match_result);
        return jsonResp(council);
      }

      if (pathname === "/api/agent/chat" && method === "POST") {
        const body = (await request.json()) as {
          question?: string;
          profile?: ClientProfile;
          docs?: Record<string, any> | null;
          match_result?: ReturnType<typeof matchClient>;
          history?: Array<{ role: string; content: string }>;
        };
        const q = String(body.question || "").trim();
        if (!q) return jsonResp({ error: "question required" }, 400);
        const reply = await runAgentChat(env.AI, q, body.profile || {}, body.docs || null, body.match_result, body.history || []);
        return jsonResp(reply);
      }

      if (pathname === "/api/match" && method === "POST") {
        const profile = (await request.json()) as ClientProfile;
        return jsonResp(matchClient(profile));
      }

      if (pathname === "/api/analyze-docs" && method === "POST") {
        const body = (await request.json()) as {
          files?: Array<{ filename?: string; text?: string }>;
          base_profile?: ClientProfile;
        };
        if (!Array.isArray(body.files) || body.files.length === 0) {
          return jsonResp({ error: "Provide non-empty files: [{ filename, text }]" }, 400);
        }
        const docs = analyzeAllDocuments(
          body.files.map((f) => ({ filename: String(f.filename || "document.txt"), text: String(f.text || "") }))
        );
        const base = body.base_profile || {};
        const ext = docs.extracted_profile;
        const merged: ClientProfile = {
          client_name: ext.client_name || base.client_name,
          personal_credit: { ...(base.personal_credit || {}), ...(ext.personal_credit || {}) },
          business: {
            ...(base.business || {}),
            ...(ext.business || {}),
            active_platforms: Array.from(
              new Set([...(base.business?.active_platforms || []), ...(ext.business?.active_platforms || [])])
            ).filter(Boolean),
          },
          bank_statements: { ...(base.bank_statements || {}), ...(ext.bank_statements || {}) },
        };
        const match = matchClient(merged);
        return jsonResp({ docs, merged_profile: merged, match });
      }

      if (pathname === "/api/parse-bank" && method === "POST") {
        const ct = (request.headers.get("content-type") || "").toLowerCase();
        const parsed = [];
        if (ct.includes("application/json")) {
          const body = (await request.json()) as { text?: string; filename?: string; files?: Array<{ filename?: string; text?: string }> };
          if (Array.isArray(body.files)) {
            for (const f of body.files) parsed.push(parseBankStatementText(String(f.text || ""), f.filename));
          } else if (typeof body.text === "string") {
            parsed.push(parseBankStatementText(body.text, body.filename));
          } else {
            return jsonResp({ error: "Provide { text } or { files: [{ filename, text }] }" }, 400);
          }
        } else if (ct.includes("multipart/form-data")) {
          const fd = await request.formData();
          const files = fd.getAll("files");
          const single = fd.get("file");
          const list = files.length ? files : single ? [single] : [];
          for (const item of list) {
            if (typeof item === "object" && item !== null && "text" in item) {
              const fileObj = item as File;
              parsed.push(parseBankStatementText(await fileObj.text(), fileObj.name));
            }
          }
        } else {
          parsed.push(parseBankStatementText(await request.text()));
        }
        return jsonResp(aggregateBankStatements(parsed));
      }

      if (pathname === "/api/parse-credit" && method === "POST") {
        const ct = (request.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("application/json")) {
          const body = (await request.json()) as { text?: string; filename?: string };
          if (typeof body.text !== "string") return jsonResp({ error: "Provide { text }" }, 400);
          return jsonResp(parseCreditReportText(body.text, body.filename));
        }
        if (ct.includes("multipart/form-data")) {
          const fd = await request.formData();
          const item = fd.get("file");
          if (typeof item === "object" && item !== null && "text" in item) {
            const fileObj = item as File;
            return jsonResp(parseCreditReportText(await fileObj.text(), fileObj.name));
          }
          return jsonResp({ error: "Missing file field" }, 400);
        }
        return jsonResp(parseCreditReportText(await request.text()));
      }

      if (pathname === "/api/ask" && method === "GET") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResp({ error: "Query parameter 'q' required" }, 400);
        const limit = parseInt(url.searchParams.get("limit") || "6", 10);
        return jsonResp(askBrain(q, Number.isFinite(limit) ? limit : 6));
      }

      if (pathname === "/api/push-crm" && method === "POST") {
        const body = (await request.json()) as { match_result?: Record<string, any>; email?: string; phone?: string };
        if (!body.match_result) return jsonResp({ error: "match_result required" }, 400);
        const res = await pushToCrmLive(env, body.match_result, body.email || "", body.phone || "");
        if (!res.ok) {
          return jsonResp({ delivered: false, status_code: res.status, error: res.error, response: res.parsed }, res.status === 503 ? 503 : 502);
        }
        await logAudit(env.DB, "CRM_PUSHED", "broker", `Pushed ${body.match_result.client_name || "deal"} to RJ CRM`, { status: res.status });
        return jsonResp({
          delivered: true,
          mode: "http_live_edge",
          target: res.target,
          status_code: res.status,
          activityId: typeof res.parsed === "object" ? res.parsed.activityId : undefined,
          response: res.parsed,
          payload: res.payload,
        });
      }

      return jsonResp({ error: "Not found", path: pathname }, 404);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(JSON.stringify({ event: "worker_error", path: pathname, method, error: msg }));
      return jsonResp({ error: "Internal server error", details: msg }, 500);
    }
  },

  // Weekly Lender & Regulatory Freshness Cron (Mondays 13:00 UTC)
  async scheduled(_controller: any, env: Env): Promise<void> {
    const active = LENDERS.filter((l) => l.status === "active").length;
    const summary = `Weekly freshness audit: ${active} active lenders, ${LENDERS.length - active} defunct quarantined, rules verified ${RULES.verified_date}.`;
    await logAudit(env.DB, "WEEKLY_FRESHNESS_CRON", "cron", summary, { active_lenders: active, sop: RULES.sba_rules_2026.sop_current });
    console.log(JSON.stringify({ event: "weekly_freshness_cron", summary }));
  },
} satisfies ExportedHandler<Env>;
