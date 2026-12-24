---
name: bank-statement-forensics
description: Audit business bank statements for true net revenue, average daily balance, NSFs, negative balance days, MCA open positions, daily holdback %, transfer loops, and gambling/crypto flags.
---

# Bank Statement Forensics

1. Run `python funding_brain/brain_cli.py parse-bank <statement.pdf>` on each of the past 3–6 months.
2. Calculate **True Net Revenue** = Gross Deposits minus internal transfers, loan/MCA proceeds, owner contributions, and refunds.
3. Flag hard underwriting blockers:
   - **NSFs / Overdrafts:** `>=3/mo` triggers alternative-lender caps; `>=1/mo` blocks most prime banks.
   - **Negative Balance Days:** `>=5/mo` signals severe cash distress.
   - **MCA Holdback %:** `Daily MCA Debits ÷ (True Monthly Rev / 21)`. Exceeding `20%–35%` blocks safe stacking.
   - **Transfer Loops / Gambling / Crypto:** Flag immediately for manual review explanation or clean 90-day reset.
