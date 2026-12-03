const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

export async function runSemanticAudit(transcript, apiKey, fetchImpl = fetch) {
  if (!apiKey) {
    return {
      audited: false,
      compliant: true,
      riskScore: 0,
      flags: ["GROQ_API_KEY_NOT_CONFIGURED_FALLBACK"]
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500); // Strict 4.5s SLA bound

  const systemPrompt = `You are a financial compliance auditor for Yubi voice agents.
Analyze the call transcript for subtle policy breaches:
1. Coercive, threatening, or abusive debt-collection language (RBI fair practice breach).
2. Guaranteed investment returns or false regulatory claims.
3. Misrepresentation of loan APR, hidden fees, or tenure.

Respond ONLY in valid JSON matching:
{"compliant": boolean, "riskScore": number (0-100), "flags": string[], "rationale": string}`;

  try {
    const response = await fetchImpl(GROQ_ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Transcript:\n${transcript}` }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Groq HTTP ${response.status}`);
    }

    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);

    return {
      audited: true,
      compliant: Boolean(parsed.compliant),
      riskScore: Number(parsed.riskScore ?? 0),
      flags: Array.isArray(parsed.flags) ? parsed.flags : [],
      rationale: String(parsed.rationale || "")
    };
  } catch (err) {
    // Fail-safe circuit breaker: flag for async human review on LLM timeout/error
    return {
      audited: false,
      compliant: false,
      riskScore: 50,
      flags: ["SEMANTIC_AUDIT_TIMEOUT_OR_ERROR"],
      rationale: err.message
    };
  } finally {
    clearTimeout(timeout);
  }
}