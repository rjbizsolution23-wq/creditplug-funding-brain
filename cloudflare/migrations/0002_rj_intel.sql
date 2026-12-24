-- RJ Credit Approval Intelligence — 60-field Data-Point Observations Table
CREATE TABLE IF NOT EXISTS dp_observations (
  observation_id TEXT PRIMARY KEY,
  source_id TEXT,
  source_url TEXT,
  application_date TEXT,
  lender_legal_name TEXT,
  brand TEXT,
  product_name TEXT,
  product_family TEXT,
  state TEXT,
  stage TEXT,
  outcome TEXT,
  evidence_tier TEXT,
  score_model TEXT,
  reported_bureaus TEXT,
  revolving_utilization_pct REAL,
  loan_amount_requested REAL,
  loan_amount_approved REAL,
  credit_limit REAL,
  apr_pct REAL,
  term_months INTEGER,
  dti_pct REAL,
  business_age_months INTEGER,
  pg_required TEXT,
  prequal_inquiry_type TEXT,
  formal_inquiry_type TEXT,
  adverse_action_reason TEXT,
  payload_json TEXT NOT NULL,
  dedup_key TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dp_obs_lender ON dp_observations(brand, outcome);
CREATE INDEX IF NOT EXISTS idx_dp_obs_tier ON dp_observations(evidence_tier);
