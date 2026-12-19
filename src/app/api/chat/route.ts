import { NextRequest, NextResponse } from "next/server";
import { streamTextWithFailover } from "@/lib/ai-router";
import {
  cacheGet,
  cacheSet,
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { Language } from "@/types/edupath";

interface StudentChatContext {
  full_name?: string;
  category?: string;
  income_slab?: string;
  budget_cap?: string;
  home_state?: string;
  gender?: string;
  class_12_status?: string;
  preferred_branches?: string[];
  shortlisted_colleges?: Array<{
    college_name: string;
    branch_name?: string;
    net_annual_fee_inr: number;
    admission_probability?: string;
    official_url?: string;
  }>;
}

function buildChatCacheKey(
  question: string,
  lang: Language,
  ctx?: StudentChatContext
): string {
  const normQ = question.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 140);
  const topCollege = ctx?.shortlisted_colleges?.[0]?.college_name ?? "none";
  const scope = [
    lang,
    ctx?.category || "GEN",
    ctx?.income_slab || "none",
    ctx?.home_state || "IN",
    topCollege,
  ].join("|");
  return `chat:v2:${scope}:${normQ}`;
}

function createTextStream(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
}

function fallbackAdmissionAnswer(
  question: string,
  lang: Language,
  ctx?: StudentChatContext
): string {
  const q = question.toLowerCase();
  const profileNote =
    ctx?.category || ctx?.home_state
      ? lang === "hi"
        ? ` (आपकी प्रोफाइल: ${ctx.category || "GEN"}, राज्य: ${
            ctx.home_state || "India"
          }, आय स्लैब: ${ctx.income_slab || "चयनित"}, बजट: ${
            ctx.budget_cap || "फ्लेक्सिबल"
          })`
        : ` (Based on your saved profile: ${ctx.category || "GEN"}, State: ${
            ctx.home_state || "India"
          }, Income Slab: ${ctx.income_slab || "selected"}, Budget: ${
            ctx.budget_cap || "flexible"
          })`
      : "";

  const topCollege = ctx?.shortlisted_colleges?.[0];
  if (
    (q.includes("college") ||
      q.includes("shortlist") ||
      q.includes("fee") ||
      q.includes("कॉलेज") ||
      q.includes("फीस")) &&
    topCollege
  ) {
    return lang === "hi"
      ? `आपका शीर्ष मैच ${topCollege.college_name} (${
          topCollege.branch_name || "B.Tech"
        }) है जिसकी अनुमानित नेट वार्षिक फीस ₹${topCollege.net_annual_fee_inr.toLocaleString(
          "en-IN"
        )} और संभावना "${topCollege.admission_probability || "Moderate"}" है।${profileNote} कृपया अंतिम पुष्टि आधिकारिक कॉलेज वेबसाइट (${
          topCollege.official_url || "कॉलेज पोर्टल"
        }) पर अवश्य करें।`
      : `Your #1 shortlist match is ${topCollege.college_name} (${
          topCollege.branch_name || "B.Tech"
        }) with an estimated net annual fee of ₹${topCollege.net_annual_fee_inr.toLocaleString(
          "en-IN"
        )} (${topCollege.admission_probability || "Moderate"} probability).${profileNote} Always verify final fees directly on ${
          topCollege.official_url || "the official college portal"
        }.`;
  }

  if (q.includes("tfw") || q.includes("tuition") || q.includes("फीस माफी")) {
    const incomeMatches =
      ctx?.income_slab === "0_1L" ||
      ctx?.income_slab === "1L_2_5L" ||
      ctx?.income_slab === "2_5L_5L" ||
      ctx?.income_slab === "5L_8L";
    return lang === "hi"
      ? `TFW (Tuition Fee Waiver) ≤ ₹8 लाख वार्षिक आय वाले परिवारों के लिए है।${
          incomeMatches
            ? " आपकी चयनित आय स्लैब TFW के अनुकूल दिख रही है।"
            : ""
        }${profileNote}`
      : `TFW (Tuition Fee Waiver) applies when annual family income is ≤ ₹8,00,000, waiving full tuition in participating state counselling colleges.${
          incomeMatches ? " Your selected income slab appears eligible for TFW!" : ""
        }${profileNote}`;
  }

  if (q.includes("mmvy") || q.includes("medhavi")) {
    return lang === "hi"
      ? `MP MMVY छात्रवृत्ति के लिए MP मूल निवासी, ₹6 लाख तक आय, MPBSE ≥70% (या CBSE/ICSE ≥85%) और JEE CRL रैंक ≤ 1.5 लाख होना चाहिए।${profileNote}`
      : `MP MMVY covers tuition for MP domicile students with family income ≤ ₹6,00,000, ≥70% in MPBSE (or ≥85% CBSE/ICSE), and JEE CRL rank ≤ 1.5 Lakh.${profileNote}`;
  }

  if (
    q.includes("female") ||
    q.includes("girl") ||
    q.includes("pragati") ||
    q.includes("sakhi") ||
    q.includes("महिला") ||
    q.includes("छात्रा")
  ) {
    return lang === "hi"
      ? `Sakhi शील्ड के तहत छात्राओं को NIT/IIIT में 20% Female Supernumerary कोटा और ≤ ₹8 लाख आय पर AICTE Pragati (₹50,000/वर्ष) का लाभ मिलता है।${profileNote}`
      : `Under our Sakhi Shield, female candidates qualify for 20% Female Supernumerary seats in NITs/IIITs and AICTE Pragati Scholarship (₹50,000/yr for income ≤ ₹8 Lakh).${profileNote}`;
  }

  if (
    q.includes("upload") ||
    q.includes("pdf") ||
    q.includes("otp") ||
    q.includes("certificate") ||
    q.includes("दस्तावेज़") ||
    q.includes("प्रमाणपत्र")
  ) {
    return lang === "hi"
      ? "AdmissionSarthi AI पूर्णतः Zero-Document मॉडल पर चलता है — यहाँ कोई फोटो, हस्ताक्षर, आधार या PDF अपलोड करने की आवश्यकता नहीं है। केवल अपना रैंक/पर्सेंटाइल दर्ज करें, Google से लॉगिन करें और मुफ़्त Telegram अलर्ट चालू करें।"
      : "AdmissionSarthi AI follows a Zero-Document model — you never need to upload photos, signatures, Aadhaar, or PDF marksheets here. Simply enter your exam rank/percentile, sign in with Google, and enable free Telegram deadline alerts.";
  }

  return lang === "hi"
    ? `मैं 24×7 आपकी प्रोफाइल के अनुसार सहायता के लिए उपलब्ध हूँ।${profileNote} आप TFW, MMVY, Sakhi कोटा, शॉर्टलिस्टेड कॉलेज फीस या Telegram अलर्ट के बारे में पूछ सकते हैं।`
    : `I am your 24×7 Profile-Aware AI Sarthi!${profileNote} Ask me about TFW/MMVY eligibility, Sakhi quota, your shortlisted colleges, or Telegram alerts.`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      question?: string;
      lang?: Language;
      studentContext?: StudentChatContext;
      stream?: boolean;
    };
    const question = body?.question?.trim();
    const lang: Language = body?.lang === "hi" ? "hi" : "en";
    const ctx = body?.studentContext;
    const wantsStream = body?.stream !== false;

    if (!question) {
      return NextResponse.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    // 1. Sliding-window per-user rate limit (30 messages/min)
    const clientKey = getClientIdentifier(req, "chat");
    const rl = await checkRateLimit(clientKey, 30, 60);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, lang);
    }

    // 2. Hot-cache lookup (2-hour TTL for frequent identical admission questions)
    const cacheKey = buildChatCacheKey(question, lang, ctx);
    const cachedReply = await cacheGet<string>(cacheKey);
    if (cachedReply) {
      if (wantsStream) {
        return new Response(createTextStream(cachedReply), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Sarthi-Cache": "HIT",
          },
        });
      }
      return NextResponse.json({ answer: cachedReply, cached: true });
    }

    const contextSummary = ctx
      ? `Saved Student Context -> State: ${ctx.home_state || "Unknown"}, Category: ${
          ctx.category || "GEN"
        }, Gender: ${ctx.gender || "Unspecified"}, Income Slab: ${
          ctx.income_slab || "Unspecified"
        }, Budget Cap: ${ctx.budget_cap || "Unspecified"}, Class 12: ${
          ctx.class_12_status || "Unspecified"
        }, Branches: ${(ctx.preferred_branches || []).join(", ") || "Any"}, Top Shortlisted Colleges: ${
          (ctx.shortlisted_colleges || [])
            .slice(0, 5)
            .map(
              (c) =>
                `${c.college_name} (Net Fee ₹${c.net_annual_fee_inr}/yr, Prob: ${
                  c.admission_probability || "Moderate"
                })`
            )
            .join("; ") || "Not matched yet"
        }.`
      : "No saved student profile yet.";

    const systemPrompt = `You are AdmissionSarthi AI, a 24x7 self-service Indian engineering admission assistant (JEE, MP DTE, TFW, MMVY, AICTE Pragati, CLC Spot Rounds). Never promise human phone callbacks. Use the saved student context below to personalize answers accurately and advise verifying final fees/cutoffs on official college portals. Answer concisely in ${
      lang === "hi" ? "Hindi (Devanagari)" : "English"
    } in 2-4 sentences.\n\n${contextSummary}`;

    // 3. Multi-provider streaming response (Groq -> Gemini -> OpenRouter)
    if (wantsStream) {
      const stream = await streamTextWithFailover(
        {
          systemPrompt,
          userPrompt: question,
          maxTokens: 240,
          timeoutMs: 8000,
        },
        async (fullText) => {
          await cacheSet(cacheKey, fullText, 7200);
        }
      );

      if (stream) {
        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "X-Sarthi-Cache": "MISS",
          },
        });
      }
    }

    // 4. Instant deterministic fallback (never crashes even if all external LLMs are busy)
    const fallback = fallbackAdmissionAnswer(question, lang, ctx);
    await cacheSet(cacheKey, fallback, 3600);

    if (wantsStream) {
      return new Response(createTextStream(fallback), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Sarthi-Cache": "FALLBACK",
        },
      });
    }

    return NextResponse.json({ answer: fallback });
  } catch {
    return NextResponse.json(
      { error: "Chat helper unavailable." },
      { status: 500 }
    );
  }
}
