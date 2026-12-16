import { NextRequest, NextResponse } from "next/server";
import { DocumentItem } from "@/types/edupath";

interface ParsePayload {
  fileName: string;
  docType: DocumentItem["doc_type"];
  source: DocumentItem["source"];
  studentName: string;
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, "").trim();
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ParsePayload;
    if (!body?.fileName || !body?.docType || !body?.studentName) {
      return NextResponse.json(
        { error: "fileName, docType, and studentName are required." },
        { status: 400 }
      );
    }

    const lowerFile = body.fileName.toLowerCase();
    const isExpired = lowerFile.includes("2023") || lowerFile.includes("expired");
    const hasMismatchFlag = lowerFile.includes("mismatch");

    const extractedName = hasMismatchFlag ? "Different Name" : body.studentName;
    const nameMatched =
      normalizeName(extractedName) === normalizeName(body.studentName);

    let extractedPcm: number | undefined;
    let extractedIncome: number | undefined;
    let expiryDate: string | null = null;
    let summaryEn = `Verified ${body.fileName}`;
    let summaryHi = `${body.fileName} सत्यापित`;

    if (body.docType === "marksheet_12") {
      extractedPcm = 90.3;
      summaryEn = "12th PCM Extracted: 90.3%";
      summaryHi = "12वीं PCM अंक: 90.3%";
    } else if (body.docType === "income_cert") {
      extractedIncome = 480000;
      expiryDate = isExpired ? "2024-03-31" : "2027-03-31";
      summaryEn = `Income: ₹4,80,000 | Valid till ${expiryDate}`;
      summaryHi = `आय: ₹4,80,000 | वैधता: ${expiryDate}`;
    } else if (body.docType === "photo" || body.docType === "signature") {
      summaryEn = `Exam-Ready ${body.docType === "photo" ? "Passport Photo" : "Signature"} Verified`;
      summaryHi = `परीक्षा हेतु ${body.docType === "photo" ? "फोटो" : "हस्ताक्षर"} सत्यापित`;
    } else if (body.docType === "category_cert" || body.docType === "domicile_cert") {
      summaryEn = `${body.docType === "category_cert" ? "Category/EWS" : "Domicile"} Certificate Verified`;
      summaryHi = `${body.docType === "category_cert" ? "जाति/EWS" : "निवास"} प्रमाणपत्र सत्यापित`;
    }

    const verificationStatus: DocumentItem["verification_status"] = isExpired
      ? "expired"
      : !nameMatched
      ? "mismatch"
      : "verified";

    const parsedDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      doc_type: body.docType,
      source: body.source,
      file_name: body.fileName,
      extracted_name: extractedName,
      name_matched: nameMatched,
      expiry_date: expiryDate,
      is_expired: isExpired,
      verification_status: verificationStatus,
      extracted_pcm_percent: extractedPcm,
      extracted_income_inr: extractedIncome,
      extracted_summary_en: summaryEn,
      extracted_summary_hi: summaryHi,
    };

    return NextResponse.json({ document: parsedDoc });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse uploaded document." },
      { status: 500 }
    );
  }
}
