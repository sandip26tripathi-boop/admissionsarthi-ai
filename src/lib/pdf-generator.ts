import { jsPDF } from "jspdf";
import { CollegeMatch, PaymentReceiptRecord, StudentProfile } from "@/types/edupath";

function drawHeader(doc: jsPDF, title: string, subtitle: string) {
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
  doc.setFontSize(15);
  doc.text(title, 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(212, 163, 89);
  doc.text(subtitle, 14, 24);
}

/**
 * Generates Provisional Seat Confirmation & Physical Reporting Checklist PDF
 * including campus address, reporting date, and mandatory original documents.
 */
export function downloadProvisionalAdmissionLetterPdf(
  student: StudentProfile,
  college: CollegeMatch,
  sarthiApplicationId: string
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawHeader(
    doc,
    "PROVISIONAL SEAT CONFIRMATION & REPORTING CHECKLIST",
    `Application ID: ${sarthiApplicationId} • Ref: ${college.provisional_offer_code} • AICTE / NIRF / DTE`
  );

  doc.setTextColor(44, 24, 16);
  doc.setFontSize(12);
  doc.text("1. Confirmed Seat & Physical Reporting Details", 14, 44);

  const academicText =
    student.class_12_status === "passed"
      ? `12th Passed${
          student.class_12_passing_year ? ` (${student.class_12_passing_year})` : ""
        } (${student.pcm_percent ?? 0}% PCM)`
      : `12th Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${student.class_12_expected_percent ?? 0}%)`;

  const birthYear = student.dob ? Number(student.dob.slice(0, 4)) : 0;
  const hasDropYearGap =
    student.class_12_status === "passed" &&
    (student.class_12_passing_year === "2025" ||
      student.class_12_passing_year === "2024_or_earlier" ||
      (birthYear > 0 && 2027 - birthYear >= 19));

  const jeeText =
    student.jee_status === "declared"
      ? `${student.jee_main_percentile ?? 0} %ile (CRL Rank: ${(student.jee_main_crl_rank ?? 0).toLocaleString("en-IN")})`
      : "Result Fetched / Counselling Active";

  const rows: [string, string][] = [
    ["Sarthi Application ID", sarthiApplicationId],
    ["Candidate Name", `${student.full_name} (${student.gender}, DOB: ${student.dob})`],
    ["Student Contact", `${student.phone} | ${student.email}`],
    ["Parent Dual-Contact", `${student.parent_phone} | ${student.parent_email}`],
    ["Domicile & Category", `${student.state} (${student.category})`],
    ["Academic & JEE Status", `${academicText} | ${jeeText}`],
    ["Allotted Institution", college.name_en],
    ["Campus Address", college.address],
    ["Physical Reporting Date", college.reporting_date],
    ["Branch & Authority", `${college.branch_name} (${college.counselling_authority})`],
    ["Quota / Fee Waiver", college.quota_applied],
    ["Gross vs Net Fee/yr", `Gross Rs. ${college.gross_annual_tuition_fee_inr.toLocaleString("en-IN")} -> Net Rs. ${college.effective_annual_fee_inr.toLocaleString("en-IN")} / yr`],
    ["1st-Day Reporting Fee", `Rs. ${college.first_day_deposit_inr.toLocaleString("en-IN")} (Refundable Est: Rs. ${college.post_scholarship_refund_inr.toLocaleString("en-IN")})`],
    ["Verified NIRF Median Pkg", `Rs. ${college.nirf_median_package_lpa} LPA (${college.three_year_placement_pct}% 3-yr placement)`],
  ];

  let y = 52;
  rows.forEach(([label, value]) => {
    doc.setDrawColor(229, 217, 197);
    doc.line(14, y + 2, 196, y + 2);
    doc.setFontSize(9);
    doc.setTextColor(100, 82, 70);
    doc.text(`${label}:`, 14, y);
    doc.setTextColor(44, 24, 16);
    doc.text(value.slice(0, 72), 68, y);
    y += 8.2;
  });

  doc.setFillColor(246, 241, 231);
  doc.setDrawColor(180, 123, 43);
  doc.roundedRect(14, y + 4, 182, hasDropYearGap ? 58 : 46, 2, 2, "FD");
  doc.setFontSize(10.5);
  doc.setTextColor(44, 24, 16);
  doc.text("2. Mandatory Physical Reporting Checklist (Carry Originals + 3 Sets):", 18, y + 12);
  doc.setFontSize(9);
  doc.setTextColor(62, 35, 24);
  const checklist = [
    "[ ] Provisional Seat Allotment Letter & Fee Payment Receipt",
    "[ ] Class 10th & 12th Original Marksheets + JEE Main Scorecard",
    "[ ] Transfer Certificate (TC), Migration Certificate & Character Certificate",
    "[ ] Medical Fitness Certificate (signed by Registered Medical Practitioner)",
    "[ ] State Domicile, Category/EWS & Latest Income Certificate (TFW/MMVY/Pragati)",
  ];
  if (hasDropYearGap) {
    checklist.push(
      "[ ] GAP CERTIFICATE (Rs. 50/100 Non-Judicial Stamp Affidavit stating drop-year JEE prep)"
    );
  }
  let cy = y + 19;
  checklist.forEach((line) => {
    doc.text(line, 18, cy);
    cy += 5.5;
  });

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Conceptualized & Developed by Sandeep K. Tripathi (Senior Educator & Researcher) | +91 9039757766",
    14,
    286
  );

  doc.save(
    `Provisional_Reporting_Kit_${sarthiApplicationId}_${student.full_name.replace(/\s+/g, "_")}.pdf`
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

export function downloadChoiceFillingPdf(
  student: StudentProfile,
  shortlist: CollegeMatch[],
  sarthiApplicationId: string
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawHeader(
    doc,
    "PRIORITY-RANKED COUNSELLING CHOICE-FILLING SHEET",
    `Application ID: ${sarthiApplicationId} • Candidate: ${student.full_name} (${student.category})`
  );

  doc.setTextColor(44, 24, 16);
  doc.setFontSize(11);
  doc.text(
    `Region: ${
      student.preferred_region === "home_state"
        ? `${student.state} (Home State)`
        : "All India"
    } | Preferred Branches: ${student.preferred_branches.join(", ")}`,
    14,
    43
  );

  let y = 54;
  shortlist.forEach((c, idx) => {
    doc.setDrawColor(229, 217, 197);
    doc.setFillColor(246, 241, 231);
    doc.roundedRect(14, y - 5, 182, 22, 2, 2, "FD");
    doc.setFontSize(10);
    doc.setTextColor(44, 24, 16);
    doc.text(
      `Rank #${idx + 1}: ${c.short_name} — ${c.branch_name} (${c.branch_code})`,
      18,
      y + 1
    );
    doc.setFontSize(8.5);
    doc.setTextColor(100, 82, 70);
    doc.text(
      `Authority: ${c.counselling_authority} | Quota: ${c.quota_applied} | 4-Yr Net Fee: Rs. ${c.total_4yr_net_fee_inr.toLocaleString(
        "en-IN"
      )} | Median: Rs. ${c.nirf_median_package_lpa} LPA | Chance: ${
        c.match_probability_pct
      }%`,
      18,
      y + 9
    );
    y += 26;
  });

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "AdmissionSarthi AI • Ranked strictly by eligibility, ROI, NIRF & placement metrics.",
    14,
    286
  );
  doc.save(
    `Choice_Filling_Preference_${sarthiApplicationId}_${student.full_name.replace(
      /\s+/g,
      "_"
    )}.pdf`
  );
}

/**
 * Generates an official Digital Payment Receipt / Tax Invoice PDF (or Testing Preview Receipt).
 */
export function downloadPaymentReceiptPdf(
  student: StudentProfile,
  receipt: PaymentReceiptRecord
) {
  const doc = new jsPDF();
  const isPreview = receipt.mode === "testing_preview";

  doc.setFillColor(44, 24, 16);
  doc.rect(0, 0, 210, 34, "F");

  doc.setTextColor(212, 163, 89);
  doc.setFontSize(17);
  doc.text("AdmissionSarthi AI — Digital Payment Receipt & Tax Invoice", 14, 16);

  doc.setTextColor(255, 253, 249);
  doc.setFontSize(9.5);
  doc.text(
    isPreview
      ? "TESTING PREVIEW RECEIPT (Fee Waived During Preview Phase)"
      : "OFFICIAL TAX INVOICE (Inclusive of 18% GST)",
    14,
    25
  );

  doc.setFillColor(246, 241, 231);
  doc.roundedRect(14, 42, 182, 58, 3, 3, "F");
  doc.setTextColor(44, 24, 16);
  doc.setFontSize(11);
  doc.text(`Receipt / Invoice No.: ${receipt.receipt_number}`, 20, 52);
  doc.text(`Transaction ID: ${receipt.transaction_id}`, 20, 61);
  doc.text(`Sarthi Application ID: ${receipt.sarthi_application_id}`, 20, 70);
  doc.text(
    `Candidate: ${student.full_name || receipt.student_name} (${student.email || receipt.student_email || "Verified Gmail"})`,
    20,
    79
  );
  doc.text(`Issued At: ${new Date(receipt.issued_at).toLocaleString("en-IN")}`, 20, 88);

  doc.setDrawColor(180, 123, 43);
  doc.roundedRect(14, 108, 182, 46, 3, 3, "S");
  doc.setFontSize(12);
  doc.setTextColor(30, 107, 82);
  doc.text(receipt.plan_name, 20, 120);
  doc.setFontSize(11);
  doc.setTextColor(44, 24, 16);
  doc.text(`Payment Method: ${receipt.payment_method}`, 20, 130);
  doc.text(
    `Amount Paid: Rs. ${receipt.amount_inr.toLocaleString("en-IN")} (GST Included: Rs. ${receipt.gst_included_inr})`,
    20,
    140
  );

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Conceptualized & Developed by Sandeep K. Tripathi (Senior Educator & Researcher) | ask.sandeepktripathi@gmail.com",
    14,
    276
  );

  doc.save(
    `${isPreview ? "Testing_Preview_Receipt" : "Payment_Invoice"}_${receipt.sarthi_application_id}.pdf`
  );
}
