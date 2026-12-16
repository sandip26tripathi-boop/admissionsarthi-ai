import { NextRequest, NextResponse } from "next/server";
import { computeAutoAdmissionResult } from "@/lib/match-engine";
import {
  getLeadsSnapshot,
  recordStudentLead,
  getExamCalendarStore,
} from "@/lib/lead-store";
import { EMPTY_STUDENT_PROFILE, incomeSlabToInr } from "@/lib/mock-data";
import { StudentProfile } from "@/types/edupath";

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") ?? "").trim().toUpperCase();
  const allLeads = getLeadsSnapshot();
  const filtered = code
    ? allLeads.filter(
        (l) =>
          l.sarthi_application_id.toUpperCase().includes(code) ||
          l.top_matched_college.toUpperCase().includes(code)
      )
    : allLeads;

  return NextResponse.json({ leads: filtered });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      partnerCode: string;
      fullName: string;
      phone: string;
      email: string;
      state: string;
      category: StudentProfile["category"];
      gender: StudentProfile["gender"];
      incomeSlab: StudentProfile["income_slab"];
      preferredBranch: string;
      pcmPercent?: number;
      jeeRank?: number | null;
    };

    if (!body?.partnerCode?.trim() || !body?.fullName?.trim() || !body?.email?.trim()) {
      return NextResponse.json(
        { error: "partnerCode, fullName, and email are required." },
        { status: 400 }
      );
    }

    const code = body.partnerCode.trim().toUpperCase();
    const profile: StudentProfile = {
      ...EMPTY_STUDENT_PROFILE,
      full_name: body.fullName.trim(),
      dob: "2008-06-15",
      gender: body.gender || "Male",
      phone: body.phone || "+91 9000000000",
      email: body.email.trim(),
      parent_phone: body.phone || "+91 9000000000",
      parent_email: body.email.trim(),
      state: body.state || "Madhya Pradesh",
      category: body.category || "GEN",
      income_slab: body.incomeSlab || "2_5L_5L",
      annual_family_income_inr: incomeSlabToInr(body.incomeSlab || "2_5L_5L"),
      class_12_status: body.pcmPercent ? "passed" : "appearing",
      pcm_percent: body.pcmPercent ?? 82,
      jee_status: body.jeeRank ? "declared" : "awaited",
      jee_main_crl_rank: body.jeeRank ?? null,
      preferred_branches: [body.preferredBranch || "CSE"],
      preferred_region: "all_india",
      max_annual_budget_inr: 150000,
      partner_referral_code: code,
      dpdp_consent: true,
    };

    const result = computeAutoAdmissionResult(profile, getExamCalendarStore());
    result.sarthiApplicationId = `${code}-${result.sarthiApplicationId}`;
    await recordStudentLead(profile, result, 1);

    return NextResponse.json({
      saved: true,
      sarthiApplicationId: result.sarthiApplicationId,
      topMatch:
        result.top5[0]?.short_name ?? `Exam Prep Active (${result.unlockedQuotas.slice(0, 2).join(", ")})`,
      quotas: result.unlockedQuotas,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to register partner student." },
      { status: 500 }
    );
  }
}
