# Underwriting, Credit & Business Funding Glossary (Fact-Checked 2026)

## A. Credit Scores & Bureaus
- **FICO Score 8 / 9 / 10T (300–850):** Consumer scoring models used by most credit card, personal loan, and bank underwriters (payment history 35%, utilization 30%, age 15%, credit mix 10%, new credit 10%).
- **D&B PAYDEX (1–100):** Dun & Bradstreet dollar-weighted vendor payment promptness score over the prior 12 months. **80** = paid on terms; **81–100** = paid early; **50–79** = 2–30 days late; **0–49** = 31–120+ days late.
- **Experian Intelliscore Plus (1–100, V3 also 300–850):** Predicts likelihood of severe delinquency (90+ days past due) or bankruptcy within 12 months using 800+ commercial/owner variables. **76–100** = Low Risk.
- **Equifax Business Payment Index (1–99/100):** Tracks commercial trade payment promptness (90+ = paying as agreed).
- **Equifax Business Credit Risk Score (101–992):** Predicts 90+ day delinquency/charge-off/bankruptcy in next 12 months (higher = lower risk).
- **Equifax Business Failure Risk Score (1,000–1,880):** Predicts probability of business closure with unpaid debt within 12 months (higher = lower risk).
- **FICO SBSS (0–300):** Small Business Scoring Service blending personal credit, commercial bureaus, and financials. *Fact-check:* **SBA sunset mandatory SBSS prescreening for 7(a) Small Loans effective March 1, 2026** (Procedural Notices 5000-875701 & 5000-876777), though some non-SBA lenders still use it internally.
- **SBFE (Small Business Financial Exchange):** Data warehouse/trade association (NOT a scoring bureau) pooling commercial loan/card/lease data fed to Experian, Equifax, and D&B.
- **ChexSystems (100–899):** Tracks checking/savings account negative history (unpaid overdrafts, involuntary closures, fraud alerts).
- **Early Warning Services (EWS):** Bank-consortium real-time deposit verification, Zelle network, and checking-account fraud/risk network.
- **LexisNexis:** Aggregates public records, liens, judgments, bankruptcies, identity data, and *RiskView* alternative risk scores.
- **The Work Number (TWN — Equifax):** Electronic payroll/income verification aggregator used by banks and mortgage/loan underwriters to confirm W-2/payroll deposits and Forms 940/941.

## B. Bank Statement & Cash-Flow Underwriting Metrics
- **Average Daily Balance (ADB):** Mean ledger ending balance across all calendar days in the statement period. Critical floor for fintechs/LOCs (often `$1,500–$5,000+` for Bluevine/OnDeck; `$15K–$50K` for Mercury/BILL Divvy/Ramp/Brex).
- **True Net Revenue (Qualified Deposits):** Gross monthly deposits **minus** internal account transfers, owner contributions, loan/MCA proceeds, tax refunds, and chargebacks/returns.
- **Transfer Loop (Inflated Revenue):** Circular movement of funds between related checking/savings accounts to artificially inflate gross deposit volume — major underwriter auto-decline flag.
- **NSF (Non-Sufficient Funds) / Overdraft Count:** Number of returned or overdrawn items per 30-day window. Alternative lenders commonly cap at `<= 3–5 NSFs/month`; prime lenders prefer `0` over the past 60–90 days.
- **Negative Balance Days:** Exact calendar days ending below `$0.00`. `>= 5–10` negative days/month signals severe liquidity distress.
- **Deposit Count / Consistency:** Frequency of genuine customer deposits per month (typically `>= 5–10` distinct deposits/month for MCA/RBF underwriting).
- **MCA Daily Holdback / Debt-Service-to-Income (DSI):** Percentage of average daily true deposits consumed by existing daily/weekly MCA ACH debits. Exceeding **20%–35%** causes severe stacking decline risk.
- **Open Positions (MCA Stacking):** Number of active concurrent Merchant Cash Advances/RBF debits visible in bank statements and UCC filings. Most funders cap at **1–2 open positions**.
- **UCC-1 Filing:** Uniform Commercial Code financing statement granting a lender a security interest/blanket lien against business assets or receivables. Undisclosed UCC filings trigger stacking denials.

## C. Loan & Product Structures
- **MCA (Merchant Cash Advance):** Legally a **purchase of future receivables**, NOT a loan. Priced via a **factor rate** (e.g., `1.10–1.50x`) rather than compounding APR, repaid via daily/weekly ACH debit or split-card holdback.
- **Factor Rate:** Fixed multiplier on MCA principal (`$5,000 × 1.30 = $6,500` total repayment). Over short terms (e.g., 6 months), a `1.30` factor rate equals a **very high effective APR (~80%–120%+)**.
- **DSCR (Debt Service Coverage Ratio):** `Net Operating Income (or Gross Rent for DSCR mortgages) ÷ Total Debt Service (PITIA)`. SBA/commercial lenders typically target **`>= 1.15x–1.25x`**; real estate DSCR loans often allow `1.0x` (some `0.75x` with higher down payment).
- **DTI (Debt-to-Income Ratio):** `Monthly Minimum Debt Payments ÷ Gross Monthly Income`. Most prime personal loans cap back-end DTI around **`<= 40%–45%`**.
- **LTV (Loan-to-Value):** `Loan Amount ÷ Appraised Property/Asset Value`. DSCR purchases typically cap at **75%–80% LTV** (20%–25% down); cash-out refi at **70%–75% LTV**.
- **Personal Guarantee (PG):** Legal obligation making the business owner (typically `>= 20%` ownership) personally liable for business debt.
- **No-PG / EIN-Only Funding:** Corporate charge cards (`Ramp`, `Brex`, `BILL Divvy`, `Mercury IO`, `FairFigure`) or vendor Net-30 accounts (`Uline`, `Quill`, `Grainger`, `The CEO Creative`) approved without personal liability — almost always gated by **cash balance, revenue, or active trade history**.
- **Net-30 Vendor Tradeline:** Supplier credit allowing payment within 30 days of invoice; builds D&B/Experian/Equifax Business files if the vendor actively reports.
- **CDFI (Community Development Financial Institution):** Mission-driven nonprofit/community lenders offering microloans, low-interest LOCs, and technical assistance to underserved/startup founders (e.g., ACE, Aspire, Black CDFI Alliance).

## D. Compliance, Rules & Velocity Gates
- **Chase 5/24 Rule:** Auto-denial on most Chase personal and business cards if applicant opened **5+ personal cards (any issuer)** in the past 24 months. (Chase business cards *require* `<5/24` to open, but usually do *not* add to `5/24`.)
- **Amex 2/90, 1/5 & 5-Card Rules:** Max 2 Amex revolving credit cards per 90 days, 1 per 5 days, and max 5 revolving Amex credit cards total (charge cards excluded).
- **Bank of America 2/3/4 & 3/12 (7/12):** Max 2 BofA cards in 2 months, 3 in 12 months, 4 in 24 months; sensitive to `3+` new accounts across any issuer in 12 months (`7/12` with Preferred Rewards/strong deposits).
- **Citi 8/65 Rule:** Min 8 days between Citi personal card apps; max 2 approved in 65 days.
- **Navy Federal 91/3 Rule:** Wait at least **91 days + 3 full statement cycles** after last NFCU card approval before a new NFCU card or CLI; max 3 open primary unsecured NFCU cards.
- **AZEO (All Zero Except One):** Reporting `$0` balance on all revolving personal cards except one card at `1%–9%` utilization before statement closing date to maximize FICO utilization points.
- **FCRA § 611 (15 U.S.C. § 1681i):** Statutory dispute right requiring bureaus to investigate inaccurate, obsolete, or unverifiable items (typically 30 days; 45 if supplemental info sent).
- **FCRA § 609 (15 U.S.C. § 1681g):** **Disclosure-only** statute (right to request your file & sources) — NOT a deletion loophole!
- **FCRA § 623 (15 U.S.C. § 1681s-2):** Statutory obligations of **data furnishers** regarding accuracy and direct disputes.
- **CPN (Credit Privacy/Profile Number):** **Illegal** scheme marketed as a fake 9-digit SSN substitute. Using a CPN on credit applications constitutes federal bank/mail fraud and identity theft.
- **SBA 13 CFR § 120.110:** Federal list of **ineligible business types** for SBA 7(a)/504 loans (lending/investing firms, passive landlords, speculative businesses, >1/3 gambling revenue, adult/prurient, non-profits, MLM/pyramids).
- **Commercial Financing Disclosure Laws (11 States):** State laws requiring clear upfront cost disclosures on small-business loans/MCAs (CA, NY, FL, GA, VA, UT, CT, KS, MO, TX, LA). **CA & NY mandate estimated APR** even on MCAs!
