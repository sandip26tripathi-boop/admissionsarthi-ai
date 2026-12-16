import { NextRequest, NextResponse } from "next/server";
import { COLLEGE_CATALOG } from "@/lib/mock-data";
import { scoreCatalogItem } from "@/lib/match-engine";
import { appendAgentLog } from "@/lib/lead-store";
import { cacheGetOrSet } from "@/lib/redis";
import { CollegeCatalogItem, StudentProfile } from "@/types/edupath";

const EXTRA_KNOWN_DIRECTORY: CollegeCatalogItem[] = [
  {
    id: "col-upes-cse",
    name_en: "UPES Dehradun (School of Computer Science)",
    name_hi: "UPES देहरादून (स्कूल ऑफ कंप्यूटर साइंस)",
    short_name: "UPES Dehradun",
    city: "Dehradun",
    state: "Uttarakhand",
    address: "Bidholi Via Prem Nagar, Dehradun, UK 248007",
    reporting_date: "2027-07-24 (10:00 AM)",
    college_type: "Deemed_University",
    nirf_rank: 42,
    aicte_approved: true,
    counselling_authority: "UPESMET / JEE Main Merit",
    counselling_fee_inr: 1350,
    branch_code: "CSE",
    branch_name: "Computer Science & Engineering",
    annual_tuition_fee_inr: 340000,
    hostel_fee_annual_inr: 155000,
    tfw_seats_available: false,
    mmvy_eligible: false,
    opening_rank_3yr: 18000,
    closing_rank_gen: 120000,
    closing_rank_obc: 135000,
    closing_rank_sc: 210000,
    closing_rank_st: 260000,
    closing_rank_ews: 125000,
    closing_rank_tfw: 110000,
    nirf_median_package_lpa: 7.4,
    highest_package_lpa: 50.0,
    three_year_placement_pct: 90,
    vacant_seats_spot_clc: 0,
    admission_email: "enrollments@upes.ac.in",
    nodal_officer_name: "UPES Admissions Office",
    nodal_officer_phone: "+91 1800-102-8737",
    campus_image_url:
      "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=900&q=80",
    official_url: "https://www.upes.ac.in/",
  },
  {
    id: "col-thapar-cse",
    name_en: "TIET Patiala (Thapar Institute of Engineering & Technology)",
    name_hi: "थापर इंस्टीट्यूट ऑफ इंजीनियरिंग, पटियाला",
    short_name: "Thapar Patiala",
    city: "Patiala",
    state: "Punjab",
    address: "Bhadson Rd, Adarsh Nagar, Prem Nagar, Patiala, PB 147004",
    reporting_date: "2027-07-22 (10:00 AM)",
    college_type: "Deemed_University",
    nirf_rank: 29,
    aicte_approved: true,
    counselling_authority: "TIET JEE / PCM Counselling",
    counselling_fee_inr: 1500,
    branch_code: "CSE",
    branch_name: "Computer Engineering",
    annual_tuition_fee_inr: 410000,
    hostel_fee_annual_inr: 118000,
    tfw_seats_available: false,
    mmvy_eligible: false,
    opening_rank_3yr: 9500,
    closing_rank_gen: 42000,
    closing_rank_obc: 48000,
    closing_rank_sc: 120000,
    closing_rank_st: 165000,
    closing_rank_ews: 45000,
    closing_rank_tfw: 42000,
    nirf_median_package_lpa: 11.9,
    highest_package_lpa: 55.0,
    three_year_placement_pct: 94,
    vacant_seats_spot_clc: 0,
    admission_email: "admissions@thapar.edu",
    nodal_officer_name: "TIET Admissions Cell",
    nodal_officer_phone: "+91 175-2393021",
    campus_image_url:
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=900&q=80",
    official_url: "https://www.thapar.edu/",
  },
];

const ALL_SEARCHABLE = [...COLLEGE_CATALOG, ...EXTRA_KNOWN_DIRECTORY];

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const { data: suggestions, cached } = await cacheGetOrSet(
    `colleges:lookup:v1:${q || "all"}`,
    21600,
    () => {
      const source = q
        ? ALL_SEARCHABLE.filter(
            (c) =>
              c.name_en.toLowerCase().includes(q) ||
              c.short_name.toLowerCase().includes(q) ||
              c.city.toLowerCase().includes(q) ||
              c.state.toLowerCase().includes(q)
          )
        : ALL_SEARCHABLE;

      return source.slice(0, 8).map((c) => ({
        id: c.id,
        name: c.name_en,
        short_name: c.short_name,
        city: c.city,
        state: c.state,
      }));
    }
  );

  return NextResponse.json({
    suggestions,
    cached,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      collegeId?: string;
      customQuery?: string;
      student: StudentProfile;
    };
    if (!body?.student) {
      return NextResponse.json({ error: "student is required" }, { status: 400 });
    }

    let catalogItem: CollegeCatalogItem | undefined;
    if (body.collegeId) {
      catalogItem = ALL_SEARCHABLE.find((c) => c.id === body.collegeId);
    }

    if (!catalogItem && body.customQuery?.trim()) {
      const q = body.customQuery.trim();
      const fromDir = ALL_SEARCHABLE.find(
        (c) =>
          c.name_en.toLowerCase().includes(q.toLowerCase()) ||
          c.short_name.toLowerCase().includes(q.toLowerCase())
      );

      if (fromDir) {
        catalogItem = fromDir;
      } else {
        const preferredBranch = body.student.preferred_branches[0] ?? "CSE";
        const slug = q.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14) || "college";
        catalogItem = {
          id: `custom-${slug}-${Date.now()}`,
          name_en: q,
          name_hi: q,
          short_name: q.slice(0, 28),
          city: body.student.district || body.student.state || "India",
          state: body.student.state || "Madhya Pradesh",
          address: `${q} Main Academic Campus`,
          reporting_date: "2027-08-03 (10:30 AM)",
          college_type: "State_Private",
          nirf_rank: null,
          aicte_approved: true,
          counselling_authority: `${body.student.state || "State"} / Direct Merit`,
          counselling_fee_inr: 1500,
          branch_code: preferredBranch,
          branch_name:
            preferredBranch === "CSE"
              ? "Computer Science & Engineering"
              : `${preferredBranch} Engineering`,
          annual_tuition_fee_inr: 135000,
          hostel_fee_annual_inr: 72000,
          tfw_seats_available: true,
          mmvy_eligible: true,
          opening_rank_3yr: 60000,
          closing_rank_gen: 175000,
          closing_rank_obc: 210000,
          closing_rank_sc: 350000,
          closing_rank_st: 460000,
          closing_rank_ews: 190000,
          closing_rank_tfw: 120000,
          nirf_median_package_lpa: 6.0,
          highest_package_lpa: 20.0,
          three_year_placement_pct: 82,
          vacant_seats_spot_clc: 4,
          admission_email: `admissions@${slug}.edu.in`,
          nodal_officer_name: `${q.slice(0, 18)} Admissions Desk`,
          nodal_officer_phone: "+91 755-4000000",
          campus_image_url:
            "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80",
          official_url: `https://www.google.com/search?q=${encodeURIComponent(
            `${q} official engineering admissions portal`
          )}`,
        };
      }
    }

    if (!catalogItem) {
      return NextResponse.json(
        { error: "Provide collegeId or customQuery" },
        { status: 400 }
      );
    }

    const { match } = scoreCatalogItem(catalogItem, body.student);

    await appendAgentLog(
      "CUSTOM-ADD",
      body.student.full_name || "Student",
      "Agent 3 — Counselling & ROI Strategist",
      `AI Lookup evaluated ${match.short_name}: Net Fee ₹${match.effective_annual_fee_inr.toLocaleString(
        "en-IN"
      )}/yr (${match.fits_budget_cap ? "Fits Parent Budget" : "Above Cap"}).`
    );

    return NextResponse.json({ added: true, college: match });
  } catch {
    return NextResponse.json(
      { error: "Failed to lookup and score college." },
      { status: 500 }
    );
  }
}
