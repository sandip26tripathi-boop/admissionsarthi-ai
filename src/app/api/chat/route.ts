import { NextRequest, NextResponse } from "next/server";
import { streamTextWithFailover } from "@/lib/ai-router";
import { getLiveCatalogBundle } from "@/lib/catalog-service";
import { getServerEnv } from "@/lib/env";
import {
  cacheGet,
  cacheSet,
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { Language, CollegeCatalogItem } from "@/types/edupath";

export const maxDuration = 30;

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
  return `chat:v6:${scope}:${normQ}`;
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

const HINGLISH_CUE_RE =
  /\b(kitni|kitna|kitne|kya|hai|hain|kaise|kab|kahan|milega|milegi|batao|chahiye|nahi|mera|meri|mere|hogi|hota|kaisa|kaisi)\b/i;

function detectEffectiveLanguage(question: string, requestedLang: Language): Language {
  if (requestedLang === "hi") return "hi";
  if (/[\u0900-\u097F]/.test(question)) return "hi";
  if (HINGLISH_CUE_RE.test(question)) return "hi";
  return "en";
}

function fallbackAdmissionAnswer(
  question: string,
  lang: Language,
  ctx?: StudentChatContext,
  matchedCatalog: CollegeCatalogItem[] = []
): string {
  const q = question.toLowerCase();
  const effectiveLang = detectEffectiveLanguage(question, lang);
  const profileNote =
    ctx?.category || ctx?.home_state
      ? effectiveLang === "hi"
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

  // Priority 1: Answer directly about a specifically matched college from the live catalog
  const matchedCollege = matchedCatalog[0];
  if (matchedCollege) {
    const colName = matchedCollege.short_name || matchedCollege.name_en;
    const tuition = matchedCollege.annual_tuition_fee_inr.toLocaleString("en-IN");
    const hostel = matchedCollege.hostel_fee_annual_inr.toLocaleString("en-IN");
    const officialUrl =
      matchedCollege.official_website ||
      matchedCollege.official_url ||
      "the official college portal";
    const examLabel = matchedCollege.exam_name || "JEE Main";
    const hasCutoff =
      matchedCollege.closing_rank_gen && matchedCollege.closing_rank_gen > 0;
    const cutoffHi = hasCutoff
      ? ` ${matchedCollege.branch_code || "B.Tech"} (${examLabel}) की अनुमानित GEN कट-ऑफ ~${matchedCollege.closing_rank_gen.toLocaleString(
          "en-IN"
        )} है।`
      : "";
    const cutoffEn = hasCutoff
      ? ` Approx ${matchedCollege.branch_code || "B.Tech"} (${examLabel}) GEN cutoff baseline is ~${matchedCollege.closing_rank_gen.toLocaleString(
          "en-IN"
        )}.`
      : "";

    return effectiveLang === "hi"
      ? `${colName} (${matchedCollege.city}, ${matchedCollege.state}) की अनुमानित ट्यूशन फीस ~₹${tuition}/वर्ष और हॉस्टल फीस ~₹${hostel}/वर्ष है।${cutoffHi} ये केवल संदर्भ अनुमान हैं — कृपया अंतिम फीस व कट-ऑफ की पुष्टि आधिकारिक वेबसाइट (${officialUrl}) पर अवश्य करें।`
      : `${colName} (${matchedCollege.city}, ${matchedCollege.state}) has an approximate tuition fee of ~₹${tuition}/yr and hostel fee of ~₹${hostel}/yr.${cutoffEn} These are approximate reference estimates — please verify final fees and cutoffs on ${officialUrl}.`;
  }

  // Priority 2: Fall back to #1 shortlisted match only when no specific college was asked about
  const topCollege = ctx?.shortlisted_colleges?.[0];
  if (
    (q.includes("college") ||
      q.includes("shortlist") ||
      q.includes("fee") ||
      q.includes("कॉलेज") ||
      q.includes("फीस")) &&
    topCollege
  ) {
    return effectiveLang === "hi"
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
    return effectiveLang === "hi"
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
    return effectiveLang === "hi"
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
    return effectiveLang === "hi"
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
    return effectiveLang === "hi"
      ? "AdmissionSarthi AI पूर्णतः Zero-Document मॉडल पर चलता है — यहाँ कोई फोटो, हस्ताक्षर, आधार या PDF अपलोड करने की आवश्यकता नहीं है। केवल अपना रैंक/पर्सेंटाइल दर्ज करें, Google से लॉगिन करें और मुफ़्त Telegram अलर्ट चालू करें।"
      : "AdmissionSarthi AI follows a Zero-Document model — you never need to upload photos, signatures, Aadhaar, or PDF marksheets here. Simply enter your exam rank/percentile, sign in with Google, and enable free Telegram deadline alerts.";
  }

  return effectiveLang === "hi"
    ? `मैं 24×7 आपकी प्रोफाइल के अनुसार सहायता के लिए उपलब्ध हूँ।${profileNote} आप TFW, MMVY, Sakhi कोटा, शॉर्टलिस्टेड कॉलेज फीस या Telegram अलर्ट के बारे में पूछ सकते हैं।`
    : `I am your 24×7 Profile-Aware AI Sarthi!${profileNote} Ask me about TFW/MMVY eligibility, Sakhi quota, your shortlisted colleges, or Telegram alerts.`;
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const prev = Array.from({ length: n + 1 }, (_, i) => i);
  const curr = new Array<number>(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > 2) return 3;
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function splitWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function tokenMatchKind(
  token: string,
  targetWords: string[],
  rawTarget: string
): "exact" | "fuzzy" | "none" {
  if (rawTarget.includes(token)) return "exact";
  if (token.length < 5) return "none";
  const maxDist = token.length >= 7 ? 2 : 1;
  for (const w of targetWords) {
    if (w.length < 4) continue;
    if (levenshteinDistance(token, w) <= maxDist) return "fuzzy";
  }
  return "none";
}

const COLLEGE_ALIAS_MAP: Record<string, string> = {
  iitb: "iit bombay",
  iitd: "iit delhi",
  iitm: "iit madras",
  iitk: "iit kanpur",
  iitkgp: "iit kharagpur",
  iitr: "iit roorkee",
  iitg: "iit guwahati",
  iith: "iit hyderabad",
};

async function findMatchingCatalogSummary(
  question: string,
  _ctx?: StudentChatContext
): Promise<{
  summary: string;
  colleges: CollegeCatalogItem[];
  catalogTotalColleges: number;
  catalogSource: string;
}> {
  let qLower = question.toLowerCase();
  for (const [alias, expanded] of Object.entries(COLLEGE_ALIAS_MAP)) {
    if (new RegExp(`\\b${alias}\\b`, "i").test(qLower)) {
      qLower = `${qLower} ${expanded}`;
    }
  }
  void _ctx;

  // Extract meaningful search tokens (>= 3 chars, excluding common generic/Hinglish words)
  const stopWords = new Set([
    "the", "and", "for", "with", "about", "what", "which", "how", "can", "are",
    "tell", "best", "top", "good", "college", "colleges", "engineering", "btech",
    "fee", "fees", "cutoff", "cutoffs", "rank", "branch", "admission", "hostel",
    "india", "state", "govt", "private", "please", "give", "show", "have", "from",
    "kitni", "kitna", "kitne", "kya", "hai", "hain", "kaise", "kab", "kahan",
    "batao", "chahiye", "milega", "milegi", "nahi",
  ]);
  const genericPrefixTokens = new Set(["iit", "nit", "iiit", "bits", "iiitdm"]);
  const tokens = Array.from(
    new Set(
      qLower
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((tok) => tok.length >= 3 && !stopWords.has(tok))
    )
  );
  if (tokens.length === 0) {
    return {
      summary: "",
      colleges: [],
      catalogTotalColleges: -1,
      catalogSource: "skipped_no_tokens",
    };
  }

  try {
    const bundle = await getLiveCatalogBundle();
    const seen = new Set<string>();
    const matches: Array<{ score: number; summary: string; college: CollegeCatalogItem }> = [];

    for (const col of bundle.colleges) {
      const nameLower = (col.name_en || "").toLowerCase();
      const nameHiLower = (col.name_hi || "").toLowerCase();
      const shortLower = (col.short_name || "").toLowerCase();

      const cityLower = (col.city || "").toLowerCase();
      const stateLower = (col.state || "").toLowerCase();
      const dedupeKey = shortLower || nameLower;
      if (!dedupeKey || seen.has(dedupeKey)) continue;

      const shortWords = splitWords(shortLower);
      const nameWords = splitWords(nameLower);
      const cityWords = splitWords(cityLower);
      const stateWords = splitWords(stateLower);

      let score = 0;
      if (shortLower && qLower.includes(shortLower)) {
        score += 10;
      } else if (nameHiLower && qLower.includes(nameHiLower)) {
        score += 10;
      }
      for (const tok of tokens) {
        const isPrefix = genericPrefixTokens.has(tok);
        const shortHit = tokenMatchKind(tok, shortWords, shortLower);
        if (shortHit === "exact") {
          score += isPrefix ? 2 : 4;
          continue;
        }
        if (shortHit === "fuzzy" && !isPrefix) {
          score += 3;
          continue;
        }
        const nameHit = tokenMatchKind(tok, nameWords, nameLower);
        if (nameHit === "exact") {
          score += isPrefix ? 1 : 3;
          continue;
        }
        if (nameHit === "fuzzy" && !isPrefix) {
          score += 2;
          continue;
        }
        const cityHit = tokenMatchKind(tok, cityWords, cityLower);
        if (cityHit !== "none") {
          score += cityHit === "exact" ? 2 : 1;
          continue;
        }
        const stateHit = tokenMatchKind(tok, stateWords, stateLower);
        if (stateHit !== "none") {
          score += 1;
        }
      }

      if (score >= 3) {
        seen.add(dedupeKey);
        const cutoffText =
          col.closing_rank_gen && col.closing_rank_gen > 0
            ? `, ${col.branch_code || "B.Tech"} (${col.exam_name || "JEE Main"}) GEN Closing Rank: ${col.closing_rank_gen.toLocaleString("en-IN")}`
            : "";
        const nirfText =
          col.nirf_rank !== null && col.nirf_rank !== undefined
            ? `, NIRF Rank: ${col.nirf_rank}`
            : "";
        const placementText =
          col.three_year_placement_pct && col.three_year_placement_pct > 0
            ? `, Placement: ${col.three_year_placement_pct}%`
            : "";
        matches.push({
          score,
          college: col,
          summary: `${col.short_name || col.name_en} [Full Name: ${col.name_en}; City: ${col.city}, ${col.state}; Type: ${col.college_type}; Annual Tuition Fee: ₹${col.annual_tuition_fee_inr.toLocaleString("en-IN")}/yr; Annual Hostel Fee: ₹${col.hostel_fee_annual_inr.toLocaleString("en-IN")}/yr${nirfText}${placementText}${cutoffText}; Official Portal: ${col.official_website || col.official_url || "verify officially"}]`,
        });
      }
    }

    const top3 = matches.sort((a, b) => b.score - a.score).slice(0, 3);

    return {
      summary:
        top3.length > 0
          ? `Live Catalog Matches (approximate reference data): ${top3
              .map((m) => m.summary)
              .join("; ")}.`
          : "",
      colleges: top3.map((m) => m.college),
      catalogTotalColleges: bundle.colleges.length,
      catalogSource: bundle.source,
    };
  } catch (err) {
    console.warn("[/api/chat] findMatchingCatalogSummary failed:", {
      error: err instanceof Error ? err.message : String(err),
    });
    return {
      summary: "",
      colleges: [],
      catalogTotalColleges: 0,
      catalogSource: "error",
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      question?: string;
      lang?: Language;
      studentContext?: StudentChatContext;
      stream?: boolean;
    };
    const question =
      typeof body?.question === "string" ? body.question.trim().slice(0, 500) : "";
    const lang: Language = body?.lang === "hi" ? "hi" : "en";
    const ctx = body?.studentContext;
    const wantsStream = body?.stream !== false;

    if (!question) {
      return NextResponse.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    // 1. Sliding-window per-user rate limit (15 messages/min for pilot)
    const clientKey = getClientIdentifier(req, "chat");
    const rl = await checkRateLimit(clientKey, 15, 60);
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

    const effectiveLang = detectEffectiveLanguage(question, lang);
    const catalogMatch = await findMatchingCatalogSummary(question, ctx);
    const topMatched = catalogMatch.colleges[0];
    console.info("[/api/chat] Catalog grounding check", {
      catalogSource: catalogMatch.catalogSource,
      catalogTotalColleges: catalogMatch.catalogTotalColleges,
      matchedCatalogCount: catalogMatch.colleges.length,
      matchedTopCollege: topMatched?.short_name ?? topMatched?.name_en ?? null,
      matchedTuitionFee: topMatched?.annual_tuition_fee_inr ?? null,
      matchedHostelFee: topMatched?.hostel_fee_annual_inr ?? null,
    });
    const catalogContext = catalogMatch.summary;
    const systemPrompt = `You are AdmissionSarthi AI, a 24x7 self-service Indian engineering admission assistant.
Strict rules:
1. Answer ONLY questions about Indian engineering admissions, JEE Main, MP DTE / JoSAA / CSAB counselling, college fees, cutoffs, scholarships (TFW, MMVY, AICTE Pragati), CLC/Spot Rounds, and how to use AdmissionSarthi AI.
2. For ANY off-topic question (homework, coding, movies, politics, general chat, jokes, etc.), politely decline in 1 short sentence in ${
      effectiveLang === "hi" ? "Hindi (Devanagari)" : "English"
    } and redirect back to engineering admissions.
3. Never promise human phone callbacks.
4. When a college appears in "Live Catalog Matches" below, use ONLY those exact provided database numbers for Annual Tuition Fee, Annual Hostel Fee, NIRF Rank, Placement %, and Cutoff Rank — NEVER invent, override, or estimate different numbers from memory. Briefly note that figures are approximate reference data and must be verified on the official portal.
5. Keep answers concise (2-4 sentences) in ${
      effectiveLang === "hi" ? "Hindi (Devanagari)" : "English"
    }.

${contextSummary}${catalogContext ? `\n${catalogContext}` : ""}`;

    // 3. Multi-provider streaming response (Groq -> Gemini -> OpenRouter)
    if (wantsStream) {
      const stream = await streamTextWithFailover(
        {
          systemPrompt,
          userPrompt: question,
          maxTokens: 240,
          timeoutMs: 20000,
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
    const { groqApiKeys, geminiApiKeys, openRouterApiKeys } = getServerEnv();
    const totalKeys =
      groqApiKeys.length + geminiApiKeys.length + openRouterApiKeys.length;
    console.warn(
      "[/api/chat] Falling back to deterministic answer.",
      {
        reason:
          totalKeys === 0
            ? "missing_all_llm_keys"
            : "all_providers_failed_or_timed_out",
        providersConfigured: {
          groqKeys: groqApiKeys.length,
          geminiKeys: geminiApiKeys.length,
          openRouterKeys: openRouterApiKeys.length,
        },
        lang: effectiveLang,
        catalogTotalColleges: catalogMatch.catalogTotalColleges,
        catalogSource: catalogMatch.catalogSource,
        matchedCatalogCount: catalogMatch.colleges.length,
        matchedTopCollege: catalogMatch.colleges[0]?.short_name ?? null,
      }
    );
    const fallback = fallbackAdmissionAnswer(
      question,
      effectiveLang,
      ctx,
      catalogMatch.colleges
    );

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
