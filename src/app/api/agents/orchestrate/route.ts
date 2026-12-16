import { NextRequest, NextResponse } from "next/server";
import { cacheGetOrSet, cacheDel, checkRateLimit, getClientIdentifier, rateLimitExceededResponse } from "@/lib/redis";
import { enqueueBackgroundJob } from "@/lib/job-queue";
import { appendAgentLog } from "@/lib/lead-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { computeAutoAdmissionResult, evaluateUnlockedQuotas } from "@/lib/match-engine";
import { CollegeMatch, DocumentItem, StudentProfile } from "@/types/edupath";

export type OrchestrationMilestone =
  | "document_uploaded"
  | "post_gmail_activated"
  | "agree_proceed_clicked"
  | "roll_number_submitted"
  | "seat_locked";

interface OrchestratePayload {
  milestone: OrchestrationMilestone;
  sarthiApplicationId: string;
  student?: StudentProfile;
  document?: DocumentItem;
  documentsCount?: number;
  targetCode?: string;
  targetName?: string;
  officialUrl?: string;
  recipientEmail?: string;
  rollNumber?: string;
  resultStatus?: string;
  percentile?: number | null;
  rank?: number | null;
  college?: CollegeMatch;
  ffsChoice?: "freeze" | "float" | "slide";
  hasDropYearGap?: boolean;
}

const SCHOLARSHIP_RULES_MATRIX = {
  TFW: { incomeCapInr: 800000, tuitionWaiverPct: 100 },
  MP_MMVY: {
    state: "Madhya Pradesh",
    incomeCapInr: 600000,
    mpbseMinPct: 70,
    otherBoardMinPct: 85,
    maxJeeCrlRank: 150000,
  },
  AICTE_PRAGATI: { gender: "Female", incomeCapInr: 800000, annualGrantInr: 50000 },
  POST_MATRIC_NSP: { incomeCapInr: 250000 },
};

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(
      getClientIdentifier(req, "orchestrate"),
      40,
      60
    );
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, "en");
    }

    const body = (await req.json()) as OrchestratePayload;
    if (!body?.milestone || !body?.sarthiApplicationId) {
      return NextResponse.json(
        { error: "milestone and sarthiApplicationId are required." },
        { status: 400 }
      );
    }

    // Cache official scholarship matrix in Redis for 6 hours
    const { data: scholarshipMatrix } = await cacheGetOrSet(
      "scholarship:rules:v1",
      21600,
      () => SCHOLARSHIP_RULES_MATRIX
    );

    const admin = createSupabaseAdminClient();
    const sarthiId = body.sarthiApplicationId;
    const student = body.student;
    const handoffTrail: string[] = [];

    const insertLiveAlert = async (alert: {
      agentSource: string;
      category: string;
      titleEn: string;
      titleHi: string;
      bodyEn: string;
      bodyHi: string;
      actionType?: string;
      actionTarget?: string;
      emailSubject?: string;
      emailBodyExtra?: string;
      skipEmail?: boolean;
    }) => {
      await appendAgentLog(
        sarthiId,
        student?.full_name || "Student",
        alert.agentSource,
        alert.bodyEn
      );
      await cacheDel(`alerts:logs:${sarthiId}`);

      if (admin) {
        try {
          await admin.from("student_live_alerts").insert({
            sarthi_id: sarthiId,
            agent_source: alert.agentSource,
            status: "unread",
            category: alert.category,
            title_en: alert.titleEn,
            title_hi: alert.titleHi,
            body_en: alert.bodyEn,
            body_hi: alert.bodyHi,
            action_type: alert.actionType ?? "review_offer",
            action_target: alert.actionTarget ?? null,
          });
        } catch {
          // Safe fallback prior to SQL migration
        }
      }

      if (!alert.skipEmail && student?.email) {
        const subject =
          alert.emailSubject ||
          `[AdmissionSarthi AI • ${sarthiId}] ${alert.titleEn}`;
        const formattedMessage = [
          `Application ID: ${sarthiId}`,
          `Alert Update (${alert.agentSource}): ${alert.titleEn}`,
          ``,
          alert.bodyEn,
          ...(alert.emailBodyExtra ? [``, alert.emailBodyExtra] : []),
          ``,
          `Hindi Summary: ${alert.titleHi} — ${alert.bodyHi}`,
        ].join("\n");

        await enqueueBackgroundJob({
          jobKey: `email:${body.milestone}:${sarthiId}:${alert.actionTarget ?? "core"}`,
          jobType: "student_email_alert",
          payload: {
            sarthiApplicationId: sarthiId,
            email: student.email,
            name: student.full_name || "Student",
            subject,
            message: formattedMessage,
          },
        }).catch(() => null);
      }
    };

    // MILESTONE 1: Document Uploaded -> Agent 1 Verification -> Agent 4 Live Alert
    if (body.milestone === "document_uploaded" && body.document) {
      const doc = body.document;
      handoffTrail.push("Agent 1: verified_documents updated");

      if (admin) {
        try {
          await admin.from("verified_documents").upsert(
            {
              sarthi_id: sarthiId,
              doc_slot: doc.doc_type,
              file_name: doc.file_name,
              doc_verification_status: doc.verification_status,
              expiry_date: doc.expiry_date,
              renewal_advisory: Boolean(doc.renewal_advisory),
              extracted_metadata_json: {
                extracted_name: doc.extracted_name,
                summary_en: doc.extracted_summary_en,
                optimized_spec_label: doc.optimized_spec_label ?? null,
              },
            },
            { onConflict: "sarthi_id,doc_slot" }
          );
        } catch {
          // Non-blocking fallback
        }
      }

      handoffTrail.push("Agent 4: student_live_alerts notified");
      await insertLiveAlert({
        agentSource: "Agent 1 -> Agent 4",
        category: doc.renewal_advisory ? "action_required" : "outreach_seat",
        titleEn: `Document Checked: ${doc.file_name}`,
        titleHi: `दस्तावेज़ जाँच पूर्ण: ${doc.file_name}`,
        bodyEn: doc.renewal_advisory
          ? doc.advisory_message_en ||
            "Uploaded & verified, with renewal advisory before Round 1."
          : doc.extracted_summary_en || `Verified ${doc.doc_type} automatically.`,
        bodyHi: doc.renewal_advisory
          ? doc.advisory_message_hi || "काउंसलिंग से पहले नवीनीकरण सलाह देखें।"
          : doc.extracted_summary_hi || `${doc.doc_type} स्वतः सत्यापित।`,
        actionType: "open_form",
        actionTarget: doc.doc_type,
        skipEmail: doc.verification_status !== "verified",
        emailSubject: `[AdmissionSarthi AI] Document Verified: ${doc.file_name}`,
        emailBodyExtra: `Slot: ${doc.doc_type} | Status: ${doc.verification_status.toUpperCase()}`,
      });
    }

    // MILESTONE 2: Post-Gmail Activation -> Agent 1 -> Agent 2 -> Agent 3 -> Agent 4
    if (body.milestone === "post_gmail_activated" && student) {
      const quotas = evaluateUnlockedQuotas(student);
      const computed = computeAutoAdmissionResult(student);
      handoffTrail.push(
        "Agent 1: student_profiles persisted",
        "Agent 2: application_pipeline queued",
        "Agent 3: counselling_matrix computed",
        "Agent 4: student_live_alerts initialized"
      );

      if (admin) {
        try {
          await admin.from("student_profiles").upsert(
            {
              sarthi_id: sarthiId,
              full_name: student.full_name,
              contact_email: student.email,
              contact_phone: student.phone,
              parent_email: student.parent_email,
              parent_phone: student.parent_phone,
              gender: student.gender || "Other",
              category: student.category || "GEN",
              income_slab: student.income_slab || "",
              home_state: student.state || "Madhya Pradesh",
              budget_cap: student.budget_cap || "",
              academic_scores: {
                class_12_status: student.class_12_status,
                class_10_percent: student.class_10_percent,
                pcm_percent: student.pcm_percent,
                expected_pcm: student.class_12_expected_percent,
                jee_percentile: student.jee_main_percentile,
                jee_rank: student.jee_main_crl_rank,
              },
              doc_verification_status:
                (body.documentsCount ?? 0) > 0 ? "verified" : "pending",
              scholarship_eligibility_json: {
                quotas,
                rulesApplied: Object.keys(scholarshipMatrix),
              },
              sakhi_shield_active: student.gender === "Female",
              dpdp_consent: student.dpdp_consent,
            },
            { onConflict: "sarthi_id" }
          );

          const pipelineRows = computed.top5.slice(0, 5).map((col, idx) => ({
            sarthi_id: sarthiId,
            institute_code: col.id,
            institute_name: col.short_name,
            branch_code: col.branch_code,
            priority_rank: idx + 1,
            status: "shortlisted",
            autofill_payload_json: {
              candidate: student.full_name,
              category: student.category,
              state: student.state,
              branch: col.branch_code,
            },
            outreach_status: "pending",
          }));

          if (pipelineRows.length > 0) {
            await admin
              .from("application_pipeline")
              .upsert(pipelineRows, { onConflict: "sarthi_id,institute_code" });
          }

          await admin.from("counselling_matrix").upsert(
            {
              sarthi_id: sarthiId,
              status: "ready",
              choice_filling_order_json: computed.top5.map((c, idx) => ({
                priority: idx + 1,
                college: c.short_name,
                branch: c.branch_code,
                net_fee: c.effective_annual_fee_inr,
              })),
              round_recommendation: "Float",
              budget_fit_net_fee: computed.top5[0]?.effective_annual_fee_inr ?? 0,
            },
            { onConflict: "sarthi_id" }
          );
        } catch {
          // Non-blocking fallback
        }
      }

      await insertLiveAlert({
        agentSource: "Agent 1 -> 2 -> 3 -> 4",
        category: "outreach_seat",
        titleEn: `Autonomous Pipeline Active (${sarthiId})`,
        titleHi: `स्वायत्त प्रवेश पाइपलाइन सक्रिय (${sarthiId})`,
        bodyEn:
          computed.mode === "exam_prep"
            ? `${computed.trackedExams.length} pre-filled exam drafts and scholarship checks (${quotas.length}) are ready in your dashboard.`
            : `${computed.top5.length} priority-ranked colleges and your choice-filling matrix are ready with net fee ₹${(
                computed.top5[0]?.effective_annual_fee_inr ?? 0
              ).toLocaleString("en-IN")}/yr.`,
        bodyHi:
          computed.mode === "exam_prep"
            ? `${computed.trackedExams.length} प्री-फिल्ड परीक्षा ड्राफ्ट और ${quotas.length} छात्रवृत्ति जांच तैयार हैं।`
            : `${computed.top5.length} प्राथमिकता कॉलेज व चॉइस-फिलिंग मैट्रिक्स तैयार है।`,
        actionType: computed.mode === "exam_prep" ? "open_form" : "review_offer",
        emailSubject: `[AdmissionSarthi AI • ${sarthiId}] Free Registration Confirmed & ${quotas.length} Scholarship Matches Ready`,
        emailBodyExtra: `Unlocked Scholarships & Quotas: ${
          quotas.join(", ") || "General Merit & Open Seats"
        }\nTop Matched Path: ${
          computed.mode === "exam_prep"
            ? `${computed.trackedExams.length} Open National/University Forms Ready`
            : `${computed.top5[0]?.name_en ?? "Ranked Counselling Matrix"}`
        }`,
      });
    }

    // MILESTONE 3: Agree & Proceed Clicked -> Agent 2 Pipeline + Async Outreach -> Agent 4 Alert
    if (body.milestone === "agree_proceed_clicked" && body.targetCode) {
      handoffTrail.push(
        "Agent 2: application_pipeline updated (agreed)",
        "Worker Queue: outbound_college_email enqueued",
        "Agent 4: student_live_alerts pushed"
      );

      if (admin) {
        try {
          await admin.from("application_pipeline").upsert(
            {
              sarthi_id: sarthiId,
              institute_code: body.targetCode,
              institute_name: body.targetName || body.targetCode,
              status: "agreed",
              outreach_status: body.recipientEmail ? "sent" : "pending",
              autofill_payload_json: {
                officialUrl: body.officialUrl ?? null,
                agreedAt: new Date().toISOString(),
              },
            },
            { onConflict: "sarthi_id,institute_code" }
          );
        } catch {
          // Safe fallback
        }
      }

      if (body.recipientEmail) {
        await enqueueBackgroundJob({
          jobKey: `orch-outreach:${sarthiId}:${body.targetCode}`,
          jobType: "outbound_college_email",
          payload: {
            sarthiApplicationId: sarthiId,
            studentName: student?.full_name || "Verified Candidate",
            studentEmail: student?.email,
            collegeId: body.targetCode,
            collegeName: body.targetName || body.targetCode,
            recipientEmails: [body.recipientEmail],
          },
        });
      }

      await insertLiveAlert({
        agentSource: "Agent 2 -> Agent 4",
        category: "admit_radar",
        titleEn: `Agreed & Auto-Fill Activated: ${body.targetName || body.targetCode}`,
        titleHi: `सहमति दर्ज व ऑटो-फिल सक्रिय: ${body.targetName || body.targetCode}`,
        bodyEn: `Official portal unlocked${
          body.recipientEmail ? " and fee-waiver inquiry queued automatically" : ""
        }. Enter your Roll / Application No. once submitted.`,
        bodyHi: `आधिकारिक पोर्टल अनलॉक हो गया है। आवेदन के बाद रोल/आवेदन संख्या दर्ज करें।`,
        actionType: "upload_roll",
        actionTarget: body.targetCode,
        emailSubject: `[AdmissionSarthi AI • ${sarthiId}] Admit Card & Exam Reminder Armed: ${
          body.targetName || body.targetCode
        }`,
        emailBodyExtra: body.officialUrl
          ? `Official Portal URL: ${body.officialUrl}`
          : undefined,
      });
    }

    // MILESTONE 4: Roll Number Submitted -> Agent 2 -> Agent 3 Counselling Matrix -> Agent 4 Alert
    if (body.milestone === "roll_number_submitted" && body.targetCode) {
      handoffTrail.push(
        "Agent 2: application_pipeline roll_number synced",
        "Agent 3: counselling_matrix calibrated",
        "Agent 4: student_live_alerts updated"
      );

      const roundAdvice: "Freeze" | "Float" | "Slide" =
        typeof body.rank === "number" && body.rank <= 35000 ? "Freeze" : "Float";

      if (admin) {
        try {
          await admin.from("application_pipeline").upsert(
            {
              sarthi_id: sarthiId,
              institute_code: body.targetCode,
              institute_name: body.targetName || body.targetCode,
              status: "submitted",
              roll_number: body.rollNumber || null,
              exam_rank_percentile: {
                resultStatus: body.resultStatus ?? "Awaiting Result",
                percentile: body.percentile ?? null,
                rank: body.rank ?? null,
              },
            },
            { onConflict: "sarthi_id,institute_code" }
          );

          await admin
            .from("counselling_matrix")
            .update({
              round_recommendation: roundAdvice,
              status: "ready",
            })
            .eq("sarthi_id", sarthiId);
        } catch {
          // Safe fallback
        }
      }

      await insertLiveAlert({
        agentSource: "Agent 2 -> Agent 3 -> Agent 4",
        category: "outreach_seat",
        titleEn: `Roll No. Synced (${body.rollNumber || body.targetCode})`,
        titleHi: `रोल नंबर सिंक पूर्ण (${body.rollNumber || body.targetCode})`,
        bodyEn:
          typeof body.rank === "number"
            ? `Rank ${body.rank.toLocaleString("en-IN")} synced into Counselling Matrix (Advice: ${roundAdvice}). Review updated choice order now.`
            : `Application/Roll number saved safely for automated result tracking & next-step counselling unlocks.`,
        bodyHi: `रोल/आवेदन संख्या सुरक्षित हो गई है। परिणाम/रैंक अपडेट होते ही काउंसलिंग विकल्प स्वतः खुल जाएंगे।`,
        actionType: "review_offer",
        actionTarget: body.targetCode,
        emailSubject: `[AdmissionSarthi AI • ${sarthiId}] Rank & Counselling Update (${
          body.rollNumber || body.targetCode
        })`,
      });
    }

    // MILESTONE 5: Seat Locked -> Agent 3 Matrix Locked -> Agent 4 Final Reporting & Alert
    if (body.milestone === "seat_locked" && body.college) {
      const col = body.college;
      const ffs = body.ffsChoice || "freeze";
      handoffTrail.push(
        "Agent 3: counselling_matrix locked",
        "Agent 4: final_reporting & Gap Checklist saved",
        "Agent 4: student_live_alerts seat confirmation dispatched"
      );

      if (admin) {
        try {
          await admin.from("counselling_matrix").upsert(
            {
              sarthi_id: sarthiId,
              status: "locked",
              round_recommendation:
                ffs === "freeze" ? "Freeze" : ffs === "slide" ? "Slide" : "Float",
              budget_fit_net_fee: col.effective_annual_fee_inr,
              choice_filling_order_json: [
                {
                  college: col.short_name,
                  branch: col.branch_code,
                  net_fee: col.effective_annual_fee_inr,
                  locked: true,
                },
              ],
            },
            { onConflict: "sarthi_id" }
          );

          await admin.from("final_reporting").upsert(
            {
              sarthi_id: sarthiId,
              status: "seat_locked",
              gap_certificate_required: Boolean(body.hasDropYearGap),
              parent_decision_summary_json: {
                college: col.name_en,
                branch: col.branch_name,
                total_4yr_net_fee_inr: col.total_4yr_net_fee_inr,
                median_package_lpa: col.nirf_median_package_lpa,
                hostel_fee_annual_inr: col.hostel_fee_annual_inr,
                official_helpline: col.nodal_officer_phone,
                official_email: col.admission_email,
              },
              reporting_checklist_json: [
                "Allotment & Confirmation Letter",
                "10th & 12th Original Marksheets",
                "TC, Migration & Character Certificate",
                "Medical Fitness Certificate",
                ...(body.hasDropYearGap ? ["Notarized Drop-Year Gap Affidavit"] : []),
              ],
            },
            { onConflict: "sarthi_id" }
          );
        } catch {
          // Safe fallback
        }
      }

      await insertLiveAlert({
        agentSource: "Agent 3 -> Agent 4",
        category: "outreach_seat",
        titleEn: `Seat Locked (${ffs.toUpperCase()}): ${col.short_name}`,
        titleHi: `सीट लॉक (${ffs.toUpperCase()}): ${col.short_name}`,
        bodyEn: `${col.branch_name} locked with net annual fee ₹${col.effective_annual_fee_inr.toLocaleString(
          "en-IN"
        )}. Physical reporting date: ${col.reporting_date}${
          body.hasDropYearGap ? " (Gap Certificate included)" : ""
        }.`,
        bodyHi: `${col.branch_name} सीट लॉक हुई। फिजिकल रिपोर्टिंग तिथि: ${col.reporting_date}।`,
        actionType: "review_offer",
        actionTarget: col.id,
        emailSubject: `[AdmissionSarthi AI • ${sarthiId}] Seat Locked (${ffs.toUpperCase()}) & Reporting Kit Ready`,
        emailBodyExtra: `College: ${col.name_en} (${col.branch_name})\nReporting Date: ${col.reporting_date}\nAddress: ${col.address}\nOfficial Helpline: ${col.nodal_officer_phone}`,
      });
    }

    return NextResponse.json({
      ok: true,
      milestone: body.milestone,
      sarthiApplicationId: sarthiId,
      handoffTrail,
    });
  } catch {
    return NextResponse.json(
      { error: "Autonomous orchestration pipeline error." },
      { status: 500 }
    );
  }
}
