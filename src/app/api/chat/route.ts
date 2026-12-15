import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { Language } from "@/types/edupath";

function fallbackAdmissionAnswer(question: string, lang: Language): string {
  const q = question.toLowerCase();
  if (q.includes("tfw") || q.includes("fee") || q.includes("tuition")) {
    return lang === "hi"
      ? "TFW (Tuition Fee Waiver) के लिए वार्षिक पारिवारिक आय ₹8 लाख से कम होनी चाहिए। इससे MP DTE और कई राज्य काउंसलिंग में ट्यूशन फीस लगभग शून्य हो जाती है।"
      : "TFW (Tuition Fee Waiver) applies when annual family income is ≤ ₹8,00,000, waiving nearly 100% of tuition fees in MP DTE and participating state colleges.";
  }
  if (q.includes("mmvy") || q.includes("medhavi")) {
    return lang === "hi"
      ? "MP MMVY छात्रवृत्ति के लिए MP मूल निवासी, ₹6 लाख तक आय, MPBSE में ≥70% (या CBSE/ICSE में ≥85%) और JEE CRL रैंक ≤ 1.5 लाख होना आवश्यक है।"
      : "MP MMVY covers full tuition for Madhya Pradesh domicile students with family income ≤ ₹6,00,000, ≥70% in MPBSE (or ≥85% in CBSE/ICSE), and JEE CRL rank ≤ 1.5 Lakh.";
  }
  if (q.includes("female") || q.includes("girl") || q.includes("pragati")) {
    return lang === "hi"
      ? "छात्राओं को NIT/IIIT में 20% Female Supernumerary कोटा और ≤ ₹8 लाख आय पर AICTE Pragati (₹50,000/वर्ष) छात्रवृत्ति मिलती है।"
      : "Female candidates unlock Supernumerary seats in NITs/IIITs plus AICTE Pragati Scholarship (₹50,000/yr for family income ≤ ₹8 Lakh).";
  }
  if (q.includes("clc") || q.includes("spot")) {
    return lang === "hi"
      ? "CLC / Spot Round खाली सीटों पर सीधा एडमिशन देता है। AdmissionSarthi AI आपका प्री-फिल्ड CLC फॉर्म PDF तैयार कर नोडल अधिकारी से संपर्क करता है।"
      : "CLC / Spot Rounds fill vacant seats directly at the institute level. AdmissionSarthi AI monitors vacancies and generates a pre-filled CLC Spot Application PDF automatically.";
  }
  return lang === "hi"
    ? "बस एक बार अपना फॉर्म भरें — AdmissionSarthi AI आपकी पात्रता (TFW, MMVY, Female Quota), चॉइस-फिलिंग और कॉलेज आउटरीच अपने आप संभाल लेगा।"
    : "Submit your onboarding details once — AdmissionSarthi AI automatically verifies TFW/MMVY/Female quotas, builds your choice list, and notifies you only for final approvals.";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { question?: string; lang?: Language };
    const question = body?.question?.trim();
    const lang: Language = body?.lang === "hi" ? "hi" : "en";

    if (!question) {
      return NextResponse.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    const { groqApiKey } = getServerEnv();
    if (groqApiKey && !groqApiKey.includes("your_")) {
      try {
        const res = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            signal: AbortSignal.timeout(4500),
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${groqApiKey}`,
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              max_tokens: 180,
              messages: [
                {
                  role: "system",
                  content: `You are AdmissionSarthi AI Helper for Indian Class 12 PCM engineering admissions (JEE, MP DTE, TFW, MMVY, Female Supernumerary, CLC Spot Rounds). Answer concisely in ${
                    lang === "hi" ? "Hindi (Devanagari)" : "English"
                  } in under 3 sentences.`,
                },
                { role: "user", content: question },
              ],
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const reply = data.choices?.[0]?.message?.content?.trim();
          if (reply) return NextResponse.json({ answer: reply });
        }
      } catch {
        // Fallback smoothly on timeout or rate limit
      }
    }

    return NextResponse.json({
      answer: fallbackAdmissionAnswer(question, lang),
    });
  } catch {
    return NextResponse.json(
      { error: "Chat helper unavailable." },
      { status: 500 }
    );
  }
}
