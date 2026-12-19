import { NextRequest, NextResponse } from "next/server";
import { generateTextWithFailover } from "@/lib/ai-router";
import { getLiveCatalogBundle } from "@/lib/catalog-service";
import {
  sanitizeUploadedDocuments,
  validateSubmissionDocuments,
} from "@/lib/document-rules";
import { dispatchStudentEmailNonBlocking } from "@/lib/email-webhook";
import { getServerEnv } from "@/lib/env";
import { getExamCalendarStore, recordStudentLead } from "@/lib/lead-store";
import {
  dispatchTelegramAlertNonBlocking,
  escapeTelegramHtml,
} from "@/lib/telegram";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  computeAutoAdmissionResult,
  evaluateUnlockedQuotas,
  generateSarthiApplicationId,
} from "@/lib/match-engine";
import {
  cacheGetOrSet,
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { EMPTY_STUDENT_PROFILE } from "@/lib/mock-data";
import {
  Class12Status,
  CollegeMatch,
  DocumentItem,
  StudentProfile,
} from "@/types/edupath";

interface RecommendRequestBody {
  firebase_uid?: string;
  email?: string;
  full_name?: string;
  exam_name?: string;
  crl_rank?: number | string | null;
  category?: string;
  gender?: string;
  home_state?: string;
  annual_budget?: number | string | null;
  preferred_branches?: string[] | string;
  family_income?: number | string | null;
  class_12_status?: Class12Status;
  pcm_percent?: number | null;
  preferred_region?: "home_state" | "all_india";
  phone?: string;
  telegram_chat_id?: string;
  turnstileToken?: string;
  profile?: StudentProfile;
  documents?: DocumentItem[];
  docsCount?: number;
  lang?: "en" | "hi";
}

function buildFallbackBilingualSummary(
  name: string,
  rank: number | null,
  colleges: CollegeMatch[],
  scholarshipsCount: number
): string {
  const safeCount = colleges.filter((c) => c.fit_category === "Safe").length;
  const moderateCount = colleges.filter((c) => c.fit_category === "Moderate").length;
  const dreamCount = colleges.filter((c) => c.fit_category === "Dream").length;
  const topCollege = colleges[0];

  const topLineEn = topCollege
    ? `Top ROI pick: ${topCollege.short_name} (${topCollege.branch_code}) with Net Fee ₹${topCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/yr and ${topCollege.nirf_median_package_lpa} LPA median package (${topCollege.roi_ratio}x ROI ratio).`
    : "Target State CETs and National exams to unlock high-ROI seats.";

  const rankLabel = rank ? `CRL Rank ${rank.toLocaleString("en-IN")}` : "Awaited Rank";
  return [
    `[EN] ${name || "Student"} (${rankLabel}): Shortlisted ${safeCount} Safe, ${moderateCount} Moderate, and ${dreamCount} Dream colleges alongside ${scholarshipsCount} matched scholarship(s). ${topLineEn}`,
    `[हिंदी] ${name || "छात्र"} (${rankLabel}): आपकी रैंक व बजट के अनुसार ${safeCount} सुरक्षित (Safe), ${moderateCount} मध्यम (Moderate) व ${dreamCount} ड्रीम (Dream) कॉलेज तथा ${scholarshipsCount} छात्रवृत्तियाँ चुनी गई हैं। कृपया अंतिम शुल्क, कट-ऑफ व तिथियों की पुष्टि संबंधित कॉलेज की आधिकारिक वेबसाइट पर अवश्य करें।`,
  ].join("\n\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as RecommendRequestBody;
    const reqLang = body.lang === "hi" ? "hi" : "en";

    const clientIp = getClientIdentifier(req, "recommend_ip");
    const ipRl = await checkRateLimit(clientIp, 20, 60);
    if (!ipRl.allowed) {
      return rateLimitExceededResponse(ipRl, reqLang);
    }

    const uidForLimit = body.firebase_uid?.trim();
    if (uidForLimit && uidForLimit !== "guest-session") {
      const uidRl = await checkRateLimit(`recommend:uid:${uidForLimit}`, 12, 60);
      if (!uidRl.allowed) {
        return rateLimitExceededResponse(uidRl, reqLang);
      }
    }

    const turnstileRes = await verifyTurnstileToken({
      token: body.turnstileToken,
      req,
    });
    if (!turnstileRes.ok) {
      return NextResponse.json(
        {
          error:
            reqLang === "hi" ? turnstileRes.error_hi : turnstileRes.error_en,
          error_en: turnstileRes.error_en,
          error_hi: turnstileRes.error_hi,
          code: "TURNSTILE_FAILED",
        },
        { status: 403 }
      );
    }
    const branches = Array.isArray(body.preferred_branches)
      ? body.preferred_branches
      : typeof body.preferred_branches === "string"
      ? body.preferred_branches
          .split(",")
          .map((b) => b.trim())
          .filter(Boolean)
      : ["CSE", "ECE"];

    const crlRank =
      body.crl_rank !== undefined && body.crl_rank !== null && body.crl_rank !== ""
        ? Number(body.crl_rank)
        : null;
    const annualBudget =
      body.annual_budget !== undefined &&
      body.annual_budget !== null &&
      body.annual_budget !== ""
        ? Number(body.annual_budget)
        : 200000;
    const familyIncome =
      body.family_income !== undefined &&
      body.family_income !== null &&
      body.family_income !== ""
        ? Number(body.family_income)
        : 450000;

    const rawCat = (body.category ?? "GEN").toUpperCase();
    const categoryNormalized: StudentProfile["category"] = rawCat.startsWith("OBC")
      ? "OBC-NCL"
      : rawCat === "SC" || rawCat === "ST" || rawCat === "EWS" || rawCat === "GEN"
      ? rawCat
      : "GEN";

    const profile: StudentProfile = body.profile
      ? {
          ...EMPTY_STUDENT_PROFILE,
          ...body.profile,
          full_name: body.profile.full_name?.trim() || body.full_name?.trim() || "Student",
          email: body.profile.email?.trim() || body.email?.trim() || "",
          phone: body.profile.phone?.trim() || body.phone?.trim() || "",
          telegram_chat_id:
            body.profile.telegram_chat_id?.trim() || body.telegram_chat_id?.trim() || "",
        }
      : {
          ...EMPTY_STUDENT_PROFILE,
          full_name: body.full_name?.trim() || "Student",
          email: body.email?.trim() || "",
          phone: body.phone?.trim() || "",
          gender:
            body.gender === "Female" || body.gender === "Male" || body.gender === "Other"
              ? body.gender
              : "Male",
          state: body.home_state?.trim() || "Madhya Pradesh",
          category: categoryNormalized,
          annual_family_income_inr: familyIncome,
          class_12_status: body.class_12_status ?? "passed",
          pcm_percent: body.pcm_percent ?? 82,
          jee_status: crlRank && crlRank > 0 ? "declared" : "declared",
          jee_main_crl_rank: crlRank && crlRank > 0 ? crlRank : 85000,
          preferred_branches: branches.length > 0 ? branches : ["CSE", "ECE"],
          preferred_region:
            body.preferred_region ??
            (body.home_state ? "home_state" : "all_india"),
          max_annual_budget_inr: annualBudget,
          telegram_chat_id: body.telegram_chat_id?.trim() || "",
        };

    const sanitizedDocuments = sanitizeUploadedDocuments(body.documents);
    if (Array.isArray(body.documents)) {
      const docCheck = validateSubmissionDocuments({
        qualification: profile.class_12_status,
        documents: sanitizedDocuments,
        digilockerFetched: profile.digilocker_fetched,
      });
      if (!docCheck.ok) {
        return NextResponse.json(
          {
            error: reqLang === "hi" ? docCheck.error_hi : docCheck.error_en,
            error_en: docCheck.error_en,
            error_hi: docCheck.error_hi,
            missingSlots: docCheck.missingSlots,
            code: "DOCUMENTS_INVALID",
          },
          { status: 400 }
        );
      }
    }

    const [catalog, { data: calendar }] = await Promise.all([
      getLiveCatalogBundle(),
      cacheGetOrSet("exam:calendar:v1", 3600, () => getExamCalendarStore()),
    ]);
    const computed = computeAutoAdmissionResult(
      profile,
      calendar,
      catalog.colleges,
      catalog.scholarships,
      body.exam_name || "JEE Main"
    );
    evaluateUnlockedQuotas(profile);
    await recordStudentLead(
      profile,
      computed,
      sanitizedDocuments.length || body.docsCount || 0
    );

    const safe = computed.top5.filter((c) => c.fit_category === "Safe");
    const moderate = computed.top5.filter((c) => c.fit_category === "Moderate");
    const dream = computed.top5.filter((c) => c.fit_category === "Dream");
    const scholarships = computed.matchedScholarships ?? [];

    const topSummaryPayload = computed.top5.slice(0, 5).map((c) => ({
      name: c.short_name,
      branch: c.branch_code,
      fit: c.fit_category,
      netFeeInr: c.effective_annual_fee_inr,
      medianLpa: c.nirf_median_package_lpa,
      roiRatio: c.roi_ratio,
      safety: c.safety_score,
    }));

    const aiResponse = await generateTextWithFailover({
      preferProvider: "gemini",
      systemPrompt:
        "You are AdmissionSarthi AI Counselor. Write a concise, accurate bilingual counseling summary (English section labeled '[EN]' + Hindi section labeled '[हिंदी]') in max 130 words explaining Safe/Moderate/Dream college picks, ROI ratio (4-yr cost vs median package), and matched scholarships. Remind parents figures are approximate reference estimates to verify on official college websites.",
      userPrompt: `Student: ${profile.full_name}, Exam: ${body.exam_name || "JEE Main"}, Rank: ${profile.jee_main_crl_rank}, Category: ${profile.category}, Gender: ${profile.gender}, State: ${profile.state}, Annual Budget: ₹${annualBudget}. Matches: ${JSON.stringify(topSummaryPayload)}. Scholarships: ${scholarships.map((s) => s.name_en).join("; ")}`,
      maxTokens: 320,
      temperature: 0.25,
      timeoutMs: 6500,
    });

    const aiSummary =
      aiResponse?.text ||
      buildFallbackBilingualSummary(
        profile.full_name,
        profile.jee_main_crl_rank,
        computed.top5,
        scholarships.length
      );

    const sarthiId = computed.sarthiApplicationId || generateSarthiApplicationId();
    const firebaseUid = body.firebase_uid?.trim() || "";
    let resolvedTelegramChatId = body.telegram_chat_id?.trim() || "";
    let persistedToSupabase = false;

    const admin = createSupabaseAdminClient();
    if (admin && (firebaseUid || profile.email)) {
      try {
        if (firebaseUid) {
          if (!resolvedTelegramChatId) {
            const { data: existingProfile } = await admin
              .from("student_profiles")
              .select("telegram_chat_id")
              .eq("firebase_uid", firebaseUid)
              .maybeSingle();
            if (existingProfile?.telegram_chat_id) {
              resolvedTelegramChatId = String(existingProfile.telegram_chat_id);
            }
          }

          await admin.from("student_profiles").upsert(
            {
              firebase_uid: firebaseUid,
              sarthi_id: sarthiId,
              full_name: profile.full_name,
              email: profile.email || `${firebaseUid}@firebase.local`,
              phone: profile.phone || null,
              gender: profile.gender,
              category: profile.category,
              home_state: profile.state,
              annual_family_income_inr: familyIncome,
              exam_name: body.exam_name || "JEE Main",
              crl_rank: profile.jee_main_crl_rank,
              annual_budget: annualBudget,
              preferred_branches: profile.preferred_branches,
              ...(resolvedTelegramChatId
                ? { telegram_chat_id: resolvedTelegramChatId }
                : {}),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "firebase_uid" }
          );

          await admin.from("saved_reports").insert({
            firebase_uid: firebaseUid,
            sarthi_id: sarthiId,
            email: profile.email || null,
            full_name: profile.full_name,
            exam_name: body.exam_name || "JEE Main",
            crl_rank: profile.jee_main_crl_rank,
            recommendations_json: {
              safe,
              moderate,
              dream,
              all: computed.top5,
            },
            scholarships_json: scholarships,
            ai_summary: aiSummary,
          });
          persistedToSupabase = true;
        }
      } catch {
        persistedToSupabase = false;
      }
    }

    const topPick = computed.top5[0];
    if (profile.email) {
      dispatchStudentEmailNonBlocking({
        email: profile.email,
        name: profile.full_name,
        subject: `[AdmissionSarthi AI] Personalized College & Scholarship Report Ready (${sarthiId})`,
        message: [
          `Your personalized engineering counseling report has been generated (${sarthiId}).`,
          `Summary: ${safe.length} Safe, ${moderate.length} Moderate, ${dream.length} Dream choices | ${scholarships.length} Matched Scholarship(s).`,
          topPick
            ? `Top ROI Match: ${topPick.name_en} (${topPick.branch_code}) — Net Annual Fee ₹${topPick.effective_annual_fee_inr.toLocaleString("en-IN")}, Median Package ${topPick.nirf_median_package_lpa} LPA.`
            : "",
          ``,
          aiSummary,
        ]
          .filter(Boolean)
          .join("\n"),
      });
    }

    const telegramSummaryHtml = [
      `<b>🎓 AdmissionSarthi AI — Counseling Report Ready</b>`,
      `<b>ID:</b> <code>${escapeTelegramHtml(sarthiId)}</code>`,
      `<b>Student:</b> ${escapeTelegramHtml(profile.full_name)} (${escapeTelegramHtml(
        profile.category || "GEN"
      )} • ${escapeTelegramHtml(profile.state || "All India")})`,
      `<b>Matches:</b> ${safe.length} Safe • ${moderate.length} Moderate • ${dream.length} Dream | ${scholarships.length} Scholarship(s)`,
      topPick
        ? `<b>Top ROI Pick:</b> ${escapeTelegramHtml(topPick.short_name)} (${escapeTelegramHtml(
            topPick.branch_code
          )}) — Net Fee ₹${topPick.effective_annual_fee_inr.toLocaleString(
            "en-IN"
          )}/yr (${topPick.roi_ratio}x ROI)`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (resolvedTelegramChatId) {
      dispatchTelegramAlertNonBlocking({
        chatId: resolvedTelegramChatId,
        message: telegramSummaryHtml,
      });
    }
    const { telegramAdminChatId } = getServerEnv();
    if (
      telegramAdminChatId &&
      telegramAdminChatId.trim() !== resolvedTelegramChatId
    ) {
      dispatchTelegramAlertNonBlocking({
        chatId: telegramAdminChatId,
        message: `${telegramSummaryHtml}\n<i>(Admin summary notification)</i>`,
      });
    }

    return NextResponse.json({
      sarthiApplicationId: sarthiId,
      mode: computed.mode,
      unlockedQuotas: computed.unlockedQuotas,
      trackedExams: computed.trackedExams,
      top5: computed.top5,
      clcAlerts: computed.clcAlerts,
      planB: computed.planB,
      proofLogs: computed.proofLogs,
      matchedScholarships: scholarships,
      aiCounselingSummary: aiSummary,
      categorized: {
        safe,
        moderate,
        dream,
      },
      colleges: computed.top5,
      scholarships,
      aiSummary,
      aiProvider: aiResponse?.provider ?? "deterministic_fallback",
      catalogSource: catalog.source,
      catalogCached: catalog.cached,
      persistedToSupabase,
      disclaimer:
        "Approximate reference estimates based on prior counselling data. Verify final fees, cutoffs, and deadlines directly on linked official portals.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate recommendations." },
      { status: 500 }
    );
  }
}
