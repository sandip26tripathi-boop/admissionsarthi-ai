import { NextRequest, NextResponse } from "next/server";
import { computeAutoAdmissionResult } from "@/lib/match-engine";
import { getServerEnv } from "@/lib/env";
import { StudentProfile } from "@/types/edupath";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { profile?: StudentProfile };
    if (!body?.profile) {
      return NextResponse.json(
        { error: "Student profile is required." },
        { status: 400 }
      );
    }

    const result = computeAutoAdmissionResult(body.profile);
    const { groqApiKey } = getServerEnv();

    if (groqApiKey && !groqApiKey.includes("your_")) {
      try {
        await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            max_tokens: 120,
            messages: [
              {
                role: "system",
                content:
                  "Verify quota & exam readiness silently for AdmissionSarthi AI.",
              },
              {
                role: "user",
                content: `ID: ${result.sarthiApplicationId}, Status: ${body.profile.class_12_status}/${body.profile.jee_status}, Quotas: ${result.unlockedQuotas.join(", ")}`,
              },
            ],
          }),
        });
      } catch {
        // Silent fallback when optional LLM key check fails
      }
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to activate autonomous admission engine." },
      { status: 500 }
    );
  }
}
