-- RJ Sovereign Funding & Underwriting Portal — D1 Schema v1
CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_email TEXT,
  operating_state TEXT,
  naics_code TEXT,
  fundability_score INTEGER NOT NULL DEFAULT 0,
  mid_fico INTEGER NOT NULL DEFAULT 0,
  true_monthly_rev_usd REAL NOT NULL DEFAULT 0,
  top_10_low_usd REAL NOT NULL DEFAULT 0,
  top_10_high_usd REAL NOT NULL DEFAULT 0,
  full_non_mca_high_usd REAL NOT NULL DEFAULT 0,
  doc_readiness_pct INTEGER NOT NULL DEFAULT 0,
  profile_json TEXT NOT NULL,
  match_json TEXT NOT NULL,
  council_memo TEXT,
  crm_status TEXT DEFAULT 'not_pushed',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS intake_links (
  token TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  client_email TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  deal_id TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS lender_outcomes (
  id TEXT PRIMARY KEY,
  deal_id TEXT,
  lender_id TEXT NOT NULL,
  lender_name TEXT NOT NULL,
  decision TEXT NOT NULL,
  approved_amount_usd REAL DEFAULT 0,
  apr_or_factor TEXT,
  bureau_pulled TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS disclosures (
  id TEXT PRIMARY KEY,
  deal_id TEXT,
  client_name TEXT,
  state_code TEXT NOT NULL,
  product_type TEXT NOT NULL,
  amount_financed_usd REAL NOT NULL,
  total_repayment_usd REAL NOT NULL,
  finance_charge_usd REAL NOT NULL,
  estimated_apr_pct REAL,
  r2_key TEXT,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL,
  summary TEXT NOT NULL,
  meta_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deals_created ON deals(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outcomes_lender ON lender_outcomes(lender_id, decision);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);
