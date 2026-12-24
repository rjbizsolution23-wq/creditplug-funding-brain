import lenderMatrixRaw from "../../data/lender_matrix.json";
import rulesRaw from "../../data/underwriting_rules.json";

export interface Lender {
  id: string;
  name: string;
  category: string;
  status: string;
  pg_required?: boolean;
  hard_pull?: boolean;
  bureau_pulled?: string[];
  reports_to_personal?: boolean;
  reports_to_business?: string[];
  min_fico?: number;
  min_monthly_revenue_usd?: number;
  min_cash_balance_usd?: number;
  min_tib_months?: number;
  max_nsf_per_month?: number | null;
  max_negative_days_per_month?: number | null;
  max_mca_positions?: number | null;
  max_new_cards_24m?: number | null;
  max_new_cards_12m?: number | null;
  max_dti_pct?: number | null;
  min_dscr?: number | null;
  eligible_entities?: string[];
  max_amount_usd?: number;
  pricing?: string;
  docs_required?: string[];
  sequence_tier?: number;
  checks_sba_120_110?: boolean;
  requires_us_citizen?: boolean;
  blocks_caivrs?: boolean;
  requires_platform?: string;
  requires_any_platform?: string[];
  requires_membership?: string;
  min_vehicle_year?: number;
  min_vehicle_equity_usd?: number;
  notes?: string;
  source_status?: string;
}

export interface StateDisclosureLaw {
  apr_required_on_mca: boolean;
  regulator?: string;
  notes: string;
}

export interface UnderwritingRules {
  schema_version: string;
  verified_date: string;
  sba_rules_2026: {
    sop_current: string;
    fico_sbss_status: string;
    ineligible_categories_13_cfr_120_110: string[];
    ineligible_naics_prefixes: Record<string, string>;
    high_risk_naics_prefixes: Record<string, string>;
  };
  commercial_financing_disclosure_laws: Record<string, StateDisclosureLaw>;
  issuer_velocity_rules: Record<string, string>;
  bank_statement_red_flag_patterns: Record<string, string>;
  prohibited_illegal_practices: string[];
}

export const LENDERS: Lender[] = (lenderMatrixRaw as { lenders: Lender[] }).lenders;
export const RULES: UnderwritingRules = rulesRaw as UnderwritingRules;

function toGlobalRegex(pythonPattern: string): RegExp {
  const cleaned = pythonPattern.replace(/^\(\?i\)/, "");
  return new RegExp(cleaned, "gi");
}

function findHits(text: string, pythonPattern: string): string[] {
  const rx = toGlobalRegex(pythonPattern);
  const hits: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text)) !== null) {
    hits.push(m[0].trim());
    if (m[0].length === 0) rx.lastIndex++;
  }
  return hits;
}

function extractAmount(text: string, labelPattern: string): number | null {
  const rx = new RegExp(`(?:${labelPattern})[^\\d$-]{0,25}\\$?([\\d,]+\\.\\d{2})`, "i");
  const m = rx.exec(text);
  if (!m || !m[1]) return null;
  const val = parseFloat(m[1].replace(/,/g, ""));
  return Number.isFinite(val) ? val : null;
}

export interface ParsedBankStatement {
  filename?: string;
  beginning_balance_detected_usd?: number | null;
  total_deposits_detected_usd: number | null;
  total_withdrawals_detected_usd: number | null;
  ending_balance_detected_usd: number | null;
  avg_daily_balance_detected_usd: number | null;
  math_reconciliation?: {
    checked: boolean;
    balanced: boolean;
    expected_ending_usd: number | null;
    discrepancy_usd: number | null;
  };
  deposit_line_count: number;
  nsf_overdraft_event_count: number;
  nsf_sample_hits: string[];
  mca_debit_event_count: number;
  distinct_mca_counterparties: string[];
  gambling_flag: boolean;
  gambling_hits: string[];
  crypto_flag: boolean;
  crypto_hits: string[];
  internal_transfer_event_count: number;
  suspected_transfer_loops: boolean;
  negative_balance_marker_count: number;
  char_count_parsed: number;
}

export function parseBankStatementText(rawText: string, filename?: string): ParsedBankStatement {
  const pats = RULES.bank_statement_red_flag_patterns;
  const nsfHits = findHits(rawText, pats.nsf_overdraft);
  const mcaHits = findHits(rawText, pats.mca_debits);
  const gamblingHits = findHits(rawText, pats.gambling);
  const cryptoHits = findHits(rawText, pats.crypto);
  const transferHits = findHits(rawText, pats.internal_transfer);
  const negHits = findHits(rawText, pats.negative_balance_marker);

  const endingBal = extractAmount(rawText, "ending balance|closing balance|new balance");
  const beginningBal = extractAmount(rawText, "beginning balance|opening balance|previous balance");
  const adb = extractAmount(rawText, "average daily balance|avg\\.?\\s*daily balance|average ledger balance");
  const totalDeposits = extractAmount(rawText, "total deposits|deposits and other credits|deposits/credits");
  const totalWithdrawals = extractAmount(rawText, "total withdrawals|withdrawals and debits|checks and debits");

  let mathRecon: { checked: boolean; balanced: boolean; expected_ending_usd: number | null; discrepancy_usd: number | null } = {
    checked: false,
    balanced: true,
    expected_ending_usd: null,
    discrepancy_usd: null,
  };
  if (beginningBal != null && totalDeposits != null && totalWithdrawals != null && endingBal != null) {
    const expected = Math.round((beginningBal + totalDeposits - totalWithdrawals) * 100) / 100;
    const disc = Math.round((endingBal - expected) * 100) / 100;
    mathRecon = {
      checked: true,
      balanced: Math.abs(disc) <= 1.0,
      expected_ending_usd: expected,
      discrepancy_usd: disc,
    };
  }

  const distinctMcas = Array.from(new Set(mcaHits.map((h) => h.toLowerCase()))).sort();
  const depositLineRx = /^.*(deposit|stripe|square|shopify|ach credit|payroll|doordash|uber|lyft).*\$?[\d,]+\.\d{2}.*$/gim;
  const depositLines = rawText.match(depositLineRx) || [];

  return {
    ...(filename ? { filename } : {}),
    beginning_balance_detected_usd: beginningBal,
    total_deposits_detected_usd: totalDeposits,
    total_withdrawals_detected_usd: totalWithdrawals,
    ending_balance_detected_usd: endingBal,
    avg_daily_balance_detected_usd: adb,
    math_reconciliation: mathRecon,
    deposit_line_count: depositLines.length,
    nsf_overdraft_event_count: nsfHits.length,
    nsf_sample_hits: nsfHits.slice(0, 10),
    mca_debit_event_count: mcaHits.length,
    distinct_mca_counterparties: distinctMcas,
    gambling_flag: gamblingHits.length > 0,
    gambling_hits: Array.from(new Set(gamblingHits)).sort().slice(0, 10),
    crypto_flag: cryptoHits.length > 0,
    crypto_hits: Array.from(new Set(cryptoHits)).sort().slice(0, 10),
    internal_transfer_event_count: transferHits.length,
    suspected_transfer_loops: transferHits.length >= 6,
    negative_balance_marker_count: negHits.length,
    char_count_parsed: rawText.length,
  };
}

export function aggregateBankStatements(statements: ParsedBankStatement[]) {
  const depositsVals: number[] = [];
  const adbVals: number[] = [];
  const distinctMcas = new Set<string>();
  let nsfTotal = 0;
  let nsfMax = 0;
  let mcaTotal = 0;
  let gambling = false;
  let crypto = false;
  let transferLoops = false;

  for (const p of statements) {
    if (p.total_deposits_detected_usd != null) depositsVals.push(p.total_deposits_detected_usd);
    if (p.avg_daily_balance_detected_usd != null) adbVals.push(p.avg_daily_balance_detected_usd);
    nsfTotal += p.nsf_overdraft_event_count;
    nsfMax = Math.max(nsfMax, p.nsf_overdraft_event_count);
    mcaTotal += p.mca_debit_event_count;
    for (const m of p.distinct_mca_counterparties) distinctMcas.add(m);
    gambling = gambling || p.gambling_flag;
    crypto = crypto || p.crypto_flag;
    transferLoops = transferLoops || p.suspected_transfer_loops;
  }

  return {
    files_parsed: statements.length,
    total_deposits_avg_usd: depositsVals.length
      ? Math.round((depositsVals.reduce((a, b) => a + b, 0) / depositsVals.length) * 100) / 100
      : null,
    avg_daily_balance_usd: adbVals.length
      ? Math.round((adbVals.reduce((a, b) => a + b, 0) / adbVals.length) * 100) / 100
      : null,
    nsf_total: nsfTotal,
    nsf_max: nsfMax,
    mca_total: mcaTotal,
    distinct_mcas: Array.from(distinctMcas).sort(),
    gambling_flag: gambling,
    crypto_flag: crypto,
    suspected_transfer_loops: transferLoops,
    per_file: statements,
  };
}

export function parseCreditReportText(rawText: string, filename?: string) {
  const firstInt = (pattern: string): number | null => {
    const m = new RegExp(pattern, "i").exec(rawText);
    if (!m || !m[1]) return null;
    const v = parseInt(m[1].replace(/,/g, ""), 10);
    return Number.isFinite(v) ? v : null;
  };
  const firstFloat = (pattern: string): number | null => {
    const m = new RegExp(pattern, "i").exec(rawText);
    if (!m || !m[1]) return null;
    const v = parseFloat(m[1].replace(/,/g, ""));
    return Number.isFinite(v) ? v : null;
  };

  const exScore = firstInt("experian[^\\d]{0,30}([3-8]\\d{2})");
  const eqScore = firstInt("equifax[^\\d]{0,30}([3-8]\\d{2})");
  const tuScore = firstInt("transunion[^\\d]{0,30}([3-8]\\d{2})");
  const genericFico = firstInt("(?:fico|credit score)[^\\d]{0,20}([3-8]\\d{2})");

  const utilPct = firstFloat("(?:utilization|credit usage)[^\\d]{0,20}(\\d{1,3}(?:\\.\\d+)?)\\s*%");
  const collectionsCnt = (rawText.match(/\b(collection account|in collections|placed for collection)\b/gi) || []).length;
  const chargeoffCnt = (rawText.match(/\b(charge[- ]?off|charged off)\b/gi) || []).length;
  const bkHit = /\b(chapter\s*7|chapter\s*13|bankruptcy)\b/i.test(rawText);
  const lateHits = (
    rawText.match(/\b(30\s*days?\s*(?:late|past due)|60\s*days?\s*(?:late|past due)|90\s*days?\s*(?:late|past due))\b/gi) || []
  ).length;
  const inqCount = firstInt("(?:hard inquiries|inquiries)\\D{0,15}(\\d{1,2})\\b");

  return {
    ...(filename ? { filename } : {}),
    fico_8_ex: exScore ?? genericFico,
    fico_8_eq: eqScore ?? genericFico,
    fico_8_tu: tuScore ?? genericFico,
    revolving_utilization_pct: utilPct,
    collections_mentions: collectionsCnt,
    chargeoff_mentions: chargeoffCnt,
    bankruptcy_mentioned: bkHit,
    late_payment_mentions: lateHits,
    inquiries_detected: inqCount,
    char_count_parsed: rawText.length,
  };
}

export function checkNaics(naicsCode: string) {
  const code = String(naicsCode || "").trim();
  for (const [prefix, reason] of Object.entries(RULES.sba_rules_2026.ineligible_naics_prefixes)) {
    if (code.startsWith(prefix)) {
      return {
        code,
        sba_eligible: false,
        high_risk: true,
        flag: `SBA INELIGIBLE (13 CFR 120.110): ${reason}`,
      };
    }
  }
  for (const [prefix, reason] of Object.entries(RULES.sba_rules_2026.high_risk_naics_prefixes)) {
    if (code.startsWith(prefix)) {
      return {
        code,
        sba_eligible: true,
        high_risk: true,
        flag: `HIGH-RISK NAICS: ${reason}`,
      };
    }
  }
  return { code, sba_eligible: true, high_risk: false, flag: "Standard / Eligible NAICS" };
}

function estimateApprovalAmount(lender: Lender, revMo: number, adb: number, revLimit: number): [number, number] {
  const cap = Number(lender.max_amount_usd || 0);
  const cat = lender.category || "";
  let est: number;
  if (cat === "no_pg_corporate_card") {
    est = Math.max(5000, Math.floor(adb * 0.4 + revMo * 0.25));
  } else if (cat === "business_credit_card") {
    est = Math.max(5000, Math.floor(Math.max(revLimit * 0.5, revMo * 0.8)));
  } else if (cat === "credit_union") {
    est = Math.max(5000, Math.floor(Math.max(revLimit * 0.6, 15000)));
  } else if (cat === "business_loc") {
    est = Math.max(10000, Math.floor(revMo * 1.5));
  } else if (cat === "mca_gig_advance" || cat === "embedded_platform_capital") {
    est = Math.max(2000, Math.floor(revMo * 1.0));
  } else if (cat === "sba_government") {
    est = Math.max(25000, Math.floor(revMo * 12 * 0.5));
  } else if (cat === "vendor_net30") {
    est = 3000;
  } else {
    est = Math.max(5000, Math.floor(revMo * 1.2));
  }
  const high = Math.min(cap, est);
  const low = Math.min(high, Math.max(1000, Math.floor(high * 0.45)));
  return [low, high];
}

export interface ClientProfile {
  client_name?: string;
  personal_credit?: {
    fico_8_ex?: number | null;
    fico_8_eq?: number | null;
    fico_8_tu?: number | null;
    revolving_utilization_pct?: number;
    total_revolving_limit_usd?: number;
    new_personal_cards_24m?: number;
    new_personal_cards_12m?: number;
    personal_dti_pct?: number;
  };
  business?: {
    entity_type?: string;
    operating_state?: string;
    time_in_business_months?: number;
    ein_active?: boolean;
    us_citizen_or_green_card?: boolean;
    has_federal_debt_default_caivrs?: boolean;
    naics_code?: string;
    active_platforms?: string[];
    credit_union_memberships?: string[];
    owns_vehicle_year?: number;
    vehicle_equity_usd?: number;
    dscr_ratio?: number;
  };
  bank_statements?: {
    avg_monthly_true_net_revenue_usd?: number;
    avg_daily_balance_usd?: number;
    ending_balance_current_usd?: number;
    nsf_count_per_month_max?: number;
    negative_balance_days_per_month_max?: number;
    existing_mca_positions_count?: number;
    daily_mca_debit_usd?: number;
    suspected_transfer_loops?: boolean;
    gambling_or_crypto_red_flag?: boolean;
    annual_net_operating_income_usd?: number;
    monthly_existing_debt_service_usd?: number;
  };
}

export interface MatchRow {
  id: string;
  name: string;
  category: string;
  pg_required: boolean;
  hard_pull: boolean;
  bureau_pulled: string[];
  reports_to_personal: boolean;
  est_approval_low_usd: number;
  est_approval_high_usd: number;
  pricing: string;
  sequence_tier: number;
  docs_required: string[];
  notes: string;
  hard_fails: string[];
  warnings: string[];
  confidence_pct: number;
  confidence_label: string;
  why_matched: string[];
}

export type DocType =
  | "bank_statement"
  | "credit_report"
  | "tax_return_financials"
  | "entity_ein_doc"
  | "payroll_merchant_report"
  | "other";

export interface AnalyzedDocSummary {
  filename: string;
  doc_type: DocType;
  char_count: number;
  scanned_pdf_warning: boolean;
  highlights: string[];
  detected_platforms: string[];
  metrics: Record<string, unknown>;
}

const PLATFORM_PATTERNS: Array<[string, RegExp]> = [
  ["quickbooks_online", /\b(quickbooks|intuit\s*qb|qbo\b)/i],
  ["gusto", /\bgusto\b/i],
  ["adp", /\b(adp\s*payroll|adp\s*tx|adp\s*run|adp\s*total)\b/i],
  ["stripe", /\bstripe\b/i],
  ["square", /\b(square\s*inc|sq\s*\*|square\s*capital|squareup)\b/i],
  ["shopify", /\bshopify\b/i],
  ["amazon", /\b(amazon\s*mktp|amzn\s*seller|amazon\s*services|amazon\s*payments)\b/i],
  ["doordash", /\bdoordash\b/i],
  ["uber", /\b(uber\s*b\.?v|uber\s*trip|uber\s*eats|rasier)\b/i],
  ["lyft", /\blyft\b/i],
];

const US_STATES = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC",
]);

function detectPlatformsFromText(rawText: string): string[] {
  const found: string[] = [];
  for (const [key, rx] of PLATFORM_PATTERNS) {
    if (rx.test(rawText)) found.push(key);
  }
  return found;
}

export function classifyDocument(filename: string, rawText: string): DocType {
  const name = filename.toLowerCase();
  const sample = rawText.slice(0, 6000).toLowerCase();

  const bankHits =
    (/\b(bank|statement|stmt|checking|chase|bofa|wells|navy\s*fed|mercury|relay|bluevine)\b/.test(name) ? 2 : 0) +
    (/\b(beginning balance|ending balance|average daily balance|total deposits|deposits and other credits|withdrawals and debits)\b/.test(sample) ? 3 : 0);

  const creditHits =
    (/\b(credit|fico|experian|equifax|transunion|tri[- ]?merge|myfico|smartcredit|identityiq)\b/.test(name) ? 3 : 0) +
    (/\b(experian|equifax|transunion|fico|revolving utilization|hard inquiries|tradelines|charge[- ]?off|collection account)\b/.test(sample) ? 3 : 0);

  const taxHits =
    (/\b(1040|1120|1065|schedule\s*c|tax|p&l|profit|loss|balance\s*sheet|financials|k-?1)\b/.test(name) ? 3 : 0) +
    (/\b(form 1040|form 1120|1120-?s|form 1065|schedule c|gross receipts or sales|ordinary business income|total income|net operating income|profit and loss)\b/.test(sample) ? 3 : 0);

  const entityHits =
    (/\b(ein|cp[- ]?575|147c|articles|formation|operating\s*agreement|llc|corp|secretary\s*of\s*state|sos)\b/.test(name) ? 3 : 0) +
    (/\b(cp\s*575|employer identification number|articles of organization|certificate of formation|registered agent|secretary of state)\b/.test(sample) ? 3 : 0);

  const payHits =
    (/\b(gusto|adp|stripe|square|shopify|uber|doordash|lyft|payroll|1099|payout|settlement)\b/.test(name) ? 3 : 0) +
    (/\b(pay period|net pay|gross pay|payout summary|gross volume|seller payout|1099-nec|1099-k|trip earnings)\b/.test(sample) ? 3 : 0);

  const scores: Array<[DocType, number]> = [
    ["bank_statement", bankHits],
    ["credit_report", creditHits],
    ["tax_return_financials", taxHits],
    ["entity_ein_doc", entityHits],
    ["payroll_merchant_report", payHits],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] >= 2 ? scores[0][0] : "other";
}

function parseTaxOrFinancialText(rawText: string) {
  const grossAnnual =
    extractAmount(rawText, "gross receipts or sales|total revenue|total gross sales|gross income|annual revenue") ||
    extractAmount(rawText, "total sales|gross sales");
  const netIncome =
    extractAmount(rawText, "ordinary business income|net profit|net operating income|net income|taxable income") ||
    extractAmount(rawText, "total net income");
  const hasEin = /\b\d{2}-\d{7}\b/.test(rawText);
  let entityHint: string | null = null;
  if (/\b1120-?s\b/i.test(rawText)) entityHint = "s_corp";
  else if (/\b1120\b/i.test(rawText)) entityHint = "c_corp";
  else if (/\b1065\b/i.test(rawText)) entityHint = "partnership";
  else if (/\bschedule\s*c\b/i.test(rawText)) entityHint = "sole_prop";

  const naicsMatch = /\bnaics(?:\s*code)?[^\d]{0,12}(\d{4,6})\b/i.exec(rawText);
  return {
    gross_annual_revenue_usd: grossAnnual,
    est_monthly_revenue_usd: grossAnnual ? Math.round((grossAnnual / 12) * 100) / 100 : null,
    annual_net_income_usd: netIncome,
    ein_detected: hasEin,
    entity_hint: entityHint,
    naics_code: naicsMatch ? naicsMatch[1] : null,
  };
}

function parseEntityDocText(rawText: string) {
  const hasEin = /\b\d{2}-\d{7}\b/.test(rawText);
  const einMatch = /\b(\d{2}-\d{7})\b/.exec(rawText);
  let entityHint: string | null = null;
  if (/\b(limited liability company|\bllc\b|l\.l\.c\.)/i.test(rawText)) entityHint = "llc";
  else if (/\b(s[- ]corp|subchapter s)/i.test(rawText)) entityHint = "s_corp";
  else if (/\b(corporation|\binc\.?\b|\bcorp\.?\b)/i.test(rawText)) entityHint = "c_corp";
  else if (/\bpartnership\b/i.test(rawText)) entityHint = "partnership";

  let stateHint: string | null = null;
  const stateRx = /\b(?:state of|filed in|organized in|formed in)\s+(?:the\s+)?([A-Z]{2})\b/;
  const sm = stateRx.exec(rawText);
  if (sm && US_STATES.has(sm[1])) stateHint = sm[1];
  if (!stateHint) {
    const cityState = /,\s*([A-Z]{2})\s+\d{5}\b/.exec(rawText);
    if (cityState && US_STATES.has(cityState[1])) stateHint = cityState[1];
  }

  let tibMonths: number | null = null;
  const yrMatch = /\b(20[0-2]\d)\b/g;
  const years: number[] = [];
  let ym: RegExpExecArray | null;
  while ((ym = yrMatch.exec(rawText)) !== null) {
    const y = parseInt(ym[1], 10);
    if (y >= 1995 && y <= 2026) years.push(y);
  }
  if (years.length) {
    const earliest = Math.min(...years);
    const est = Math.max(0, (2026 - earliest) * 12);
    if (est <= 360) tibMonths = est;
  }

  // Try extracting business name line if obvious
  let bizName: string | null = null;
  const nameRx = /^([A-Z][A-Za-z0-9&'.,\- ]{2,45}\b(?:LLC|L\.L\.C\.|INC\.?|CORP\.?|LTD\.?|LP|LLP))\s*$/m;
  const nm = nameRx.exec(rawText);
  if (nm) bizName = nm[1].trim();

  return {
    ein_detected: hasEin,
    ein_masked: einMatch ? `${einMatch[1].slice(0, 2)}-XXXXX${einMatch[1].slice(-2)}` : null,
    entity_hint: entityHint,
    state_hint: stateHint,
    est_tib_months: tibMonths,
    business_name_hint: bizName,
  };
}

export function analyzeAllDocuments(files: Array<{ filename: string; text: string }>) {
  const summaries: AnalyzedDocSummary[] = [];
  const bankParsedList: ParsedBankStatement[] = [];
  const platforms = new Set<string>();
  const autoFilledFields: string[] = [];

  const mergedCredit: Record<string, number | boolean | null> = {
    fico_8_ex: null,
    fico_8_eq: null,
    fico_8_tu: null,
    revolving_utilization_pct: null,
    collections_mentions: 0,
    chargeoff_mentions: 0,
    bankruptcy_mentioned: false,
    late_payment_mentions: 0,
    inquiries_detected: null,
  };

  let entityHint: string | null = null;
  let stateHint: string | null = null;
  let bizNameHint: string | null = null;
  let naicsHint: string | null = null;
  let einActive: boolean | null = null;
  let tibMonthsHint: number | null = null;
  let taxMonthlyRev: number | null = null;
  let annualNoi: number | null = null;
  let payrollGrossMonthly: number | null = null;

  let hasBank = false;
  let hasCredit = false;
  let hasTax = false;
  let hasEntity = false;
  let hasPayroll = false;

  for (const f of files) {
    const filename = f.filename || "document.txt";
    const text = String(f.text || "");
    const docType = classifyDocument(filename, text);
    const scannedWarn = text.trim().length < 40;
    const detectedPlatforms = detectPlatformsFromText(text);
    for (const p of detectedPlatforms) platforms.add(p);

    const highlights: string[] = [];
    let metrics: Record<string, unknown> = {};

    if (docType === "bank_statement") {
      hasBank = true;
      const b = parseBankStatementText(text, filename);
      bankParsedList.push(b);
      metrics = b as unknown as Record<string, unknown>;
      if (b.total_deposits_detected_usd) highlights.push(`Deposits $${Math.round(b.total_deposits_detected_usd).toLocaleString()}`);
      if (b.avg_daily_balance_detected_usd) highlights.push(`ADB $${Math.round(b.avg_daily_balance_detected_usd).toLocaleString()}`);
      if (b.nsf_overdraft_event_count > 0) highlights.push(`${b.nsf_overdraft_event_count} NSF hit(s)`);
      if (b.distinct_mca_counterparties.length > 0) highlights.push(`MCA: ${b.distinct_mca_counterparties.join(", ")}`);
      if (b.gambling_flag) highlights.push("Gambling flag");
      if (b.crypto_flag) highlights.push("Crypto flag");
      if (b.suspected_transfer_loops) highlights.push("Transfer loop risk");
      if (b.math_reconciliation?.checked) {
        highlights.push(
          b.math_reconciliation.balanced
            ? "Math check ✓ balanced"
            : `⚠️ Math mismatch ($${b.math_reconciliation.discrepancy_usd})`
        );
      }
    } else if (docType === "credit_report") {
      hasCredit = true;
      const c = parseCreditReportText(text, filename);
      metrics = c as unknown as Record<string, unknown>;
      if (c.fico_8_ex) { mergedCredit.fico_8_ex = c.fico_8_ex; highlights.push(`EX ${c.fico_8_ex}`); }
      if (c.fico_8_eq) { mergedCredit.fico_8_eq = c.fico_8_eq; highlights.push(`EQ ${c.fico_8_eq}`); }
      if (c.fico_8_tu) { mergedCredit.fico_8_tu = c.fico_8_tu; highlights.push(`TU ${c.fico_8_tu}`); }
      if (c.revolving_utilization_pct != null) {
        mergedCredit.revolving_utilization_pct = c.revolving_utilization_pct;
        highlights.push(`Util ${c.revolving_utilization_pct}%`);
      }
      mergedCredit.collections_mentions = Number(mergedCredit.collections_mentions || 0) + c.collections_mentions;
      mergedCredit.chargeoff_mentions = Number(mergedCredit.chargeoff_mentions || 0) + c.chargeoff_mentions;
      mergedCredit.late_payment_mentions = Number(mergedCredit.late_payment_mentions || 0) + c.late_payment_mentions;
      mergedCredit.bankruptcy_mentioned = Boolean(mergedCredit.bankruptcy_mentioned) || c.bankruptcy_mentioned;
      if (c.inquiries_detected != null) mergedCredit.inquiries_detected = c.inquiries_detected;
      if (c.collections_mentions > 0) highlights.push(`${c.collections_mentions} collection(s)`);
      if (c.bankruptcy_mentioned) highlights.push("BK mentioned");
    } else if (docType === "tax_return_financials") {
      hasTax = true;
      const t = parseTaxOrFinancialText(text);
      metrics = t;
      if (t.gross_annual_revenue_usd) {
        taxMonthlyRev = t.est_monthly_revenue_usd;
        highlights.push(`Annual Gross $${Math.round(t.gross_annual_revenue_usd).toLocaleString()}`);
      }
      if (t.annual_net_income_usd) {
        annualNoi = t.annual_net_income_usd;
        highlights.push(`NOI $${Math.round(t.annual_net_income_usd).toLocaleString()}`);
      }
      if (t.entity_hint && !entityHint) entityHint = t.entity_hint;
      if (t.naics_code && !naicsHint) { naicsHint = t.naics_code; highlights.push(`NAICS ${t.naics_code}`); }
      if (t.ein_detected) einActive = true;
    } else if (docType === "entity_ein_doc") {
      hasEntity = true;
      const e = parseEntityDocText(text);
      metrics = e;
      if (e.ein_detected) { einActive = true; highlights.push(`EIN ${e.ein_masked || "verified"}`); }
      if (e.entity_hint && !entityHint) { entityHint = e.entity_hint; highlights.push(e.entity_hint.toUpperCase()); }
      if (e.state_hint && !stateHint) { stateHint = e.state_hint; highlights.push(`State ${e.state_hint}`); }
      if (e.est_tib_months && !tibMonthsHint) { tibMonthsHint = e.est_tib_months; highlights.push(`~${e.est_tib_months} mo TIB`); }
      if (e.business_name_hint && !bizNameHint) bizNameHint = e.business_name_hint;
    } else if (docType === "payroll_merchant_report") {
      hasPayroll = true;
      const vol = extractAmount(text, "gross volume|total payout|net pay|gross pay|total earnings|total sales");
      metrics = { volume_detected_usd: vol, detected_platforms: detectedPlatforms };
      if (vol) {
        payrollGrossMonthly = vol;
        highlights.push(`Volume $${Math.round(vol).toLocaleString()}`);
      }
      if (detectedPlatforms.length) highlights.push(`Platforms: ${detectedPlatforms.join(", ")}`);
    } else {
      // Fallback scan for any useful financial clues even in unclassified docs
      const maybeRev = extractAmount(text, "total deposits|gross revenue|gross sales|total revenue");
      if (maybeRev) highlights.push(`Amount $${Math.round(maybeRev).toLocaleString()}`);
      if (detectedPlatforms.length) highlights.push(`Platforms: ${detectedPlatforms.join(", ")}`);
      const maybeEin = /\b\d{2}-\d{7}\b/.test(text);
      if (maybeEin) { einActive = true; highlights.push("EIN detected"); }
    }

    if (scannedWarn) {
      highlights.unshift("Scanned/low-text PDF — upload text PDF or verify manually");
    }

    summaries.push({
      filename,
      doc_type: docType,
      char_count: text.length,
      scanned_pdf_warning: scannedWarn,
      highlights,
      detected_platforms: detectedPlatforms,
      metrics,
    });
  }

  const bankAgg = bankParsedList.length ? aggregateBankStatements(bankParsedList) : null;

  const extractedProfile: ClientProfile = {
    personal_credit: {},
    business: {},
    bank_statements: {},
  };

  if (bizNameHint) { extractedProfile.client_name = bizNameHint; autoFilledFields.push("client_name"); }
  if (mergedCredit.fico_8_ex != null) { extractedProfile.personal_credit!.fico_8_ex = Number(mergedCredit.fico_8_ex); autoFilledFields.push("fico_ex"); }
  if (mergedCredit.fico_8_eq != null) { extractedProfile.personal_credit!.fico_8_eq = Number(mergedCredit.fico_8_eq); autoFilledFields.push("fico_eq"); }
  if (mergedCredit.fico_8_tu != null) { extractedProfile.personal_credit!.fico_8_tu = Number(mergedCredit.fico_8_tu); autoFilledFields.push("fico_tu"); }
  if (mergedCredit.revolving_utilization_pct != null) {
    extractedProfile.personal_credit!.revolving_utilization_pct = Number(mergedCredit.revolving_utilization_pct);
    autoFilledFields.push("util");
  }
  if (entityHint) { extractedProfile.business!.entity_type = entityHint; autoFilledFields.push("entity_type"); }
  if (stateHint) { extractedProfile.business!.operating_state = stateHint; autoFilledFields.push("state"); }
  if (tibMonthsHint != null) { extractedProfile.business!.time_in_business_months = tibMonthsHint; autoFilledFields.push("tib"); }
  if (naicsHint) { extractedProfile.business!.naics_code = naicsHint; autoFilledFields.push("naics"); }
  if (einActive != null) { extractedProfile.business!.ein_active = einActive; }
  if (platforms.size > 0) {
    extractedProfile.business!.active_platforms = Array.from(platforms).sort();
    autoFilledFields.push("platforms");
  }

  if (bankAgg?.total_deposits_avg_usd != null) {
    extractedProfile.bank_statements!.avg_monthly_true_net_revenue_usd = Math.round(bankAgg.total_deposits_avg_usd);
    autoFilledFields.push("rev_mo");
  } else if (taxMonthlyRev != null) {
    extractedProfile.bank_statements!.avg_monthly_true_net_revenue_usd = Math.round(taxMonthlyRev);
    autoFilledFields.push("rev_mo");
  } else if (payrollGrossMonthly != null) {
    extractedProfile.bank_statements!.avg_monthly_true_net_revenue_usd = Math.round(payrollGrossMonthly);
    autoFilledFields.push("rev_mo");
  }
  if (bankAgg?.avg_daily_balance_usd != null) {
    extractedProfile.bank_statements!.avg_daily_balance_usd = Math.round(bankAgg.avg_daily_balance_usd);
    autoFilledFields.push("adb");
  }
  if (bankAgg) {
    extractedProfile.bank_statements!.nsf_count_per_month_max = bankAgg.nsf_max;
    autoFilledFields.push("nsf");
    if (bankAgg.distinct_mcas.length) {
      extractedProfile.bank_statements!.existing_mca_positions_count = bankAgg.distinct_mcas.length;
      autoFilledFields.push("mca_pos");
    }
    extractedProfile.bank_statements!.suspected_transfer_loops = bankAgg.suspected_transfer_loops;
    extractedProfile.bank_statements!.gambling_or_crypto_red_flag = bankAgg.gambling_flag || bankAgg.crypto_flag;
  }
  if (annualNoi != null) {
    extractedProfile.bank_statements!.annual_net_operating_income_usd = Math.round(annualNoi);
    autoFilledFields.push("noi_yr");
  }

  const missingDocs: string[] = [];
  if (!hasBank) missingDocs.push("3–6 mo Business Bank Statements (required for LOCs, corporate cards & cash-flow checks)");
  if (!hasCredit) missingDocs.push("3-Bureau Credit Report (EX/EQ/TU FICO 8 + utilization unlocks prime card/CU matching)");
  if (!hasTax) missingDocs.push("Most recent Tax Return or P&L (unlocks SBA 7(a)/504 & higher-limit term loans)");
  if (!hasEntity) missingDocs.push("EIN CP-575 / Articles of Organization (confirms entity, state & TIB)");

  const docReadinessPct = Math.min(
    100,
    (hasBank ? 35 : 0) + (hasCredit ? 35 : 0) + (hasTax ? 15 : 0) + (hasEntity ? 10 : 0) + (hasPayroll ? 5 : 0)
  );

  return {
    total_files: files.length,
    doc_readiness_pct: docReadinessPct,
    docs_checklist: {
      bank_statement: hasBank,
      credit_report: hasCredit,
      tax_return_financials: hasTax,
      entity_ein_doc: hasEntity,
      payroll_merchant_report: hasPayroll,
    },
    missing_docs: missingDocs,
    bank_summary: bankAgg,
    credit_summary: hasCredit ? mergedCredit : null,
    detected_platforms: Array.from(platforms).sort(),
    auto_filled_fields: Array.from(new Set(autoFilledFields)),
    extracted_profile: extractedProfile,
    per_document: summaries,
  };
}

export function matchClient(profile: ClientProfile) {
  const pc = profile.personal_credit || {};
  const biz = profile.business || {};
  const bs = profile.bank_statements || {};

  const scores = [pc.fico_8_ex, pc.fico_8_eq, pc.fico_8_tu]
    .filter((s): s is number => s !== null && s !== undefined && Number.isFinite(Number(s)))
    .map((s) => Math.trunc(Number(s)));
  const bestFico = scores.length ? Math.max(...scores) : 0;
  const sortedScores = [...scores].sort((a, b) => a - b);
  const midFico = sortedScores.length ? sortedScores[Math.floor(sortedScores.length / 2)] : 0;
  const minFico = scores.length ? Math.min(...scores) : 0;

  const util = Number(pc.revolving_utilization_pct || 0);
  const revLimit = Number(pc.total_revolving_limit_usd || 0);
  const new24m = Math.trunc(Number(pc.new_personal_cards_24m || 0));
  const new12m = Math.trunc(Number(pc.new_personal_cards_12m || 0));
  const dti = Number(pc.personal_dti_pct || 0);

  const entity = String(biz.entity_type || "llc").toLowerCase();
  const state = String(biz.operating_state || "").toUpperCase();
  const tib = Math.trunc(Number(biz.time_in_business_months || 0));
  const einActive = biz.ein_active !== undefined ? Boolean(biz.ein_active) : true;
  const usCitizen = biz.us_citizen_or_green_card !== undefined ? Boolean(biz.us_citizen_or_green_card) : true;
  const caivrs = Boolean(biz.has_federal_debt_default_caivrs);
  const platforms = new Set((biz.active_platforms || []).map((p) => String(p).toLowerCase().trim()));
  const cuMembers = new Set((biz.credit_union_memberships || []).map((m) => String(m).toLowerCase().trim()));
  const vehYear = Math.trunc(Number(biz.owns_vehicle_year || 0));
  const vehEquity = Number(biz.vehicle_equity_usd || 0);

  const revMo = Number(bs.avg_monthly_true_net_revenue_usd || 0);
  const adb = Number(bs.avg_daily_balance_usd || 0);
  const endBal = Number(bs.ending_balance_current_usd ?? adb);
  const cashBal = Math.max(adb, endBal);
  const nsfMax = Math.trunc(Number(bs.nsf_count_per_month_max || 0));
  const negDays = Math.trunc(Number(bs.negative_balance_days_per_month_max || 0));
  const mcaPos = Math.trunc(Number(bs.existing_mca_positions_count || 0));
  const dailyMca = Number(bs.daily_mca_debit_usd || 0);
  const transferLoops = Boolean(bs.suspected_transfer_loops);
  const gamblingFlag = Boolean(bs.gambling_or_crypto_red_flag);

  const avgDailyRev = revMo > 0 ? revMo / 21.0 : 0;
  const mcaHoldbackPct = avgDailyRev > 0 ? Math.round((dailyMca / avgDailyRev) * 1000) / 10 : 0;

  const noiYr = Number(bs.annual_net_operating_income_usd || 0);
  const monthlyDebt = Number(bs.monthly_existing_debt_service_usd || 0);
  let dscr = Number(biz.dscr_ratio || 0);
  if (dscr <= 0 && noiYr > 0 && monthlyDebt > 0) {
    dscr = Math.round((noiYr / 12.0 / monthlyDebt) * 100) / 100;
  }

  const naicsInfo = checkNaics(String(biz.naics_code || ""));
  const stateLaw = RULES.commercial_financing_disclosure_laws[state];

  // Composite fundability score (0-100)
  let fundability = 0;
  fundability += Math.min(30, Math.floor(Math.max(0, midFico - 480) / 10));
  fundability += util <= 10 ? 15 : util <= 30 ? 10 : util <= 50 ? 3 : 0;
  fundability += tib >= 24 ? 15 : tib >= 12 ? 10 : tib >= 6 ? 6 : 2;
  fundability += revMo >= 25000 ? 20 : revMo >= 10000 ? 14 : revMo >= 3000 ? 8 : 0;
  fundability += nsfMax === 0 && negDays === 0 ? 10 : nsfMax <= 2 ? 4 : 0;
  fundability += einActive && entity !== "sole_prop" ? 10 : 5;
  if (transferLoops) fundability = Math.max(0, fundability - 15);
  if (gamblingFlag) fundability = Math.max(0, fundability - 10);
  if (mcaHoldbackPct > 25) fundability = Math.max(0, fundability - 15);

  const preQualified: MatchRow[] = [];
  const conditional: MatchRow[] = [];
  const disqualified: MatchRow[] = [];
  const quarantined: Array<{ id: string; name: string; status: string; reason: string }> = [];
  const remediation: string[] = [];

  if (util > 29) {
    remediation.push(
      `Pay revolving utilization down from ${util.toFixed(0)}% to <9% (AZEO strategy) before applying for prime cards/LOCs.`
    );
  }
  if (nsfMax > 0 || negDays > 0) {
    remediation.push(
      `Eliminate NSFs (${nsfMax}/mo) and negative balance days (${negDays}/mo) for 60–90 consecutive days to unlock prime bank LOCs & Bluevine/OnDeck.`
    );
  }
  if (new24m >= 5) {
    remediation.push(
      `Client is at ${new24m}/24 (over Chase 5/24) — skip Chase Ink for now and route to Amex/US Bank/Truist/No-PG fintechs.`
    );
  }
  if (transferLoops) {
    remediation.push(
      "Bank statements show suspected internal transfer loops — underwriters strip transfers from true revenue and may auto-decline."
    );
  }
  if (mcaHoldbackPct > 20) {
    remediation.push(
      `Existing MCA daily holdback consumes ${mcaHoldbackPct}% of daily deposits — avoid additional MCA stacking and evaluate consolidation/refi.`
    );
  }
  if (!platforms.has("gusto") && !platforms.has("adp")) {
    remediation.push(
      "Set up verifiable payroll (Gusto/ADP) so banks verify income via Equifax The Work Number (TWN) + unlocks Payro & Gusto Payroll Bridge."
    );
  }
  if (!platforms.has("quickbooks_online")) {
    remediation.push(
      "Connect business checking to QuickBooks Online to unlock soft-pull QuickBooks LOC (WebBank, up to $100K)."
    );
  }
  if (entity === "sole_prop") {
    remediation.push(
      "Forming an LLC/S-Corp with active EIN unlocks No-PG corporate cards (Ramp, Brex, Mercury IO, FairFigure) and Tier-1 Net-30 vendors."
    );
  }

  for (const lnd of LENDERS) {
    if (lnd.status !== "active") {
      quarantined.push({
        id: lnd.id,
        name: lnd.name,
        status: lnd.status,
        reason: lnd.notes || "Quarantined defunct lender",
      });
      continue;
    }

    const hardFails: string[] = [];
    const softWarns: string[] = [];

    const bureaus = (lnd.bureau_pulled || []).map((b) => b.toUpperCase());
    let checkFico = bestFico;
    if (bureaus.length === 1 && bureaus[0] === "EX" && pc.fico_8_ex != null) {
      checkFico = Math.trunc(Number(pc.fico_8_ex));
    } else if (bureaus.length === 1 && bureaus[0] === "EQ" && pc.fico_8_eq != null) {
      checkFico = Math.trunc(Number(pc.fico_8_eq));
    } else if (bureaus.length === 1 && bureaus[0] === "TU" && pc.fico_8_tu != null) {
      checkFico = Math.trunc(Number(pc.fico_8_tu));
    } else if (midFico > 0) {
      checkFico = midFico;
    }

    const reqFico = Math.trunc(Number(lnd.min_fico || 0));
    if (reqFico > 0 && checkFico < reqFico) {
      const gap = reqFico - checkFico;
      if (gap <= 25) softWarns.push(`FICO ${checkFico} is ${gap} pts below guideline (${reqFico}+)`);
      else hardFails.push(`FICO ${checkFico} < min ${reqFico}`);
    }

    const eligEnts = (lnd.eligible_entities || []).map((e) => e.toLowerCase());
    if (eligEnts.length && !eligEnts.includes(entity)) {
      hardFails.push(`Entity '${entity}' not eligible (requires ${eligEnts.join(", ")})`);
    }

    const reqRev = Number(lnd.min_monthly_revenue_usd || 0);
    if (reqRev > 0 && revMo < reqRev) {
      if (revMo >= reqRev * 0.75) {
        softWarns.push(`Monthly revenue $${revMo.toLocaleString()} slightly below $${reqRev.toLocaleString()}/mo`);
      } else {
        hardFails.push(`True net rev $${revMo.toLocaleString()}/mo < min $${reqRev.toLocaleString()}/mo`);
      }
    }

    const reqCash = Number(lnd.min_cash_balance_usd || 0);
    if (reqCash > 0 && cashBal < reqCash) {
      hardFails.push(`Cash balance $${cashBal.toLocaleString()} < min $${reqCash.toLocaleString()}`);
    }

    const reqTib = Math.trunc(Number(lnd.min_tib_months || 0));
    if (reqTib > 0 && tib < reqTib) {
      if (tib >= reqTib - 3 && reqTib >= 6) {
        softWarns.push(`TIB ${tib}m is close to min ${reqTib}m`);
      } else {
        hardFails.push(`TIB ${tib}m < min ${reqTib}m`);
      }
    }

    if (lnd.max_nsf_per_month != null && nsfMax > lnd.max_nsf_per_month) {
      hardFails.push(`NSFs ${nsfMax}/mo > max ${lnd.max_nsf_per_month}/mo`);
    }
    if (lnd.max_negative_days_per_month != null && negDays > lnd.max_negative_days_per_month) {
      hardFails.push(`Negative days ${negDays}/mo > max ${lnd.max_negative_days_per_month}/mo`);
    }
    if (lnd.max_mca_positions != null && mcaPos > lnd.max_mca_positions) {
      hardFails.push(`Open MCA positions ${mcaPos} > max ${lnd.max_mca_positions}`);
    }
    if (lnd.max_new_cards_24m != null && new24m > lnd.max_new_cards_24m) {
      hardFails.push(`Chase 5/24 blocked (${new24m} new personal cards in 24m)`);
    }
    if (lnd.max_new_cards_12m != null && new12m >= lnd.max_new_cards_12m) {
      softWarns.push(`Velocity watch: ${new12m} new cards in 12m (BofA 3/12 rule; 7/12 w/ deposits)`);
    }
    if (lnd.max_dti_pct != null && dti > lnd.max_dti_pct) {
      hardFails.push(`Personal DTI ${dti}% > max ${lnd.max_dti_pct}%`);
    }
    if (lnd.min_dscr != null && dscr > 0 && dscr < lnd.min_dscr) {
      hardFails.push(`DSCR ${dscr}x < min ${lnd.min_dscr}x`);
    }
    if (lnd.checks_sba_120_110 && !naicsInfo.sba_eligible) {
      hardFails.push(naicsInfo.flag);
    }
    if (lnd.requires_us_citizen && !usCitizen) {
      hardFails.push("Requires U.S. citizen / green card owner status");
    }
    if (lnd.blocks_caivrs && caivrs) {
      hardFails.push("Blocked by CAIVRS / federal debt default");
    }
    if (lnd.requires_platform && !platforms.has(lnd.requires_platform.toLowerCase())) {
      hardFails.push(`Requires active platform: ${lnd.requires_platform}`);
    }
    if (lnd.requires_any_platform && !lnd.requires_any_platform.some((p) => platforms.has(p.toLowerCase()))) {
      hardFails.push(`Requires one of: ${lnd.requires_any_platform.join(", ")}`);
    }
    if (lnd.requires_membership && !cuMembers.has(lnd.requires_membership.toLowerCase())) {
      softWarns.push(`Requires membership: ${lnd.requires_membership}`);
    }
    if (lnd.min_vehicle_year && vehYear < lnd.min_vehicle_year) {
      hardFails.push(`Requires vehicle model year >= ${lnd.min_vehicle_year}`);
    }
    if (lnd.min_vehicle_equity_usd && vehEquity < lnd.min_vehicle_equity_usd) {
      hardFails.push(`Requires vehicle equity >= $${lnd.min_vehicle_equity_usd.toLocaleString()}`);
    }
    if (lnd.category === "mca_gig_advance" && mcaHoldbackPct > 30) {
      hardFails.push(`MCA daily holdback ${mcaHoldbackPct}% exceeds safe 30% stacking cap`);
    }
    if (transferLoops && ["business_loc", "mca_gig_advance", "sba_government"].includes(lnd.category)) {
      softWarns.push("Manual review risk: suspected internal transfer loops in bank statements");
    }
    if (lnd.category === "sba_government" && lnd.min_dscr != null && dscr === 0) {
      softWarns.push("DSCR not provided — verify NOI / Debt Service >= 1.15x via tax returns");
    }

    const [lowEst, highEst] = estimateApprovalAmount(lnd, revMo, cashBal, revLimit);

    // Compute transparent confidence score (0-99) and exact "why this matches" reasons
    const whyMatched: string[] = [];
    let conf = 52;
    if (!hardFails.length && !softWarns.length) conf += 22;
    else if (!hardFails.length) conf += 6;
    else conf = 12;

    if (reqFico > 0 && checkFico >= reqFico) {
      const cushion = checkFico - reqFico;
      conf += Math.min(10, Math.floor(cushion / 12));
      whyMatched.push(`FICO ${checkFico} (+${cushion} over ${reqFico} min)`);
    } else if (reqFico === 0) {
      conf += 5;
      whyMatched.push("No minimum personal FICO required");
    }
    if (reqRev > 0 && revMo >= reqRev) {
      const ratio = revMo / reqRev;
      conf += ratio >= 2 ? 7 : 4;
      whyMatched.push(`Rev $${revMo.toLocaleString()}/mo (${ratio.toFixed(1)}x min)`);
    }
    if (reqCash > 0 && cashBal >= reqCash) {
      conf += cashBal >= reqCash * 1.5 ? 6 : 3;
      whyMatched.push(`Cash $${cashBal.toLocaleString()} clears $${reqCash.toLocaleString()} min`);
    }
    if (!lnd.pg_required) { conf += 4; whyMatched.push("No Personal Guarantee (EIN/cash-flow)"); }
    if (!lnd.hard_pull) { conf += 4; whyMatched.push("Soft pull / zero inquiry impact"); }
    if (nsfMax === 0 && negDays === 0) { conf += 4; whyMatched.push("Clean bank history (0 NSFs / 0 neg days)"); }
    if (lnd.requires_platform && platforms.has(lnd.requires_platform.toLowerCase())) {
      conf += 4; whyMatched.push(`Verified ${lnd.requires_platform} data feed`);
    }
    if (lnd.requires_any_platform && lnd.requires_any_platform.some((p) => platforms.has(p.toLowerCase()))) {
      conf += 3; whyMatched.push("Active platform sales/payroll feed");
    }
    if (lnd.requires_membership && cuMembers.has(lnd.requires_membership.toLowerCase())) {
      conf += 4; whyMatched.push(`Active ${lnd.requires_membership.toUpperCase()} member`);
    }
    if (lnd.category === "mca_gig_advance") {
      conf = Math.min(conf, 74); // Honest cap: high-cost last resort, never outranks prime capital
      whyMatched.push("High-cost factor-rate option (use last)");
    }
    if (transferLoops) conf = Math.max(10, conf - 12);
    if (gamblingFlag) conf = Math.max(10, conf - 8);
    if (mcaHoldbackPct > 20) conf = Math.max(10, conf - 10);
    if (hardFails.length) conf = Math.min(conf, 25);
    else if (softWarns.length) conf = Math.min(conf, 76);
    conf = Math.max(5, Math.min(97, conf));

    const confLabel = hardFails.length
      ? "DISQUALIFIED"
      : conf >= 88
        ? "STRONGEST FIT"
        : conf >= 76
          ? "HIGH CONFIDENCE"
          : conf >= 62
            ? "SOLID FIT"
            : "CONDITIONAL";

    const row: MatchRow = {
      id: lnd.id,
      name: lnd.name,
      category: lnd.category,
      pg_required: lnd.pg_required ?? true,
      hard_pull: lnd.hard_pull ?? false,
      bureau_pulled: lnd.bureau_pulled || [],
      reports_to_personal: lnd.reports_to_personal ?? false,
      est_approval_low_usd: lowEst,
      est_approval_high_usd: highEst,
      pricing: lnd.pricing || "",
      sequence_tier: lnd.sequence_tier ?? 3,
      docs_required: lnd.docs_required || [],
      notes: lnd.notes || "",
      hard_fails: hardFails,
      warnings: softWarns,
      confidence_pct: conf,
      confidence_label: confLabel,
      why_matched: whyMatched.slice(0, 4),
    };

    if (hardFails.length) disqualified.push(row);
    else if (softWarns.length) conditional.push(row);
    else preQualified.push(row);
  }

  const tierOrder: Record<number, number> = { 1: 0, 2: 1, 3: 2, 5: 3, 4: 4 };
  const sequence = [...preQualified].sort((a, b) => {
    const tA = tierOrder[a.sequence_tier] ?? 9;
    const tB = tierOrder[b.sequence_tier] ?? 9;
    if (tA !== tB) return tA - tB;
    const hA = a.hard_pull ? 1 : 0;
    const hB = b.hard_pull ? 1 : 0;
    if (hA !== hB) return hA - hB;
    return b.est_approval_high_usd - a.est_approval_high_usd;
  });

  const nonMca = preQualified.filter((r) => r.category !== "mca_gig_advance");
  const totalEstLow = nonMca.reduce((acc, r) => acc + r.est_approval_low_usd, 0);
  const totalEstHigh = nonMca.reduce((acc, r) => acc + r.est_approval_high_usd, 0);

  // Top 10 Highest-Confidence Money Matches (prefer non-MCA & high confidence first, fill with conditional if <10)
  const rankTop = (r: MatchRow) => {
    const nonMcaBoost = r.category === "mca_gig_advance" ? -15 : 0;
    const tierBoost = r.sequence_tier === 1 ? 6 : r.sequence_tier === 2 ? 4 : r.sequence_tier === 3 ? 2 : 0;
    return r.confidence_pct + nonMcaBoost + tierBoost;
  };
  const top10Pool = [...preQualified, ...(preQualified.length < 10 ? conditional : [])];
  const top10Money = top10Pool
    .sort((a, b) => rankTop(b) - rankTop(a) || b.est_approval_high_usd - a.est_approval_high_usd)
    .slice(0, 10);
  const top10Low = top10Money.reduce((acc, r) => acc + r.est_approval_low_usd, 0);
  const top10High = top10Money.reduce((acc, r) => acc + r.est_approval_high_usd, 0);

  return {
    client_name: profile.client_name || "Unnamed Client",
    disclaimer:
      "Underwriting confidence estimates based on publicly verified 2026 criteria — NOT guaranteed approvals, loan commitments, or financial/legal advice.",
    computed_metrics: {
      fundability_score_0_100: fundability,
      fico_best: bestFico,
      fico_mid: midFico,
      fico_min: minFico,
      utilization_pct: util,
      chase_5_24_count: new24m,
      true_monthly_revenue_usd: revMo,
      cash_balance_usd: cashBal,
      time_in_business_months: tib,
      nsf_max_per_month: nsfMax,
      negative_days_max_per_month: negDays,
      mca_open_positions: mcaPos,
      mca_daily_holdback_pct: mcaHoldbackPct,
      dscr,
      naics_check: naicsInfo,
      state_disclosure_law: {
        state,
        ...(stateLaw || { apr_required_on_mca: false, notes: "No state commercial disclosure law on file." }),
      },
    },
    summary_totals: {
      pre_qualified_count: preQualified.length,
      conditional_count: conditional.length,
      disqualified_count: disqualified.length,
      quarantined_defunct_skipped: quarantined.length,
      est_non_mca_capacity_low_usd: totalEstLow,
      est_non_mca_capacity_high_usd: totalEstHigh,
      top_10_est_low_usd: top10Low,
      top_10_est_high_usd: top10High,
    },
    top_10_money: top10Money,
    recommended_sequence: sequence,
    conditional_matches: conditional,
    disqualified,
    quarantined_defunct_lenders: quarantined,
    remediation_plan: remediation,
  };
}
