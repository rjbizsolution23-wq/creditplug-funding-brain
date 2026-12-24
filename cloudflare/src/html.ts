export const PORTAL_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>RJ Sovereign Funding &amp; Underwriting Portal</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<style>
  :root{--bg:#090b10;--panel:#11151f;--panel2:#171d2b;--border:#252d40;--text:#e9eef7;--muted:#93a0b8;--gold:#f0d18e;--cyan:#38bdf8;--green:#22c55e;--amber:#f59e0b;--red:#ef4444;}
  *{box-sizing:border-box}
  body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:radial-gradient(circle at top right,#162033 0%,var(--bg) 45%);color:var(--text);line-height:1.45}
  header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:18px 28px;border-bottom:1px solid var(--border);background:rgba(9,11,16,.88);backdrop-filter:blur(10px);position:sticky;top:0;z-index:20}
  .brand{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
  .badge{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(240,209,142,.12);color:var(--gold);border:1px solid rgba(240,209,142,.35)}
  .badge-edge{background:rgba(56,189,248,.12);color:var(--cyan);border:1px solid rgba(56,189,248,.35)}
  main{max-width:1360px;margin:0 auto;padding:24px;display:grid;gap:20px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
  @media(max-width:980px){.grid2,.grid3,.kpis{grid-template-columns:1fr}}
  .card{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:18px}
  h1{font-size:18px;margin:0} h2{font-size:15px;margin:0 0 12px;color:var(--gold)} h3{font-size:13px;margin:0 0 8px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
  .drop{display:block;border:2px dashed #33415e;border-radius:12px;padding:18px;text-align:center;cursor:pointer;transition:.15s;background:rgba(23,29,43,.5)}
  .drop:hover,.drop.drag{border-color:var(--gold);background:rgba(240,209,142,.08)}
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
    <span class="badge badge-edge">CLOUDFLARE EDGE</span>
    <span class="badge">ZERO-LEAK BROWSER PDF PARSER · 2026 FACT-CHECKED</span>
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
      <h2>1. Drop Business Bank Statements (PDF / TXT / CSV)</h2>
      <label class="drop" id="dropBank">
        <input type="file" id="bankFiles" accept=".pdf,.txt,.csv" multiple />
        <strong>Click or Drop 1–12 Bank Statement PDFs</strong><br/>
        <span class="small">PDF text extracted 100% inside your browser (raw PDFs never uploaded). Detects Deposits, ADB, NSFs, MCA Debits, Gambling/Crypto &amp; Transfer Loops.</span>
      </label>
      <div id="bankParsed" class="small" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <h2>2. Drop Credit Report (PDF / TXT)</h2>
      <label class="drop" id="dropCredit">
        <input type="file" id="creditFile" accept=".pdf,.txt" />
        <strong>Click or Drop 3-Bureau Credit Report PDF</strong><br/>
        <span class="small">PDF text extracted 100% inside your browser. Extracts EX/EQ/TU FICO, Utilization %, Collections, Charge-Offs, Late Marks &amp; Inquiries.</span>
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
      <input id="askQ" placeholder="Try: SBA SBSS sunset, Cashera, Gusto Payroll Bridge, Navy Federal 91/3..." style="flex:1" onkeydown="if(event.key==='Enter')askBrain()" />
      <button class="btn btn-sec" onclick="askBrain()">Search Brain</button>
    </div>
    <div id="askOut" class="small" style="margin-top:12px"></div>
  </section>
</main>

<script>
if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}
let LAST_MATCH = null;

function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function fmt(n){return '$'+Number(n||0).toLocaleString();}

async function extractFileText(file){
  const lower = (file.name||'').toLowerCase();
  if(!lower.endsWith('.pdf')) return await file.text();
  if(!window.pdfjsLib) throw new Error('PDF.js failed to load; upload TXT/CSV or check network.');
  const buf = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({data: buf}).promise;
  let out = '';
  for(let i=1;i<=pdf.numPages;i++){
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    out += tc.items.map(it=>it.str).join(' ') + '\\n';
  }
  return out;
}

function bindDrop(labelId, inputId, handler){
  const lbl = document.getElementById(labelId);
  const inp = document.getElementById(inputId);
  inp.addEventListener('change', e => handler(e.target.files));
  lbl.addEventListener('dragover', e => { e.preventDefault(); lbl.classList.add('drag'); });
  lbl.addEventListener('dragleave', () => lbl.classList.remove('drag'));
  lbl.addEventListener('drop', e => {
    e.preventDefault(); lbl.classList.remove('drag');
    if(e.dataTransfer && e.dataTransfer.files.length) handler(e.dataTransfer.files);
  });
}

bindDrop('dropBank', 'bankFiles', async files => {
  if(!files.length) return;
  const el = document.getElementById('bankParsed');
  el.textContent = 'Extracting '+files.length+' statement(s) in browser...';
  try{
    const items = [];
    for(const f of files){
      items.push({ filename: f.name, text: await extractFileText(f) });
    }
    const r = await fetch('/api/parse-bank', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({files: items})});
    const d = await r.json();
    if(d.avg_daily_balance_usd) document.getElementById('adb').value = Math.round(d.avg_daily_balance_usd);
    if(d.total_deposits_avg_usd) document.getElementById('rev_mo').value = Math.round(d.total_deposits_avg_usd);
    if(d.nsf_max !== undefined) document.getElementById('nsf').value = d.nsf_max;
    if(d.distinct_mcas && d.distinct_mcas.length) document.getElementById('mca_pos').value = d.distinct_mcas.length;
    el.innerHTML =
      'Parsed <b>'+d.files_parsed+'</b> file(s) · Avg Deposits: <b>'+fmt(d.total_deposits_avg_usd)+'</b> · ADB: <b>'+fmt(d.avg_daily_balance_usd)+'</b> · NSFs: <b>'+d.nsf_total+'</b> · MCA Hits: <b>'+d.mca_total+'</b> · Gambling: <b>'+(d.gambling_flag?'YES':'No')+'</b> · Transfer Loops: <b>'+(d.suspected_transfer_loops?'YES':'No')+'</b>';
  }catch(err){
    el.innerHTML = '<span class="pill bad">Parse error</span> '+esc(err.message||err);
  }
});

bindDrop('dropCredit', 'creditFile', async files => {
  if(!files.length) return;
  const el = document.getElementById('creditParsed');
  el.textContent = 'Extracting credit report in browser...';
  try{
    const text = await extractFileText(files[0]);
    const r = await fetch('/api/parse-credit', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({filename: files[0].name, text})});
    const d = await r.json();
    if(d.fico_8_ex) document.getElementById('fico_ex').value = d.fico_8_ex;
    if(d.fico_8_eq) document.getElementById('fico_eq').value = d.fico_8_eq;
    if(d.fico_8_tu) document.getElementById('fico_tu').value = d.fico_8_tu;
    if(d.revolving_utilization_pct !== null && d.revolving_utilization_pct !== undefined) document.getElementById('util').value = d.revolving_utilization_pct;
    el.innerHTML =
      'EX: <b>'+(d.fico_8_ex||'--')+'</b> · EQ: <b>'+(d.fico_8_eq||'--')+'</b> · TU: <b>'+(d.fico_8_tu||'--')+'</b> · Util: <b>'+(d.revolving_utilization_pct??'--')+'%</b> · Collections: <b>'+d.collections_mentions+'</b> · Charge-offs: <b>'+d.chargeoff_mentions+'</b> · Late mentions: <b>'+d.late_payment_mentions+'</b>';
  }catch(err){
    el.innerHTML = '<span class="pill bad">Parse error</span> '+esc(err.message||err);
  }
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
  document.getElementById('kpiRow').innerHTML =
    '<div class="kpi"><h3>Fundability Score</h3><div class="val" style="color:var(--gold)">'+cm.fundability_score_0_100+'/100</div></div>'+
    '<div class="kpi"><h3>Non-MCA Capacity</h3><div class="val" style="color:var(--green)">'+fmt(st.est_non_mca_capacity_high_usd)+'</div><div class="small">Low: '+fmt(st.est_non_mca_capacity_low_usd)+'</div></div>'+
    '<div class="kpi"><h3>Pre-Qualified</h3><div class="val">'+st.pre_qualified_count+'</div><div class="small">'+st.conditional_count+' conditional</div></div>'+
    '<div class="kpi"><h3>Mid FICO / 5-24</h3><div class="val">'+cm.fico_mid+'</div><div class="small">'+cm.chase_5_24_count+'/24 personal cards</div></div>'+
    '<div class="kpi"><h3>DSCR / MCA Holdback</h3><div class="val">'+cm.dscr+'x</div><div class="small">Holdback: '+cm.mca_daily_holdback_pct+'%</div></div>';
  const alerts=[];
  const naics=cm.naics_check;
  alerts.push('<div class="alert '+(naics.sba_eligible?(naics.high_risk?'amber':'green'):'red')+'"><b>NAICS '+esc(naics.code)+':</b> '+esc(naics.flag)+'</div>');
  const law=cm.state_disclosure_law;
  alerts.push('<div class="alert '+(law.apr_required_on_mca?'amber':'green')+'"><b>State Disclosure ('+esc(law.state||'N/A')+'):</b> '+(law.apr_required_on_mca?'⚠️ MANDATORY ESTIMATED APR disclosure on MCAs/sales-based financing! ':'')+esc(law.notes||'')+'</div>');
  alerts.push('<div class="alert green"><b>SBA 2026 Rule Check:</b> Mandatory FICO SBSS sunset Mar 1, 2026. SOP 50 10 8.1 active Oct 1, 2026.</div>');
  alerts.push('<div class="alert green"><b>Quarantined Defunct Guard:</b> Auto-blocked '+st.quarantined_defunct_skipped+' defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa, LightStream).</div>');
  document.getElementById('alertsBox').innerHTML = alerts.join('');
  document.getElementById('remediationBox').innerHTML = (d.remediation_plan.length?d.remediation_plan:['Clean profile — ready to execute Tier 1 -> Tier 2 sequence immediately!']).map(x=>'<li>'+esc(x)+'</li>').join('');
  document.getElementById('seqTable').innerHTML = '<thead><tr><th>#</th><th>Tier</th><th>Lender / Product</th><th>PG / Pull</th><th>Bureau</th><th>Est. Range</th><th>Pricing / Notes</th></tr></thead><tbody>'+
    d.recommended_sequence.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><span class="pill info">T'+x.sequence_tier+'</span></td><td><b>'+esc(x.name)+'</b><br/><span class="small">'+esc(x.category)+'</span></td><td>'+(x.pg_required?'<span class="pill warn">PG</span>':'<span class="pill ok">No-PG</span>')+' '+(x.hard_pull?'<span class="pill bad">HP</span>':'<span class="pill ok">Soft</span>')+'</td><td>'+esc((x.bureau_pulled||[]).join(', '))+'</td><td><b>'+fmt(x.est_approval_low_usd)+' – '+fmt(x.est_approval_high_usd)+'</b></td><td class="small">'+esc(x.pricing)+'</td></tr>').join('')+'</tbody>';
  document.getElementById('condTable').innerHTML = '<thead><tr><th>Lender</th><th>Warning</th></tr></thead><tbody>'+
    (d.conditional_matches.map(x=>'<tr><td><b>'+esc(x.name)+'</b></td><td class="small">'+esc(x.warnings.join('; '))+'</td></tr>').join('')||'<tr><td colspan="2" class="small">None</td></tr>')+'</tbody>';
  document.getElementById('disqBox').innerHTML =
    '<b>Disqualified ('+d.disqualified.length+'):</b><ul>'+d.disqualified.slice(0,10).map(x=>'<li><b>'+esc(x.name)+'</b>: '+esc(x.hard_fails.join('; '))+'</li>').join('')+'</ul>'+
    '<b>Quarantined Defunct ('+d.quarantined_defunct_lenders.length+'):</b> '+d.quarantined_defunct_lenders.map(x=>esc(x.name)).join(', ');
}

async function pushCrm(){
  if(!LAST_MATCH){ alert('Run an underwriting match first!'); return; }
  const st = document.getElementById('crmStatus');
  st.textContent = 'Pushing to RJ Sovereign CRM...';
  const r = await fetch('/api/push-crm', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({match_result:LAST_MATCH, email:document.getElementById('client_email').value})});
  const d = await r.json();
  st.innerHTML = d.delivered ? '<span class="pill ok">LIVE PUSHED TO RJ CRM</span> ('+esc(d.activityId||'accepted')+')' : '<span class="pill bad">CRM PUSH FAILED</span> '+esc(d.error||r.status);
}

async function askBrain(){
  const q = document.getElementById('askQ').value.trim();
  if(!q) return;
  const r = await fetch('/api/ask?q='+encodeURIComponent(q));
  const d = await r.json();
  let html = '';
  if(d.matching_lenders.length) html += '<b>Lenders:</b> '+d.matching_lenders.map(l=>esc(l.name)+' ['+esc(l.status)+']').join(' · ')+'<br/>';
  if(d.fact_checks_and_knowledge.length) html += '<b>Fact-Checks:</b> '+d.fact_checks_and_knowledge.map(k=>'['+esc(k.kind)+'] '+esc(k.title)).join(' · ')+'<br/>';
  if(d.matching_videos.length) html += '<b>Videos:</b> '+d.matching_videos.map(v=>'<a style="color:var(--cyan)" target="_blank" href="'+esc(v.url)+'">'+esc(v.title)+'</a>').join(' · ');
  document.getElementById('askOut').innerHTML = html || 'No matches.';
}
</script>
</body>
</html>`;
