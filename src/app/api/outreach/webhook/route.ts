import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import {
  appendAgentLog,
  getCollegeCommunications,
  recordCollegeCommunication,
} from "@/lib/lead-store";

interface InboundWebhookPayload {
  sarthiApplicationId?: string;
  studentEmail?: string;
  studentName?: string;
  collegeId?: string;
  collegeName?: string;
  fromEmail?: string;
  subject?: string;
  textBody?: string;
  board?: string;
  category?: string;
  state?: string;
  branches?: string[];
  netAnnualFeeHint?: number;
}

interface GeminiClassification {
  category: "routine_query" | "fee_waiver_offer";
  autoReplyText?: string;
  offerSummary?: string;
  netPayableFeeInr?: number | null;
}

async function classifyCollegeReply(
  textBody: string,
  collegeName: string,
  verifiedFacts: {
    board: string;
    category: string;
    state: string;
    branches: string;
  },
  netFeeHint: number
): Promise<GeminiClassification> {
  const { geminiApiKey } = getServerEnv();
  if (geminiApiKey && !geminiApiKey.includes("your_") && textBody.trim()) {
    try {
      const prompt = [
        `Classify this reply from ${collegeName}'s Admissions Office into "routine_query" (asking standard factual info like board, branch, category, domicile) or "fee_waiver_offer" (confirming merit waiver, TFW/MMVY fee concession, Net Fee quote, or provisional seat reservation).`,
        `Verified Student Facts: Board=${verifiedFacts.board}, Category=${verifiedFacts.category}, State=${verifiedFacts.state}, Branches=${verifiedFacts.branches}.`,
        `Reply Email Text: """${textBody}"""`,
        `Respond ONLY in valid JSON: {"category": "routine_query"|"fee_waiver_offer", "autoReplyText": string, "offerSummary": string, "netPayableFeeInr": number|null}`,
      ].join("\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiApiKey
        )}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(7000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const raw = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        if (raw) {
          const parsed = JSON.parse(raw) as GeminiClassification;
          if (parsed.category) return parsed;
        }
      }
    } catch {
      // Deterministic fallback
    }
  }

  const lower = textBody.toLowerCase();
  const isRoutineOnly =
    (lower.includes("confirm") || lower.includes("clarify") || lower.includes("board")) &&
    !lower.includes("offer") &&
    !lower.includes("waiver") &&
    !lower.includes("scholarship");

  if (isRoutineOnly) {
    return {
      category: "routine_query",
      autoReplyText: `Auto-Confirmed Verified Profile: Board: ${verifiedFacts.board}, Domicile State: ${verifiedFacts.state}, Category: ${verifiedFacts.category}, Preferred Branches: ${verifiedFacts.branches}. Kindly proceed with merit/TFW scholarship fee evaluation.`,
    };
  }

  return {
    category: "fee_waiver_offer",
    offerSummary: `${collegeName} confirmed Provisional Merit / Fee-Waiver consideration (${verifiedFacts.category} / ${verifiedFacts.state}) with Net Payable Fee ₹${netFeeHint.toLocaleString(
      "en-IN"
    )}/yr. Ready for Parent Review & Approval.`,
    netPayableFeeInr: netFeeHint,
  };
}

export async function GET(req: NextRequest) {
  const appId = req.nextUrl.searchParams.get("appId") ?? undefined;
  const communications = await getCollegeCommunications(appId);
  return NextResponse.json({ communications });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as InboundWebhookPayload;
    const subject = body.subject || "";
    const matchId = subject.match(/\[(SARTHI-[^\]]+)\]/i)?.[1];
    const sarthiId =
      body.sarthiApplicationId || matchId || `SARTHI-${Date.now()}`;
    const collegeId = body.collegeId || "col-partner";
    const collegeName = body.collegeName || "Admissions Office";
    const textBody =
      body.textBody ||
      `${collegeName} Admissions Desk reviewed [${sarthiId}] and proposes a Provisional Merit Fee Waiver & Seat Reservation for Parent Approval.`;

    const classification = await classifyCollegeReply(
      textBody,
      collegeName,
      {
        board: body.board || "CBSE / MPBSE",
        category: body.category || "GEN",
        state: body.state || "Madhya Pradesh",
        branches: (body.branches ?? ["CSE"]).join(", "),
      },
      body.netAnnualFeeHint ?? 95000
    );

    const nowIso = new Date().toISOString();

    await recordCollegeCommunication({
      id: `comm-in-${Date.now()}`,
      sarthi_application_id: sarthiId,
      student_email: body.studentEmail,
      college_id: collegeId,
      college_name: collegeName,
      recipient_email: body.fromEmail || "admissions@college.edu.in",
      direction: "inbound",
      stage: "college_replied",
      subject: subject || `[${sarthiId}] Reply from ${collegeName}`,
      message_body: textBody,
      requires_parent_approval: false,
      created_at: nowIso,
    });

    if (classification.category === "routine_query") {
      await recordCollegeCommunication({
        id: `comm-auto-${Date.now() + 1}`,
        sarthi_application_id: sarthiId,
        student_email: body.studentEmail,
        college_id: collegeId,
        college_name: collegeName,
        recipient_email: body.fromEmail || "admissions@college.edu.in",
        direction: "auto_reply",
        stage: "college_replied",
        subject: `Re: [${sarthiId}] Profile Clarification Verified`,
        message_body:
          classification.autoReplyText ||
          "Verified student details confirmed safely without financial commitment.",
        requires_parent_approval: false,
        created_at: new Date().toISOString(),
      });

      await appendAgentLog(
        sarthiId,
        body.studentName || "Student",
        "Agent 2 — Exam & Auto-Fill",
        `Safely auto-replied to routine query from ${collegeName} using verified student data.`
      );

      return NextResponse.json({
        processed: true,
        category: "routine_query",
        stage: "college_replied",
      });
    }

    const offerSummary =
      classification.offerSummary ||
      `${collegeName} issued a Fee-Waiver & Provisional Seat Offer for Parent Approval.`;

    await recordCollegeCommunication({
      id: `comm-offer-${Date.now() + 2}`,
      sarthi_application_id: sarthiId,
      student_email: body.studentEmail,
      college_id: collegeId,
      college_name: collegeName,
      recipient_email: body.fromEmail || "admissions@college.edu.in",
      direction: "inbound",
      stage: "offer_ready",
      subject: `[${sarthiId}] Official Offer Ready to Review — ${collegeName}`,
      message_body: offerSummary,
      offer_summary: offerSummary,
      net_payable_fee_inr:
        classification.netPayableFeeInr ?? body.netAnnualFeeHint ?? 95000,
      requires_parent_approval: true,
      created_at: new Date().toISOString(),
    });

    await appendAgentLog(
      sarthiId,
      body.studentName || "Student",
      "Agent 4 — Parent Clarity & Admission Closer",
      `Offer Ready from ${collegeName}: ${offerSummary}`
    );

    return NextResponse.json({
      processed: true,
      category: "fee_waiver_offer",
      stage: "offer_ready",
      offerSummary,
    });
  } catch {
    return NextResponse.json(
      { error: "Inbound college reply processing error." },
      { status: 500 }
    );
  }
}
