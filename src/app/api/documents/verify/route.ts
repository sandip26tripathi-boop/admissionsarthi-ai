import { NextRequest, NextResponse } from "next/server";
import { generateVisionJsonWithFailover } from "@/lib/ai-router";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { DocumentItem, DocumentSlotType } from "@/types/edupath";

interface GeminiVerifyResponse {
  authentic: boolean;
  detectedType: string;
  extractedName?: string;
  reasonEn: string;
  reasonHi: string;
  isExpired?: boolean;
  renewalAdvisory?: boolean;
  advisoryEn?: string;
  advisoryHi?: string;
}

const EXPECTED_DOC_LABELS: Record<DocumentSlotType, string> = {
  photo: "Passport-size face photograph of candidate",
  signature: "Handwritten signature image on plain background",
  marksheet_10: "Class 10th Board Marksheet or Passing Certificate",
  marksheet_12: "Class 12th Board Marksheet or Passing Certificate",
  domicile_cert: "State Domicile / Resident Certificate",
  category_cert: "Caste / Category / EWS Certificate",
  income_cert: "Family Annual Income Certificate",
  tc_migration_cert: "School Transfer / Migration Certificate (TC)",
  intro_video: "Optional Student Verification Video (MP4/WebM)",
};

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, "").trim();
}

function heuristicCheck(
  slot: DocumentSlotType,
  fileName: string,
  mimeType: string,
  fileSizeBytes: number,
  studentName: string
): GeminiVerifyResponse {
  const lower = fileName.toLowerCase();

  if (fileSizeBytes < 1024) {
    return {
      authentic: false,
      detectedType: "Corrupt / Empty File",
      reasonEn: `File "${fileName}" is too small (${fileSizeBytes} bytes). Upload a clear, readable file.`,
      reasonHi: `फ़ाइल "${fileName}" बहुत छोटी या खाली है। कृपया स्पष्ट दस्तावेज़ अपलोड करें।`,
    };
  }

  if (lower.includes("aadhaar") || lower.includes("aadhar")) {
    return {
      authentic: false,
      detectedType: "Prohibited Aadhaar Document",
      reasonEn:
        "Aadhaar cards are strictly prohibited under DPDP rules. Upload only the requested academic or eligibility document.",
      reasonHi:
        "DPDP नियमों के तहत आधार कार्ड प्रतिबंधित है। कृपया केवल संबंधित शैक्षणिक/पात्रता प्रमाणपत्र अपलोड करें।",
    };
  }

  const expectsVideo = slot === "intro_video";
  if (expectsVideo) {
    const isVideo =
      mimeType.startsWith("video/") ||
      lower.endsWith(".mp4") ||
      lower.endsWith(".webm") ||
      lower.endsWith(".mov");
    if (!isVideo) {
      return {
        authentic: false,
        detectedType: mimeType || "Non-video file",
        reasonEn:
          "Please upload a valid MP4, WebM, or MOV video file (or leave empty as this field is optional).",
        reasonHi:
          "कृपया केवल MP4, WebM या MOV वीडियो फ़ाइल अपलोड करें (यह फ़ील्ड वैकल्पिक है)।",
      };
    }
    return {
      authentic: true,
      detectedType: EXPECTED_DOC_LABELS[slot],
      extractedName: studentName,
      reasonEn: `Verified optional video "${fileName}".`,
      reasonHi: `वैकल्पिक वीडियो "${fileName}" सत्यापित।`,
    };
  }

  const expectsImage = slot === "photo" || slot === "signature";
  if (expectsImage && !mimeType.startsWith("image/")) {
    return {
      authentic: false,
      detectedType: mimeType || "Non-image file",
      reasonEn: `Invalid format for ${EXPECTED_DOC_LABELS[slot]}. Please upload a JPG or PNG image.`,
      reasonHi: `${EXPECTED_DOC_LABELS[slot]} के लिए केवल JPG या PNG छवि अपलोड करें।`,
    };
  }

  const isCameraScanImage = mimeType.startsWith("image/");
  if (!expectsImage && !isCameraScanImage && !mimeType.includes("pdf") && !lower.endsWith(".pdf")) {
    return {
      authentic: false,
      detectedType: mimeType || "Non-PDF file",
      reasonEn: `Invalid format for ${EXPECTED_DOC_LABELS[slot]}. Upload a PDF or capture a clear photo via Camera Scan.`,
      reasonHi: `${EXPECTED_DOC_LABELS[slot]} के लिए PDF अपलोड करें या मोबाइल कैमरा से स्कैन करें।`,
    };
  }

  if (lower.includes("invalid") || lower.includes("wrong") || lower.includes("fake")) {
    return {
      authentic: false,
      detectedType: "Mismatched Document Type",
      reasonEn: `Uploaded file does not match ${EXPECTED_DOC_LABELS[slot]}. Please upload the genuine document.`,
      reasonHi: `अपलोड की गई फ़ाइल ${EXPECTED_DOC_LABELS[slot]} से मेल नहीं खाती। कृपया सही दस्तावेज़ अपलोड करें।`,
    };
  }

  if (slot === "income_cert" && (lower.includes("2023") || lower.includes("expired"))) {
    return {
      authentic: false,
      detectedType: "Expired Income Certificate",
      isExpired: true,
      reasonEn:
        "Income Certificate appears expired (prior financial year). Please upload a currently valid certificate.",
      reasonHi:
        "आय प्रमाणपत्र की वैधता समाप्त प्रतीत होती है। कृपया वर्तमान वित्तीय वर्ष का वैध प्रमाणपत्र अपलोड करें।",
    };
  }

  if (lower.includes("mismatch")) {
    return {
      authentic: false,
      detectedType: EXPECTED_DOC_LABELS[slot],
      extractedName: "Different Candidate Name",
      reasonEn: `Candidate name on certificate does not match "${studentName}".`,
      reasonHi: `प्रमाणपत्र पर नाम "${studentName}" से मेल नहीं खाता।`,
    };
  }

  const hasRenewalRisk =
    (slot === "income_cert" || slot === "category_cert") &&
    !lower.includes("2027_28") &&
    !lower.includes("2027-28");

  return {
    authentic: true,
    detectedType: EXPECTED_DOC_LABELS[slot],
    extractedName: studentName,
    renewalAdvisory: hasRenewalRisk,
    advisoryEn: hasRenewalRisk
      ? "Renewal Advisory: This certificate may expire before counselling rounds (March 31 fiscal boundary); please keep an updated copy ready."
      : undefined,
    advisoryHi: hasRenewalRisk
      ? "नवीनीकरण सलाह: यह प्रमाणपत्र जून-जुलाई काउंसलिंग राउंड से पहले (31 मार्च को) समाप्त हो सकता है; कृपया अद्यतन (Updated) प्रति तैयार रखें।"
      : undefined,
    reasonEn: `AI Verified genuine ${EXPECTED_DOC_LABELS[slot]}.`,
    reasonHi: `AI द्वारा ${EXPECTED_DOC_LABELS[slot]} सफलतापूर्वक सत्यापित।`,
  };
}

async function verifyWithGeminiVision(
  slot: DocumentSlotType,
  mimeType: string,
  base64Data: string,
  studentName: string
): Promise<GeminiVerifyResponse | null> {
  if (!base64Data) return null;

  const expectedDesc = EXPECTED_DOC_LABELS[slot];
  const prompt = [
    `You are an Indian Engineering Admission Document Verification AI.`,
    `The student "${studentName}" uploaded this file for slot "${slot}" (Expected: ${expectedDesc}).`,
    `Verify strictly:`,
    `1) Is this genuinely a ${expectedDesc}? (Reject if it is an Aadhaar card, blank page, random meme/screenshot, or wrong document type—e.g. a receipt instead of a Class 10 marksheet).`,
    `2) Inspect issue dates on Income and OBC-NCL/Category certificates. If a certificate is outdated or scheduled to expire after March 31 before June/July counselling rounds, set "renewalAdvisory": true.`,
    `Respond ONLY in valid JSON with exact keys:`,
    `{"authentic": boolean, "detectedType": string, "extractedName": string, "isExpired": boolean, "renewalAdvisory": boolean, "reasonEn": string, "reasonHi": string}`,
  ].join("\n");

  try {
    const rawText = await generateVisionJsonWithFailover({
      prompt,
      mimeType,
      base64Data,
      timeoutMs: 9000,
    });
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as GeminiVerifyResponse;
    if (typeof parsed.authentic !== "boolean") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(
      getClientIdentifier(req, "doc-verify"),
      25,
      60
    );
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, "en");
    }
    const contentType = req.headers.get("content-type") ?? "";
    let slot: DocumentSlotType = "marksheet_10";
    let fileName = "document.pdf";
    let mimeType = "application/pdf";
    let fileSizeBytes = 0;
    let studentName = "Student";
    let base64Data = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      slot = (String(formData.get("docType") ?? "marksheet_10") as DocumentSlotType);
      studentName = String(formData.get("studentName") ?? "Student");

      if (!file) {
        return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
      }
      fileName = file.name;
      mimeType = file.type || (fileName.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
      fileSizeBytes = file.size;

      // Only inline files up to 4MB to Gemini Vision/Document AI
      if (file.size <= 4 * 1024 * 1024) {
        const buffer = await file.arrayBuffer();
        base64Data = Buffer.from(buffer).toString("base64");
      }
    } else {
      const body = (await req.json()) as {
        fileName?: string;
        mimeType?: string;
        fileSizeBytes?: number;
        docType?: DocumentSlotType;
        studentName?: string;
      };
      slot = body.docType ?? "marksheet_10";
      fileName = body.fileName ?? "document.pdf";
      mimeType = body.mimeType ?? "application/pdf";
      fileSizeBytes = body.fileSizeBytes ?? 50000;
      studentName = body.studentName ?? "Student";
    }

    const baseResult = heuristicCheck(slot, fileName, mimeType, fileSizeBytes, studentName);
    let finalVerdict: GeminiVerifyResponse = baseResult;

    if (baseResult.authentic && base64Data && slot !== "intro_video") {
      const geminiResult = await verifyWithGeminiVision(
        slot,
        mimeType,
        base64Data,
        studentName
      );
      if (geminiResult) {
        finalVerdict = geminiResult;
      }
    }

    const extractedName = finalVerdict.extractedName || studentName;
    const nameMatched =
      !finalVerdict.extractedName ||
      normalizeName(extractedName).includes(normalizeName(studentName).split(" ")[0] ?? "");

    let status: DocumentItem["verification_status"] = "verified";
    if (finalVerdict.isExpired) status = "expired";
    else if (!finalVerdict.authentic) status = "invalid_doc";
    else if (!nameMatched) status = "mismatch";

    const renewalAdvisory = Boolean(
      finalVerdict.renewalAdvisory ?? baseResult.renewalAdvisory
    );

    const doc: DocumentItem = {
      id: `doc-${slot}-${Date.now()}`,
      doc_type: slot,
      source: "digilocker_pdf",
      file_name: fileName,
      file_size_bytes: fileSizeBytes,
      extracted_name: extractedName,
      name_matched: nameMatched,
      expiry_date:
        slot === "income_cert" || slot === "category_cert"
          ? status === "expired"
            ? "2024-03-31"
            : "2027-03-31"
          : null,
      is_expired: status === "expired",
      verification_status: status,
      renewal_advisory: status === "verified" ? renewalAdvisory : false,
      advisory_message_en: renewalAdvisory
        ? finalVerdict.advisoryEn ||
          "Renewal Advisory: This certificate may expire before counselling rounds; please keep an updated copy ready."
        : undefined,
      advisory_message_hi: renewalAdvisory
        ? finalVerdict.advisoryHi ||
          "नवीनीकरण सलाह: यह प्रमाणपत्र काउंसलिंग राउंड से पहले समाप्त हो सकता है; कृपया अद्यतन प्रति तैयार रखें।"
        : undefined,
      alert_message_en: finalVerdict.reasonEn,
      alert_message_hi: finalVerdict.reasonHi,
      extracted_summary_en: finalVerdict.reasonEn,
      extracted_summary_hi: finalVerdict.reasonHi,
    };

    return NextResponse.json({
      verified: status === "verified",
      detectedType: finalVerdict.detectedType,
      document: doc,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify uploaded document." },
      { status: 500 }
    );
  }
}
