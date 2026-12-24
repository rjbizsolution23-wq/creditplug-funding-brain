export interface D1DatabaseLike {
  prepare(query: string): {
    bind(...values: unknown[]): {
      run(): Promise<any>;
      first<T = any>(): Promise<T | null>;
      all<T = any>(): Promise<{ results: T[] }>;
    };
    all<T = any>(): Promise<{ results: T[] }>;
    first<T = any>(): Promise<T | null>;
  };
}

export interface R2BucketLike {
  put(key: string, value: string | ArrayBuffer | Blob, opts?: Record<string, unknown>): Promise<any>;
  get(key: string): Promise<{ text(): Promise<string> } | null>;
}

export function newId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}

export async function logAudit(
  db: D1DatabaseLike | undefined,
  eventType: string,
  actor: string,
  summary: string,
  meta?: Record<string, unknown>
) {
  if (!db) return;
  try {
    await db
      .prepare(
        `INSERT INTO audit_log (id, event_type, actor, summary, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(newId("aud"), eventType, actor, summary, meta ? JSON.stringify(meta) : null, new Date().toISOString())
      .run();
  } catch {
    // audit should never block primary response
  }
}

export async function saveDealRecord(
  db: D1DatabaseLike | undefined,
  r2: R2BucketLike | undefined,
  input: {
    client_email?: string;
    doc_readiness_pct?: number;
    profile: Record<string, any>;
    match: Record<string, any>;
    council_memo?: string;
    crm_status?: string;
  }
) {
  const id = newId("deal");
  const now = new Date().toISOString();
  const cm = input.match.computed_metrics || {};
  const st = input.match.summary_totals || {};
  const clientName = String(input.match.client_name || input.profile.client_name || "Unnamed Client");

  if (r2) {
    try {
      await r2.put(
        `deals/${id}.json`,
        JSON.stringify({ id, created_at: now, client_name: clientName, profile: input.profile, match: input.match, council_memo: input.council_memo }, null, 2),
        { httpMetadata: { contentType: "application/json" } }
      );
    } catch {
      // non-fatal
    }
  }

  if (db) {
    await db
      .prepare(
        `INSERT INTO deals (
          id, client_name, client_email, operating_state, naics_code,
          fundability_score, mid_fico, true_monthly_rev_usd,
          top_10_low_usd, top_10_high_usd, full_non_mca_high_usd,
          doc_readiness_pct, profile_json, match_json, council_memo, crm_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        clientName,
        input.client_email || "",
        String((cm.state_disclosure_law || {}).state || ""),
        String((cm.naics_check || {}).code || ""),
        Number(cm.fundability_score_0_100 || 0),
        Number(cm.fico_mid || 0),
        Number(cm.true_monthly_revenue_usd || 0),
        Number(st.top_10_est_low_usd || 0),
        Number(st.top_10_est_high_usd || 0),
        Number(st.est_non_mca_capacity_high_usd || 0),
        Number(input.doc_readiness_pct || 0),
        JSON.stringify(input.profile),
        JSON.stringify(input.match),
        input.council_memo || null,
        input.crm_status || "saved",
        now
      )
      .run();
    await logAudit(db, "DEAL_SAVED", "portal", `Saved deal ${clientName} (${cm.fundability_score_0_100 || 0}/100)`, { deal_id: id });
  }
  return { id, created_at: now, client_name: clientName, saved_to_d1: Boolean(db), saved_to_r2: Boolean(r2) };
}

export async function listDeals(db: D1DatabaseLike | undefined, limit = 25) {
  if (!db) return [];
  const res = await db
    .prepare(
      `SELECT id, client_name, client_email, operating_state, naics_code, fundability_score, mid_fico,
              true_monthly_rev_usd, top_10_low_usd, top_10_high_usd, full_non_mca_high_usd,
              doc_readiness_pct, crm_status, created_at
       FROM deals ORDER BY created_at DESC LIMIT ?`
    )
    .bind(Math.min(100, Math.max(1, limit)))
    .all();
  return res.results || [];
}

export async function createIntakeLink(
  db: D1DatabaseLike | undefined,
  label: string,
  clientEmail = "",
  expiresDays = 7
) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const now = new Date();
  const exp = new Date(now.getTime() + Math.max(1, Math.min(30, expiresDays)) * 86400 * 1000);
  if (db) {
    await db
      .prepare(
        `INSERT INTO intake_links (token, label, client_email, status, expires_at, created_at) VALUES (?, ?, ?, 'open', ?, ?)`
      )
      .bind(token, label || "Client Funding Intake", clientEmail, exp.toISOString(), now.toISOString())
      .run();
    await logAudit(db, "INTAKE_LINK_CREATED", "broker", `Created magic intake link for ${label}`, { token_prefix: token.slice(0, 8) });
  }
  return { token, label: label || "Client Funding Intake", client_email: clientEmail, expires_at: exp.toISOString() };
}

export async function recordOutcome(
  db: D1DatabaseLike | undefined,
  input: {
    deal_id?: string;
    lender_id: string;
    lender_name: string;
    decision: string;
    approved_amount_usd?: number;
    apr_or_factor?: string;
    bureau_pulled?: string;
    notes?: string;
  }
) {
  const id = newId("out");
  const now = new Date().toISOString();
  if (db) {
    await db
      .prepare(
        `INSERT INTO lender_outcomes (id, deal_id, lender_id, lender_name, decision, approved_amount_usd, apr_or_factor, bureau_pulled, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.deal_id || null,
        input.lender_id,
        input.lender_name,
        input.decision.toLowerCase(),
        Number(input.approved_amount_usd || 0),
        input.apr_or_factor || "",
        input.bureau_pulled || "",
        input.notes || "",
        now
      )
      .run();
    await logAudit(db, "OUTCOME_LOGGED", "broker", `${input.lender_name}: ${input.decision} ($${Number(input.approved_amount_usd || 0).toLocaleString()})`, { id });
  }
  return { id, created_at: now };
}

export async function listOutcomes(db: D1DatabaseLike | undefined, limit = 50) {
  if (!db) return [];
  const res = await db
    .prepare(`SELECT * FROM lender_outcomes ORDER BY created_at DESC LIMIT ?`)
    .bind(Math.min(200, Math.max(1, limit)))
    .all();
  return res.results || [];
}

export async function listAudit(db: D1DatabaseLike | undefined, limit = 40) {
  if (!db) return [];
  const res = await db
    .prepare(`SELECT id, event_type, actor, summary, created_at FROM audit_log ORDER BY created_at DESC LIMIT ?`)
    .bind(Math.min(200, Math.max(1, limit)))
    .all();
  return res.results || [];
}
