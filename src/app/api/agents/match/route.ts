import { NextRequest, NextResponse } from "next/server";
import { computeAutoAdmissionResult, evaluateUnlockedQuotas } from "@/lib/match-engine";
import { getExamCalendarStore, recordStudentLead } from "@/lib/lead-store";
import { generateTextWithFailover } from "@/lib/ai-router";
import {
  sanitizeUploadedDocuments,
  validateSubmissionDocuments,
} from "@/lib/document-rules";
import {
  cacheGetOrSet,
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { DocumentItem, StudentProfile } from "@/types/edupath";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      profile?: StudentProfile;
      documents?: DocumentItem[];
      docsCount?: number;
      turnstileToken?: string;
      lang?: "en" | "hi";
    };
    const reqLang = body?.lang === "hi" ? "hi" : "en";

    const ipRl = await checkRateLimit(
      getClientIdentifier(req, "match_ip"),
      20,
      60
    );
    if (!ipRl.allowed) {
      return rateLimitExceededResponse(ipRl, reqLang);
    }

    const turnstileRes = await verifyTurnstileToken({
      token: body?.turnstileToken,
      req,
    });
    if (!turnstileRes.ok) {
      return NextResponse.json(
        {
          error:
            reqLang === "hi" ? turnstileRes.error_hi : turnstileRes.error_en,
          code: "TURNSTILE_FAILED",
        },
        { status: 403 }
      );
    }

    if (!body?.profile) {
      return NextResponse.json(
        { error: "Student profile is required." },
        { status: 400 }
      );
    }

    const sanitizedDocs = sanitizeUploadedDocuments(body.documents);
    if (Array.isArray(body.documents)) {
      const docValidation = validateSubmissionDocuments({
        qualification: body.profile.class_12_status,
        documents: sanitizedDocs,
        digilockerFetched: body.profile.digilocker_fetched,
      });
      if (!docValidation.ok) {
        return NextResponse.json(
          {
            error: reqLang === "hi" ? docValidation.error_hi : docValidation.error_en,
            missingSlots: docValidation.missingSlots,
          },
          { status: 400 }
        );
      }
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
