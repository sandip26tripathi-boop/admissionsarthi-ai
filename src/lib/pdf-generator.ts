import { jsPDF } from "jspdf";
import { CollegeMatch, StudentProfile } from "@/types/edupath";

/**
 * Generates an executive Provisional Admission & Seat-Lock Letter PDF
 * styled in Deep Royal Navy (#0B192C) & Champagne Gold (#C59B27).
 */
export function downloadProvisionalAdmissionLetterPdf(
  student: StudentProfile,
  college: CollegeMatch
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Watermark
  doc.saveGraphicsState();
  doc.setTextColor(235, 232, 224);
  doc.setFontSize(26);
  doc.text("AdmissionSarthi AI • Verified", 38, 165, { angle: 35 });
  doc.restoreGraphicsState();

  // Deep Royal Navy Header (#0B192C)
  doc.setFillColor(11, 25, 44);
  doc.rect(0, 0, 210, 32, "F");
  // Champagne Gold Accent Line (#C59B27)
  doc.setFillColor(197, 155, 39);
  doc.rect(0, 32, 210, 1.5, "F");

  doc.setTextColor(250, 248, 245);
  doc.setFontSize(17);
  doc.text("PROVISIONAL ADMISSION & SEAT-LOCK LETTER", 14, 15);
  doc.setFontSize(9.5);
  doc.setTextColor(212, 175, 55);
  doc.text(
    `AdmissionSarthi AI • Ref: ${college.provisional_offer_code} • Verified AICTE / NIRF / DTE Records`,
    14,
    24
  );

  // Student & Seat Block
  doc.setTextColor(11, 25, 44);
  doc.setFontSize(12);
  doc.text("Confirmed Seat Allotment Summary", 14, 46);

  const rows: [string, string][] = [
    ["Candidate Name", student.full_name],
    ["Mobile / WhatsApp", student.phone],
    ["Domicile & Category", `${student.state} (${student.category})`],
    ["Class 12 PCM / JEE", `${student.pcm_percent}% PCM | ${student.jee_main_percentile} %ile (Rank: ${student.jee_main_crl_rank.toLocaleString("en-IN")})`],
    ["Allotted Institution", college.name_en],
    ["Branch Allotted", `${college.branch_name} (${college.branch_code})`],
    ["Counselling Authority", college.counselling_authority],
    ["Quota / Fee Waiver", college.quota_applied],
    ["Net Annual Tuition Fee", `Rs. ${college.effective_annual_fee_inr.toLocaleString("en-IN")} / year`],
    ["Verified NIRF Median Pkg", `Rs. ${college.nirf_median_package_lpa} LPA (${college.three_year_placement_pct}% 3-yr placement)`],
    ["Official Admission Cell", college.admission_email],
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
    y += 10;
  });

  // Next Steps Box
  doc.setFillColor(250, 248, 245);
  doc.setDrawColor(197, 155, 39);
  doc.roundedRect(14, y + 6, 182, 34, 2, 2, "FD");
  doc.setFontSize(10.5);
  doc.setTextColor(11, 25, 44);
  doc.text("Mandatory Reporting Documents (Originals + 2 Sets):", 18, y + 14);
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(
    "1. JEE Main Scorecard  2. Class 10th & 12th Marksheets  3. Domicile & Category Certificate",
    18,
    y + 22
  );
  doc.text(
    "4. Latest Income Certificate (for TFW / MMVY)  5. TC, Migration & Aadhaar Card",
    18,
    y + 29
  );

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Conceptualized & Developed by Sandeep K. Tripathi (ask.sandeepktripathi@gmail.com | +91 9039757766)",
    14,
    284
  );

  doc.save(
    `Provisional_Admission_Letter_${college.short_name.replace(/\s+/g, "_")}_${student.full_name.replace(/\s+/g, "_")}.pdf`
  );
}
