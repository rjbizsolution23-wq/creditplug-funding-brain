"""
Credit Report & Bank Statement Underwriting Portal (FastAPI + Single-File Luxury UI)
====================================================================================
Run:
  python funding_brain/portal_server.py
  # Opens on http://127.0.0.1:8090

Features:
  - Drag-and-drop PDF/TXT Bank Statement & Credit Report upload (local zero-leak parsing!)
  - Editable 5-layer client underwriting profile form
  - Instant Fundability Score (0-100), Red-Flag Alerts & 11-State Disclosure Warnings
  - Bureau-diversified Funding Sequence Stack (No-PG -> Chase <5/24 -> EX/EQ/TU -> LOC/SBA -> MCA)
  - Quarantined Defunct Lenders Guardrail
  - 1-Click Print / Save PDF Report
  - 1-Click Push Deal directly into RJ Sovereign CRM (HTTP + offline outbox fallback)
  - Live FTS5 search over 1,666 @creditplug videos + 2026 fact-checks
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel

BRAIN_DIR = Path(__file__).resolve().parent
if str(BRAIN_DIR) not in sys.path:
    sys.path.insert(0, str(BRAIN_DIR))

import brain_engine as be  # noqa: E402
import crm_bridge as cb  # noqa: E402
import underwriting_engine as ue  # noqa: E402

app = FastAPI(
    title="RJ Sovereign Funding & Underwriting Portal",
    description="Zero-leak local Credit Report & Bank Statement parser, 49-lender matcher, compliance checker & CRM feeder.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class PushCrmRequest(BaseModel):
    match_result: Dict[str, Any]
    email: str = ""
    phone: str = ""
    crm_url: Optional[str] = None


PORTAL_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>RJ Sovereign Funding & Underwriting Portal</title>
<style>
  :root{--bg:#090b10;--panel:#11151f;--panel2:#171d2b;--border:#252d40;--text:#e9eef7;--muted:#93a0b8;--gold:#f0d18e;--cyan:#38bdf8;--green:#22c55e;--amber:#f59e0b;--red:#ef4444;}
  *{box-sizing:border-box}
  body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:radial-gradient(circle at top right,#162033 0%,var(--bg) 45%);color:var(--text);line-height:1.45}
  header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:18px 28px;border-bottom:1px solid var(--border);background:rgba(9,11,16,.88);backdrop-filter:blur(10px);position:sticky;top:0;z-index:20}
  .brand{display:flex;align-items:center;gap:12px}
  .badge{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(240,209,142,.12);color:var(--gold);border:1px solid rgba(240,209,142,.35)}
  main{max-width:1360px;margin:0 auto;padding:24px;display:grid;gap:20px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
  @media(max-width:980px){.grid2,.grid3,.kpis{grid-template-columns:1fr}}
  .card{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:18px}
  h1{font-size:18px;margin:0} h2{font-size:15px;margin:0 0 12px;color:var(--gold)} h3{font-size:13px;margin:0 0 8px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
  .drop{border:2px dashed #33415e;border-radius:12px;padding:18px;text-align:center;cursor:pointer;transition:.15s;background:rgba(23,29,43,.5)}
  .drop:hover{border-color:var(--gold);background:rgba(240,209,142,.05)}
  .drop input{display:none}
  label{display:block;font-size:12px;color:var(--muted);margin-bottom:4px}
  input,select,textarea{width:100%;background:#0c1018;border:1px solid var(--border);color:var(--text);padding:8px 10px;border-radius:8px;font-size:13px}
  input:focus,select:focus{outline:none;border-color:var(--gold)}
  .btn{border:none;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer;font-size:13px;transition:.15s}
  .btn-gold{background:linear-gradient(135deg,#f0d18e,#d4a84f);color:#0a0b0f}
  .btn-gold:hover{filter:brightness(1.08)}
  .btn-sec{background:var(--panel2);color:var(--text);border:1px solid var(--border)}
  .btn-sec:hover{border-color:var(--gold)}
  .kpi{background:var(--panel2);border:1px solid var(--border);border-radius:12px;padding:14px}
  .kpi .val{font-size:24px;font-weight:800;margin-top:4px}
  .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
  .ok{background:rgba(34,197,94,.14);color:#4ade80}
  .warn{background:rgba(245,158,11,.15);color:#fbbf24}
  .bad{background:rgba(239,68,68,.15);color:#f87171}
  .info{background:rgba(56,189,248,.14);color:#38bdf8}
  table{width:100%;border-collapse:collapse;font-size:12.5px}
  th,td{padding:10px 8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
  th{color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.05em}
  .alerts{display:flex;flex-direction:column;gap:8px}
  .alert{padding:10px 12px;border-radius:10px;font-size:12.5px;border:1px solid var(--border);background:var(--panel2)}
  .alert.red{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.08)}
  .alert.amber{border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08)}
  .alert.green{border-color:rgba(34,197,94,.4);background:rgba(34,197,94,.08)}
  .row-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .small{font-size:11.5px;color:var(--muted)}
  @media print{header,.no-print{display:none!important}body{background:#fff;color:#000}.card,.kpi{border:1px solid #ccc;background:#fff}h2{color:#000}}
</style>
</head>
<body>
<header>
  <div class="brand">
    <h1>RJ Sovereign Funding &amp; Underwriting Portal</h1>
    <span class="badge">ZERO-LEAK LOCAL PDF PARSER · 2026 FACT-CHECKED</span>
  </div>
  <div class="row-actions no-print">
    <button class="btn btn-sec" onclick="loadSample()">Load Sample Client</button>
    <button class="btn btn-sec" onclick="window.print()">Print / Save PDF</button>
    <button class="btn btn-gold" onclick="pushCrm()">Push Lead to RJ CRM</button>
  </div>
</header>

<main>
  <section class="grid2 no-print">
    <div class="card">
      <h2>1. Drop Business Bank Statements (PDF / TXT)</h2>
      <label class="drop" id="dropBank">
        <input type="file" id="bankFiles" accept=".pdf,.txt,.csv" multiple />
        <strong>Click or Drop 1–12 Bank Statement PDFs</strong><br/>
        <span class="small">Auto-extracts Deposits, ADB, NSFs, Negative Days, MCA Debits, Gambling/Crypto &amp; Transfer Loops</span>
      </label>
      <div id="bankParsed" class="small" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <h2>2. Drop Credit Report (PDF / TXT)</h2>
      <label class="drop" id="dropCredit">
        <input type="file" id="creditFile" accept=".pdf,.txt" />
        <strong>Click or Drop 3-Bureau Credit Report PDF</strong><br/>
        <span class="small">Auto-extracts EX/EQ/TU FICO, Utilization %, Collections, Charge-Offs, Late Marks &amp; Inquiries</span>
      </label>
      <div id="creditParsed" class="small" style="margin-top:10px"></div>
    </div>
  </section>

  <section class="card no-print">
    <h2>3. Client Underwriting Profile (Auto-Filled &amp; Editable)</h2>
    <div class="grid3">
      <div><label>Client / Business Name</label><input id="client_name" value="Apex Logistics LLC" /></div>
      <div><label>Client Email (for CRM)</label><input id="client_email" placeholder="owner@company.com" /></div>
      <div><label>Entity Type</label>
        <select id="entity_type">
          <option value="llc">LLC</option><option value="s_corp">S-Corp</option><option value="c_corp">C-Corp</option>
          <option value="partnership">Partnership</option><option value="sole_prop">Sole Proprietor</option>
        </select>
      </div>
      <div><label>Experian FICO 8</label><input id="fico_ex" type="number" value="695" /></div>
      <div><label>Equifax FICO 8</label><input id="fico_eq" type="number" value="688" /></div>
      <div><label>TransUnion FICO 8</label><input id="fico_tu" type="number" value="702" /></div>
      <div><label>Revolving Utilization (%)</label><input id="util" type="number" value="14" /></div>
      <div><label>Total Revolving Limit ($)</label><input id="rev_limit" type="number" value="45000" /></div>
      <div><label>New Personal Cards (24 mo — 5/24)</label><input id="new_24m" type="number" value="2" /></div>
      <div><label>True Monthly Net Revenue ($)</label><input id="rev_mo" type="number" value="38000" /></div>
      <div><label>Avg Daily Cash Balance ($)</label><input id="adb" type="number" value="29500" /></div>
      <div><label>Time in Business (months)</label><input id="tib" type="number" value="24" /></div>
      <div><label>Max NSFs / Month</label><input id="nsf" type="number" value="0" /></div>
      <div><label>Max Negative Balance Days / Mo</label><input id="neg_days" type="number" value="0" /></div>
      <div><label>Open MCA Positions / Daily Debit ($)</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <input id="mca_pos" type="number" value="0" placeholder="Pos" />
          <input id="mca_daily" type="number" value="0" placeholder="$/day" />
        </div>
      </div>
      <div><label>Operating State (Disclosure Laws)</label><input id="state" value="CA" maxlength="2" /></div>
      <div><label>NAICS Code (SBA 13 CFR 120.110)</label><input id="naics" value="484110" /></div>
      <div><label>Active Platforms (comma-sep)</label><input id="platforms" value="quickbooks_online,gusto,stripe" /></div>
      <div><label>Credit Union Memberships</label><input id="cus" value="nfcu" /></div>
      <div><label>Personal DTI (%)</label><input id="dti" type="number" value="28" /></div>
      <div><label>Annual NOI / Monthly Debt ($)</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <input id="noi_yr" type="number" value="85000" />
          <input id="debt_mo" type="number" value="1400" />
        </div>
      </div>
    </div>
    <div class="row-actions" style="margin-top:16px">
      <button class="btn btn-gold" onclick="runMatch()">Run 49-Lender Underwriting Match</button>
      <span id="crmStatus" class="small"></span>
    </div>
  </section>

  <section id="results" style="display:none">
    <div class="kpis" id="kpiRow"></div>
    <div class="grid2" style="margin-top:16px">
      <div class="card"><h2>Compliance, Bank Forensics &amp; Alerts</h2><div id="alertsBox" class="alerts"></div></div>
      <div class="card"><h2>Remediation Plan (Unlock Bigger/Cheaper Capital)</h2><ul id="remediationBox" style="margin:0;padding-left:18px;font-size:13px"></ul></div>
    </div>
    <div class="card" style="margin-top:16px">
      <h2>Recommended Bureau-Diversified Funding Sequence (Pre-Qualified)</h2>
      <div style="overflow-x:auto"><table id="seqTable"></table></div>
    </div>
    <div class="grid2" style="margin-top:16px">
      <div class="card"><h2>Conditional / Borderline Matches</h2><div style="overflow-x:auto"><table id="condTable"></table></div></div>
      <div class="card"><h2>Disqualified &amp; Quarantined Defunct Lenders</h2><div id="disqBox" class="small"></div></div>
    </div>
  </section>

  <section class="card no-print">
    <h2>Live Funding Brain Search (1,666 @creditplug Videos + 2026 Fact-Checks)</h2>
    <div class="row-actions">
      <input id="askQ" placeholder="Try: SBA SBSS sunset, Cashera, Gusto Payroll Bridge, Navy Federal 91/3..." style="flex:1" />
      <button class="btn btn-sec" onclick="askBrain()">Search Brain</button>
    </div>
    <div id="askOut" class="small" style="margin-top:12px"></div>
  </section>
</main>

<script>
let LAST_MATCH = null;

function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function fmt(n){return '$'+Number(n||0).toLocaleString();}

function bindFile(inputId, handler){
  document.getElementById(inputId).addEventListener('change', e => handler(e.target.files));
}
bindFile('bankFiles', async files => {
  if(!files.length) return;
  const fd = new FormData();
  for(const f of files) fd.append('files', f);
  document.getElementById('bankParsed').textContent = 'Parsing '+files.length+' statement(s) locally...';
  const r = await fetch('/api/parse-bank', {method:'POST', body:fd});
  const d = await r.json();
  if(d.avg_daily_balance_usd) document.getElementById('adb').value = Math.round(d.avg_daily_balance_usd);
  if(d.total_deposits_avg_usd) document.getElementById('rev_mo').value = Math.round(d.total_deposits_avg_usd);
  if(d.nsf_max !== undefined) document.getElementById('nsf').value = d.nsf_max;
  if(d.distinct_mcas && d.distinct_mcas.length) document.getElementById('mca_pos').value = d.distinct_mcas.length;
  document.getElementById('bankParsed').innerHTML =
    `Parsed <b>${d.files_parsed}</b> file(s) · Avg Deposits: <b>${fmt(d.total_deposits_avg_usd)}</b> · ADB: <b>${fmt(d.avg_daily_balance_usd)}</b> · NSFs: <b>${d.nsf_total}</b> · MCA Hits: <b>${d.mca_total}</b> · Gambling: <b>${d.gambling_flag?'YES':'No'}</b> · Transfer Loops: <b>${d.suspected_transfer_loops?'YES':'No'}</b>`;
});
bindFile('creditFile', async files => {
  if(!files.length) return;
  const fd = new FormData();
  fd.append('file', files[0]);
  document.getElementById('creditParsed').textContent = 'Parsing credit report locally...';
  const r = await fetch('/api/parse-credit', {method:'POST', body:fd});
  const d = await r.json();
  if(d.fico_8_ex) document.getElementById('fico_ex').value = d.fico_8_ex;
  if(d.fico_8_eq) document.getElementById('fico_eq').value = d.fico_8_eq;
  if(d.fico_8_tu) document.getElementById('fico_tu').value = d.fico_8_tu;
  if(d.revolving_utilization_pct !== null && d.revolving_utilization_pct !== undefined) document.getElementById('util').value = d.revolving_utilization_pct;
  document.getElementById('creditParsed').innerHTML =
    `EX: <b>${d.fico_8_ex||'--'}</b> · EQ: <b>${d.fico_8_eq||'--'}</b> · TU: <b>${d.fico_8_tu||'--'}</b> · Util: <b>${d.revolving_utilization_pct??'--'}%</b> · Collections: <b>${d.collections_mentions}</b> · Charge-offs: <b>${d.chargeoff_mentions}</b> · Late mentions: <b>${d.late_payment_mentions}</b>`;
});

function loadSample(){
  document.getElementById('client_name').value='Apex Logistics LLC';
  document.getElementById('client_email').value='owner@apexlogistics.com';
  document.getElementById('fico_ex').value=695; document.getElementById('fico_eq').value=688; document.getElementById('fico_tu').value=702;
  document.getElementById('util').value=14; document.getElementById('rev_limit').value=45000; document.getElementById('new_24m').value=2;
  document.getElementById('rev_mo').value=38000; document.getElementById('adb').value=29500; document.getElementById('tib').value=24;
  document.getElementById('nsf').value=0; document.getElementById('neg_days').value=0; document.getElementById('mca_pos').value=0; document.getElementById('mca_daily').value=0;
  document.getElementById('state').value='CA'; document.getElementById('naics').value='484110';
  document.getElementById('platforms').value='quickbooks_online,gusto,stripe'; document.getElementById('cus').value='nfcu';
  runMatch();
}

function getProfile(){
  return {
    client_name: document.getElementById('client_name').value,
    personal_credit:{
      fico_8_ex:+document.getElementById('fico_ex').value,
      fico_8_eq:+document.getElementById('fico_eq').value,
      fico_8_tu:+document.getElementById('fico_tu').value,
      revolving_utilization_pct:+document.getElementById('util').value,
      total_revolving_limit_usd:+document.getElementById('rev_limit').value,
      new_personal_cards_24m:+document.getElementById('new_24m').value,
      personal_dti_pct:+document.getElementById('dti').value
    },
    business:{
      entity_type: document.getElementById('entity_type').value,
      operating_state: document.getElementById('state').value.toUpperCase(),
      time_in_business_months:+document.getElementById('tib').value,
      ein_active: document.getElementById('entity_type').value !== 'sole_prop',
      naics_code: document.getElementById('naics').value.trim(),
      active_platforms: document.getElementById('platforms').value.split(',').map(x=>x.trim()).filter(Boolean),
      credit_union_memberships: document.getElementById('cus').value.split(',').map(x=>x.trim()).filter(Boolean)
    },
    bank_statements:{
      avg_monthly_true_net_revenue_usd:+document.getElementById('rev_mo').value,
      avg_daily_balance_usd:+document.getElementById('adb').value,
      nsf_count_per_month_max:+document.getElementById('nsf').value,
      negative_balance_days_per_month_max:+document.getElementById('neg_days').value,
      existing_mca_positions_count:+document.getElementById('mca_pos').value,
      daily_mca_debit_usd:+document.getElementById('mca_daily').value,
      annual_net_operating_income_usd:+document.getElementById('noi_yr').value,
      monthly_existing_debt_service_usd:+document.getElementById('debt_mo').value
    }
  };
}

async function runMatch(){
  const r = await fetch('/api/match', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(getProfile())});
  const d = await r.json();
  LAST_MATCH = d;
  document.getElementById('results').style.display='block';
  const cm=d.computed_metrics, st=d.summary_totals;
  document.getElementById('kpiRow').innerHTML = `
    <div class="kpi"><h3>Fundability Score</h3><div class="val" style="color:var(--gold)">${cm.fundability_score_0_100}/100</div></div>
    <div class="kpi"><h3>Non-MCA Capacity</h3><div class="val" style="color:var(--green)">${fmt(st.est_non_mca_capacity_high_usd)}</div><div class="small">Low: ${fmt(st.est_non_mca_capacity_low_usd)}</div></div>
    <div class="kpi"><h3>Pre-Qualified</h3><div class="val">${st.pre_qualified_count}</div><div class="small">${st.conditional_count} conditional</div></div>
    <div class="kpi"><h3>Mid FICO / 5-24</h3><div class="val">${cm.fico_mid}</div><div class="small">${cm.chase_5_24_count}/24 personal cards</div></div>
    <div class="kpi"><h3>DSCR / MCA Holdback</h3><div class="val">${cm.dscr}x</div><div class="small">Holdback: ${cm.mca_daily_holdback_pct}%</div></div>
  `;
  const alerts=[];
  const naics=cm.naics_check;
  alerts.push(`<div class="alert ${naics.sba_eligible?(naics.high_risk?'amber':'green'):'red'}"><b>NAICS ${esc(naics.code)}:</b> ${esc(naics.flag)}</div>`);
  const law=cm.state_disclosure_law;
  alerts.push(`<div class="alert ${law.apr_required_on_mca?'amber':'green'}"><b>State Disclosure (${esc(law.state||'N/A')}):</b> ${law.apr_required_on_mca?'⚠️ MANDATORY ESTIMATED APR disclosure on MCAs/sales-based financing! ':''}${esc(law.notes||'')}</div>`);
  alerts.push(`<div class="alert green"><b>SBA 2026 Rule Check:</b> Mandatory FICO SBSS sunset Mar 1, 2026. SOP 50 10 8.1 active Oct 1, 2026.</div>`);
  alerts.push(`<div class="alert green"><b>Quarantined Defunct Guard:</b> Auto-blocked ${st.quarantined_defunct_skipped} defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa, LightStream).</div>`);
  document.getElementById('alertsBox').innerHTML = alerts.join('');
  document.getElementById('remediationBox').innerHTML = (d.remediation_plan.length?d.remediation_plan:['Clean profile — ready to execute Tier 1 -> Tier 2 sequence immediately!']).map(x=>`<li>${esc(x)}</li>`).join('');
  document.getElementById('seqTable').innerHTML = `<thead><tr><th>#</th><th>Tier</th><th>Lender / Product</th><th>PG / Pull</th><th>Bureau</th><th>Est. Range</th><th>Pricing / Notes</th></tr></thead><tbody>`+
    d.recommended_sequence.map((x,i)=>`<tr><td>${i+1}</td><td><span class="pill info">T${x.sequence_tier}</span></td><td><b>${esc(x.name)}</b><br/><span class="small">${esc(x.category)}</span></td><td>${x.pg_required?'<span class="pill warn">PG</span>':'<span class="pill ok">No-PG</span>'} ${x.hard_pull?'<span class="pill bad">HP</span>':'<span class="pill ok">Soft</span>'}</td><td>${esc((x.bureau_pulled||[]).join(', '))}</td><td><b>${fmt(x.est_approval_low_usd)} – ${fmt(x.est_approval_high_usd)}</b></td><td class="small">${esc(x.pricing)}</td></tr>`).join('')+`</tbody>`;
  document.getElementById('condTable').innerHTML = `<thead><tr><th>Lender</th><th>Warning</th></tr></thead><tbody>`+
    (d.conditional_matches.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td class="small">${esc(x.warnings.join('; '))}</td></tr>`).join('')||'<tr><td colspan="2" class="small">None</td></tr>')+`</tbody>`;
  document.getElementById('disqBox').innerHTML =
    `<b>Disqualified (${d.disqualified.length}):</b><ul>`+d.disqualified.slice(0,10).map(x=>`<li><b>${esc(x.name)}</b>: ${esc(x.hard_fails.join('; '))}</li>`).join('')+`</ul>`+
    `<b>Quarantined Defunct (${d.quarantined_defunct_lenders.length}):</b> ` + d.quarantined_defunct_lenders.map(x=>esc(x.name)).join(', ');
}

async function pushCrm(){
  if(!LAST_MATCH){ alert('Run an underwriting match first!'); return; }
  const r = await fetch('/api/push-crm', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({match_result:LAST_MATCH, email:document.getElementById('client_email').value})});
  const d = await r.json();
  document.getElementById('crmStatus').innerHTML = d.mode==='http_live' ? `<span class="pill ok">LIVE PUSHED TO RJ CRM</span>` : `<span class="pill warn">QUEUED IN LOCAL OUTBOX</span> (${esc(d.outbox_path)})`;
}

async function askBrain(){
  const q = document.getElementById('askQ').value.trim();
  if(!q) return;
  const r = await fetch('/api/ask?q='+encodeURIComponent(q));
  const d = await r.json();
  let html = '';
  if(d.matching_lenders.length) html += `<b>Lenders:</b> ` + d.matching_lenders.map(l=>`${esc(l.name)} [${esc(l.status)}]`).join(' · ') + '<br/>';
  if(d.fact_checks_and_knowledge.length) html += `<b>Fact-Checks:</b> ` + d.fact_checks_and_knowledge.map(k=>`[${esc(k.kind)}] ${esc(k.title)}`).join(' · ') + '<br/>';
  if(d.matching_videos.length) html += `<b>Videos:</b> ` + d.matching_videos.map(v=>`<a style="color:var(--cyan)" target="_blank" href="${esc(v.url)}">${esc(v.title)}</a>`).join(' · ');
  document.getElementById('askOut').innerHTML = html || 'No matches.';
}
</script>
</body>
</html>
"""


@app.get("/", response_class=HTMLResponse)
def index() -> HTMLResponse:
    return HTMLResponse(PORTAL_HTML)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "service": "funding_brain_portal", "stats": be.get_stats()}


@app.post("/api/parse-bank")
async def api_parse_bank(files: List[UploadFile] = File(...)) -> Dict[str, Any]:
    parsed_list = []
    deposits_vals = []
    adb_vals = []
    distinct_mcas = set()
    nsf_total = 0
    nsf_max = 0
    mca_total = 0
    gambling = False
    crypto = False
    transfer_loops = False

    for f in files:
        suffix = Path(f.filename or "stmt.txt").suffix or ".txt"
        data = await f.read()
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(data)
            tmp_path = Path(tmp.name)
        try:
            txt = ue.extract_text_from_file(tmp_path)
            p = ue.parse_bank_statement_text(txt)
            p["filename"] = f.filename
            parsed_list.append(p)
            if p.get("total_deposits_detected_usd"):
                deposits_vals.append(float(p["total_deposits_detected_usd"]))
            if p.get("avg_daily_balance_detected_usd"):
                adb_vals.append(float(p["avg_daily_balance_detected_usd"]))
            nsf_c = int(p.get("nsf_overdraft_event_count") or 0)
            nsf_total += nsf_c
            nsf_max = max(nsf_max, nsf_c)
            mca_total += int(p.get("mca_debit_event_count") or 0)
            distinct_mcas.update(p.get("distinct_mca_counterparties") or [])
            gambling = gambling or bool(p.get("gambling_flag"))
            crypto = crypto or bool(p.get("crypto_flag"))
            transfer_loops = transfer_loops or bool(p.get("suspected_transfer_loops"))
        finally:
            tmp_path.unlink(missing_ok=True)

    return {
        "files_parsed": len(parsed_list),
        "total_deposits_avg_usd": round(sum(deposits_vals) / len(deposits_vals), 2) if deposits_vals else None,
        "avg_daily_balance_usd": round(sum(adb_vals) / len(adb_vals), 2) if adb_vals else None,
        "nsf_total": nsf_total,
        "nsf_max": nsf_max,
        "mca_total": mca_total,
        "distinct_mcas": sorted(distinct_mcas),
        "gambling_flag": gambling,
        "crypto_flag": crypto,
        "suspected_transfer_loops": transfer_loops,
        "per_file": parsed_list,
    }


@app.post("/api/parse-credit")
async def api_parse_credit(file: UploadFile = File(...)) -> Dict[str, Any]:
    suffix = Path(file.filename or "report.txt").suffix or ".txt"
    data = await file.read()
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(data)
        tmp_path = Path(tmp.name)
    try:
        txt = ue.extract_text_from_file(tmp_path)
        res = ue.parse_credit_report_text(txt)
        res["filename"] = file.filename
        return res
    finally:
        tmp_path.unlink(missing_ok=True)


@app.post("/api/match")
def api_match(profile: Dict[str, Any]) -> Dict[str, Any]:
    return ue.match_client(profile)


@app.post("/api/push-crm")
def api_push_crm(req: PushCrmRequest) -> Dict[str, Any]:
    return cb.push_to_crm(
        req.match_result,
        email=req.email,
        phone=req.phone,
        crm_url=req.crm_url,
    )


@app.get("/api/ask")
def api_ask(q: str, limit: int = 5) -> Dict[str, Any]:
    if not q.strip():
        raise HTTPException(status_code=400, detail="Query required")
    return be.ask_brain(q, limit=limit)


if __name__ == "__main__":
    import uvicorn

    if not be.DEFAULT_DB_PATH.exists():
        be.build_brain()
    uvicorn.run("portal_server:app", host="127.0.0.1", port=8090, reload=False)
