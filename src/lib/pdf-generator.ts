import { jsPDF } from "jspdf";
import { CollegeMatch, StudentProfile } from "@/types/edupath";

function drawHeader(
  doc: jsPDF,
  title: string,
  subtitle: string
) {
  doc.saveGraphicsState();
  doc.setTextColor(235, 232, 224);
  doc.setFontSize(26);
  doc.text("AdmissionSarthi AI • Verified", 38, 165, { angle: 35 });
  doc.restoreGraphicsState();

  doc.setFillColor(44, 24, 16);
  doc.rect(0, 0, 210, 32, "F");
  doc.setFillColor(180, 123, 43);
  doc.rect(0, 32, 210, 1.5, "F");

  doc.setTextColor(255, 253, 249);
  doc.setFontSize(16);
  doc.text(title, 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(212, 163, 89);
  doc.text(subtitle, 14, 24);
}

export function downloadProvisionalAdmissionLetterPdf(
  student: StudentProfile,
  college: CollegeMatch,
  sarthiApplicationId: string
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawHeader(
    doc,
    "PROVISIONAL ADMISSION & SEAT-LOCK LETTER",
    `Application ID: ${sarthiApplicationId} • Ref: ${college.provisional_offer_code} • AICTE / NIRF / DTE`
  );

  doc.setTextColor(11, 25, 44);
  doc.setFontSize(12);
  doc.text("Candidate & Seat Allotment Summary", 14, 46);

  const academicText =
    student.class_12_status === "passed"
      ? `12th Passed (${student.pcm_percent ?? 0}% PCM)`
      : `12th Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${student.class_12_expected_percent ?? 0}%)`;

  const jeeText =
    student.jee_status === "declared"
      ? `${student.jee_main_percentile ?? 0} %ile (CRL Rank: ${(student.jee_main_crl_rank ?? 0).toLocaleString("en-IN")})`
      : "Appearing / Result Awaited (Exam Radar Active)";

  const rows: [string, string][] = [
    ["Sarthi Application ID", sarthiApplicationId],
    ["Candidate Name", student.full_name],
    ["Date of Birth & Gender", `${student.dob} | ${student.gender}`],
    ["Mobile & Email", `${student.phone} | ${student.email}`],
    ["Domicile & Category", `${student.state} (${student.category})`],
    ["Academic Status", academicText],
    ["JEE / Entrance Status", jeeText],
    ["Allotted Institution", college.name_en],
    ["Branch Allotted", `${college.branch_name} (${college.branch_code})`],
    ["Counselling Authority", college.counselling_authority],
    ["Quota / Fee Waiver", college.quota_applied],
    ["Net Annual Tuition Fee", `Rs. ${college.effective_annual_fee_inr.toLocaleString("en-IN")} / year`],
    ["Verified NIRF Median Pkg", `Rs. ${college.nirf_median_package_lpa} LPA (${college.three_year_placement_pct}% 3-yr placement)`],
  ];

  let y = 55;
  rows.forEach(([label, value]) => {
    doc.setDrawColor(230, 223, 211);
    doc.line(14, y + 2, 196, y + 2);
    doc.setFontSize(9.5);
    doc.setTextColor(90, 102, 118);
    doc.text(`${label}:`, 14, y);
    doc.setTextColor(11, 25, 44);
    doc.text(value, 72, y);
    y += 9;
  });

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Conceptualized & Developed by Sandeep K. Tripathi (M.Sc. Mathematics, M.A., B.Ed. — Senior Educator)",
    14,
    285
  );

  doc.save(
    `Provisional_Admission_Letter_${sarthiApplicationId}_${student.full_name.replace(/\s+/g, "_")}.pdf`
  );
}

export function downloadChoiceFillingCsv(
  student: StudentProfile,
  top5: CollegeMatch[],
  sarthiApplicationId: string
) {
  const headers = [
    "Priority",
    "College Name",
    "Authority",
    "Branch",
    "Tier",
    "3-Yr Opening Rank",
    "Applicable Closing Rank",
    "Net Annual Fee (INR)",
    "NIRF Median (LPA)",
    "Admission Chance (%)",
  ];
  const lines = top5.map((c) =>
    [
      c.choice_priority,
      `"${c.name_en}"`,
      `"${c.counselling_authority}"`,
      `"${c.branch_name} (${c.branch_code})"`,
      c.tier_bucket.toUpperCase(),
      c.opening_rank_3yr,
      c.closing_rank_applicable,
      c.effective_annual_fee_inr,
      c.nirf_median_package_lpa,
      c.match_probability_pct,
    ].join(",")
  );
  const csv = [headers.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Choice_Filling_${sarthiApplicationId}_${student.full_name.replace(/\s+/g, "_")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadClcSpotApplicationPdf(
  student: StudentProfile,
  college: CollegeMatch,
  sarthiApplicationId: string
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawHeader(
    doc,
    "CLC / SPOT ROUND VACANT SEAT APPLICATION",
    `${college.short_name} (${college.counselling_authority}) • Application ID: ${sarthiApplicationId}`
  );

  doc.setTextColor(11, 25, 44);
  doc.setFontSize(10.5);
  doc.text(`To: ${college.nodal_officer_name} (${college.admission_email})`, 14, 46);
  doc.text(`Contact Desk: ${college.nodal_officer_phone}`, 14, 52);

  const fields: [string, string][] = [
    ["Candidate Name", student.full_name],
    ["Date of Birth & Gender", `${student.dob} | ${student.gender}`],
    ["Mobile & Email", `${student.phone} | ${student.email}`],
    ["Domicile & Category", `${student.state} | ${student.category}`],
    ["Family Income", `Rs. ${(student.annual_family_income_inr ?? 0).toLocaleString("en-IN")}`],
    ["Applied Branch & Quota", `${college.branch_name} | ${college.quota_applied}`],
    ["Reported Vacant CLC Seats", `${college.vacant_seats_spot_clc} vacant seat(s) sniped`],
  ];

  let y = 66;
  fields.forEach(([k, v]) => {
    doc.setFontSize(9.5);
    doc.setTextColor(90, 102, 118);
    doc.text(`${k}:`, 14, y);
    doc.setTextColor(11, 25, 44);
    doc.text(v, 72, y);
    y += 9;
  });

  doc.text("Applicant Signature: ________________________", 14, y + 20);
  doc.save(
    `CLC_Spot_Application_${college.short_name.replace(/\s+/g, "_")}_${sarthiApplicationId}.pdf`
  );
}
