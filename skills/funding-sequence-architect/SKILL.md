---
name: funding-sequence-architect
description: Sequence business credit card, credit union, corporate card, LOC, and SBA applications across Experian, Equifax, and TransUnion to respect Chase 5/24, Amex 2/90, BofA 3/12, Citi 8/65, and NFCU 91/3 velocity rules.
---

# Funding Sequence Architect

Execute applications in strict order so inquiries and new personal accounts never cannibalize bigger approvals:
1. **Stage 1 — Soft-Pull & No-PG Foundation:** `Ramp`, `Brex`, `BILL Spend & Expense`, `Mercury IO`, `FairFigure`, Tier-1 Net-30 vendors, `QuickBooks LOC` (soft pull).
2. **Stage 2 — Chase `<5/24` FIRST:** Chase Ink cards require `<5/24` but do NOT add to `5/24`.
3. **Stage 3 — Bureau-Split Hard Pulls:** Spread across Experian (`Amex`, `Wells Fargo`, `PNC`), TransUnion (`U.S. Bank`, `NFCU 91/3`), and Equifax (`Truist`, `DCU`, `SECU MD`, `NIHFCU`).
4. **Stage 4 — Revenue / Low-Doc LOCs & SBA:** `Bluevine`, `Idea Financial`, `Payro`, `Gusto Payroll Bridge`, `SBA 7(a)/504/Microloan`.
5. **Stage 5 — Personal Loans & High-Cost MCAs LAST:** Personal loans raise DTI and report to personal bureaus; MCAs (`Cashera`, `Bitty`, `Credibly`) trigger UCC filings and cash-flow compression.
