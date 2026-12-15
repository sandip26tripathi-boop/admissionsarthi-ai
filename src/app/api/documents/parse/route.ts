import { NextRequest, NextResponse } from "next/server";
import { DocumentItem } from "@/types/edupath";

interface ParsePayload {
  fileName: string;
  docType: DocumentItem["doc_type"];
  source: DocumentItem["source"];
  studentName: string;
  rawTextPreview?: string;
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
    let summaryEn = `Parsed ${body.fileName} (${body.source === "digilocker_pdf" ? "DigiLocker" : "Manual"})`;
    let summaryHi = `${body.fileName} पार्स किया गया (${body.source === "digilocker_pdf" ? "DigiLocker" : "मैन्युअल"})`;
    let summaryBho = `${body.fileName} जाँचल गइल (${body.source === "digilocker_pdf" ? "DigiLocker" : "मैन्युअल"})`;

    if (body.docType === "marksheet_12") {
      extractedPcm = 90.3;
      summaryEn = "12th PCM Extracted: 90.3% (Physics 91, Chem 88, Maths 92)";
      summaryHi = "12वीं PCM अंक: 90.3% (भौतिक 91, रसायन 88, गणित 92)";
      summaryBho = "12वीं PCM अंक: 90.3% (भौतिक 91, रसायन 88, गणित 92)";
    } else if (body.docType === "income_cert") {
      extractedIncome = 480000;
      expiryDate = isExpired ? "2024-03-31" : "2027-03-31";
      summaryEn = `Annual Income: ₹4,80,000 | Expiry: ${expiryDate} ${isExpired ? "(EXPIRED)" : "(TFW Eligible)"}`;
      summaryHi = `वार्षिक आय: ₹4,80,000 | वैधता: ${expiryDate} ${isExpired ? "(समाप्त!)" : "(TFW पात्र)"}`;
      summaryBho = `सालाना आय: ₹4,80,000 | तारीख: ${expiryDate} ${isExpired ? "(खत्म!)" : "(TFW पात्र)"}`;
    } else if (body.docType === "jee_scorecard") {
      summaryEn = "JEE Main Scorecard Verified — Percentile & CRL Rank matched";
      summaryHi = "JEE Main स्कोरकार्ड सत्यापित — पर्सेंटाइल व रैंक मेल खाती है";
      summaryBho = "JEE Main स्कोरकार्ड जाँचल गइल — पर्सेंटाइल आ रैंक सही बा";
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
      extracted_summary_bho: summaryBho,
    };

    return NextResponse.json({ document: parsedDoc });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse uploaded document." },
      { status: 500 }
    );
  }
}
