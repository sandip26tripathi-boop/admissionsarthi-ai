"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ExternalLink,
  MailCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  AutoAdmissionResult,
  CollegeCommunicationRecord,
  DocumentItem,
  ExamCalendarEntry,
  Language,
  PersonalizedAlertItem,
  StudentProfile,
} from "@/types/edupath";

interface LiveAlertsDrawerProps {
  lang: Language;
  student: StudentProfile;
  documents: DocumentItem[];
  admissionResult: AutoAdmissionResult | null;
  agreedExamCodes: string[];
  onAlertAction: (alert: PersonalizedAlertItem) => void;
  onSyncCalendar?: (calendar: ExamCalendarEntry[]) => void;
}

export function LiveAlertsDrawer({
  lang,
  student,
  documents,
  admissionResult,
  agreedExamCodes,
  onAlertAction,
  onSyncCalendar,
}: LiveAlertsDrawerProps) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [remoteLogs, setRemoteLogs] = useState<
    { id: string; summary: string; created_at: string }[]
  >([]);
  const [storedAlerts, setStoredAlerts] = useState<PersonalizedAlertItem[]>([]);
  const [collegeComms, setCollegeComms] = useState<CollegeCommunicationRecord[]>([]);

  useEffect(() => {
    if (!open || !admissionResult) return;
    fetch(
      `/api/alerts?email=${encodeURIComponent(
        student.email || ""
      )}&appId=${encodeURIComponent(admissionResult.sarthiApplicationId)}`
    )
      .then((r) => r.json())
      .then(
        (d: {
          recentLogs?: { id: string; summary: string; created_at: string }[];
          liveAlerts?: Array<{
            id: string;
            category: "action_required" | "admit_radar" | "outreach_seat";
            title_en: string;
            title_hi: string;
            body_en: string;
            body_hi: string;
            action_type?: "open_form" | "upload_roll" | "review_offer";
            action_target?: string | null;
          }>;
          communications?: CollegeCommunicationRecord[];
          liveCalendar?: ExamCalendarEntry[];
        }) => {
          if (Array.isArray(d.recentLogs)) {
            setRemoteLogs(d.recentLogs);
          }
          if (Array.isArray(d.liveAlerts)) {
            setStoredAlerts(
              d.liveAlerts.map((a) => ({
                id: `sla-${a.id}`,
                category: a.category || "outreach_seat",
                title_en: a.title_en,
                title_hi: a.title_hi,
                body_en: a.body_en,
                body_hi: a.body_hi,
                action_type: a.action_type || "review_offer",
                action_label_en:
                  a.action_type === "open_form"
                    ? "Open Form"
                    : a.action_type === "upload_roll"
                    ? "Track Roll No."
                    : "Review Details",
                action_label_hi:
                  a.action_type === "open_form"
                    ? "फॉर्म खोलें"
                    : a.action_type === "upload_roll"
                    ? "रोल नंबर दर्ज करें"
                    : "विवरण देखें",
                target_code: a.action_target || undefined,
                timestamp: "Agent Alert",
              }))
            );
          }
          if (Array.isArray(d.communications)) {
            setCollegeComms(d.communications);
          }
          if (Array.isArray(d.liveCalendar) && onSyncCalendar) {
            onSyncCalendar(d.liveCalendar);
          }
        }
      )
      .catch(() => null);
  }, [open, admissionResult, student.email, onSyncCalendar]);

  const alerts: PersonalizedAlertItem[] = useMemo(() => {
    if (!admissionResult) return [];
    const list: PersonalizedAlertItem[] = [];

    // 1. Immediate Action Required: Certificate Renewal Advisories
    documents
      .filter((d) => d.renewal_advisory)
      .forEach((d) => {
        list.push({
          id: `alert-renewal-${d.doc_type}`,
          category: "action_required",
          title_en: `Renewal Advisory: ${d.file_name}`,
          title_hi: `नवीनीकरण सलाह: ${d.file_name}`,
          body_en:
            d.advisory_message_en ||
            "This certificate may expire after March 31 before counselling rounds; keep an updated copy ready.",
          body_hi:
            d.advisory_message_hi ||
            "यह प्रमाणपत्र 31 मार्च के बाद समाप्त हो सकता है; काउंसलिंग हेतु नई प्रति तैयार रखें।",
          action_type: "open_form",
          action_label_en: "Update Docs",
          action_label_hi: "दस्तावेज़ जांचें",
          timestamp: "Priority",
        });
      });

    // 2. Immediate Action Required: Open Active Exams not yet Agreed
    if (admissionResult.mode === "exam_prep") {
      admissionResult.trackedExams
        .filter((ex) => !agreedExamCodes.includes(ex.code))
        .slice(0, 3)
        .forEach((ex) => {
          list.push({
            id: `alert-pending-${ex.code}`,
            category: "action_required",
            title_en: `Action Required: ${ex.name_en}`,
            title_hi: `कार्रवाई आवश्यक: ${ex.name_hi}`,
            body_en: `Pre-filled draft ready. Deadline: ${ex.registration_deadline}. Agree & open official portal now.`,
            body_hi: `प्री-फिल्ड फॉर्म तैयार है। अंतिम तिथि: ${ex.registration_deadline}। आधिकारिक पोर्टल खोलें।`,
            action_type: "open_form",
            action_label_en: "Open Form",
            action_label_hi: "फॉर्म खोलें",
            target_code: ex.code,
            timestamp: "Open Now",
          });
        });

      // 3. Admit Card & Exam Day Radar for Agreed Exams
      admissionResult.trackedExams
        .filter((ex) => agreedExamCodes.includes(ex.code))
        .forEach((ex) => {
          list.push({
            id: `alert-radar-${ex.code}`,
            category: "admit_radar",
            title_en: `Admit Card Radar: ${ex.code.replace(/_/g, " ")}`,
            title_hi: `एडमिट कार्ड रडार: ${ex.code.replace(/_/g, " ")}`,
            body_en: ex.admit_card_status_en,
            body_hi: ex.admit_card_status_hi,
            action_type: "upload_roll",
            action_label_en: "Upload Roll No.",
            action_label_hi: "रोल नंबर दर्ज करें",
            target_code: ex.code,
            timestamp: "Radar Active",
          });
        });
    } else if (admissionResult.top5[0]) {
      // Counselling mode personalized offer alerts
      const top = admissionResult.top5[0];
      list.push({
        id: `alert-offer-${top.id}`,
        category: "outreach_seat",
        title_en: `Top Seat Match Ready: ${top.short_name}`,
        title_hi: `शीर्ष सीट विकल्प तैयार: ${top.short_name}`,
        body_en: `${top.branch_name} • ${top.quota_applied} (${top.match_probability_pct}% probability). Review Parent Decision Card.`,
        body_hi: `${top.branch_name} • ${top.quota_applied} (${top.match_probability_pct}% संभावना)। निर्णय कार्ड देखें।`,
        action_type: "review_offer",
        action_label_en: "Review Offer",
        action_label_hi: "ऑफर देखें",
        target_code: top.id,
        timestamp: "Live Match",
      });
    }

    // 4. Direct Two-Way College Outreach & Offer Ready Alerts
    collegeComms
      .filter((c) => c.stage === "offer_ready" || c.stage === "college_replied")
      .slice(0, 3)
      .forEach((c) => {
        list.push({
          id: `alert-comm-${c.id}`,
          category: "outreach_seat",
          title_en:
            c.stage === "offer_ready"
              ? `Offer Ready to Review: ${c.college_name}`
              : `College Replied: ${c.college_name}`,
          title_hi:
            c.stage === "offer_ready"
              ? `ऑफर समीक्षा हेतु तैयार: ${c.college_name}`
              : `कॉलेज का उत्तर प्राप्त: ${c.college_name}`,
          body_en: c.offer_summary || c.message_body,
          body_hi: c.offer_summary || c.message_body,
          action_type: "review_offer",
          action_label_en: "Review Offer",
          action_label_hi: "ऑफर देखें",
          target_code: c.college_id,
          timestamp: c.stage === "offer_ready" ? "Offer Ready" : "Replied",
        });
      });

    // 5. Persisted Autonomous Agent Handoff Alerts (`student_live_alerts`)
    if (storedAlerts.length > 0) {
      storedAlerts.slice(0, 4).forEach((sa) => list.push(sa));
    }

    // 6. Supabase agent_logs updates
    if (remoteLogs.length > 0) {
      remoteLogs.slice(0, 2).forEach((rl) => {
        list.push({
          id: `alert-log-${rl.id}`,
          category: "outreach_seat",
          title_en: "College Outreach & Application Update",
          title_hi: "कॉलेज आउटरीच व आवेदन अपडेट",
          body_en: rl.summary,
          body_hi: rl.summary,
          action_type:
            admissionResult.mode === "counselling"
              ? "review_offer"
              : "upload_roll",
          action_label_en:
            admissionResult.mode === "counselling"
              ? "Review Offer"
              : "Track Status",
          action_label_hi:
            admissionResult.mode === "counselling"
              ? "ऑफर देखें"
              : "स्थिति देखें",
          timestamp: "Logged",
        });
      });
    } else if (admissionResult.mode === "exam_prep" && agreedExamCodes.length > 0) {
      list.push({
        id: "alert-outreach-active",
        category: "outreach_seat",
        title_en: "Scholarship & Early-Bird Outreach Active",
        title_hi: "छात्रवृत्ति व अर्ली-बर्ड आउटरीच सक्रिय",
        body_en: `Outreach sent for ${student.category} / ${student.state} eligibility matching across agreed institutions.`,
        body_hi: `${student.category} / ${student.state} पात्रता के अनुसार छात्रवृत्ति आउटरीच भेजा गया है।`,
        action_type: "open_form",
        action_label_en: "Open Form",
        action_label_hi: "विवरण देखें",
        timestamp: "Active",
      });
    }

    return list;
  }, [
    admissionResult,
    agreedExamCodes,
    collegeComms,
    documents,
    remoteLogs,
    storedAlerts,
    student,
  ]);

  const unreadCount = alerts.filter((a) => !readIds.includes(a.id)).length;

  const toggleRead = (id: string) => {
    setReadIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <>
      {/* Sleek Compact Floating Pill Above Bottom-Right AI Chatbot */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open My Live Alerts Drawer"
        className="fixed bottom-24 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#B47B2B] bg-[#2C1810] px-4 py-2.5 text-sm font-bold text-[#FFFDF9] shadow-xl transition hover:scale-[1.03] hover:bg-[#3E2318]"
      >
        <BellRing className="h-4 w-4 text-[#D4A359]" />
        <span>{lang === "hi" ? "मेरे लाइव अलर्ट" : "My Live Alerts"}</span>
        <span className="rounded-full bg-[#B47B2B] px-2 py-0.5 text-xs font-extrabold text-[#140D0A]">
          {admissionResult
            ? `${unreadCount} ${lang === "hi" ? "नए" : "New"}`
            : lang === "hi"
            ? "सेटअप"
            : "Setup"}
        </span>
      </button>

      {/* Slide-Over Side Panel (Desktop) / Bottom-Sheet Drawer (Mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-[#140D0A]/60 backdrop-blur-xs sm:items-stretch"
          onClick={() => setOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-[82vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#B47B2B]/50 bg-[#FFFDF9] shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:h-full sm:w-[395px] sm:rounded-none sm:border-l sm:border-t-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E5D9C5] bg-[#2C1810] px-5 py-4 text-[#FFFDF9] dark:border-[#3A251B]">
              <div className="flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-[#D4A359]" />
                <div>
                  <h2 className="text-base font-bold">
                    {lang === "hi"
                      ? "मेरे लाइव एडमिशन अलर्ट"
                      : "My Live Admission Alerts"}
                  </h2>
                  {admissionResult && (
                    <p className="font-mono text-xs text-[#D4A359]">
                      {admissionResult.sarthiApplicationId} •{" "}
                      {student.preferred_region === "home_state"
                        ? student.state
                        : "All India"}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
              {!admissionResult ? (
                <div className="rounded-2xl border border-[#B47B2B]/40 bg-[#F6F1E7] p-5 text-center dark:border-[#3A251B] dark:bg-[#140D0A]">
                  <Sparkles className="mx-auto h-8 w-8 text-[#B47B2B]" />
                  <h3 className="mt-3 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    {lang === "hi"
                      ? "व्यक्तिगत अलर्ट अनलॉक करें"
                      : "Personalized Alerts Locked"}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
                    {lang === "hi"
                      ? "अपनी रैंक, राज्य और ब्रांच के अनुरूप लाइव परीक्षा व एडमिशन अलर्ट पाने के लिए 3-चरणीय प्रोफाइल पूरा करें।"
                      : "Complete your 3-step profile to unlock personalized live exam & admission alerts tailored to your rank, state, and branch."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                  >
                    {lang === "hi"
                      ? "3-चरणीय प्रोफाइल शुरू करें"
                      : "Complete 3-Step Profile"}
                  </button>
                </div>
              ) : alerts.length === 0 ? (
                <div className="rounded-2xl border border-[#1E6B52]/30 bg-[#1E6B52]/5 p-5 text-center text-sm font-semibold text-[#1E6B52] dark:text-emerald-300">
                  <CheckCircle2 className="mx-auto mb-2 h-7 w-7" />
                  {lang === "hi"
                    ? "सभी आवश्यक कार्य पूर्ण हैं। नए अपडेट आते ही यहाँ दिखेंगे।"
                    : "All immediate actions completed. New personalized updates will appear here automatically."}
                </div>
              ) : (
                alerts.map((al) => {
                  const isRead = readIds.includes(al.id);
                  const categoryBadge =
                    al.category === "action_required"
                      ? {
                          label:
                            lang === "hi"
                              ? "तत्काल कार्रवाई"
                              : "Immediate Action",
                          cls: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
                          icon: <AlertTriangle className="h-3.5 w-3.5" />,
                        }
                      : al.category === "admit_radar"
                      ? {
                          label:
                            lang === "hi"
                              ? "एडमिट कार्ड रडार"
                              : "Admit Card Radar",
                          cls: "bg-[#1E6B52]/15 text-[#1E6B52] dark:text-emerald-300",
                          icon: <BellRing className="h-3.5 w-3.5" />,
                        }
                      : {
                          label:
                            lang === "hi"
                              ? "कॉलेज आउटरीच व सीट"
                              : "Outreach & Seat",
                          cls: "bg-[#B47B2B]/20 text-[#2C1810] dark:text-[#D4A359]",
                          icon: <MailCheck className="h-3.5 w-3.5" />,
                        };

                  return (
                    <div
                      key={al.id}
                      className={`rounded-2xl border p-4 transition ${
                        isRead
                          ? "border-[#E5D9C5]/70 bg-[#F6F1E7]/50 opacity-70 dark:border-[#3A251B] dark:bg-[#140D0A]/50"
                          : "border-[#B47B2B]/50 bg-[#F6F1E7] shadow-xs dark:border-[#3A251B] dark:bg-[#140D0A]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${categoryBadge.cls}`}
                        >
                          {categoryBadge.icon}
                          <span>{categoryBadge.label}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-[#2C1810]/60 dark:text-[#F6F1E7]/60">
                          {al.timestamp}
                        </span>
                      </div>

                      <h3 className="mt-2 text-sm font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                        {lang === "hi" ? al.title_hi : al.title_en}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
                        {lang === "hi" ? al.body_hi : al.body_en}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5D9C5] pt-2.5 dark:border-[#3A251B]">
                        <button
                          type="button"
                          onClick={() => {
                            onAlertAction(al);
                            setOpen(false);
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#2C1810] px-3 py-1 text-xs font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                        >
                          <span>
                            {lang === "hi"
                              ? al.action_label_hi
                              : al.action_label_en}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleRead(al.id)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2C1810]/70 hover:bg-[#E5D9C5]/50 dark:text-[#F6F1E7]/70"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {isRead
                              ? lang === "hi"
                                ? "पठित"
                                : "Read"
                              : lang === "hi"
                              ? "पठित चिह्नित करें"
                              : "Mark as Read"}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
