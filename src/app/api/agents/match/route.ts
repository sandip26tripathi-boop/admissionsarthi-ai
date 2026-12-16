import { NextRequest, NextResponse } from "next/server";
import { computeAutoAdmissionResult } from "@/lib/match-engine";
import { getExamCalendarStore, recordStudentLead } from "@/lib/lead-store";
import { getServerEnv } from "@/lib/env";
import { StudentProfile } from "@/types/edupath";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      profile?: StudentProfile;
      docsCount?: number;
    };
    if (!body?.profile) {
      return NextResponse.json(
        { error: "Student profile is required." },
        { status: 400 }
      );
    }

    const calendar = getExamCalendarStore();
    const result = computeAutoAdmissionResult(body.profile, calendar);
    await recordStudentLead(body.profile, result, body.docsCount ?? 1);

    const { groqApiKey } = getServerEnv();
    if (groqApiKey && !groqApiKey.includes("your_")) {
      try {
        await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          signal: AbortSignal.timeout(4500),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            max_tokens: 100,
            messages: [
              {
                role: "system",
                content:
                  "Verify quota & exam readiness silently for AdmissionSarthi AI.",
              },
              {
                role: "user",
                content: `ID: ${result.sarthiApplicationId}, Status: ${body.profile.class_12_status}/${body.profile.jee_status}`,
              },
            ],
          }),
        });
      } catch {
        // Graceful timeout/rate-limit fallback under high traffic
      }
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to execute autonomous admission pipeline." },
      { status: 500 }
    );
  }
}
