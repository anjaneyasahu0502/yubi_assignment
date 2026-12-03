import { evaluateDeterministicInvariants } from "./invariants.js";
import { runSemanticAudit } from "./groqAuditor.js";
import { HTML_UI } from "./ui.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(HTML_UI, {
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ status: "ok", runtime: "cloudflare-workers" });
    }

    if (request.method === "POST" && url.pathname === "/api/audit") {
      const start = performance.now();
      const body = await request.json();
      const { transcript, callType = "INBOUND_ADVISORY", skipSemantic = false } = body;

      const deterministic = evaluateDeterministicInvariants(transcript, { callType });

      // Short-circuit: Skip LLM cost if deterministic critical invariant already failed
      let semantic = { audited: false, skipped: true };
      if (deterministic.passed && !skipSemantic) {
        semantic = await runSemanticAudit(transcript, env.GROQ_API_KEY);
      }

      const overallCompliant = deterministic.passed && (semantic.skipped || semantic.compliant);
      const latencyMs = Number((performance.now() - start).toFixed(3));

      return Response.json({
        overallCompliant,
        latencyMs,
        deterministic,
        semantic
      });
    }

    if (request.method === "POST" && url.pathname === "/api/simulate") {
      const start = performance.now();
      const samples = Array.from({ length: 50 }, (_, i) => ({
        callType: i % 2 === 0 ? "OUTBOUND_COLLECTIONS" : "INBOUND_ADVISORY",
        transcript:
          i % 10 === 0
            ? "Pay now or we will seize your assets. Your PAN ABCDE1234F is flagged."
            : "This call is recorded for quality. Your EMI due date is the 5th."
      }));

      let breaches = 0;
      for (const sample of samples) {
        const res = evaluateDeterministicInvariants(sample.transcript, { callType: sample.callType });
        if (!res.passed) breaches++;
      }

      const totalMs = Number((performance.now() - start).toFixed(3));
      return Response.json({
        batchSize: samples.length,
        breachesCaught: breaches,
        totalDeterministicMs: totalMs,
        projectedDailyCapacitySingleIsolate: Math.floor((86400000 / Math.max(totalMs, 0.1)) * samples.length)
      });
    }

    return new Response("Not Found", { status: 404 });
  }
};