# RJ Lending Approval Data Point Intelligence
December 23, 2026 | United States consumer and business lending research

## Evidence hierarchy
A1: published, current regulator/program rule, lender disclosure, credit bureau or score-provider explanation. This is authoritative only for the scope it actually addresses; marketing copy is not a complete credit policy. Record effective date, product, channel, geography and exceptions.
A2: official institutional video. Confirm its current written counterpart and terms.
B: editorial synthesis (Doctor of Credit, Frequent Miler, The Points Guy). Useful to investigate application rules and recent issuer changes. Label unconfirmed community-derived observations.
C: creator videos or commercial training. Extract attributed claims and facts, disclose sponsorship or affiliate compensation, check dates and corroboration. Reject promises of guaranteed funding or sweepingly claimed score, bureau, limit or membership rules.
D: community self-report. Good for finding patterns but unverified and selected by the poster. Deduplicate crossposted accounts. Never estimate population approval rates from a self-selected sample. A single approval is not a policy or an approval probability.

## Data-point taxonomy
### Applicant snapshot (consented, pseudonymous)
- Application date and report observation date, state, consumer/business, actual product and issuer (identify issuing legal entity separately from fintech brand).
- Bureau(s) actually reported or explicitly unknown; score model and version, score range, source and as-of date. Separate FICO common base versions, bankcard/auto industry versions, mortgage models, VantageScore and internal risk scores. Do not treat one score as another.
- Number of open/revolving/installment accounts; oldest account age, average account age when reported, newest account age, new accounts by 30/90/180/365/730 days, recent hard inquiries per bureau over 30/90/180/365 days.
- Total reported revolving limits/balances, overall utilization and highest individual account utilization. Distinguish statement balance, current balance and reported balance; no universal optimal threshold.
- Delinquencies, derogatories, accounts in collection, public-record bankruptcy when relevant and lawfully available; ages and factual dispute status, not a plan to hide accurate information.
- Gross verified income (prefer bracket in research), permissible income actually accessible under applicable rules, documented monthly debt obligations, DTI, employment stability, housing payment. Never guess or inflate income.
- Existing issuer relationship (type, length, products, existing exposure); no assumption that opening a deposit relationship guarantees a loan.
- For membership lenders: official eligibility and actual membership status. No false military affiliation, invented association or address.

### Product and underwriting snapshot
- Product family: secured/unsecured card, business card, personal loan, HELOC, auto, mortgage, revolving LOC, SBA 7(a)/504/microloan, equipment, invoice or working capital.
- Product name, issuer, application channel, current product status, official URL, relevant jurisdiction/state, published eligibility, minimum/maximum advertised amount, APR, annual/other fees, terms, collateral and cosigner/guarantor requirements.
- Offer stage: invitation, prequalification, preapproval, formal application, pending, withdrawn, approved, approved with conditions, declined, counteroffer, not accepted, funded/activated. Distinguish approval from actual draw or activation.
- Inquiry type at each stage (soft/hard/none/unknown) with evidence. Bureau actually pulled may differ by product, geography, date, application channel and applicant. No bypassing necessary checks or manipulating bureau access.
- Published eligibility restriction (e.g. membership, age, residency and documentation); issuer application restrictions inferred by creators are separately labeled and timestamped.
- Credit limit requested and approved, amount funded, APR/fees/term, reason codes and adverse action notes only if shared lawfully. No guarantee of credit-limit increase, loan amount, APR or approval.

### Additional business fields
- Actual legal entity, verified date established, years operating, industry, state, good standing, EIN verified status without collecting the number in a public dataset.
- Business revenue, profit/cash flow, debt obligations, time in business, bank statement period, asset/collateral, owner credit evaluation policy, ownership/guarantor requirements.
- Business bureau and model (D&B PAYDEX, Experian commercial score, Equifax commercial score, lender proprietary model); data accuracy; reporting vendor terms and payment history. Vendor trade lines do not automatically unlock financing.
- Debt service coverage ratio where lender defines it, loan purpose, underwriting stage, documentation checklist, actual funding received; PG/no-PG status only when verified by agreement. Distinguish debt and equity.
- No synthetic revenue, fabricated paystubs, fake bank statements, false business history, sham vendors, false beneficial owner information or misleading identity structures.

### Secured, auto and mortgage fields
- Asset value source, amount financed, LTV; down payment, reserves, collateral, lease/loan payoff or negative equity.
- Program (conventional/FHA/VA/USDA/etc), underwriting mode and dates, lender overlays, property eligibility, relevant documentation, DTI and payment affordability, credit score model/version where available.
- Real APR, interest rate, total cost, term, lender origination fees and any applicable insurance, escrow or closing costs. No unsupported rate quotes.
- For mortgage, consult current product program guides, FHFA updates and lender overlays. Avoid unnecessary new borrowing during a mortgage application.

## Legal and accuracy boundaries
- FCRA: only permissible-purpose access to consumer reports; consent/authorization as required; secure actual records; factual disputes through appropriate bureau/furnisher process. Do not dispute true information as a tactic to mislead underwriting. CFPB dispute guidance: https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/
- ECOA/Regulation B: do not use protected characteristics for approval scoring or discrimination; provide accurate adverse-action processes where applicable. https://www.consumerfinance.gov/rules-policy/regulations/1002/9/
- TILA/Regulation Z: card ability-to-pay requirements and product disclosure; https://www.consumerfinance.gov/rules-policy/regulations/1026/51/
- CROA: accurate representations, no impermissible fee/guarantee practices; https://www.ftc.gov/legal-library/browse/statutes/credit-repair-organizations-act.
- FDCPA/FCBA: handle collection and billing disputes only when facts and applicable law support them; distinguish debt collection from underwriting.
- If denied, obtain/read the actual adverse-action notice or request reasons under the applicable rules. Review report accuracy, correct factual errors, contact the lender through its official review channels. Do not submit repeated applications as a substitute for remedying a reason for denial.
- Prequalification or preapproval is not a promise; check official disclosures for inquiry impact, any conditions and final application.
- No recommendation should rely solely on creators, paid courses or affiliate offers. If a product lacks official evidence, display UNKNOWN rather than suggesting a fixed criterion.

## Ingestion procedure
1. Store source identity, link, date retrieved, publication date, effective date if explicitly available and exact timestamp/section.
2. Use written primary-source terms first. Store an original-language concise paraphrase; no wholesale transcript or proprietary content copying.
3. Extract observations with attributable source and limitations, not guesses. Never store SSNs, DOBs, account numbers, login credentials or raw credit reports in the public data-point registry.
4. Deduplicate by source event ID, product, application date and pseudonymous reporter key where legitimately available. Preserve rejections and corrections as well as approvals.
5. Verify loan/card status against issuer product pages and terms. Verify issuer identity with FDIC BankFind or NCUA official resources as applicable. Do not treat a brand as issuer.
6. Publish separate fields for verified rule, community observation and hypothesis. Record conflicts and count the truly independent observations.
7. Freshness: recheck official terms immediately before decisions; proposed internal 30-day review for offer/prequalification/fees, 90-day review for inferred app rules, and 180-day review for general educational sources, but event-based changes override. Historical observations are preserved and not promoted to current policy.
8. Never compute a consumer-level approval probability from unrepresentative observations. If building a data-driven model, use legitimate consented and representative labeled data, sound validation, legal review, fair-lending assessment, and calibrated uncertainty. No auto application, automatic adverse decision or application misrepresentation.

## Recommended standalone agent roles (not deployed)
- Source registrar: curate creators and official documents; label source type, evidence tier and research scope.
- Lender identity verifier: legal lender/issuer name, bank/CU insurance, current official domain, product status.
- Credit score analyst: model awareness, bureau-specific data, score source and age; do not treat VantageScore as FICO.
- Card approval research agent: capture approvals, denials, dates, limits, inquiries, disclosed policies and uncertainty.
- Credit union specialist: membership and product terms, official offer/check process, eligibility.
- Personal loan specialist: APR, origination, term, installment payment, DTI and credit inquiry type.
- Auto and mortgage specialist: program, LTV, overlays, verified score model, affordability and documentation.
- Business funding specialist: business revenue/cash flow, guarantees, SBA program eligibility and lender disclosures.
- Reconsideration and adverse-action reviewer: notice, reason, correction and appropriate authorized follow-up.
- Compliance and fraud guard: legitimate applicant information, permissible purpose, FCRA/ECOA/Reg Z/CROA, protected attributes, no deceptive rules.
- Data-point auditor: deduplication, corroboration, fresh/expired dates, source-specific confidence and sample limitations.
- Funding education coordinator: produce product comparison and improvement plan for review; user decides and applies manually.
All use shared records and immutable source URLs, no unsupported claims or external actions.

## Suggested database layout
sources(id, url, source_type, tier, verified_on, retrieval_status)
lenders(id, legal_name, brand, institution_type, official_domain, regulator_id, verified_on)
products(id, lender_id, product_family, name, official_url, status, updated_at)
published_rules(id, product_id, source_id, rule_type, claim, effective_date, verified_at, confidence, supersedes_id)
observations(id, product_id, source_id, event_date, disclosed_score_model, reported_bureau, outcome, inquiry_type, limit, reason_codes, evidence_locator, consent_basis, dedup_key, reviewed_at)
profiles(id, tenant_id, consent_id, snapshot_json_encrypted, retention_until)
reviews(id, product_id, source_id, conflict_notes, evidence_grade, next_review)
audit_events(id, tenant_id, actor, action, object, timestamp, reason)
Keep private customer files out of the research dataset and use role-based permissions. Affordable and legitimate financing comes first.

## Learning order
1. FICO, VantageScore, CFPB and credit reports.
2. Wallet Monkey, Credit Plug and the myFICO approvals forum: extract observations only.
3. Doctor of Credit/Frequent Miler: compare recurring issuer explanations against published official terms.
4. Official lender prequalification and actual product disclosures.
5. Personal, auto, mortgage and business underwriting modules.
6. Build anonymized approval/denial record discipline and continuously recheck.
