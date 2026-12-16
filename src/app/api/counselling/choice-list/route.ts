import { NextRequest, NextResponse } from "next/server";
import { enqueueBackgroundJob } from "@/lib/job-queue";
import { appendAgentLog } from "@/lib/lead-store";
import { CollegeMatch, StudentProfile } from "@/types/edupath";

interface ChoiceListPayload {
  sarthiApplicationId: string;
  student: StudentProfile;
  choices: CollegeMatch[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChoiceListPayload;
    if (!body?.student || !Array.isArray(body?.choices)) {
      return NextResponse.json(
        { error: "student profile and choices are required." },
        { status: 400 }
      );
    }

    const headers = [
      "Priority Rank",
      "Institution Name",
      "Counselling Authority",
      "Branch",
      "Quota / Scholarship",
      "Net Annual Fee (INR)",
      "4-Yr Total Net Fee (INR)",
      "NIRF Median Package (LPA)",
      "ROI Score (%)",
      "Admission Probability (%)",
    ];

    const rows = body.choices.map((c, idx) =>
      [
        idx + 1,
        `"${c.name_en}"`,
        `"${c.counselling_authority}"`,
        `"${c.branch_name} (${c.branch_code})"`,
        `"${c.quota_applied}"`,
        c.effective_annual_fee_inr,
        c.total_4yr_net_fee_inr,
        c.nirf_median_package_lpa,
        c.roi_score,
        c.match_probability_pct,
      ].join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");

    await appendAgentLog(
      body.sarthiApplicationId || "SARTHI",
      body.student.full_name || "Student",
      "Agent 3 — Counselling & ROI Strategist",
      `Generated rank- & ROI-optimized Preference Sheet (${body.choices.length} choices) for ${body.student.category} / ${body.student.preferred_branches.join(", ")}.`
    );

    await enqueueBackgroundJob({
      jobKey: `choice-export:${body.sarthiApplicationId || "SARTHI"}:${body.choices.length}`,
      jobType: "choice_list_export",
      payload: {
        sarthiApplicationId: body.sarthiApplicationId || "SARTHI",
        studentName: body.student.full_name || "Student",
        count: body.choices.length,
      },
    });

    return NextResponse.json({
      generated: true,
      count: body.choices.length,
      csvContent,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate choice-filling sheet." },
      { status: 500 }
    );
  }
}
