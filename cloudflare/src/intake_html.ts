export function renderIntakeHtml(token: string, label: string): string {
  const safeLabel = label.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m] || m);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Secure Document Upload — ${safeLabel}</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<style>
  :root{--bg:#07090e;--panel:#101521;--border:#242e44;--text:#edf2fa;--muted:#91a0ba;--gold:#f0cf87;--green:#22c55e;--cyan:#38bdf8}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;font-family:Inter,system-ui,sans-serif;background:radial-gradient(circle at top,#162136 0%,var(--bg) 55%);color:var(--text)}
  .wrap{width:100%;max-width:620px;background:var(--panel);border:1px solid var(--border);border-radius:18px;padding:26px;box-shadow:0 20px 60px rgba(0,0,0,.45)}
  .badge{display:inline-block;font-size:10.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(34,197,94,.14);color:#4ade80;border:1px solid rgba(34,197,94,.3);margin-bottom:10px}
  h1{font-size:20px;margin:0 0 6px}
  p{font-size:13px;color:var(--muted);margin:0 0 18px}
  label.fld{display:block;font-size:12px;color:var(--muted);margin-bottom:4px;font-weight:600}
  input{width:100%;background:#0b0f18;border:1px solid var(--border);color:var(--text);padding:10px;border-radius:9px;font-size:13px;margin-bottom:12px}
  .drop{display:block;border:2px dashed #3b4b6e;border-radius:14px;padding:26px 16px;text-align:center;cursor:pointer;background:rgba(11,15,24,.7);margin-bottom:14px}
  .drop:hover{border-color:var(--gold)}
  .drop input{display:none}
  .btn{width:100%;border:none;border-radius:10px;padding:13px;font-weight:800;font-size:14px;cursor:pointer;background:linear-gradient(135deg,var(--gold),#cf9f42);color:#0a0b0f}
  .btn:disabled{opacity:.5;cursor:not-allowed}
  .list{font-size:12px;color:var(--cyan);margin-bottom:12px}
  .ok-box{background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.35);border-radius:12px;padding:14px;font-size:13px;margin-top:14px}
</style>
</head>
<body>
<div class="wrap">
  <span class="badge">🔒 ZERO-LEAK BROWSER EXTRACTION · RJ BUSINESS SOLUTIONS</span>
  <h1>Secure Funding Document Upload</h1>
  <p>Prepared for <strong>${safeLabel}</strong>. PDF text is extracted privately inside your browser before underwriting analysis — raw PDFs are never stored publicly.</p>
  <label class="fld">Business / Legal Name</label>
  <input id="biz" placeholder="Acme Services LLC" />
  <label class="fld">Your Email</label>
  <input id="email" type="email" placeholder="owner@company.com" />
  <label class="drop">
    <input id="files" type="file" accept=".pdf,.txt,.csv" multiple />
    <strong>Tap or Drop All Documents</strong><br/>
    <span style="font-size:11.5px;color:var(--muted)">Bank Statements (3–6 mo) · Credit Report · Tax Return / P&amp;L · EIN CP-575</span>
  </label>
  <div class="list" id="fileList"></div>
  <button class="btn" id="subBtn" onclick="submitIntake()">Submit Securely for Funding Review</button>
  <div id="out"></div>
</div>
<script>
if(window.pdfjsLib){window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';}
const TOKEN=${JSON.stringify(token)};
let FILES=[];
document.getElementById('files').addEventListener('change', async e=>{
  FILES=[];
  for(const f of Array.from(e.target.files||[])){
    let text='';
    if(f.name.toLowerCase().endsWith('.pdf') && window.pdfjsLib){
      const pdf=await window.pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
      for(let i=1;i<=pdf.numPages;i++){
        const tc=await (await pdf.getPage(i)).getTextContent();
        text+=tc.items.map(it=>it.str).join(' ')+'\\n';
      }
    }else{text=await f.text();}
    FILES.push({filename:f.name,text});
  }
  document.getElementById('fileList').textContent='Ready: '+FILES.map(x=>x.filename).join(', ');
});
async function submitIntake(){
  if(!FILES.length){alert('Please attach at least one document.');return;}
  const btn=document.getElementById('subBtn'); btn.disabled=true; btn.textContent='Analyzing & Submitting...';
  const r=await fetch('/api/intake/'+encodeURIComponent(TOKEN)+'/submit',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({client_name:document.getElementById('biz').value,email:document.getElementById('email').value,files:FILES})
  });
  const d=await r.json();
  if(r.ok){
    document.getElementById('out').innerHTML='<div class="ok-box"><b>Received!</b> Thank you — your underwriting file (<b>'+d.doc_readiness_pct+'% readiness</b>) has been analyzed and securely sent to your RJ Business Solutions funding advisor.<br/><br/>Reference ID: <code>'+d.deal_id+'</code></div>';
    btn.textContent='Submitted ✓';
  }else{
    document.getElementById('out').innerHTML='<div style="color:#f87171;margin-top:10px;font-size:12.5px">Error: '+(d.error||r.status)+'</div>';
    btn.disabled=false; btn.textContent='Submit Securely for Funding Review';
  }
}
</script>
</body>
</html>`;
}
