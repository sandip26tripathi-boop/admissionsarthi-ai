import { jsPDF } from "jspdf";
import { CollegeMatch, StudentProfile } from "@/types/edupath";

function drawWatermark(doc: jsPDF) {
  doc.saveGraphicsState();
  doc.setTextColor(228, 234, 244);
  doc.setFontSize(28);
  doc.text("AdmissionSarthi AI • Verified", 35, 165, { angle: 35 });
  doc.restoreGraphicsState();
}

/**
 * Generates a branded, multi-page Counseling & Placement Roadmap PDF
 * ready for parents and counseling desk reference.
 */
export function downloadCounselingRoadmapPdf(
  student: StudentProfile,
  top5: CollegeMatch[]
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Page 1: Header + Verified Student Summary + Top 5 Locked Colleges
  drawWatermark(doc);
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text("AdmissionSarthi AI — Verified Admission & ROI Roadmap", 14, 13);
  doc.setFontSize(9.5);
  doc.text(
    "Data Sources: AICTE, NIRF, JoSAA & State DTE Records | Autonomous Execution Engine",
    14,
    21
  );

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text("1. Student & Quota Verification Summary", 14, 38);

  doc.setFontSize(10);
  const isTfw = student.annual_family_income_inr <= 800000;
  const profileLines = [
    `Student Name: ${student.full_name}   |   State: ${student.state} (${student.district})`,
    `Category: ${student.category}   |   Board: ${student.board}   |   PCM %: ${student.pcm_percent}%`,
    `JEE Main: ${student.jee_main_percentile} %ile (CRL Rank: ${student.jee_main_crl_rank.toLocaleString("en-IN")})`,
    `Annual Family Income: Rs. ${student.annual_family_income_inr.toLocaleString("en-IN")} (${
      isTfw ? "TFW / MMVY Fee Waiver Eligible" : "Standard Fee Bracket"
    })`,
    `Target Branches: ${student.preferred_branches.join(", ")}   |   Max Budget: Rs. ${student.max_annual_budget_inr.toLocaleString("en-IN")}/yr`,
  ];

  let y = 46;
  for (const line of profileLines) {
    doc.text(line, 14, y);
    y += 6.5;
  }

  doc.setFontSize(12);
  doc.text("2. Locked Top-5 High-ROI Colleges (Ranked by NIRF Median & ROI)", 14, y + 6);
  y += 14;

  top5.forEach((col, idx) => {
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(14, y - 4, 182, 24, 2, 2);
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `#${idx + 1} ${col.short_name} — ${col.branch_code} [${col.tier_bucket.toUpperCase()}]`,
      17,
      y + 2
    );
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Authority: ${col.counselling_authority} | Net Fee: Rs. ${col.effective_annual_fee_inr.toLocaleString("en-IN")}/yr | NIRF Median: ${col.nirf_median_package_lpa} LPA | 3-Yr Placement: ${col.three_year_placement_pct}%`,
      17,
      y + 9
    );
    doc.text(
      `ROI Score: ${col.roi_score}% | Cutoff Rank: ${col.closing_rank_applicable.toLocaleString("en-IN")} | Chance: ${col.match_probability_pct}% | Spot/CLC Seats: ${col.vacant_seats_spot_clc}`,
      17,
      y + 15
    );
    y += 28;
  });

  // Page 2: CLC Nodal Officer Contacts + Placement Bridge Checklist + Attribution
  doc.addPage();
  drawWatermark(doc);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text("3. Spot Round / CLC Nodal Officer Directory", 14, 20);

  let py = 28;
  top5.forEach((col) => {
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${col.short_name} (${col.vacant_seats_spot_clc} CLC Vacant): ${col.nodal_officer.name} — ${col.nodal_officer.designation}`,
      14,
      py
    );
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Phone: ${col.nodal_officer.phone} | Email: ${col.nodal_officer.email} | Hours: ${col.nodal_officer.clc_desk_hours}`,
      14,
      py + 5
    );
    py += 13;
  });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text("4. Mandatory Admission & Scholarship Document Checklist", 14, py + 6);
  py += 14;
  const docs = [
    "[ ] JEE Main Scorecard & Admit Card",
    "[ ] Class 10th & 12th DigiLocker Marksheets (PCM Verified)",
    "[ ] State Domicile Certificate & Category / EWS Certificate",
    "[ ] Latest Annual Income Certificate (for TFW / MMVY Fee Waiver)",
    "[ ] Transfer Certificate (TC), Migration & 4 Passport Photos",
  ];
  doc.setFontSize(9.5);
  docs.forEach((d) => {
    doc.text(d, 16, py);
    py += 6.5;
  });

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "AdmissionSarthi AI | Developed & Maintained by Sandeep K. Tripathi (ask.sandeepktripathi@gmail.com | +91 9039757766)",
    14,
    285
  );

  doc.save(`AdmissionSarthi_Roadmap_${student.full_name.replace(/\s+/g, "_")}.pdf`);
}

/**
 * Generates a 1-click pre-filled Spot Round / CLC Application Form PDF
 * for immediate seat-locking at the college nodal desk.
 */
export function downloadSpotAdmissionFormPdf(
  student: StudentProfile,
  college: CollegeMatch
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawWatermark(doc);

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text("SPOT ROUND / CLC SEAT-LOCK APPLICATION FORM", 14, 12);
  doc.setFontSize(9);
  doc.text(
    `${college.name_en} (${college.counselling_authority}) | Branch: ${college.branch_name}`,
    14,
    19
  );

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text("To: The Admission / CLC Nodal Officer", 14, 34);
  doc.setFontSize(9.5);
  doc.text(
    `${college.nodal_officer.name} (${college.nodal_officer.designation}) | ${college.nodal_officer.email}`,
    14,
    40
  );

  doc.setDrawColor(148, 163, 184);
  doc.line(14, 44, 196, 44);

  const fields = [
    ["Candidate Full Name", student.full_name],
    ["Date of Birth", student.dob],
    ["Contact Mobile & Email", `${student.phone} | ${student.email}`],
    ["Domicile State & District", `${student.state} (${student.district})`],
    ["Category & Fee Waiver", `${student.category} | Annual Income: Rs. ${student.annual_family_income_inr.toLocaleString("en-IN")}`],
    ["Class 12 Board & PCM %", `${student.board} | ${student.pcm_percent}%`],
    ["JEE Main Percentile / CRL", `${student.jee_main_percentile} %ile | CRL Rank: ${student.jee_main_crl_rank}`],
    ["Applied Branch & Quota", `${college.branch_name} (${college.branch_code}) | ${student.annual_family_income_inr <= 800000 && college.tfw_seats_available ? "TFW / General" : student.category}`],
    ["Reported Vacant CLC Seats", `${college.vacant_seats_spot_clc} seats tracked`],
  ];

  let y = 54;
  fields.forEach(([label, val]) => {
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${label}:`, 14, y);
    doc.setTextColor(15, 23, 42);
    doc.text(val, 72, y);
    y += 9;
  });

  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    "Declaration: I hereby declare that all marks, domicile, and income details verified via DigiLocker are true.",
    14,
    y + 10
  );
  doc.text(`Applicant Signature: ________________________`, 14, y + 26);
  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`, 145, y + 26);

  doc.save(
    `Spot_CLC_Form_${college.short_name.replace(/\s+/g, "_")}_${student.full_name.replace(/\s+/g, "_")}.pdf`
  );
}
