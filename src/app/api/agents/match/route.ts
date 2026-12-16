import { NextRequest, NextResponse } from "next/server";
import { computeAutoAdmissionResult, evaluateUnlockedQuotas } from "@/lib/match-engine";
import { getExamCalendarStore, recordStudentLead } from "@/lib/lead-store";
import { generateTextWithFailover } from "@/lib/ai-router";
import { cacheGetOrSet } from "@/lib/redis";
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

    const [{ data: calendar }] = await Promise.all([
      cacheGetOrSet("exam:calendar:v1", 3600, () => getExamCalendarStore()),
      cacheGetOrSet("scholarship:rules:v1", 21600, () => ({
        tfwMaxIncome: 800000,
        mmvyMaxIncome: 600000,
        pragatiAnnualInr: 50000,
        nspPostMatricMaxIncome: 250000,
      })),
    ]);

    const result = computeAutoAdmissionResult(body.profile, calendar);
    evaluateUnlockedQuotas(body.profile);
    await recordStudentLead(body.profile, result, body.docsCount ?? 1);

    // Silent failover verification across Groq -> Gemini -> OpenRouter pools
    void generateTextWithFailover({
      systemPrompt:
        "Verify quota & exam readiness silently for AdmissionSarthi AI.",
      userPrompt: `ID: ${result.sarthiApplicationId}, Status: ${body.profile.class_12_status}/${body.profile.jee_status}`,
      maxTokens: 90,
      timeoutMs: 4500,
    }).catch(() => null);

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to execute autonomous admission pipeline." },
      { status: 500 }
    );
  }
}
