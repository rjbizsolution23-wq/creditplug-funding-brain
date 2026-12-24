import { runAgentChat, runAgentCouncil, type AiBinding } from "./agents";
import { PORTAL_HTML } from "./html";
import { askBrain, getBrainStats } from "./search";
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

export interface Env {
  ENVIRONMENT: string;
  BRAND_NAME: string;
  RJ_CRM_URL: string;
  WEBHOOK_SECRET?: string;
  AI?: AiBinding;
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
    summary: `Fundability ${score}/100 | FICO ${cm.fico_mid || 0} | Rev $${Number(cm.true_monthly_revenue_usd || 0).toLocaleString()}/mo | Est. Non-MCA $${Number(st.est_non_mca_capacity_low_usd || 0).toLocaleString()}-$${dealValue.toLocaleString()} | Pre-Qual: ${st.pre_qualified_count || 0} | Top: ${topLenders.join(", ")}`,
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      if (pathname === "/" && method === "GET") {
        return new Response(PORTAL_HTML, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            ...SEC_HEADERS,
          },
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
          stats: getBrainStats(),
        });
      }

      if (pathname === "/api/lenders" && method === "GET") {
        return jsonResp({ count: LENDERS.length, lenders: LENDERS });
      }

      if (pathname === "/api/rules" && method === "GET") {
        return jsonResp(RULES);
      }

      if (pathname === "/api/parse-bank" && method === "POST") {
        const ct = (request.headers.get("content-type") || "").toLowerCase();
        const parsed = [];
        if (ct.includes("application/json")) {
          const body = (await request.json()) as {
            text?: string;
            filename?: string;
            files?: Array<{ filename?: string; text?: string }>;
          };
          if (Array.isArray(body.files)) {
            for (const f of body.files) {
              parsed.push(parseBankStatementText(String(f.text || ""), f.filename));
            }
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
              const txt = await fileObj.text();
              parsed.push(parseBankStatementText(txt, fileObj.name));
            }
          }
        } else {
          const txt = await request.text();
          parsed.push(parseBankStatementText(txt));
        }
        return jsonResp(aggregateBankStatements(parsed));
      }

      if (pathname === "/api/parse-credit" && method === "POST") {
        const ct = (request.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("application/json")) {
          const body = (await request.json()) as { text?: string; filename?: string };
          if (typeof body.text !== "string") {
            return jsonResp({ error: "Provide { text }" }, 400);
          }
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

      if (pathname === "/api/agent/run" && method === "POST") {
        const body = (await request.json()) as {
          profile?: ClientProfile;
          docs?: Record<string, any> | null;
          match_result?: ReturnType<typeof matchClient>;
        };
        const profile = body.profile || {};
        const council = await runAgentCouncil(env.AI, profile, body.docs || null, body.match_result);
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

      if (pathname === "/api/ask" && method === "GET") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResp({ error: "Query parameter 'q' required" }, 400);
        const limit = parseInt(url.searchParams.get("limit") || "6", 10);
        return jsonResp(askBrain(q, Number.isFinite(limit) ? limit : 6));
      }

      if (pathname === "/api/push-crm" && method === "POST") {
        const body = (await request.json()) as {
          match_result?: Record<string, any>;
          email?: string;
          phone?: string;
        };
        if (!body.match_result) {
          return jsonResp({ error: "match_result required" }, 400);
        }
        const crmBase = (env.RJ_CRM_URL || "https://crm.rjbusinesssolutions.org").replace(/\/+$/, "");
        if (!env.WEBHOOK_SECRET) {
          return jsonResp(
            {
              delivered: false,
              error: "WEBHOOK_SECRET is not configured on this Worker yet (run wrangler secret put WEBHOOK_SECRET).",
            },
            503
          );
        }
        const payload = buildCrmPayload(body.match_result, body.email || "", body.phone || "");
        const resp = await fetch(`${crmBase}/api/webhook/activity`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Webhook-Secret": env.WEBHOOK_SECRET,
          },
          body: JSON.stringify(payload),
        });
        const text = await resp.text();
        let parsedResp: any = text.slice(0, 300);
        try {
          parsedResp = JSON.parse(text);
        } catch {
          // leave as string snippet
        }
        if (!resp.ok) {
          console.log(JSON.stringify({ event: "crm_push_failed", status: resp.status, target: crmBase }));
          return jsonResp(
            { delivered: false, status_code: resp.status, target: `${crmBase}/api/webhook/activity`, response: parsedResp },
            502
          );
        }
        console.log(JSON.stringify({ event: "crm_push_ok", account: payload.account, deal_value: payload.deal_value }));
        return jsonResp({
          delivered: true,
          mode: "http_live_edge",
          target: `${crmBase}/api/webhook/activity`,
          status_code: resp.status,
          activityId: typeof parsedResp === "object" ? parsedResp.activityId : undefined,
          response: parsedResp,
          payload,
        });
      }

      return jsonResp({ error: "Not found", path: pathname }, 404);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(JSON.stringify({ event: "worker_error", path: pathname, method, error: msg }));
      return jsonResp({ error: "Internal server error", details: msg }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
