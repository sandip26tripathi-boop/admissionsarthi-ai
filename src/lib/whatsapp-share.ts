import { CollegeCatalogItem, CollegeMatch, Language } from "@/types/edupath";

const PORTAL_URL = "https://admissionsarthi-ai.vercel.app";

type ShareableCollege = Pick<
  CollegeCatalogItem,
  | "name_en"
  | "name_hi"
  | "short_name"
  | "branch_name"
  | "annual_tuition_fee_inr"
  | "hostel_fee_annual_inr"
> &
  Partial<
    Pick<CollegeMatch, "effective_annual_fee_inr" | "closing_rank_applicable">
  >;

export function buildCollegeWhatsAppShareUrl(
  college: ShareableCollege,
  lang: Language
): string {
  const collegeName =
    (lang === "hi" ? college.name_hi : college.name_en) ||
    college.short_name ||
    college.name_en;
  const tuitionFee =
    college.effective_annual_fee_inr ?? college.annual_tuition_fee_inr;
  const hostelFee = college.hostel_fee_annual_inr;
  const cutoffRank = college.closing_rank_applicable;

  const lines =
    lang === "hi"
      ? [
          `🎓 ${collegeName}`,
          college.branch_name ? `ब्रांच: ${college.branch_name}` : null,
          `वार्षिक ट्यूशन फीस: ₹${tuitionFee.toLocaleString("en-IN")}`,
          `वार्षिक हॉस्टल फीस: ₹${hostelFee.toLocaleString("en-IN")}`,
          cutoffRank
            ? `कट-ऑफ / रैंक संदर्भ: CRL ~${cutoffRank.toLocaleString("en-IN")}`
            : null,
          `पोर्टल: ${PORTAL_URL}`,
          "",
          "नोट: ये आंकड़े केवल अनुमानित संदर्भ हैं। कृपया अंतिम निर्णय से पहले आधिकारिक पोर्टल पर पुष्टि अवश्य करें।",
        ]
      : [
          `🎓 ${collegeName}`,
          college.branch_name ? `Branch: ${college.branch_name}` : null,
          `Annual Tuition Fee: ₹${tuitionFee.toLocaleString("en-IN")}`,
          `Annual Hostel Fee: ₹${hostelFee.toLocaleString("en-IN")}`,
          cutoffRank
            ? `Cutoff / Rank Ref: CRL ~${cutoffRank.toLocaleString("en-IN")}`
            : null,
          `Portal: ${PORTAL_URL}`,
          "",
          "Note: Figures are tentative references only. Please verify all details on the official portal before deciding.",
        ];

  const text = lines.filter((line): line is string => line !== null).join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
