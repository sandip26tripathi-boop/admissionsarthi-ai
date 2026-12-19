import { getServerEnv } from "@/lib/env";

type ProviderName = "groq" | "gemini" | "openrouter";

const globalCursors = globalThis as unknown as {
  __sarthiKeyCursor?: Record<ProviderName, number>;
};

function nextStartIndex(provider: ProviderName, poolLength: number): number {
  if (poolLength <= 1) return 0;
  if (!globalCursors.__sarthiKeyCursor) {
    globalCursors.__sarthiKeyCursor = { groq: 0, gemini: 0, openrouter: 0 };
  }
  const idx = globalCursors.__sarthiKeyCursor[provider] % poolLength;
  globalCursors.__sarthiKeyCursor[provider] = (idx + 1) % poolLength;
  return idx;
}

const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
const OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL?.trim() || "meta-llama/llama-3.3-70b-instruct:free";

function getRotatedPool(provider: ProviderName, keys: string[]): string[] {
  if (keys.length <= 1) return keys;
  const start = nextStartIndex(provider, keys.length);
  return [...keys.slice(start), ...keys.slice(0, start)];
}

export interface TextGenerationOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  preferProvider?: "groq" | "gemini";
}

export interface TextGenerationResult {
  text: string;
  provider: ProviderName;
  attempts: number;
}

async function callOpenAiCompatibleText(
  endpoint: string,
  apiKey: string,
  model: string,
  opts: TextGenerationOptions,
  extraHeaders?: Record<string, string>
): Promise<string | null> {
  const res = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(opts.timeoutMs ?? 6000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 260,
      temperature: opts.temperature ?? 0.2,
      ...(opts.jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content: opts.userPrompt },
      ],
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim() || null;
}

async function callGeminiText(
  apiKey: string,
  opts: TextGenerationOptions
): Promise<string | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(opts.timeoutMs ?? 7000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: `${opts.systemPrompt}\n\n${opts.userPrompt}` },
          ],
        },
      ],
      generationConfig: {
        temperature: opts.temperature ?? 0.2,
        maxOutputTokens: opts.maxTokens ?? 260,
        ...(opts.jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

/**
 * Multi-key, multi-provider AI failover router (Groq / Gemini -> fallback -> OpenRouter).
 * Rotates across comma-separated key pools on 429/5xx/timeouts.
 */
export async function generateTextWithFailover(
  opts: TextGenerationOptions
): Promise<TextGenerationResult | null> {
  const { groqApiKeys, geminiApiKeys, openRouterApiKeys } = getServerEnv();
  let attempts = 0;

  const tryGroq = async (): Promise<TextGenerationResult | null> => {
    if (!GROQ_MODEL) return null;
    for (const key of getRotatedPool("groq", groqApiKeys)) {
      attempts++;
      try {
        const text = await callOpenAiCompatibleText(
          "https://api.groq.com/openai/v1/chat/completions",
          key,
          GROQ_MODEL,
          opts
        );
        if (text) return { text, provider: "groq", attempts };
      } catch {
        // Fail over to next Groq key or next provider
      }
    }
    return null;
  };

  const tryGemini = async (): Promise<TextGenerationResult | null> => {
    for (const key of getRotatedPool("gemini", geminiApiKeys)) {
      attempts++;
      try {
        const text = await callGeminiText(key, opts);
        if (text) return { text, provider: "gemini", attempts };
      } catch {
        // Fail over to next Gemini key or next provider
      }
    }
    return null;
  };

  const primary = opts.preferProvider === "gemini" ? tryGemini : tryGroq;
  const secondary = opts.preferProvider === "gemini" ? tryGroq : tryGemini;

  const primaryRes = await primary();
  if (primaryRes) return primaryRes;

  const secondaryRes = await secondary();
  if (secondaryRes) return secondaryRes;

  // 3. OpenRouter Pool (multi-model fallback)
  for (const key of getRotatedPool("openrouter", openRouterApiKeys)) {
    attempts++;
    try {
      const text = await callOpenAiCompatibleText(
        "https://openrouter.ai/api/v1/chat/completions",
        key,
        "meta-llama/llama-3.3-70b-instruct:free",
        opts,
        {
          "HTTP-Referer": "https://admissionsarthi-ai.vercel.app",
          "X-Title": "AdmissionSarthi AI",
        }
      );
      if (text) return { text, provider: "openrouter", attempts };
    } catch {
      // Exhausted OpenRouter key
    }
  }

  return null;
}

/**
 * Multi-key Gemini Vision failover router for document & certificate OCR checks.
 */
export async function generateVisionJsonWithFailover(params: {
  prompt: string;
  mimeType: string;
  base64Data: string;
  timeoutMs?: number;
}): Promise<string | null> {
  const { geminiApiKeys } = getServerEnv();
  if (!geminiApiKeys.length || !params.base64Data) return null;

  for (const key of getRotatedPool("gemini", geminiApiKeys)) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        GEMINI_MODEL
      )}:generateContent?key=${encodeURIComponent(
        key
      )}`;
      const res = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(params.timeoutMs ?? 9000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: params.prompt },
                {
                  inlineData: {
                    mimeType: params.mimeType || "application/pdf",
                    data: params.base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (rawText) return rawText;
    } catch {
      // Rotate to next Gemini key on 429 or timeout
    }
  }

  return null;
}

function parseSseDeltaLines(
  buffer: string,
  provider: ProviderName
): { tokens: string[]; rest: string } {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const tokens: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const parsed = JSON.parse(payload) as Record<string, unknown>;
      if (provider === "gemini") {
        const candidates = parsed.candidates as
          | Array<{ content?: { parts?: Array<{ text?: string }> } }>
          | undefined;
        const delta = candidates?.[0]?.content?.parts?.[0]?.text;
        if (delta) tokens.push(delta);
      } else {
        const choices = parsed.choices as
          | Array<{ delta?: { content?: string } }>
          | undefined;
        const delta = choices?.[0]?.delta?.content;
        if (delta) tokens.push(delta);
      }
    } catch {
      // Ignore partial JSON frame
    }
  }

  return { tokens, rest };
}

/**
 * Opens an upstream streaming connection across Groq -> Gemini -> OpenRouter pools
 * and returns a clean UTF-8 ReadableStream plus collected text callback.
 */
export async function streamTextWithFailover(
  opts: TextGenerationOptions,
  onCompleteText?: (fullText: string) => Promise<void> | void
): Promise<ReadableStream<Uint8Array> | null> {
  const { groqApiKeys, geminiApiKeys, openRouterApiKeys } = getServerEnv();

  const tryOpenUpstream = async (): Promise<{
    upstream: Response;
    provider: ProviderName;
  } | null> => {
    if (GROQ_MODEL) {
      for (const key of getRotatedPool("groq", groqApiKeys)) {
        try {
          const res = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
              method: "POST",
              signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${key}`,
              },
              body: JSON.stringify({
                model: GROQ_MODEL,
                stream: true,
                max_tokens: opts.maxTokens ?? 260,
                temperature: opts.temperature ?? 0.2,
                messages: [
                  { role: "system", content: opts.systemPrompt },
                  { role: "user", content: opts.userPrompt },
                ],
              }),
            }
          );
          if (res.ok && res.body) return { upstream: res, provider: "groq" };
          const errBody = await res.text().catch(() => "");
          console.warn("[ai-router] Provider stream failed", {
            provider: "groq",
            model: GROQ_MODEL,
            status: res.status,
            error: errBody.replace(/\s+/g, " ").slice(0, 160),
          });
        } catch (err) {
          console.warn("[ai-router] Provider stream exception", {
            provider: "groq",
            model: GROQ_MODEL,
            error: err instanceof Error ? `${err.name}: ${err.message.slice(0, 120)}` : "unknown",
          });
        }
      }
    }

    for (const key of getRotatedPool("gemini", geminiApiKeys)) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            GEMINI_MODEL
          )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
            key
          )}`,
          {
            method: "POST",
            signal: AbortSignal.timeout(Math.max(opts.timeoutMs ?? 20000, 20000)),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: `${opts.systemPrompt}\n\n${opts.userPrompt}` },
                  ],
                },
              ],
              generationConfig: {
                temperature: opts.temperature ?? 0.2,
                maxOutputTokens: opts.maxTokens ?? 260,
              },
            }),
          }
        );
        if (res.ok && res.body) return { upstream: res, provider: "gemini" };
        const errBody = await res.text().catch(() => "");
        console.warn("[ai-router] Provider stream failed", {
          provider: "gemini",
          model: GEMINI_MODEL,
          status: res.status,
          error: errBody.replace(/\s+/g, " ").slice(0, 160),
        });
      } catch (err) {
        console.warn("[ai-router] Provider stream exception", {
          provider: "gemini",
          model: GEMINI_MODEL,
          error: err instanceof Error ? `${err.name}: ${err.message.slice(0, 120)}` : "unknown",
        });
      }
    }

    for (const key of getRotatedPool("openrouter", openRouterApiKeys)) {
      try {
        const res = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
              "HTTP-Referer": "https://admissionsarthi-ai.vercel.app",
              "X-Title": "AdmissionSarthi AI",
            },
            body: JSON.stringify({
              model: OPENROUTER_MODEL,
              stream: true,
              max_tokens: opts.maxTokens ?? 260,
              temperature: opts.temperature ?? 0.2,
              messages: [
                { role: "system", content: opts.systemPrompt },
                { role: "user", content: opts.userPrompt },
              ],
            }),
          }
        );
        if (res.ok && res.body) return { upstream: res, provider: "openrouter" };
        const errBody = await res.text().catch(() => "");
        console.warn("[ai-router] Provider stream failed", {
          provider: "openrouter",
          model: OPENROUTER_MODEL,
          status: res.status,
          error: errBody.replace(/\s+/g, " ").slice(0, 160),
        });
      } catch (err) {
        console.warn("[ai-router] Provider stream exception", {
          provider: "openrouter",
          model: OPENROUTER_MODEL,
          error: err instanceof Error ? `${err.name}: ${err.message.slice(0, 120)}` : "unknown",
        });
      }
    }

    return null;
  };

  const selected = await tryOpenUpstream();
  if (!selected?.upstream.body) return null;

  const reader = selected.upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let sseBuffer = "";
  let accumulated = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            if (sseBuffer.trim()) {
              const { tokens } = parseSseDeltaLines(
                `${sseBuffer}\n`,
                selected.provider
              );
              for (const tok of tokens) {
                accumulated += tok;
                controller.enqueue(encoder.encode(tok));
              }
            }
            if (accumulated.trim() && onCompleteText) {
              await Promise.resolve(onCompleteText(accumulated.trim())).catch(
                () => null
              );
            }
            controller.close();
            return;
          }

          sseBuffer += decoder.decode(value, { stream: true });
          const { tokens, rest } = parseSseDeltaLines(
            sseBuffer,
            selected.provider
          );
          sseBuffer = rest;

          if (tokens.length > 0) {
            for (const tok of tokens) {
              accumulated += tok;
              controller.enqueue(encoder.encode(tok));
            }
            return;
          }
        }
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      reader.cancel().catch(() => null);
    },
  });
}
