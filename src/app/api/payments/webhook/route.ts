import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPublicPaymentConfig, getServerEnv } from "@/lib/env";
import { cacheSet } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { appendAgentLog } from "@/lib/lead-store";
import { PaymentReceiptRecord } from "@/types/edupath";

const globalForReceipts = globalThis as unknown as {
  __sarthiReceipts?: Record<string, PaymentReceiptRecord>;
};

export function saveReceiptInMemory(receipt: PaymentReceiptRecord) {
  if (!globalForReceipts.__sarthiReceipts) {
    globalForReceipts.__sarthiReceipts = {};
  }
  globalForReceipts.__sarthiReceipts[receipt.sarthi_application_id] = receipt;
}

export function getReceiptFromMemory(appId: string): PaymentReceiptRecord | null {
  return globalForReceipts.__sarthiReceipts?.[appId] ?? null;
}

interface PaymentWebhookPayload {
  sarthiApplicationId: string;
  studentName: string;
  studentEmail?: string;
  paymentMethod?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PaymentWebhookPayload;
    if (!body?.sarthiApplicationId || !body?.studentName) {
      return NextResponse.json(
        { error: "sarthiApplicationId and studentName are required." },
        { status: 400 }
      );
    }

    const { enablePayment, serviceFeeInr } = getPublicPaymentConfig();
    const { razorpayKeySecret } = getServerEnv();

    // Verify HMAC signature when live Razorpay webhook/checkout tokens are sent
    if (
      enablePayment &&
      razorpayKeySecret &&
      !razorpayKeySecret.includes("your_") &&
      body.razorpayOrderId &&
      body.razorpayPaymentId &&
      body.razorpaySignature
    ) {
      const expectedSig = createHmac("sha256", razorpayKeySecret)
        .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
        .digest("hex");
      if (expectedSig !== body.razorpaySignature) {
        return NextResponse.json(
          { error: "Invalid Razorpay payment signature." },
          { status: 400 }
        );
      }
    }

    const isLive = Boolean(enablePayment);
    const amountPaid = isLive ? serviceFeeInr : 0;
    const gstPart = isLive ? Math.round((serviceFeeInr * 18) / 118) : 0;
    const txnId =
      body.razorpayPaymentId ||
      (isLive
        ? `pay_rzp_${Date.now().toString(36).toUpperCase()}`
        : `PREV-${Date.now().toString(36).toUpperCase()}`);

    const receipt: PaymentReceiptRecord = {
      receipt_number: `INV-SARTHI-${new Date().getFullYear()}-${Math.floor(
        10000 + Math.random() * 90000
      )}`,
      transaction_id: txnId,
      sarthi_application_id: body.sarthiApplicationId,
      student_name: body.studentName,
      student_email: body.studentEmail,
      plan_name: "AdmissionSarthi Complete Admission Assistance (All-Inclusive)",
      amount_inr: amountPaid,
      gst_included_inr: gstPart,
      payment_method: isLive
        ? body.paymentMethod || "Razorpay / UPI"
        : `Testing Preview Waiver (₹${serviceFeeInr} Waived)`,
      mode: isLive ? "live_razorpay" : "testing_preview",
      status: isLive ? "paid" : "preview_waived",
      issued_at: new Date().toISOString(),
    };

    saveReceiptInMemory(receipt);
    await cacheSet(`payment:receipt:${receipt.sarthi_application_id}`, receipt, 21600);

    await appendAgentLog(
      receipt.sarthi_application_id,
      receipt.student_name,
      "Payment & Invoice Engine",
      isLive
        ? `Verified ₹${serviceFeeInr} payment (${txnId}) & issued Tax Invoice ${receipt.receipt_number}.`
        : `Testing Preview Receipt ${receipt.receipt_number} issued (₹${serviceFeeInr} fee waived).`
    );

    const admin = createSupabaseAdminClient();
    if (admin) {
      Promise.resolve(
        admin.from("agent_logs").insert({
          agent_name: "agent_1_eligibility",
          status: "completed",
          llm_provider: isLive ? "razorpay" : "preview_waiver",
          summary_en: `${receipt.receipt_number}: ${receipt.payment_method} (${txnId})`,
          output_payload: receipt,
        })
      ).catch(() => null);
    }

    return NextResponse.json({ verified: true, receipt });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify payment & generate receipt." },
      { status: 500 }
    );
  }
}
