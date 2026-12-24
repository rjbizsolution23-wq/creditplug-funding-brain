import { RULES } from "./underwriting";

export type DisclosureProduct = "mca_sales_based" | "term_loan" | "line_of_credit" | "factoring";
export type PayFrequency = "daily_business" | "weekly" | "monthly";

export interface DisclosureInput {
  client_name?: string;
  deal_id?: string;
  state_code: string;
  product_type: DisclosureProduct;
  funding_amount_usd: number;
  origination_and_broker_fees_usd?: number;
  factor_rate?: number;
  total_repayment_override_usd?: number;
  estimated_term_months: number;
  payment_frequency?: PayFrequency;
  prepayment_penalty?: boolean;
}

/**
 * Solve annualized effective APR (Reg Z actuarial approximation via bisection on IRR)
 * where netAmountFinanced = sum_{k=1..n} payment / (1 + r)^k
 */
function solveEstimatedAprPct(
  netAmountFinanced: number,
  paymentAmount: number,
  numPayments: number,
  periodsPerYear: number
): number {
  if (netAmountFinanced <= 0 || paymentAmount <= 0 || numPayments <= 0) return 0;
  const totalPaid = paymentAmount * numPayments;
  if (totalPaid <= netAmountFinanced) return 0;

  let lo = 0;
  let hi = 2.0; // 200% per period upper bound
  const pv = (rate: number) => {
    if (rate === 0) return paymentAmount * numPayments;
    return paymentAmount * ((1 - Math.pow(1 + rate, -numPayments)) / rate);
  };
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > netAmountFinanced) lo = mid;
    else hi = mid;
  }
  const perPeriod = (lo + hi) / 2;
  // Nominal annualized APR (Regulation Z convention: period rate * periods per year)
  return Math.round(perPeriod * periodsPerYear * 10000) / 100;
}

const STATE_THRESHOLDS: Record<string, { maxUsd: number; statute: string; sb362Note?: string }> = {
  CA: {
    maxUsd: 500000,
    statute: "CA SB 1235 / DFPI (10 CCR § 900 et seq.)",
    sb362Note: "CA SB 362: Avoid using 'rate' or 'interest' ambiguously — disclose Estimated APR clearly alongside total cost.",
  },
  NY: { maxUsd: 2500000, statute: "NY CFDL / NYDFS (23 NYCRR Part 600)" },
  FL: { maxUsd: 500000, statute: "FL Commercial Financing Disclosure Law (SB 1304)" },
  GA: { maxUsd: 500000, statute: "GA SB 90 Commercial Financing Disclosures" },
  VA: { maxUsd: 500000, statute: "VA HB 1027 Sales-Based Financing Disclosures" },
  UT: { maxUsd: 500000, statute: "UT Commercial Financing Registration & Disclosure Act" },
  CT: { maxUsd: 250000, statute: "CT SB 1032 Commercial Financing Disclosures" },
  KS: { maxUsd: 500000, statute: "KS Commercial Financing Disclosure Act" },
  MO: { maxUsd: 500000, statute: "MO Commercial Financing Disclosure Act" },
  TX: { maxUsd: 500000, statute: "TX OCCC Sales-Based Financing Disclosure & Registration" },
  LA: { maxUsd: 500000, statute: "LA Commercial Financing Disclosure Law" },
};

export function calculateCommercialDisclosure(input: DisclosureInput) {
  const state = String(input.state_code || "").toUpperCase().trim();
  const law = RULES.commercial_financing_disclosure_laws[state] || null;
  const thresh = STATE_THRESHOLDS[state] || null;

  const grossAmount = Math.max(0, Number(input.funding_amount_usd || 0));
  const fees = Math.max(0, Number(input.origination_and_broker_fees_usd || 0));
  const netDisbursed = Math.max(0, grossAmount - fees);
  const termMonths = Math.max(1, Number(input.estimated_term_months || 6));
  const freq: PayFrequency = input.payment_frequency || (input.product_type === "mca_sales_based" ? "daily_business" : "monthly");

  const periodsPerYear = freq === "daily_business" ? 252 : freq === "weekly" ? 52 : 12;
  const numPayments = Math.max(1, Math.round((termMonths / 12) * periodsPerYear));

  let totalRepayment = Number(input.total_repayment_override_usd || 0);
  if (totalRepayment <= 0) {
    const factor = Number(input.factor_rate || (input.product_type === "mca_sales_based" ? 1.28 : 1.12));
    totalRepayment = Math.round(grossAmount * factor * 100) / 100;
  }

  const financeCharge = Math.round((totalRepayment - netDisbursed) * 100) / 100;
  const estPayment = Math.round((totalRepayment / numPayments) * 100) / 100;
  const estApr = solveEstimatedAprPct(netDisbursed, estPayment, numPayments, periodsPerYear);
  const coveredByThreshold = thresh ? grossAmount <= thresh.maxUsd : false;

  const warnings: string[] = [];
  if (law?.apr_required_on_mca && coveredByThreshold) {
    warnings.push(`MANDATORY ESTIMATED APR DISCLOSURE required in ${state} BEFORE contract execution.`);
  }
  if (thresh?.sb362Note) warnings.push(thresh.sb362Note);
  if (input.product_type === "mca_sales_based" && estApr >= 40) {
    warnings.push(`High effective cost warning (${estApr}% Est. APR) — verify client cash-flow cushion and explore non-MCA alternatives first.`);
  }
  if (input.prepayment_penalty) {
    warnings.push("Prepayment penalty / non-discounting clause must be disclosed verbatim in the state box.");
  }

  return {
    state_code: state || "N/A",
    law_applies: Boolean(law && coveredByThreshold),
    statute: thresh?.statute || "No state commercial disclosure statute on file (best-practice estimate shown).",
    regulator: law?.regulator || "N/A",
    apr_mandated_on_mca: Boolean(law?.apr_required_on_mca),
    threshold_max_usd: thresh?.maxUsd ?? null,
    product_type: input.product_type,
    payment_frequency: freq,
    estimated_term_months: termMonths,
    num_estimated_payments: numPayments,
    gross_funding_amount_usd: grossAmount,
    itemized_fees_usd: fees,
    net_amount_provided_to_recipient_usd: netDisbursed,
    total_repayment_amount_usd: totalRepayment,
    total_finance_charge_usd: financeCharge,
    estimated_payment_amount_usd: estPayment,
    estimated_apr_pct: estApr,
    total_cost_percentage: netDisbursed > 0 ? Math.round((financeCharge / netDisbursed) * 10000) / 100 : 0,
    prepayment_note: input.prepayment_penalty
      ? "Paying off early may NOT reduce total repayment obligations (verify contract discount terms)."
      : "No prepayment penalty reported — confirm in final funding agreement.",
    warnings,
    generated_at: new Date().toISOString(),
    disclaimer:
      "Estimated disclosure preview generated for underwriting transparency — verify final legal boxes with counsel & funder's licensed Reg Z calculator prior to execution.",
  };
}
