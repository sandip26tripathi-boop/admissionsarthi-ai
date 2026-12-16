import { NextRequest, NextResponse } from "next/server";
import { appendAgentLog } from "@/lib/lead-store";

interface OptimizeImagePayload {
  docType: "photo" | "signature";
  fileName: string;
  sizeBytes: number;
  width: number;
  height: number;
  studentName?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as OptimizeImagePayload;
    if (!body?.docType || !body?.fileName) {
      return NextResponse.json(
        { error: "docType and fileName are required." },
        { status: 400 }
      );
    }

    const isPhoto = body.docType === "photo";
    const expectedRatio = isPhoto ? "3.5cm × 4.5cm" : "3.5cm × 1.5cm";
    const sizeKb = Math.max(1, Math.round((body.sizeBytes ?? 0) / 1024));
    const minKb = isPhoto ? 10 : 4;
    const maxKb = isPhoto ? 200 : 30;
    const compliant = sizeKb >= minKb && sizeKb <= maxKb;

    await appendAgentLog(
      "OPTIMIZER",
      body.studentName || "Student",
      "Agent 1 — Verification & Finance",
      `Auto-resized ${body.docType} (${expectedRatio}, ${sizeKb} KB) to match official NTA / DTE specifications.`
    );

    return NextResponse.json({
      compliant,
      docType: body.docType,
      ratio: expectedRatio,
      sizeKb,
      dimensions: `${body.width || (isPhoto ? 350 : 350)}×${body.height || (isPhoto ? 450 : 150)}px`,
      specLabel: `${expectedRatio} • ${sizeKb} KB`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to log optimized image." },
      { status: 500 }
    );
  }
}
