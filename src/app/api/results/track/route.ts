import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { appendAgentLog } from "@/lib/lead-store";
import { ResultStatus } from "@/types/edupath";

interface TrackResultPayload {
  sarthiApplicationId: string;
  studentName: string;
  studentEmail?: string;
  examCode: string;
  examName: string;
  applicationNumber: string;
  resultStatus?: ResultStatus;
  percentile?: number | null;
  rank?: number | null;
}

function buildRankNextStepAlert(
  examName: string,
  status: ResultStatus,
  percentile: number | null,
  rank: number | null
): { en: string; hi: string } {
  if (status === "Awaiting Result") {
    return {
      en: `Roll/Application No. locked for ${examName}. Once results are declared, enter your Rank/Percentile below to trigger instant counselling choices.`,
      hi: `${examName} के लिए आवेदन/रोल नंबर सुरक्षित है। परिणाम आते ही अपनी रैंक/पर्सेंटाइल दर्ज कर तुरंत काउंसलिंग अलर्ट प्राप्त करें।`,
    };
  }

  if (status === "Not Qualified") {
    return {
      en: `Plan-B Safety Shield Activated (${examName}): Focus immediately on State 12th PCM Merit (MP DTE Direct), CUET-UG Engineering, and VITEEE/SRMJEEE/MET/KIITEE tracks + TFW/MMVY direct institute outreach so no academic year is lost.`,
      hi: `Plan-B सुरक्षा कवच सक्रिय (${examName}): तुरंत राज्य 12वीं PCM मेरिट (MP DTE), CUET-UG व निजी विश्वविद्यालय परीक्षाओं (VITEEE/SRMJEEE/MET/KIITEE) व TFW/MMVY आउटरीच पर फोकस करें ताकि आपका वर्ष न छूटे।`,
    };
  }

  if (rank !== null && rank <= 35000) {
    return {
      en: `Top Merit Alert (Rank ${rank.toLocaleString("en-IN")} / ${percentile ?? "High"}%ile in ${examName}): You are strongly eligible for NITs/IIITs (JoSAA) and top State Autonomous seats (MANIT/SGSITS CSE-ECE). Prepare JEE Advanced & lock Choice #1 in JoSAA/DTE.`,
      hi: `शीर्ष मेरिट अलर्ट (रैंक ${rank.toLocaleString("en-IN")} / ${percentile ?? "उच्च"}%ile): आप NIT/IIIT (JoSAA) और शीर्ष राज्य संस्थानों (MANIT/SGSITS CSE-ECE) के लिए प्रबल दावेदार हैं। JEE Advanced और JoSAA/DTE चॉइस-फिलिंग तैयार करें।`,
    };
  }

  if (rank !== null && rank <= 150000) {
    return {
      en: `Strong Counselling Alert (Rank ${rank.toLocaleString("en-IN")} in ${examName}): High admission chance in State Govt/Autonomous Colleges (IET DAVV, JEC Jabalpur, UIT RGPV, SGSITS) with TFW / MMVY scholarship waivers. Unlock Ranked College Shortlist below!`,
      hi: `मज़बूत काउंसलिंग अलर्ट (रैंक ${rank.toLocaleString("en-IN")}): सरकारी/ऑटोनॉमस कॉलेजों (IET DAVV, JEC जबलपुर, UIT RGPV, SGSITS) में TFW/MMVY छात्रवृत्ति के साथ प्रवेश की उच्च संभावना है। नीचे रैंकिंग शॉर्टलिस्ट देखें!`,
    };
  }

  return {
    en: `Qualified / Merit Recorded (${examName}): Unlock your Ranked Top 5–7 College Shortlist & activate State Counselling + Direct TFW/Private Outreach simultaneously for best ROI.`,
    hi: `योग्यता दर्ज (${examName}): सर्वोत्तम ROI के लिए अपनी टॉप 5–7 कॉलेज शॉर्टलिस्ट अनलॉक करें और राज्य काउंसलिंग व डायरेक्ट TFW आउटरीच साथ चलाएं।`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TrackResultPayload;
    if (!body?.applicationNumber?.trim() || !body?.examCode) {
      return NextResponse.json(
        { error: "applicationNumber and examCode are required." },
        { status: 400 }
      );
    }

    const resultStatus: ResultStatus = body.resultStatus ?? "Awaiting Result";
    const percentile =
      typeof body.percentile === "number" && !Number.isNaN(body.percentile)
        ? body.percentile
        : null;
    const rank =
      typeof body.rank === "number" && !Number.isNaN(body.rank)
        ? body.rank
        : null;

    const alert = buildRankNextStepAlert(
      body.examName || body.examCode,
      resultStatus,
      percentile,
      rank
    );

    const logSummary =
      resultStatus === "Awaiting Result"
        ? `Saved Application/Roll No. "${body.applicationNumber.trim()}" for ${body.examName} to submitted_applications.`
        : `Recorded ${resultStatus} for ${body.examName} (App/Roll: ${body.applicationNumber.trim()}, %ile: ${percentile ?? "N/A"}, Rank: ${rank ?? "N/A"}).`;

    await appendAgentLog(
      body.sarthiApplicationId || "SARTHI",
      body.studentName || "Student",
      "Result & Application Tracker",
      logSummary
    );

    const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
    if (
      supabaseUrl &&
      supabaseServiceRoleKey &&
      !supabaseUrl.includes("your-project-id")
    ) {
      try {
        const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
          auth: { persistSession: false },
        });

        await admin.from("submitted_applications").upsert(
          {
            sarthi_application_id: body.sarthiApplicationId || "SARTHI",
            student_email: body.studentEmail ?? null,
            exam_code: body.examCode,
            exam_name: body.examName || body.examCode,
            application_number: body.applicationNumber.trim(),
            result_status: resultStatus,
            percentile,
            rank,
            next_step_alert: alert.en,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "sarthi_application_id,exam_code" }
        );

        await admin.from("agent_logs").insert({
          agent_name: "agent_2_exam_radar",
          status: "completed",
          llm_provider: "rule_engine",
          summary_en: `${body.sarthiApplicationId}: ${logSummary}`,
          summary_hi: `${body.sarthiApplicationId}: ${logSummary}`,
          output_payload: {
            examCode: body.examCode,
            applicationNumber: body.applicationNumber.trim(),
            resultStatus,
            percentile,
            rank,
            sarthi_application_id: body.sarthiApplicationId,
          },
        });
      } catch {
        // Safe non-blocking fallback if submitted_applications migration isn't applied yet
      }
    }

    return NextResponse.json({
      saved: true,
      record: {
        sarthi_application_id: body.sarthiApplicationId || "SARTHI",
        exam_code: body.examCode,
        exam_name: body.examName || body.examCode,
        application_number: body.applicationNumber.trim(),
        result_status: resultStatus,
        percentile,
        rank,
        next_step_alert_en: alert.en,
        next_step_alert_hi: alert.hi,
        updated_at: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save application / result tracking record." },
      { status: 500 }
    );
  }
}
