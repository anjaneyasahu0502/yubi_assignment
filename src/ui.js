export const HTML_UI = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Yubi Voice Agent Invariant Verifier</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 820px; margin: 2rem auto; padding: 0 1rem; background: #0f172a; color: #e2e8f0; }
    h1 { color: #38bdf8; font-size: 1.5rem; }
    textarea, select { width: 100%; background: #1e293b; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 0.75rem; margin: 0.5rem 0 1rem; box-sizing: border-box; }
    button { background: #0284c7; color: white; border: none; padding: 0.65rem 1.25rem; border-radius: 6px; cursor: pointer; font-weight: 600; margin-right: 0.5rem; }
    button:hover { background: #0369a1; }
    pre { background: #020617; padding: 1rem; border-radius: 6px; overflow-x: auto; border: 1px solid #1e293b; }
  </style>
</head>
<body>
  <h1>Yubi Voice Agent Safety & Invariant Verifier</h1>
  <label>Call Type</label>
  <select id="callType">
    <option value="OUTBOUND_COLLECTIONS">OUTBOUND_COLLECTIONS</option>
    <option value="INBOUND_ADVISORY">INBOUND_ADVISORY</option>
  </select>
  <label>Call Transcript</label>
  <textarea id="transcript" rows="5">Hello, this call is recorded for quality and training. We can offer a 10% waiver on late fees if settled today.</textarea>
  <button onclick="runAudit()">Audit Single Call</button>
  <button onclick="runBatch()">Simulate 50-Call Burst</button>
  <h3>Verification Output</h3>
  <pre id="output">Ready.</pre>
  <script>
    async function runAudit() {
      const out = document.getElementById('output');
      out.textContent = 'Running hybrid invariant check...';
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callType: document.getElementById('callType').value,
          transcript: document.getElementById('transcript').value
        })
      });
      out.textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runBatch() {
      const out = document.getElementById('output');
      out.textContent = 'Benchmarking 50 concurrent transcripts...';
      const res = await fetch('/api/simulate', { method: 'POST' });
      out.textContent = JSON.stringify(await res.json(), null, 2);
    }
  </script>
</body>
</html>`;