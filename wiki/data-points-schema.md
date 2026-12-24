# Complete Underwriting Data Points & Client Intake Schema

Feed ANY client's **Personal Credit Report(s)**, **Business Credit Reports**, **3–12 Months of Business Bank Statements**, and **Entity/Tax Basics** into this exact schema so `underwriting_engine.py` evaluates **every single lender, loan, credit card, LOC, MCA, SBA, and CDFI program** deterministically.

---

## 1. All Data Points Required (5-Layer Underwriting Checklist)

### Layer A — Personal Credit Report (Experian, Equifax, TransUnion)
- `fico_8_ex`, `fico_8_eq`, `fico_8_tu` (300–850; note FICO Bankcard 8/9 & Auto 8/9 variants when available)
- `revolving_utilization_pct` (aggregate & highest single card; sweet spots: `<10%` prime, `<30%` standard, `>50%` risk trigger)
- `total_revolving_limit` & `highest_card_limit` (drives matched high-limit approvals!)
- `inquiries_6m_ex/eq/tu`, `inquiries_12m_ex/eq/tu`, `inquiries_24m_ex/eq/tu`
- `new_personal_cards_24m` (**Chase `5/24` counter!**)
- `new_personal_cards_12m` (**BofA `3/12` & `7/12` counter!**)
- `new_cards_by_issuer` (tracks Amex `2/90` & `5-card` cap, BofA `2/3/4`, Citi `8/65`, NFCU `91/3`)
- `oldest_account_age_months` & `avg_age_of_accounts_months`
- `late_payments_30d_24m`, `late_payments_60d_24m`, `late_payments_90d_24m`
- `open_collections_count` & `collections_total_usd` (distinguish medical vs non-medical)
- `open_chargeoffs_count` & `chargeoffs_total_usd`
- `bankruptcy_ch7_years_ago`, `bankruptcy_ch13_years_ago`, `tax_liens`, `judgments`, `repossessions`
- `frozen_bureaus` (list of frozen EX/EQ/TU for bureau-routing strategy)
- `personal_dti_pct` & `stated_annual_income_usd` & `verifiable_w2_payroll_income_usd` (TWN)

### Layer B — Business Entity & Fundability
- `entity_type`: `llc | s_corp | c_corp | partnership | sole_prop | nonprofit`
- `state_of_formation` & `operating_state` (**triggers 11-state Commercial Financing Disclosure Laws + CA/NY APR rules!**)
- `time_in_business_months` (key gates: `3m`, `4m`, `6m`, `12m`, `24m`, `36m`)
- `ein_active` (`bool`), `business_address_type` (`commercial | home | virtual_cmra`)
- `naics_code` (checks **restricted/high-risk** & **SBA 13 CFR § 120.110** ineligible list!)
- `us_citizen_or_green_card` (`bool` — SBA requirement)
- `has_federal_debt_default_caivrs` (`bool` — SBA hard stop)
- `ownership_pct` (PG triggered at `>=20%` for SBA/banks)
- `existing_ucc_filings_count` (stacking detector!)
- `active_platforms`: list from `["quickbooks_online", "gusto", "stripe", "shopify", "amazon", "doordash", "uber", "lyft", "etsy", "ebay", "adp", "square"]`
- `credit_union_memberships`: list (e.g., `["nfcu", "dcu", "nihfcu", "secu_md", "andrews_fcu"]`)
- `owns_vehicle_year` & `vehicle_equity_usd` (Yendo secured card gate: `>=2011`, `>$5K` equity)
- `has_real_estate_collateral` & `property_equity_usd` & `dscr_ratio`

### Layer C — Business Credit Bureaus & Secondary Banking Reports
- `dnb_duns_active`, `dnb_paydex` (1–100; target `>=80`), `dnb_tradelines_count`
- `experian_intelliscore` (1–100; target `>=76`), `experian_biz_tradelines_count`
- `equifax_biz_payment_index` (1–100; target `>=90`), `equifax_biz_risk_score` (101–992), `equifax_biz_failure_score` (1,000–1,880)
- `chexsystems_derogatory_count`, `ews_flagged` (`bool`), `lexisnexis_risk_flag` (`bool`)

### Layer D — Business Bank Statement Forensics (3–12 Months)
- `avg_monthly_gross_deposits_usd`
- `avg_monthly_true_net_revenue_usd` (**excludes transfers, loan/MCA proceeds, owner draws/contributions, refunds**)
- `ending_balance_current_usd` & `avg_daily_balance_usd` (ADB)
- `months_analyzed` (`3`–`12`)
- `deposit_count_per_month_avg`
- `nsf_count_per_month_max` & `nsf_count_90d_total`
- `negative_balance_days_per_month_max` & `negative_balance_days_90d_total`
- `existing_mca_positions_count` & `daily_mca_debit_usd` (**computes `mca_holdback_pct`**!)
- `suspected_transfer_loops` (`bool`), `gambling_or_crypto_red_flag` (`bool`), `processor_concentration_pct`
- `annual_tax_return_net_income_usd` & `monthly_existing_debt_service_usd` (computes **DSCR**!)

---

## 2. Example Client JSON Profile (Copy & Feed to `brain_cli.py match`)

```json
{
  "client_name": "Apex Logistics LLC",
  "personal_credit": {
    "fico_8_ex": 695,
    "fico_8_eq": 688,
    "fico_8_tu": 702,
    "revolving_utilization_pct": 14,
    "total_revolving_limit_usd": 45000,
    "inquiries_6m_ex": 1,
    "inquiries_6m_eq": 0,
    "inquiries_6m_tu": 1,
    "new_personal_cards_24m": 2,
    "new_personal_cards_12m": 1,
    "oldest_account_age_months": 84,
    "late_payments_30d_24m": 0,
    "open_collections_count": 0,
    "open_chargeoffs_count": 0,
    "bankruptcy_years_ago": null,
    "personal_dti_pct": 28,
    "stated_annual_income_usd": 145000,
    "verifiable_w2_payroll_income_usd": 95000
  },
  "business": {
    "entity_type": "llc",
    "operating_state": "CA",
    "time_in_business_months": 18,
    "ein_active": true,
    "naics_code": "484110",
    "us_citizen_or_green_card": true,
    "has_federal_debt_default_caivrs": false,
    "existing_ucc_filings_count": 0,
    "active_platforms": ["quickbooks_online", "gusto", "stripe"],
    "credit_union_memberships": ["nfcu"],
    "owns_vehicle_year": 2021,
    "vehicle_equity_usd": 18000,
    "dnb_paydex": 80,
    "experian_intelliscore": 72,
    "total_biz_tradelines": 4
  },
  "bank_statements": {
    "months_analyzed": 6,
    "avg_monthly_true_net_revenue_usd": 38000,
    "avg_daily_balance_usd": 29500,
    "ending_balance_current_usd": 31000,
    "deposit_count_per_month_avg": 18,
    "nsf_count_per_month_max": 0,
    "negative_balance_days_per_month_max": 0,
    "existing_mca_positions_count": 0,
    "daily_mca_debit_usd": 0,
    "suspected_transfer_loops": false,
    "gambling_or_crypto_red_flag": false,
    "monthly_existing_debt_service_usd": 1400,
    "annual_net_operating_income_usd": 85000
  }
}
```
