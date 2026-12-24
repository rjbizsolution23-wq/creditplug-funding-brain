export const PORTAL_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>RJ Sovereign Funding &amp; Underwriting Portal</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<style>
  :root{
    --bg:#07090e;
    --bg2:#0c1018;
    --panel:#101521;
    --panel2:#161d2d;
    --border:#232c41;
    --border-hi:#394868;
    --text:#edf2fa;
    --muted:#91a0ba;
    --gold:#f0cf87;
    --gold2:#d3a64a;
    --emerald:#22c55e;
    --cyan:#38bdf8;
    --amber:#f59e0b;
    --red:#ef4444;
    --radius:16px;
  }
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  body{
    margin:0;
    font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
    background:
      radial-gradient(900px 500px at 85% -10%, rgba(240,207,135,.10), transparent 60%),
      radial-gradient(700px 450px at 10% 0%, rgba(56,189,248,.09), transparent 55%),
      var(--bg);
    color:var(--text);
    line-height:1.45;
  }
  header{
    display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;
    padding:14px 28px;border-bottom:1px solid var(--border);
    background:rgba(7,9,14,.86);backdrop-filter:blur(14px);
    position:sticky;top:0;z-index:30;
  }
  .brand{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
  .logo-mark{
    width:36px;height:36px;border-radius:10px;
    background:linear-gradient(135deg,var(--gold),#a67c2e);
    color:#0a0b0f;font-weight:900;font-size:15px;display:grid;place-items:center;
    box-shadow:0 6px 20px rgba(240,207,135,.22);
  }
  h1{font-size:17px;margin:0;letter-spacing:-.01em}
  .sub-brand{font-size:11px;color:var(--muted)}
  .badge{font-size:10.5px;font-weight:700;padding:4px 9px;border-radius:999px;letter-spacing:.04em}
  .b-edge{background:rgba(56,189,248,.12);color:var(--cyan);border:1px solid rgba(56,189,248,.3)}
  .b-zero{background:rgba(34,197,94,.12);color:#4ade80;border:1px solid rgba(34,197,94,.3)}
  main{max-width:1380px;margin:0 auto;padding:24px;display:grid;gap:20px}

  /* Stepper */
  .stepper{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
  .step{
    display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;
    background:var(--panel);border:1px solid var(--border);font-size:12.5px;color:var(--muted);
    transition:.18s;cursor:pointer;
  }
  .step.active{border-color:rgba(240,207,135,.55);color:var(--text);background:linear-gradient(135deg,rgba(240,207,135,.09),var(--panel))}
  .step.done{border-color:rgba(34,197,94,.4);color:#bbf7d0}
  .step-num{
    width:24px;height:24px;border-radius:999px;display:grid;place-items:center;
    font-weight:800;font-size:11px;background:var(--panel2);border:1px solid var(--border);flex-shrink:0;
  }
  .step.active .step-num{background:var(--gold);color:#090b10;border-color:var(--gold)}
  .step.done .step-num{background:var(--emerald);color:#07130c;border-color:var(--emerald)}

  .card{background:linear-gradient(180deg,rgba(22,29,45,.55),var(--panel));border:1px solid var(--border);border-radius:var(--radius);padding:20px}
  .card-hero{
    background:
      radial-gradient(600px 240px at 90% 0%, rgba(240,207,135,.10), transparent 65%),
      linear-gradient(180deg,#121826,#0e131e);
    border:1px solid var(--border-hi);
  }
  h2{font-size:16px;margin:0 0 6px;color:var(--text);display:flex;align-items:center;gap:8px}
  .sec-sub{font-size:12.5px;color:var(--muted);margin:0 0 14px}
  h3{font-size:11px;margin:0 0 6px;color:var(--muted);text-transform:uppercase;letter-spacing:.07em}

  /* Unified Drop Vault */
  .vault-drop{
    display:block;border:2px dashed #3a4a6b;border-radius:16px;padding:30px 22px;text-align:center;
    cursor:pointer;transition:.18s;background:rgba(12,16,24,.65);
  }
  .vault-drop:hover,.vault-drop.drag{
    border-color:var(--gold);background:rgba(240,207,135,.06);transform:translateY(-1px);
  }
  .vault-drop input{display:none}
  .vault-icon{font-size:32px;margin-bottom:6px;display:block}
  .vault-title{font-size:16px;font-weight:800;color:var(--text)}
  .vault-types{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:12px}
  .type-chip{font-size:11px;padding:4px 10px;border-radius:999px;background:var(--panel2);border:1px solid var(--border);color:#cbd5e1}

  .readiness-bar-wrap{margin-top:16px;background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:12px 14px}
  .bar-track{height:8px;border-radius:999px;background:#1e2638;overflow:hidden;margin-top:8px}
  .bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--cyan),var(--emerald));transition:width .35s ease}
  .bar-fill-gold{background:linear-gradient(90deg,var(--gold2),var(--emerald))}

  .doc-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;margin-top:14px}
  .doc-item{
    background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:11px 12px;
    display:flex;flex-direction:column;gap:5px;position:relative;
  }
  .doc-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .doc-name{font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px}
  .doc-rm{background:none;border:none;color:var(--muted);cursor:pointer;font-size:14px;padding:2px 6px;border-radius:6px}
  .doc-rm:hover{color:#f87171;background:rgba(239,68,68,.12)}

  .btn{border:none;border-radius:10px;padding:9px 15px;font-weight:700;cursor:pointer;font-size:12.5px;transition:.15s;display:inline-flex;align-items:center;gap:6px}
  .btn-gold{background:linear-gradient(135deg,var(--gold),var(--gold2));color:#0a0b0f;box-shadow:0 6px 18px rgba(240,207,135,.18)}
  .btn-gold:hover{filter:brightness(1.07);transform:translateY(-1px)}
  .btn-sec{background:var(--panel2);color:var(--text);border:1px solid var(--border)}
  .btn-sec:hover{border-color:var(--gold)}
  .btn-lg{padding:12px 22px;font-size:14px}

  /* Grids */
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
  .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
  .top10-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
  @media(max-width:1024px){.kpis{grid-template-columns:repeat(2,1fr)}.top10-grid,.grid2,.grid3,.stepper{grid-template-columns:1fr}}

  .kpi{background:linear-gradient(180deg,var(--panel2),#111725);border:1px solid var(--border);border-radius:14px;padding:14px 16px}
  .kpi .val{font-size:25px;font-weight:800;letter-spacing:-.02em;margin-top:2px}
  .kpi .sub{font-size:11.5px;color:var(--muted);margin-top:2px}

  /* Tabs */
  .tabs{display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--border);padding-bottom:12px;margin-bottom:16px}
  .tab{
    background:var(--bg2);color:var(--muted);border:1px solid var(--border);
    border-radius:999px;padding:8px 15px;font-size:12.5px;font-weight:700;cursor:pointer;transition:.15s;
  }
  .tab:hover{color:var(--text);border-color:var(--border-hi)}
  .tab.active{background:rgba(240,207,135,.15);color:var(--gold);border-color:rgba(240,207,135,.55)}

  .filters{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:12px}
  .fchip{
    background:var(--bg2);color:var(--muted);border:1px solid var(--border);
    border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:600;cursor:pointer;
  }
  .fchip.active{background:rgba(56,189,248,.14);color:var(--cyan);border-color:rgba(56,189,248,.45)}

  /* Top 10 Lender Card */
  .lender-card{
    background:linear-gradient(180deg,#141b2b,#0f1420);
    border:1px solid var(--border);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px;
    transition:.18s;position:relative;overflow:hidden;
  }
  .lender-card:hover{border-color:rgba(240,207,135,.48);transform:translateY(-2px)}
  .lender-card.rank-top{border-color:rgba(34,197,94,.4)}
  .lc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
  .lc-rank{
    width:28px;height:28px;border-radius:8px;display:grid;place-items:center;
    font-weight:900;font-size:12px;background:rgba(240,207,135,.14);color:var(--gold);
    border:1px solid rgba(240,207,135,.35);flex-shrink:0;
  }
  .lc-title{font-size:14.5px;font-weight:800;margin:0}
  .lc-cat{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
  .lc-amount{text-align:right;white-space:nowrap}
  .lc-amount .hi{font-size:17px;font-weight:800;color:#4ade80}
  .lc-amount .lo{font-size:11px;color:var(--muted)}
  .lc-reasons{display:flex;flex-wrap:wrap;gap:6px}
  .reason-tag{font-size:11px;padding:3px 8px;border-radius:7px;background:rgba(255,255,255,.04);border:1px solid var(--border);color:#d7e0ef}
  .lc-docs{font-size:11.5px;color:var(--muted);border-top:1px dashed var(--border);padding-top:8px}

  .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.02em}
  .ok{background:rgba(34,197,94,.14);color:#4ade80;border:1px solid rgba(34,197,94,.28)}
  .warn{background:rgba(245,158,11,.14);color:#fbbf24;border:1px solid rgba(245,158,11,.28)}
  .bad{background:rgba(239,68,68,.14);color:#f87171;border:1px solid rgba(239,68,68,.28)}
  .info{background:rgba(56,189,248,.14);color:#38bdf8;border:1px solid rgba(56,189,248,.28)}
  .gold{background:rgba(240,207,135,.15);color:var(--gold);border:1px solid rgba(240,207,135,.32)}

  .auto-tag{font-size:9.5px;font-weight:800;color:var(--cyan);background:rgba(56,189,248,.14);padding:1px 6px;border-radius:999px;margin-left:5px}

  label.fld{display:block;font-size:11.5px;color:var(--muted);margin-bottom:4px;font-weight:600}
  input,select,textarea{width:100%;background:var(--bg2);border:1px solid var(--border);color:var(--text);padding:8px 10px;border-radius:9px;font-size:13px}
  input:focus,select:focus{outline:none;border-color:var(--gold)}

  details.profile-drawer summary{
    list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;
    font-size:14.5px;font-weight:800;color:var(--gold);
  }
  details.profile-drawer summary::-webkit-details-marker{display:none}

  table{width:100%;border-collapse:collapse;font-size:12.5px}
  th,td{padding:10px 8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
  th{color:var(--muted);font-size:10.5px;text-transform:uppercase;letter-spacing:.06em}
  .alerts{display:flex;flex-direction:column;gap:8px}
  .alert{padding:11px 13px;border-radius:11px;font-size:12.5px;border:1px solid var(--border);background:var(--panel2)}
  .alert.red{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.08)}
  .alert.amber{border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08)}
  .alert.green{border-color:rgba(34,197,94,.4);background:rgba(34,197,94,.08)}
  .disclaimer{
    font-size:11.5px;color:#cbd5e1;background:rgba(56,189,248,.07);
    border:1px solid rgba(56,189,248,.22);border-radius:10px;padding:9px 12px;margin-bottom:14px;
  }
  .row-actions{display:flex;flex-wrap:wrap;gap:9px;align-items:center}
  .small{font-size:11.5px;color:var(--muted)}
  .spinner{display:inline-block;width:13px;height:13px;border:2px solid rgba(255,255,255,.25);border-top-color:var(--gold);border-radius:50%;animation:spin .7s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  .agent-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:14px 0}
  .agent-card{background:linear-gradient(180deg,#141b2c,#0e131f);border:1px solid var(--border);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}
  .agent-card.ai-live{border-color:rgba(56,189,248,.45)}
  .agent-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .agent-role{font-weight:800;font-size:13px;display:flex;align-items:center;gap:6px}
  .agent-card ul{margin:0;padding-left:16px;font-size:12px;color:#d6e0f0;display:grid;gap:5px}
  .memo-box{background:#090d16;border:1px solid var(--border);border-radius:12px;padding:13px;font-size:12.5px;white-space:pre-wrap;color:#e5ecf7;max-height:260px;overflow:auto;line-height:1.5}
  .chat-box{background:#090d16;border:1px solid var(--border);border-radius:14px;padding:14px;margin-top:16px;display:grid;gap:10px}
  .chat-log{max-height:280px;overflow:auto;display:grid;gap:8px;padding-right:4px}
  .msg{padding:10px 12px;border-radius:11px;font-size:12.5px;white-space:pre-wrap;line-height:1.45}
  .msg-user{background:rgba(240,207,135,.14);border:1px solid rgba(240,207,135,.32);justify-self:end;max-width:85%}
  .msg-agent{background:#121928;border:1px solid var(--border);justify-self:start;max-width:95%}
  .qprompts{display:flex;flex-wrap:wrap;gap:6px}
  @media print{
    header,.no-print,.tabs,.filters{display:none!important}
    body{background:#fff;color:#000}
    .card,.kpi,.lender-card{border:1px solid #ccc;background:#fff;color:#000;break-inside:avoid}
    .tab-pane{display:block!important}
    h2,.lc-amount .hi{color:#000}
  }
</style>
</head>
<body>
<header>
  <div class="brand">
    <div class="logo-mark">RJ</div>
    <div>
      <h1>RJ Sovereign Funding &amp; Underwriting Portal</h1>
      <div class="sub-brand">49 Lenders · 174 Curated Sources (A1–D) · 1,666 @creditplug Videos · 2026 SBA &amp; 11-State Disclosure Guard</div>
    </div>
    <span class="badge b-edge">CLOUDFLARE EDGE</span>
    <span class="badge b-zero">ZERO-LEAK BROWSER PDF PARSER</span>
  </div>
  <div class="row-actions no-print">
    <button class="btn btn-sec" onclick="loadSample()">Load Sample Demo</button>
    <button class="btn btn-sec" onclick="exportJson()">Export JSON</button>
    <button class="btn btn-sec" onclick="window.print()">Print / PDF</button>
    <button class="btn btn-gold" onclick="pushCrm()">Push Lead to RJ CRM</button>
  </div>
</header>

<main>
  <!-- Stepper -->
  <nav class="stepper no-print" id="stepper">
    <div class="step active" id="st1" onclick="document.getElementById('vaultCard').scrollIntoView()">
      <span class="step-num">1</span><div><strong>Upload All Docs</strong><br/><span class="small">PDF, CSV, TXT</span></div>
    </div>
    <div class="step" id="st2" onclick="document.getElementById('profileDrawer').open=true;document.getElementById('profileDrawer').scrollIntoView()">
      <span class="step-num">2</span><div><strong>Verify Data</strong><br/><span class="small">Auto-filled profile</span></div>
    </div>
    <div class="step" id="st3" onclick="if(LAST_MATCH){switchTab('top10');document.getElementById('results').scrollIntoView()}">
      <span class="step-num">3</span><div><strong>Top 10 Money</strong><br/><span class="small">Best-fit ranked</span></div>
    </div>
    <div class="step" id="st4" onclick="pushCrm()">
      <span class="step-num">4</span><div><strong>Action &amp; CRM</strong><br/><span class="small">Save &amp; push deal</span></div>
    </div>
  </nav>

  <!-- 1. Unified Smart Multi-Document Vault -->
  <section class="card card-hero no-print" id="vaultCard">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px">
      <div>
        <h2>Drop All Client Documents — Auto-Find Your Top 10 Strongest Funding Matches</h2>
        <p class="sec-sub">Drop one file or twenty at once. Everything is classified and extracted in your browser (raw PDFs never leave your device), then immediately scored across 49 verified lenders.</p>
      </div>
      <div class="row-actions">
        <button class="btn btn-sec" id="clearDocsBtn" style="display:none" onclick="clearDocs()">Clear Docs</button>
        <button class="btn btn-sec" onclick="document.getElementById('ocrFiles').click()" title="Convert scanned PDFs or phone photos via Cloudflare Workers AI toMarkdown()">📷 Edge OCR (Scans)</button>
        <input type="file" id="ocrFiles" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple style="display:none" />
        <button class="btn btn-gold btn-lg" onclick="runMatch(true)">Find Top 10 Money Matches →</button>
      </div>
    </div>

    <label class="vault-drop" id="vaultDrop">
      <input type="file" id="allFiles" accept=".pdf,.txt,.csv,.json" multiple />
      <span class="vault-icon">📂</span>
      <span class="vault-title">Click or Drag &amp; Drop ALL Client Reports &amp; Statements Here</span>
      <div class="small" style="margin-top:4px">Supports multiple PDFs, TXT, or CSVs — auto-classifies &amp; runs underwriting instantly</div>
      <div class="vault-types">
        <span class="type-chip">🏦 Bank Statements (3–12 mo)</span>
        <span class="type-chip">📊 3-Bureau Credit Report</span>
        <span class="type-chip">🧾 Tax Returns / 1040 / 1120S / P&amp;L</span>
        <span class="type-chip">🏛️ EIN CP-575 / Articles</span>
        <span class="type-chip">💳 Gusto / ADP / Stripe / Shopify / Gig Payouts</span>
      </div>
    </label>

    <div id="vaultStatus" class="small" style="margin-top:12px"></div>

    <div class="readiness-bar-wrap" id="readinessWrap" style="display:none">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px">
        <span><strong>Underwriting File Readiness:</strong> <span id="readinessPct">0%</span></span>
        <span id="readinessBadges" class="row-actions"></span>
      </div>
      <div class="bar-track"><div class="bar-fill" id="readinessFill" style="width:0%"></div></div>
      <div id="missingDocsNote" class="small" style="margin-top:8px"></div>
    </div>

    <div class="doc-list" id="docList"></div>
  </section>

  <!-- 2. Collapsible Auto-Filled Profile -->
  <section class="card no-print">
    <details class="profile-drawer" id="profileDrawer">
      <summary>
        <span>2. Client Underwriting Profile (Auto-Filled &amp; Editable) <span id="autoCountPill" class="pill info" style="margin-left:8px;display:none"></span></span>
        <span class="small">Click to expand / edit numbers</span>
      </summary>
      <div class="grid3" style="margin-top:16px">
        <div><label class="fld" id="lbl_client_name">Client / Business Name</label><input id="client_name" value="Apex Logistics LLC" /></div>
        <div><label class="fld">Client Email (for CRM)</label><input id="client_email" placeholder="owner@company.com" /></div>
        <div><label class="fld" id="lbl_entity_type">Entity Type</label>
          <select id="entity_type">
            <option value="llc">LLC</option><option value="s_corp">S-Corp</option><option value="c_corp">C-Corp</option>
            <option value="partnership">Partnership</option><option value="sole_prop">Sole Proprietor</option>
          </select>
        </div>
        <div><label class="fld" id="lbl_fico_ex">Experian FICO 8</label><input id="fico_ex" type="number" value="695" /></div>
        <div><label class="fld" id="lbl_fico_eq">Equifax FICO 8</label><input id="fico_eq" type="number" value="688" /></div>
        <div><label class="fld" id="lbl_fico_tu">TransUnion FICO 8</label><input id="fico_tu" type="number" value="702" /></div>
        <div><label class="fld" id="lbl_util">Revolving Utilization (%)</label><input id="util" type="number" value="14" /></div>
        <div><label class="fld">Total Revolving Limit ($)</label><input id="rev_limit" type="number" value="45000" /></div>
        <div><label class="fld">New Personal Cards (24 mo — 5/24)</label><input id="new_24m" type="number" value="2" /></div>
        <div><label class="fld" id="lbl_rev_mo">True Monthly Net Revenue ($)</label><input id="rev_mo" type="number" value="38000" /></div>
        <div><label class="fld" id="lbl_adb">Avg Daily Cash Balance ($)</label><input id="adb" type="number" value="29500" /></div>
        <div><label class="fld" id="lbl_tib">Time in Business (months)</label><input id="tib" type="number" value="24" /></div>
        <div><label class="fld" id="lbl_nsf">Max NSFs / Month</label><input id="nsf" type="number" value="0" /></div>
        <div><label class="fld">Max Negative Balance Days / Mo</label><input id="neg_days" type="number" value="0" /></div>
        <div><label class="fld" id="lbl_mca_pos">Open MCA Positions / Daily Debit ($)</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input id="mca_pos" type="number" value="0" placeholder="Pos" />
            <input id="mca_daily" type="number" value="0" placeholder="$/day" />
          </div>
        </div>
        <div><label class="fld" id="lbl_state">Operating State (Disclosure Laws)</label><input id="state" value="CA" maxlength="2" /></div>
        <div><label class="fld" id="lbl_naics">NAICS Code (SBA 13 CFR 120.110)</label><input id="naics" value="484110" /></div>
        <div><label class="fld" id="lbl_platforms">Active Platforms (comma-sep)</label><input id="platforms" value="quickbooks_online,gusto,stripe" /></div>
        <div><label class="fld">Credit Union Memberships</label><input id="cus" value="nfcu" /></div>
        <div><label class="fld">Personal DTI (%)</label><input id="dti" type="number" value="28" /></div>
        <div><label class="fld" id="lbl_noi_yr">Annual NOI / Monthly Debt ($)</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input id="noi_yr" type="number" value="85000" />
            <input id="debt_mo" type="number" value="1400" />
          </div>
        </div>
      </div>
      <div class="row-actions" style="margin-top:16px">
        <button class="btn btn-gold" onclick="runMatch(true)">Re-Run 49-Lender Match</button>
        <span id="crmStatus" class="small"></span>
      </div>
    </details>
  </section>

  <!-- 3. Results Workspace -->
  <section id="results" style="display:none;gap:18px">
    <div class="kpis" id="kpiRow"></div>

    <div class="card">
      <div class="tabs no-print">
        <button class="tab active" id="tabBtn-top10" onclick="switchTab('top10')">🔥 Top 10 Money Matches</button>
        <button class="tab" id="tabBtn-agents" onclick="switchTab('agents')">🤖 AI Agent Council</button>
        <button class="tab" id="tabBtn-whatif" onclick="switchTab('whatif')">🎛️ What-If &amp; APR Disclosure</button>
        <button class="tab" id="tabBtn-vault" onclick="switchTab('vault')">🗄️ Deal Vault &amp; Intake</button>
        <button class="tab" id="tabBtn-seq" onclick="switchTab('seq')">Full Sequence</button>
        <button class="tab" id="tabBtn-comp" onclick="switchTab('comp')">Compliance &amp; Fixes</button>
        <button class="tab" id="tabBtn-block" onclick="switchTab('block')">Blocked</button>
      </div>

      <!-- Tab 1: Top 10 Highest-Confidence Money -->
      <div class="tab-pane" id="pane-top10">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
          <div>
            <h2 style="margin:0;color:var(--gold)">Top 10 Highest-Confidence Funding Matches</h2>
            <div class="small" id="top10Summary"></div>
          </div>
          <button class="btn btn-gold no-print" onclick="pushCrm()">Push Top 10 Deal to RJ CRM</button>
        </div>
        <div class="disclaimer">
          <strong>Honest Underwriting Notice:</strong> Ranked by approval confidence using publicly verified 2026 lender guidelines, bureau rules, and your parsed documents. These are <strong>strongest-fit estimates — NOT guaranteed approvals or loan commitments</strong>.
        </div>
        <div class="top10-grid" id="top10Grid"></div>
      </div>

      <!-- Tab 1b: 5-Agent Underwriting Council + Copilot -->
      <div class="tab-pane" id="pane-agents" style="display:none">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <h2 style="margin:0;color:var(--cyan)">5-Agent Sovereign Underwriting Council</h2>
            <div class="small" id="agentStatus">Forensics · Credit &amp; Velocity · Compliance · Sequence Architect · Deal Closer (Workers AI + Deterministic Guardrails)</div>
          </div>
          <div class="row-actions no-print">
            <button class="btn btn-sec" onclick="copyText(LAST_COUNCIL?.executive_memo,'Memo copied!')">Copy Memo</button>
            <button class="btn btn-sec" onclick="copyText(LAST_COUNCIL?.client_email_draft,'Client email copied!')">Copy Client Email</button>
            <button class="btn btn-gold" onclick="runCouncil()">Run 5-Agent Council</button>
          </div>
        </div>
        <div class="agent-grid" id="agentGrid"></div>
        <div class="grid2">
          <div>
            <h3>Executive Funding Gameplan Memo</h3>
            <div class="memo-box" id="execMemoBox">Run the 5-Agent Council or upload documents to generate your executive memo.</div>
          </div>
          <div>
            <h3>Ready-to-Send Client Outreach Email</h3>
            <div class="memo-box" id="clientEmailBox">Run the 5-Agent Council to draft a client-ready email summary.</div>
          </div>
        </div>
        <div class="chat-box no-print">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <h2 style="margin:0;font-size:14.5px;color:var(--gold)">Ask Your Grounded Funding Copilot</h2>
            <span class="pill info">LIVE CLIENT CONTEXT + 1,666 @CREDITPLUG VIDEOS</span>
          </div>
          <div class="qprompts">
            <button class="fchip" onclick="sendCopilot('What should I apply for TODAY?')">What should I apply for TODAY?</button>
            <button class="fchip" onclick="sendCopilot('How do I boost my credit score 40+ points legally?')">Boost credit score fast</button>
            <button class="fchip" onclick="sendCopilot('Draft a client outreach email summarizing these matches')">Draft client email</button>
            <button class="fchip" onclick="sendCopilot('Why were some lenders disqualified or blocked?')">Why were lenders blocked?</button>
            <button class="fchip" onclick="sendCopilot('Check SBA 2026 SBSS sunset and CA/NY MCA disclosure rules')">2026 SBA &amp; CA/NY laws</button>
          </div>
          <div class="chat-log" id="chatLog">
            <div class="msg msg-agent">👋 Ask anything about this client's uploaded documents, Top 10 funding matches, credit sequencing, or 2026 lender rules.</div>
          </div>
          <div class="row-actions">
            <input id="chatInput" placeholder="Ask the underwriting copilot..." style="flex:1" onkeydown="if(event.key==='Enter')sendCopilot()" />
            <button class="btn btn-gold" onclick="sendCopilot()">Send</button>
          </div>
        </div>
      </div>

      <!-- Tab: What-If Simulator & Commercial Financing Disclosure APR Calculator -->
      <div class="tab-pane" id="pane-whatif" style="display:none">
        <div class="grid2">
          <div>
            <h2 style="color:var(--gold)">What-If Funding Simulator</h2>
            <p class="sec-sub">Move sliders to see exact score gain, extra funding capacity &amp; newly unlocked lenders before applying.</p>
            <div style="display:grid;gap:10px;background:var(--bg2);padding:14px;border-radius:12px;border:1px solid var(--border)">
              <div><label class="fld">Target Utilization: <b id="wi_util_v">9%</b></label><input id="wi_util" type="range" min="1" max="90" value="9" oninput="document.getElementById('wi_util_v').textContent=this.value+'%';runWhatIf()" /></div>
              <div><label class="fld">Monthly Net Revenue: <b id="wi_rev_v">$38,000</b></label><input id="wi_rev" type="range" min="2000" max="150000" step="2000" value="38000" oninput="document.getElementById('wi_rev_v').textContent=fmt(this.value);runWhatIf()" /></div>
              <div><label class="fld">Cash Balance: <b id="wi_cash_v">$30,000</b></label><input id="wi_cash" type="range" min="0" max="100000" step="2500" value="30000" oninput="document.getElementById('wi_cash_v').textContent=fmt(this.value);runWhatIf()" /></div>
              <div><label class="fld">Max NSFs / Month: <b id="wi_nsf_v">0</b></label><input id="wi_nsf" type="range" min="0" max="6" value="0" oninput="document.getElementById('wi_nsf_v').textContent=this.value;runWhatIf()" /></div>
              <div class="row-actions">
                <label style="display:flex;align-items:center;gap:6px;font-size:12px"><input id="wi_gusto" type="checkbox" style="width:auto" onchange="runWhatIf()" /> Add Gusto Payroll</label>
                <label style="display:flex;align-items:center;gap:6px;font-size:12px"><input id="wi_qbo" type="checkbox" style="width:auto" onchange="runWhatIf()" /> Connect QuickBooks Online</label>
              </div>
              <button class="btn btn-gold" onclick="runWhatIf()">Calculate Unlock Delta</button>
            </div>
            <div id="whatIfOut" class="small" style="margin-top:12px"></div>
          </div>

          <div>
            <h2 style="color:var(--cyan)">CA / NY / TX / FL Disclosure &amp; APR Calculator</h2>
            <p class="sec-sub">Reg Z-aligned Estimated APR preview for MCAs &amp; term loans. Archive immutable JSON snapshot to R2 + D1.</p>
            <div class="grid2" style="background:var(--bg2);padding:14px;border-radius:12px;border:1px solid var(--border);gap:10px">
              <div><label class="fld">State</label><select id="dc_state"><option>CA</option><option>NY</option><option>TX</option><option>FL</option><option>GA</option><option>VA</option><option>UT</option><option>CT</option><option>KS</option><option>MO</option><option>LA</option><option>OTHER</option></select></div>
              <div><label class="fld">Product</label><select id="dc_prod"><option value="mca_sales_based">MCA / Sales-Based</option><option value="term_loan">Term Loan</option><option value="line_of_credit">Line of Credit</option><option value="factoring">Factoring</option></select></div>
              <div><label class="fld">Funding Amount ($)</label><input id="dc_amt" type="number" value="50000" /></div>
              <div><label class="fld">Origination / Broker Fees ($)</label><input id="dc_fees" type="number" value="1500" /></div>
              <div><label class="fld">Factor Rate (e.g. 1.28)</label><input id="dc_factor" type="number" step="0.01" value="1.28" /></div>
              <div><label class="fld">Est. Term (Months)</label><input id="dc_term" type="number" value="9" /></div>
              <div><label class="fld">Frequency</label><select id="dc_freq"><option value="daily_business">Daily (Business Days)</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
              <div style="display:flex;align-items:end;gap:6px"><button class="btn btn-sec" onclick="calcDisclosure(false)">Calculate</button><button class="btn btn-gold" onclick="calcDisclosure(true)">Save to R2</button></div>
            </div>
            <div id="discOut" class="small" style="margin-top:12px"></div>
          </div>
        </div>
      </div>

      <!-- Tab: D1 Deal Vault, Magic-Link Intake & Outcomes -->
      <div class="tab-pane" id="pane-vault" style="display:none">
        <div class="grid2" style="margin-bottom:16px">
          <div style="background:var(--bg2);padding:14px;border-radius:12px;border:1px solid var(--border)">
            <h2 style="color:var(--gold)">Send Secure Client Magic-Link Intake</h2>
            <p class="sec-sub">Client opens link on phone/laptop, drops PDFs (zero-leak), auto-runs 5 Agents &amp; pushes to RJ CRM.</p>
            <div class="row-actions">
              <input id="mkLabel" placeholder="Client / Business Name" style="flex:1" />
              <input id="mkEmail" placeholder="client@email.com" style="flex:1" />
              <button class="btn btn-gold" onclick="createMagicLink()">Generate Link</button>
            </div>
            <div id="mkOut" class="small" style="margin-top:10px"></div>
          </div>
          <div style="background:var(--bg2);padding:14px;border-radius:12px;border:1px solid var(--border)">
            <h2 style="color:var(--cyan)">Log Actual Lender Outcome (Calibration Loop)</h2>
            <div class="row-actions" style="margin-bottom:8px">
              <input id="ocLender" placeholder="Lender name (e.g. Ramp)" style="flex:1" />
              <select id="ocDecision" style="width:130px"><option value="approved">Approved</option><option value="declined">Declined</option><option value="pending">Pending</option></select>
              <input id="ocAmt" type="number" placeholder="Limit $" style="width:110px" />
              <button class="btn btn-sec" onclick="logLenderOutcome()">Log</button>
            </div>
            <div class="row-actions">
              <button class="btn btn-gold" onclick="saveDealToVault()">Save Current Deal to D1 + R2</button>
              <button class="btn btn-sec" onclick="refreshVault()">Refresh Vault</button>
              <span id="vaultMsg" class="small"></span>
            </div>
          </div>
        </div>
        <div class="grid2">
          <div>
            <h3>Saved Deals (Cloudflare D1)</h3>
            <div style="overflow-x:auto"><table id="dealsTable"><tr><td class="small">Click Refresh Vault to load saved deals.</td></tr></table></div>
          </div>
          <div>
            <h3>Recent Audit Log &amp; Outcomes</h3>
            <div id="auditBox" class="small" style="max-height:240px;overflow:auto"></div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Full Sequence -->
      <div class="tab-pane" id="pane-seq" style="display:none">
        <div class="filters no-print" id="seqFilters"></div>
        <div style="overflow-x:auto"><table id="seqTable"></table></div>
      </div>

      <!-- Tab 3: Compliance & Fixes -->
      <div class="tab-pane" id="pane-comp" style="display:none">
        <div class="grid2">
          <div>
            <h2>Compliance, Bank Forensics &amp; Alerts</h2>
            <div id="alertsBox" class="alerts"></div>
          </div>
          <div>
            <h2>Remediation Plan (Unlock Bigger / Cheaper Capital)</h2>
            <ul id="remediationBox" style="margin:0;padding-left:18px;font-size:13px;display:grid;gap:8px"></ul>
          </div>
        </div>
      </div>

      <!-- Tab 4: Conditional & Blocked -->
      <div class="tab-pane" id="pane-block" style="display:none">
        <div class="grid2">
          <div>
            <h2>Conditional / Borderline Matches</h2>
            <div style="overflow-x:auto"><table id="condTable"></table></div>
          </div>
          <div>
            <h2>Disqualified &amp; Quarantined Defunct Lenders</h2>
            <div id="disqBox" class="small"></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 4. Live Brain Search -->
  <section class="card no-print">
    <h2>Live Funding Brain Search (49 Lenders + 174 Curated Sources + 1,666 @creditplug Videos)</h2>
    <div class="row-actions">
      <input id="askQ" placeholder="Try: Navy Federal, SBA SOP 50 10 8.1, FCRA dispute, Doctor of Credit, Cashera..." style="flex:1" onkeydown="if(event.key==='Enter')askBrain()" />
      <button class="btn btn-sec" onclick="askBrain()">Search Brain</button>
    </div>
    <div id="askOut" class="small" style="margin-top:12px"></div>
  </section>

  <!-- 5. 174-Source RJ Credit Approval Intelligence Explorer -->
  <section class="card no-print" id="sourceExplorerCard">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">
      <div>
        <h2 style="color:var(--cyan)">📚 174-Source Credit Approval Intelligence Registry (Evidence Tiers A1–D)</h2>
        <div class="small">74 YouTube channels · 14 video pointers · 86 written primary/editorial/community sources. <b>A1 official written rules override C/D creator/community observations.</b></div>
      </div>
      <div class="row-actions">
        <a class="btn btn-sec" href="/api/sources/template.csv" download="RJ-Credit-Approval-Data-Point-Template.csv" style="text-decoration:none">⬇ 60-Col DP Template CSV</a>
        <button class="btn btn-gold" onclick="loadSources()">Browse All 174 Sources</button>
      </div>
    </div>
    <div class="row-actions" style="margin-bottom:10px">
      <input id="srcQ" placeholder="Filter by lender, bureau, rule, creator (e.g. Experian, CFPB, SBA, Chase, Wallet Monkey)..." style="flex:1;min-width:220px" onkeydown="if(event.key==='Enter')loadSources()" />
      <select id="srcTier" style="width:185px" onchange="loadSources()">
        <option value="">All Evidence Tiers</option>
        <option value="A1">A1 — Official Written</option>
        <option value="A2">A2 — Institutional Video</option>
        <option value="B">B — Editorial Synthesis</option>
        <option value="C">C — Creator / Training</option>
        <option value="D">D — Community Self-Report</option>
      </select>
      <select id="srcFmt" style="width:155px" onchange="loadSources()">
        <option value="">All Formats</option>
        <option value="channel">Channels (74)</option>
        <option value="video">Videos (14)</option>
        <option value="reference">Written Refs (86)</option>
      </select>
      <button class="btn btn-sec" onclick="loadSources()">Filter</button>
    </div>
    <div id="srcSummary" class="small" style="margin-bottom:8px"></div>
    <div style="max-height:360px;overflow:auto"><table id="srcTable"></table></div>
  </section>
</main>

<script>
if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

let UPLOADED_FILES = []; // [{filename, text}]
let LAST_DOCS = null;
let LAST_MATCH = null;
let LAST_COUNCIL = null;
let CHAT_HISTORY = [];
let SEQ_FILTER = 'all';

const DOC_LABELS = {
  bank_statement: { label: 'Bank Statement', icon: '🏦', cls: 'info' },
  credit_report: { label: 'Credit Report', icon: '📊', cls: 'gold' },
  tax_return_financials: { label: 'Tax / Financials', icon: '🧾', cls: 'ok' },
  entity_ein_doc: { label: 'EIN / Entity', icon: '🏛️', cls: 'ok' },
  payroll_merchant_report: { label: 'Payroll / Merchant', icon: '💳', cls: 'info' },
  other: { label: 'Other Doc', icon: '📄', cls: 'warn' }
};

function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function fmt(n){return '$'+Math.round(Number(n||0)).toLocaleString();}

function setStep(active){
  for(let i=1;i<=4;i++){
    const el = document.getElementById('st'+i);
    el.classList.remove('active','done');
    if(i<active) el.classList.add('done');
    else if(i===active) el.classList.add('active');
  }
}

function switchTab(name){
  ['top10','agents','whatif','vault','seq','comp','block'].forEach(k=>{
    document.getElementById('pane-'+k).style.display = (k===name)?'block':'none';
    document.getElementById('tabBtn-'+k).classList.toggle('active', k===name);
  });
  if(name==='agents' && LAST_MATCH && !LAST_COUNCIL) runCouncil();
  if(name==='vault') refreshVault();
  if(name==='whatif' && LAST_MATCH) runWhatIf();
}

// Edge OCR listener (Cloudflare Workers AI toMarkdown)
document.getElementById('ocrFiles').addEventListener('change', async e=>{
  const files = Array.from(e.target.files || []);
  if(!files.length) return;
  const st = document.getElementById('vaultStatus');
  st.innerHTML = '<span class="spinner"></span> Running Cloudflare Workers AI Edge OCR (toMarkdown) on '+files.length+' file(s)...';
  try{
    const fd = new FormData();
    for(const f of files) fd.append('files', f);
    const r = await fetch('/api/ocr', {method:'POST', body:fd});
    const d = await r.json();
    if(!r.ok){ st.innerHTML = '<span class="pill bad">OCR Error</span> '+esc(d.error||r.status); return; }
    for(const item of (d.files||[])){
      const idx = UPLOADED_FILES.findIndex(x=>x.filename===item.filename);
      if(idx>=0) UPLOADED_FILES[idx] = {filename:item.filename, text:item.text};
      else UPLOADED_FILES.push({filename:item.filename, text:item.text});
    }
    e.target.value = '';
    await analyzeAndMatch();
  }catch(err){
    st.innerHTML = '<span class="pill bad">OCR failed</span> '+esc(err.message||err);
  }
});

async function runWhatIf(){
  const base = getProfile();
  const sim = JSON.parse(JSON.stringify(base));
  sim.personal_credit.revolving_utilization_pct = +document.getElementById('wi_util').value;
  sim.bank_statements.avg_monthly_true_net_revenue_usd = +document.getElementById('wi_rev').value;
  sim.bank_statements.avg_daily_balance_usd = +document.getElementById('wi_cash').value;
  sim.bank_statements.nsf_count_per_month_max = +document.getElementById('wi_nsf').value;
  const plats = new Set(sim.business.active_platforms || []);
  if(document.getElementById('wi_gusto').checked) plats.add('gusto');
  if(document.getElementById('wi_qbo').checked) plats.add('quickbooks_online');
  sim.business.active_platforms = Array.from(plats);
  const r = await fetch('/api/what-if', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({base_profile:base, sim_profile:sim})});
  const d = await r.json();
  document.getElementById('whatIfOut').innerHTML =
    '<div class="alert '+(d.score_delta>0||d.newly_unlocked.length?'green':'amber')+'">'+
    '<b>Score:</b> '+d.score_before+' → <b>'+d.score_after+'</b> ('+(d.score_delta>=0?'+':'')+d.score_delta+') · '+
    '<b>Top-10 Delta:</b> '+(d.top_10_high_delta_usd>=0?'+':'')+fmt(d.top_10_high_delta_usd)+' · '+
    '<b>Pre-Qual:</b> '+d.pre_qual_before+' → <b>'+d.pre_qual_after+'</b>'+
    (d.newly_unlocked.length ? '<br/><b>Newly Unlocked ('+d.newly_unlocked.length+'):</b> '+d.newly_unlocked.map(u=>'<span class="pill ok">'+esc(u.name)+' ('+fmt(u.est_high_usd)+')</span>').join(' ') : '')+
    '</div>';
}

async function calcDisclosure(save){
  const payload = {
    client_name: document.getElementById('client_name').value,
    state_code: document.getElementById('dc_state').value,
    product_type: document.getElementById('dc_prod').value,
    funding_amount_usd: +document.getElementById('dc_amt').value,
    origination_and_broker_fees_usd: +document.getElementById('dc_fees').value,
    factor_rate: +document.getElementById('dc_factor').value,
    estimated_term_months: +document.getElementById('dc_term').value,
    payment_frequency: document.getElementById('dc_freq').value,
    save: Boolean(save)
  };
  const r = await fetch('/api/disclosure/calculate', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
  const d = await r.json();
  document.getElementById('discOut').innerHTML =
    '<div class="alert '+(d.apr_mandated_on_mca?'amber':'green')+'">'+
    '<b>'+esc(d.state_code)+' — '+esc(d.statute)+'</b><br/>'+
    'Net Provided: <b>'+fmt(d.net_amount_provided_to_recipient_usd)+'</b> · Total Repayment: <b>'+fmt(d.total_repayment_amount_usd)+'</b> · Finance Charge: <b>'+fmt(d.total_finance_charge_usd)+'</b><br/>'+
    'Est. Payment: <b>'+fmt(d.estimated_payment_amount_usd)+'</b> ('+d.num_estimated_payments+' payments) · <b style="color:var(--gold)">Est. APR: '+d.estimated_apr_pct+'%</b> · Total Cost: '+d.total_cost_percentage+'%'+
    (d.archived_id?'<br/><span class="pill ok">ARCHIVED R2/D1: '+esc(d.archived_id)+'</span>':'')+
    (d.warnings.length?'<br/><span style="color:#fbbf24">'+d.warnings.map(esc).join(' · ')+'</span>':'')+
    '</div>';
}

async function saveDealToVault(){
  if(!LAST_MATCH){ alert('Upload documents or run a match first!'); return; }
  const r = await fetch('/api/deals', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({client_email:document.getElementById('client_email').value, doc_readiness_pct:LAST_DOCS?.doc_readiness_pct||0, profile:getProfile(), match:LAST_MATCH, council_memo:LAST_COUNCIL?.executive_memo||''})});
  const d = await r.json();
  document.getElementById('vaultMsg').innerHTML = '<span class="pill ok">SAVED '+esc(d.id)+'</span>';
  refreshVault();
}

async function createMagicLink(){
  const r = await fetch('/api/intake/create', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({label:document.getElementById('mkLabel').value||document.getElementById('client_name').value, client_email:document.getElementById('mkEmail').value, expires_days:7})});
  const d = await r.json();
  document.getElementById('mkOut').innerHTML = '<b>Copy &amp; Send (expires '+esc(d.expires_at.slice(0,10))+'):</b> <input readonly value="'+esc(d.url)+'" onclick="this.select();navigator.clipboard?.writeText(this.value)" />';
}

async function logLenderOutcome(){
  const name = document.getElementById('ocLender').value.trim();
  if(!name) return;
  const r = await fetch('/api/outcomes', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({lender_id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'), lender_name:name, decision:document.getElementById('ocDecision').value, approved_amount_usd:+document.getElementById('ocAmt').value||0})});
  const d = await r.json();
  document.getElementById('vaultMsg').innerHTML = '<span class="pill ok">OUTCOME LOGGED '+esc(d.id)+'</span>';
  document.getElementById('ocLender').value = '';
  refreshVault();
}

async function refreshVault(){
  try{
    const [rd, ra] = await Promise.all([fetch('/api/deals'), fetch('/api/audit')]);
    const dd = await rd.json();
    const da = await ra.json();
    document.getElementById('dealsTable').innerHTML = '<thead><tr><th>Client</th><th>Score</th><th>Top-10 High</th><th>State</th><th>Saved</th></tr></thead><tbody>'+
      ((dd.deals||[]).map(x=>'<tr><td><b>'+esc(x.client_name)+'</b></td><td>'+x.fundability_score+'</td><td>'+fmt(x.top_10_high_usd)+'</td><td>'+esc(x.operating_state||'-')+'</td><td class="small">'+esc((x.created_at||'').slice(0,10))+'</td></tr>').join('') || '<tr><td colspan="5" class="small">No deals saved yet.</td></tr>')+'</tbody>';
    document.getElementById('auditBox').innerHTML = (da.logs||[]).map(l=>'<div style="padding:5px 0;border-bottom:1px solid var(--border)"><span class="pill info">'+esc(l.event_type)+'</span> '+esc(l.summary)+' <span class="small">'+esc((l.created_at||'').slice(0,16).replace('T',' '))+'</span></div>').join('') || 'No audit events yet.';
  }catch(err){
    document.getElementById('vaultMsg').textContent = 'Refresh error: '+err.message;
  }
}

function copyText(txt, msg){
  if(!txt){ alert('Run the 5-Agent Council first.'); return; }
  navigator.clipboard?.writeText(txt);
  const st = document.getElementById('agentStatus');
  if(st) st.innerHTML = '<span class="pill ok">COPIED</span> '+esc(msg||'Copied!');
}

async function runCouncil(){
  if(!LAST_MATCH){ alert('Upload documents or load the sample demo first!'); return; }
  const st = document.getElementById('agentStatus');
  const grid = document.getElementById('agentGrid');
  st.innerHTML = '<span class="spinner"></span> Running 5-Agent Underwriting Council on Cloudflare Edge...';
  grid.innerHTML = '<div class="agent-card"><span class="small">Executing Forensics, Credit, Compliance, Sequence Architect &amp; Deal Closer agents...</span></div>';
  try{
    const r = await fetch('/api/agent/run', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({profile:getProfile(), docs:LAST_DOCS, match_result:LAST_MATCH})
    });
    const d = await r.json();
    LAST_COUNCIL = d;
    const engBadge = d.engine==='workers_ai'
      ? '<span class="pill info">WORKERS AI · '+esc((d.model_used||'').split('/').pop())+'</span>'
      : '<span class="pill ok">GROUNDED 2026 ENGINE</span>';
    st.innerHTML = engBadge + ' Completed all 5 specialist agents for <b>'+esc(d.client_name)+'</b>';
    grid.innerHTML = (d.agents||[]).map(a=>
      '<div class="agent-card '+(a.engine==='workers_ai'?'ai-live':'')+'">'+
        '<div class="agent-head"><span class="agent-role">'+a.icon+' '+esc(a.role)+'</span><span class="pill '+(a.engine==='workers_ai'?'info':'ok')+'">'+(a.engine==='workers_ai'?'AI':'RULE')+'</span></div>'+
        '<div class="small">'+esc(a.summary)+'</div>'+
        '<ul>'+(a.bullets||[]).map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>'+
      '</div>'
    ).join('');
    document.getElementById('execMemoBox').textContent = d.executive_memo || '';
    document.getElementById('clientEmailBox').textContent = d.client_email_draft || '';
  }catch(err){
    st.innerHTML = '<span class="pill bad">Agent error</span> '+esc(err.message||err);
  }
}

async function sendCopilot(preset){
  const inp = document.getElementById('chatInput');
  const q = (preset || inp.value || '').trim();
  if(!q) return;
  if(!LAST_MATCH){ alert('Upload documents or load the sample demo first!'); return; }
  inp.value = '';
  const log = document.getElementById('chatLog');
  log.innerHTML += '<div class="msg msg-user">'+esc(q)+'</div>';
  const waitId = 'wait-'+Date.now();
  log.innerHTML += '<div class="msg msg-agent" id="'+waitId+'"><span class="spinner"></span> Thinking with grounded client data...</div>';
  log.scrollTop = log.scrollHeight;
  try{
    const r = await fetch('/api/agent/chat', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({question:q, profile:getProfile(), docs:LAST_DOCS, match_result:LAST_MATCH, history:CHAT_HISTORY})
    });
    const d = await r.json();
    CHAT_HISTORY.push({role:'user', content:q}, {role:'assistant', content:d.answer||''});
    const srcLinks = (d.sources?.videos||[]).map(v=>'<a style="color:var(--cyan)" target="_blank" href="'+esc(v.url)+'">'+esc(v.title)+'</a>').join(' · ');
    const el = document.getElementById(waitId);
    el.innerHTML = esc(d.answer||'No response.').replace(/\\*\\*(.+?)\\*\\*/g,'<b>$1</b>') +
      '<div class="small" style="margin-top:6px"><span class="pill '+(d.engine==='workers_ai'?'info':'ok')+'">'+(d.engine==='workers_ai'?'Workers AI':'Grounded')+'</span>'+(srcLinks?' · '+srcLinks:'')+'</div>';
    log.scrollTop = log.scrollHeight;
  }catch(err){
    document.getElementById(waitId).textContent = 'Error: '+(err.message||err);
  }
}

async function extractFileText(file){
  const lower = (file.name||'').toLowerCase();
  if(!lower.endsWith('.pdf')) return await file.text();
  if(!window.pdfjsLib) throw new Error('PDF.js failed to load; try TXT/CSV or check connection.');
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

const dropEl = document.getElementById('vaultDrop');
const inpEl = document.getElementById('allFiles');
inpEl.addEventListener('change', e => handleFiles(e.target.files));
dropEl.addEventListener('dragover', e => { e.preventDefault(); dropEl.classList.add('drag'); });
dropEl.addEventListener('dragleave', () => dropEl.classList.remove('drag'));
dropEl.addEventListener('drop', e => {
  e.preventDefault(); dropEl.classList.remove('drag');
  if(e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
});

async function handleFiles(fileList){
  const files = Array.from(fileList || []);
  if(!files.length) return;
  const status = document.getElementById('vaultStatus');
  status.innerHTML = '<span class="spinner"></span> Extracting '+files.length+' document(s) locally in your browser (zero-leak)...';
  try{
    for(const f of files){
      const text = await extractFileText(f);
      const idx = UPLOADED_FILES.findIndex(x=>x.filename===f.name);
      if(idx>=0) UPLOADED_FILES[idx] = {filename:f.name, text};
      else UPLOADED_FILES.push({filename:f.name, text});
    }
    inpEl.value = '';
    await analyzeAndMatch();
  }catch(err){
    status.innerHTML = '<span class="pill bad">Error</span> '+esc(err.message||err);
  }
}

function removeDoc(name){
  UPLOADED_FILES = UPLOADED_FILES.filter(x=>x.filename!==name);
  if(!UPLOADED_FILES.length){ clearDocs(); return; }
  analyzeAndMatch();
}

function clearDocs(){
  UPLOADED_FILES = [];
  LAST_DOCS = null;
  document.getElementById('docList').innerHTML = '';
  document.getElementById('readinessWrap').style.display = 'none';
  document.getElementById('clearDocsBtn').style.display = 'none';
  document.getElementById('vaultStatus').textContent = '';
  document.querySelectorAll('.auto-tag').forEach(x=>x.remove());
  document.getElementById('autoCountPill').style.display = 'none';
  setStep(1);
}

async function analyzeAndMatch(){
  const status = document.getElementById('vaultStatus');
  status.innerHTML = '<span class="spinner"></span> Classifying documents &amp; scoring 49 lenders...';
  const r = await fetch('/api/analyze-docs', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({files: UPLOADED_FILES, base_profile: getProfile()})
  });
  const data = await r.json();
  if(!r.ok){ status.innerHTML = '<span class="pill bad">Analyze error</span> '+esc(data.error||r.status); return; }
  LAST_DOCS = data.docs;
  LAST_MATCH = data.match;
  LAST_COUNCIL = null;
  applyExtractedToForm(data.docs);
  renderDocsVault(data.docs);
  renderMatch(data.match);
  runCouncil();
  document.getElementById('clearDocsBtn').style.display = 'inline-flex';
  status.innerHTML = '<span class="pill ok">READY</span> Analyzed <b>'+data.docs.total_files+'</b> document(s) · Auto-filled <b>'+data.docs.auto_filled_fields.length+'</b> field(s) · Found <b>'+data.match.top_10_money.length+'</b> highest-confidence matches!';
  setStep(3);
  switchTab('top10');
  document.getElementById('results').scrollIntoView({behavior:'smooth'});
}

function applyExtractedToForm(docs){
  document.querySelectorAll('.auto-tag').forEach(x=>x.remove());
  const ep = docs.extracted_profile || {};
  const pc = ep.personal_credit || {};
  const bz = ep.business || {};
  const bs = ep.bank_statements || {};
  const setVal = (id, val) => {
    if(val===undefined || val===null || val==='') return;
    const el = document.getElementById(id);
    if(!el) return;
    el.value = val;
    const lbl = document.getElementById('lbl_'+id);
    if(lbl){
      const tag = document.createElement('span');
      tag.className = 'auto-tag';
      tag.textContent = 'AUTO';
      lbl.appendChild(tag);
    }
  };
  setVal('client_name', ep.client_name);
  setVal('entity_type', bz.entity_type);
  setVal('state', bz.operating_state);
  setVal('tib', bz.time_in_business_months);
  setVal('naics', bz.naics_code);
  if(bz.active_platforms && bz.active_platforms.length){
    const cur = document.getElementById('platforms').value.split(',').map(x=>x.trim()).filter(Boolean);
    const merged = Array.from(new Set([...cur, ...bz.active_platforms]));
    setVal('platforms', merged.join(','));
  }
  setVal('fico_ex', pc.fico_8_ex);
  setVal('fico_eq', pc.fico_8_eq);
  setVal('fico_tu', pc.fico_8_tu);
  setVal('util', pc.revolving_utilization_pct);
  setVal('rev_mo', bs.avg_monthly_true_net_revenue_usd);
  setVal('adb', bs.avg_daily_balance_usd);
  setVal('nsf', bs.nsf_count_per_month_max);
  setVal('mca_pos', bs.existing_mca_positions_count);
  setVal('noi_yr', bs.annual_net_operating_income_usd);

  const pill = document.getElementById('autoCountPill');
  if(docs.auto_filled_fields.length){
    pill.textContent = docs.auto_filled_fields.length + ' auto-filled';
    pill.style.display = 'inline-block';
  }
}

function renderDocsVault(docs){
  document.getElementById('readinessWrap').style.display = 'block';
  document.getElementById('readinessPct').textContent = docs.doc_readiness_pct + '%';
  document.getElementById('readinessFill').style.width = docs.doc_readiness_pct + '%';
  const cl = docs.docs_checklist || {};
  document.getElementById('readinessBadges').innerHTML = [
    ['Bank', cl.bank_statement],
    ['Credit', cl.credit_report],
    ['Tax/P&L', cl.tax_return_financials],
    ['EIN/Entity', cl.entity_ein_doc],
    ['Payroll/Merch', cl.payroll_merchant_report],
  ].map(([n,ok])=>'<span class="pill '+(ok?'ok':'warn')+'">'+(ok?'✓ ':'○ ')+n+'</span>').join('');
  document.getElementById('missingDocsNote').innerHTML = docs.missing_docs.length
    ? '<b>Boost approval confidence by adding:</b> ' + docs.missing_docs.map(esc).join(' · ')
    : '<span style="color:#4ade80"><b>Complete underwriting file!</b> All core document layers detected.</span>';

  document.getElementById('docList').innerHTML = docs.per_document.map(d=>{
    const meta = DOC_LABELS[d.doc_type] || DOC_LABELS.other;
    return '<div class="doc-item">'+
      '<div class="doc-top">'+
        '<span class="doc-name" title="'+esc(d.filename)+'">'+meta.icon+' '+esc(d.filename)+'</span>'+
        '<button class="doc-rm" title="Remove" onclick="removeDoc(this.dataset.fn)" data-fn="'+esc(d.filename)+'">✕</button>'+
      '</div>'+
      '<div><span class="pill '+meta.cls+'">'+meta.label+'</span>'+(d.scanned_pdf_warning?' <span class="pill bad">Low Text</span>':'')+'</div>'+
      '<div class="small">'+(d.highlights.length ? d.highlights.map(esc).join(' · ') : 'No key totals detected')+'</div>'+
    '</div>';
  }).join('');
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
      monthly_existing_debt_service_usd:+document.getElementById('debt_mo').value,
      suspected_transfer_loops: Boolean(LAST_DOCS?.bank_summary?.suspected_transfer_loops),
      gambling_or_crypto_red_flag: Boolean(LAST_DOCS?.bank_summary?.gambling_flag || LAST_DOCS?.bank_summary?.crypto_flag)
    }
  };
}

function loadSample(){
  document.getElementById('client_name').value='Apex Logistics LLC';
  document.getElementById('client_email').value='owner@apexlogistics.com';
  document.getElementById('entity_type').value='llc';
  document.getElementById('fico_ex').value=695; document.getElementById('fico_eq').value=688; document.getElementById('fico_tu').value=702;
  document.getElementById('util').value=14; document.getElementById('rev_limit').value=45000; document.getElementById('new_24m').value=2;
  document.getElementById('rev_mo').value=38000; document.getElementById('adb').value=29500; document.getElementById('tib').value=24;
  document.getElementById('nsf').value=0; document.getElementById('neg_days').value=0; document.getElementById('mca_pos').value=0; document.getElementById('mca_daily').value=0;
  document.getElementById('state').value='CA'; document.getElementById('naics').value='484110';
  document.getElementById('platforms').value='quickbooks_online,gusto,stripe'; document.getElementById('cus').value='nfcu';
  document.getElementById('dti').value=28; document.getElementById('noi_yr').value=85000; document.getElementById('debt_mo').value=1400;
  runMatch(true);
}

async function runMatch(scroll=false){
  const r = await fetch('/api/match', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(getProfile())});
  const d = await r.json();
  LAST_MATCH = d;
  LAST_COUNCIL = null;
  renderMatch(d);
  runCouncil();
  setStep(3);
  if(scroll){
    switchTab('top10');
    document.getElementById('results').scrollIntoView({behavior:'smooth'});
  }
}

function renderMatch(d){
  document.getElementById('results').style.display='grid';
  const cm=d.computed_metrics, st=d.summary_totals;
  const ready = LAST_DOCS ? LAST_DOCS.doc_readiness_pct + '%' : 'Manual';
  document.getElementById('kpiRow').innerHTML =
    '<div class="kpi"><h3>Fundability Score</h3><div class="val" style="color:var(--gold)">'+cm.fundability_score_0_100+'/100</div><div class="sub">Mid FICO '+cm.fico_mid+' · 5/24: '+cm.chase_5_24_count+'/24</div></div>'+
    '<div class="kpi"><h3>Top 10 Potential</h3><div class="val" style="color:#4ade80">'+fmt(st.top_10_est_high_usd)+'</div><div class="sub">Floor: '+fmt(st.top_10_est_low_usd)+'</div></div>'+
    '<div class="kpi"><h3>Full Non-MCA Stack</h3><div class="val">'+fmt(st.est_non_mca_capacity_high_usd)+'</div><div class="sub">'+st.pre_qualified_count+' pre-qualified active</div></div>'+
    '<div class="kpi"><h3>Cash-Flow Health</h3><div class="val">'+cm.dscr+'x</div><div class="sub">DSCR · MCA Holdback '+cm.mca_daily_holdback_pct+'%</div></div>'+
    '<div class="kpi"><h3>Doc Readiness</h3><div class="val" style="color:var(--cyan)">'+ready+'</div><div class="sub">'+st.quarantined_defunct_skipped+' defunct blocked</div></div>';

  // Top 10 cards
  const top10 = d.top_10_money || [];
  document.getElementById('top10Summary').textContent =
    'Combined Top-'+top10.length+' Est. Range: '+fmt(st.top_10_est_low_usd)+' – '+fmt(st.top_10_est_high_usd)+' · Ranked by approval confidence, low friction & non-MCA priority';
  document.getElementById('top10Grid').innerHTML = top10.map((x,i)=>{
    const confCls = x.confidence_pct>=88 ? 'ok' : x.confidence_pct>=76 ? 'info' : 'warn';
    const docsStr = (x.docs_required||[]).slice(0,3).join(' · ') || 'Standard EIN / ID / Bank link';
    return '<div class="lender-card '+(i<3?'rank-top':'')+'">'+
      '<div class="lc-head">'+
        '<div style="display:flex;gap:10px;align-items:flex-start">'+
          '<div class="lc-rank">#'+(i+1)+'</div>'+
          '<div>'+
            '<div class="lc-title">'+esc(x.name)+'</div>'+
            '<div class="lc-cat">'+esc(x.category.replace(/_/g,' '))+' · Apply Tier '+x.sequence_tier+'</div>'+
          '</div>'+
        '</div>'+
        '<div class="lc-amount"><div class="hi">'+fmt(x.est_approval_high_usd)+'</div><div class="lo">Low: '+fmt(x.est_approval_low_usd)+'</div></div>'+
      '</div>'+
      '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">'+
        '<span class="pill '+confCls+'">'+x.confidence_pct+'% · '+esc(x.confidence_label)+'</span>'+
        (x.pg_required?'<span class="pill warn">PG</span>':'<span class="pill ok">No-PG</span>')+
        (x.hard_pull?'<span class="pill bad">Hard Pull</span>':'<span class="pill ok">Soft Pull</span>')+
        '<span class="pill info">'+esc((x.bureau_pulled||[]).join(', '))+'</span>'+
      '</div>'+
      '<div class="bar-track" style="height:6px;margin-top:0"><div class="bar-fill bar-fill-gold" style="width:'+x.confidence_pct+'%"></div></div>'+
      '<div class="lc-reasons">'+(x.why_matched||[]).map(r=>'<span class="reason-tag">✓ '+esc(r)+'</span>').join('')+'</div>'+
      '<div class="small">'+esc(x.pricing)+'</div>'+
      '<div class="lc-docs"><b>Docs needed:</b> '+esc(docsStr)+'</div>'+
    '</div>';
  }).join('');

  renderSeqFilters();
  renderSeqTable();

  const alerts=[];
  const naics=cm.naics_check;
  alerts.push('<div class="alert '+(naics.sba_eligible?(naics.high_risk?'amber':'green'):'red')+'"><b>NAICS '+esc(naics.code)+':</b> '+esc(naics.flag)+'</div>');
  const law=cm.state_disclosure_law;
  alerts.push('<div class="alert '+(law.apr_required_on_mca?'amber':'green')+'"><b>State Disclosure ('+esc(law.state||'N/A')+'):</b> '+(law.apr_required_on_mca?'⚠️ MANDATORY ESTIMATED APR disclosure on MCAs/sales-based financing! ':'')+esc(law.notes||'')+'</div>');
  alerts.push('<div class="alert green"><b>SBA 2026 Rule Check:</b> Mandatory FICO SBSS sunset Mar 1, 2026. SOP 50 10 8.1 active Oct 1, 2026.</div>');
  if(LAST_DOCS?.bank_summary){
    const bs=LAST_DOCS.bank_summary;
    alerts.push('<div class="alert '+(bs.nsf_max>0||bs.gambling_flag||bs.suspected_transfer_loops?'amber':'green')+'"><b>Bank Statement Forensics:</b> '+bs.files_parsed+' file(s) · NSFs '+bs.nsf_total+' · MCA Hits '+bs.mca_total+' · Gambling: '+(bs.gambling_flag?'YES':'No')+' · Crypto: '+(bs.crypto_flag?'YES':'No')+' · Transfer Loops: '+(bs.suspected_transfer_loops?'YES':'No')+'</div>');
  }
  alerts.push('<div class="alert green"><b>Quarantined Defunct Guard:</b> Auto-blocked '+st.quarantined_defunct_skipped+' defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa, LightStream).</div>');
  document.getElementById('alertsBox').innerHTML = alerts.join('');

  const rem = [...(d.remediation_plan||[])];
  if(LAST_DOCS?.missing_docs?.length){
    LAST_DOCS.missing_docs.forEach(m=>rem.push('Upload missing doc: '+m));
  }
  document.getElementById('remediationBox').innerHTML = (rem.length?rem:['Clean profile — ready to execute Top 10 funding sequence immediately!']).map(x=>'<li>'+esc(x)+'</li>').join('');

  document.getElementById('condTable').innerHTML = '<thead><tr><th>Lender</th><th>Conf.</th><th>Warning / Gap</th></tr></thead><tbody>'+
    (d.conditional_matches.map(x=>'<tr><td><b>'+esc(x.name)+'</b></td><td><span class="pill warn">'+x.confidence_pct+'%</span></td><td class="small">'+esc(x.warnings.join('; '))+'</td></tr>').join('')||'<tr><td colspan="3" class="small">None</td></tr>')+'</tbody>';
  document.getElementById('disqBox').innerHTML =
    '<b>Disqualified ('+d.disqualified.length+'):</b><ul>'+d.disqualified.slice(0,12).map(x=>'<li><b>'+esc(x.name)+'</b>: '+esc(x.hard_fails.join('; '))+'</li>').join('')+'</ul>'+
    '<b>Quarantined Defunct ('+d.quarantined_defunct_lenders.length+'):</b> '+d.quarantined_defunct_lenders.map(x=>esc(x.name)).join(', ');
}

function renderSeqFilters(){
  const items = [
    ['all','All Pre-Qual'],
    ['no_pg','No-PG Only'],
    ['soft','Soft Pull'],
    ['no_pg_corporate_card','Corp Cards'],
    ['business_credit_card','Biz Credit Cards'],
    ['business_loc','Lines of Credit'],
    ['credit_union','Credit Unions'],
    ['sba_government','SBA / CDFI'],
    ['embedded_platform_capital','Platform / Payroll'],
    ['mca_gig_advance','Gig / MCA (Last)']
  ];
  document.getElementById('seqFilters').innerHTML = items.map(([k,lbl])=>
    '<button class="fchip '+(SEQ_FILTER===k?'active':'')+'" onclick="SEQ_FILTER=\\''+k+'\\';renderSeqFilters();renderSeqTable()">'+lbl+'</button>'
  ).join('');
}

function renderSeqTable(){
  if(!LAST_MATCH) return;
  let rows = LAST_MATCH.recommended_sequence || [];
  if(SEQ_FILTER==='no_pg') rows = rows.filter(x=>!x.pg_required);
  else if(SEQ_FILTER==='soft') rows = rows.filter(x=>!x.hard_pull);
  else if(SEQ_FILTER!=='all') rows = rows.filter(x=>x.category===SEQ_FILTER);

  document.getElementById('seqTable').innerHTML = '<thead><tr><th>#</th><th>Conf.</th><th>Tier</th><th>Lender / Product</th><th>PG / Pull</th><th>Bureau</th><th>Est. Range</th><th>Pricing / Notes</th></tr></thead><tbody>'+
    (rows.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><span class="pill '+(x.confidence_pct>=88?'ok':x.confidence_pct>=76?'info':'warn')+'">'+x.confidence_pct+'%</span></td><td><span class="pill info">T'+x.sequence_tier+'</span></td><td><b>'+esc(x.name)+'</b><br/><span class="small">'+esc(x.category.replace(/_/g,' '))+'</span></td><td>'+(x.pg_required?'<span class="pill warn">PG</span>':'<span class="pill ok">No-PG</span>')+' '+(x.hard_pull?'<span class="pill bad">HP</span>':'<span class="pill ok">Soft</span>')+'</td><td>'+esc((x.bureau_pulled||[]).join(', '))+'</td><td><b>'+fmt(x.est_approval_low_usd)+' – '+fmt(x.est_approval_high_usd)+'</b></td><td class="small">'+esc(x.pricing)+'</td></tr>').join('') || '<tr><td colspan="8" class="small">No matches in this filter.</td></tr>')+'</tbody>';
}

function exportJson(){
  if(!LAST_MATCH){ alert('Upload documents or load the sample demo first.'); return; }
  const blob = new Blob([JSON.stringify({docs:LAST_DOCS, match:LAST_MATCH}, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (LAST_MATCH.client_name||'client').replace(/[^a-z0-9]+/gi,'_').toLowerCase()+'_funding_plan.json';
  a.click();
}

async function pushCrm(){
  if(!LAST_MATCH){ alert('Upload documents or run a match first!'); return; }
  const st = document.getElementById('crmStatus');
  st.textContent = 'Pushing to RJ Sovereign CRM...';
  document.getElementById('profileDrawer').open = true;
  const r = await fetch('/api/push-crm', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({match_result:LAST_MATCH, email:document.getElementById('client_email').value})});
  const d = await r.json();
  if(d.delivered){
    setStep(4);
    st.innerHTML = '<span class="pill ok">LIVE PUSHED TO RJ CRM</span> ('+esc(d.activityId||'accepted')+')';
  } else {
    st.innerHTML = '<span class="pill bad">CRM PUSH FAILED</span> '+esc(d.error||r.status);
  }
}

async function askBrain(){
  const q = document.getElementById('askQ').value.trim();
  if(!q) return;
  const r = await fetch('/api/ask?q='+encodeURIComponent(q));
  const d = await r.json();
  let html = '';
  if(d.matching_lenders?.length) html += '<b>Lenders:</b> '+d.matching_lenders.map(l=>esc(l.name)+' ['+esc(l.status)+']').join(' · ')+'<br/>';
  if(d.fact_checks_and_knowledge?.length) html += '<b>Fact-Checks &amp; Rules:</b> '+d.fact_checks_and_knowledge.map(k=>'['+esc(k.kind)+'] '+esc(k.title)).join(' · ')+'<br/>';
  if(d.matching_sources?.length) html += '<b>Curated Sources (A1–D):</b> '+d.matching_sources.map(s=>'<a style="color:var(--gold)" target="_blank" href="'+esc(s.url)+'">['+esc(s.evidence_tier)+'] '+esc(s.name)+'</a>').join(' · ')+'<br/>';
  if(d.matching_videos?.length) html += '<b>@creditplug Videos:</b> '+d.matching_videos.map(v=>'<a style="color:var(--cyan)" target="_blank" href="'+esc(v.url)+'">'+esc(v.title)+'</a>').join(' · ');
  document.getElementById('askOut').innerHTML = html || 'No matches.';
}

async function loadSources(){
  const q = document.getElementById('srcQ').value.trim();
  const tier = document.getElementById('srcTier').value;
  const fmtVal = document.getElementById('srcFmt').value;
  const params = new URLSearchParams();
  if(q) params.set('q', q);
  if(tier) params.set('tier', tier);
  if(fmtVal) params.set('format', fmtVal);
  const r = await fetch('/api/sources?'+params.toString());
  const d = await r.json();
  const tc = d.tier_counts || {};
  document.getElementById('srcSummary').innerHTML =
    'Showing <b>'+d.count+'</b> of <b>'+d.total_registry+'</b> curated records (as of '+esc(d.as_of)+') · '+
    '<span class="pill ok">A1: '+(tc.A1||0)+'</span> '+
    '<span class="pill info">A2: '+(tc.A2||0)+'</span> '+
    '<span class="pill gold">B: '+(tc.B||0)+'</span> '+
    '<span class="pill warn">C: '+(tc.C||0)+'</span> '+
    '<span class="pill bad">D: '+(tc.D||0)+'</span>';
  const tierCls = t => t==='A1'?'ok':t==='A2'?'info':t==='B'?'gold':t==='C'?'warn':'bad';
  document.getElementById('srcTable').innerHTML =
    '<thead><tr><th>Tier</th><th>Source</th><th>Type / Format</th><th>Category</th><th>Focus / Verification Note</th></tr></thead><tbody>'+
    ((d.sources||[]).map(s=>'<tr><td><span class="pill '+tierCls(s.evidence_tier)+'">'+esc(s.evidence_tier)+'</span></td><td><a style="color:var(--cyan);font-weight:700" target="_blank" href="'+esc(s.url)+'">'+esc(s.name)+'</a></td><td class="small">'+esc(s.source_type)+' · '+esc(s.format)+'</td><td class="small">'+esc(s.category)+'</td><td class="small">'+esc(s.focus)+'</td></tr>').join('') || '<tr><td colspan="5" class="small">No matching sources.</td></tr>')+
    '</tbody>';
}
</script>
</body>
</html>`;
