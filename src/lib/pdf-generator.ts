import { jsPDF } from "jspdf";
import { CollegeMatch, StudentProfile } from "@/types/edupath";

/**
 * Generates an executive Provisional Admission & Seat-Lock Letter PDF
 * styled in Deep Royal Navy (#0B192C) & Champagne Gold (#C59B27).
 */
export function downloadProvisionalAdmissionLetterPdf(
  student: StudentProfile,
  college: CollegeMatch,
  sarthiApplicationId: string
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  doc.saveGraphicsState();
  doc.setTextColor(235, 232, 224);
  doc.setFontSize(26);
  doc.text("AdmissionSarthi AI • Verified", 38, 165, { angle: 35 });
  doc.restoreGraphicsState();

  doc.setFillColor(11, 25, 44);
  doc.rect(0, 0, 210, 34, "F");
  doc.setFillColor(197, 155, 39);
  doc.rect(0, 34, 210, 1.5, "F");

  doc.setTextColor(250, 248, 245);
  doc.setFontSize(17);
  doc.text("PROVISIONAL ADMISSION & SEAT-LOCK LETTER", 14, 15);
  doc.setFontSize(9.5);
  doc.setTextColor(212, 175, 55);
  doc.text(
    `Application ID: ${sarthiApplicationId} • Ref: ${college.provisional_offer_code} • AICTE / NIRF / DTE`,
    14,
    25
  );

  doc.setTextColor(11, 25, 44);
  doc.setFontSize(12);
  doc.text("Candidate & Seat Allotment Summary", 14, 47);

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
    ["Mobile / WhatsApp", student.phone],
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

  let y = 56;
  rows.forEach(([label, value]) => {
    doc.setDrawColor(230, 223, 211);
    doc.line(14, y + 2, 196, y + 2);
    doc.setFontSize(9.5);
    doc.setTextColor(90, 102, 118);
    doc.text(`${label}:`, 14, y);
    doc.setTextColor(11, 25, 44);
    doc.text(value, 72, y);
    y += 9.5;
  });

  doc.setFillColor(250, 248, 245);
  doc.setDrawColor(197, 155, 39);
  doc.roundedRect(14, y + 5, 182, 30, 2, 2, "FD");
  doc.setFontSize(10);
  doc.setTextColor(11, 25, 44);
  doc.text("Mandatory Reporting Documents (Originals + 2 Sets):", 18, y + 13);
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    "1. JEE Scorecard / Admit Card  2. 10th & 12th Marksheets  3. Domicile & Category Certificate",
    18,
    y + 20
  );
  doc.text(
    "4. Latest Income Certificate (TFW/MMVY/Pragati)  5. TC, Migration & Aadhaar Card",
    18,
    y + 27
  );

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Conceptualized & Developed by Sandeep K. Tripathi — M.Sc. Mathematics, M.A., B.Ed. (ask.sandeepktripathi@gmail.com)",
    14,
    285
  );

  doc.save(
    `Provisional_Admission_Letter_${sarthiApplicationId}_${student.full_name.replace(/\s+/g, "_")}.pdf`
  );
}
