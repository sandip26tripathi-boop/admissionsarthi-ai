import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";
import { escapeTelegramHtml, sendTelegramAlert } from "@/lib/telegram";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface TelegramAlertRequestBody {
  chatId?: string;
  message?: string;
  firebase_uid?: string;
  sarthiApplicationId?: string;
  saveChatId?: boolean;
  turnstileToken?: string;
  lang?: "en" | "hi";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as TelegramAlertRequestBody;
    const reqLang = body.lang === "hi" ? "hi" : "en";

    const clientIp = getClientIdentifier(req, "telegram_ip");
    const ipRl = await checkRateLimit(clientIp, 15, 60);
    if (!ipRl.allowed) {
      return rateLimitExceededResponse(ipRl, reqLang);
    }

    const uidForLimit = body.firebase_uid?.trim();
    if (uidForLimit && uidForLimit !== "guest-session") {
      const uidRl = await checkRateLimit(`telegram:uid:${uidForLimit}`, 10, 60);
      if (!uidRl.allowed) {
        return rateLimitExceededResponse(uidRl, reqLang);
      }
    }

    const turnstileRes = await verifyTurnstileToken({
      token: body.turnstileToken,
      req,
    });
    if (!turnstileRes.ok) {
      return NextResponse.json(
        {
          sent: false,
          status: "turnstile_failed",
          error:
            reqLang === "hi" ? turnstileRes.error_hi : turnstileRes.error_en,
          error_en: turnstileRes.error_en,
          error_hi: turnstileRes.error_hi,
          note:
            reqLang === "hi" ? turnstileRes.error_hi : turnstileRes.error_en,
        },
        { status: 403 }
      );
    }

    const rawChatId = typeof body.chatId === "string" ? body.chatId.trim() : "";
    const message =
      typeof body.message === "string" && body.message.trim().length > 0
        ? body.message.trim()
        : `<b>AdmissionSarthi AI — Test Alert</b>\n✅ Your free Telegram deadline & counseling alerts are active!`;

    const { telegramBotToken, telegramAdminChatId } = getServerEnv();
    const resolvedChatId = rawChatId || telegramAdminChatId.trim();

    // Persist chat ID to student_profiles if student explicitly saves/tests with their UID or Sarthi ID
    if (body.saveChatId && rawChatId) {
      const admin = createSupabaseAdminClient();
      if (admin) {
        if (body.firebase_uid) {
          await admin
            .from("student_profiles")
            .update({
              telegram_chat_id: rawChatId,
              updated_at: new Date().toISOString(),
            })
            .eq("firebase_uid", body.firebase_uid)
            .then(() => null, () => null);
        } else if (body.sarthiApplicationId) {
          await admin
            .from("student_profiles")
            .update({
              telegram_chat_id: rawChatId,
              updated_at: new Date().toISOString(),
            })
            .eq("sarthi_id", body.sarthiApplicationId)
            .then(() => null, () => null);
        }
      }
    }

    if (!telegramBotToken) {
      return NextResponse.json({
        sent: false,
        status: "skipped_unconfigured",
        savedToProfile: Boolean(body.saveChatId && rawChatId),
        note: "TELEGRAM_BOT_TOKEN not configured on server yet; alert skipped gracefully.",
      });
    }

    if (!resolvedChatId) {
      return NextResponse.json({
        sent: false,
        status: "skipped_no_chat_id",
        note: "Provide a numeric Telegram Chat ID from @userinfobot (or configure TELEGRAM_ADMIN_CHAT_ID).",
      });
    }

    const safeMessage =
      body.message && body.message.trim().length > 0
        ? message
        : `<b>AdmissionSarthi AI — Test Alert</b>\n✅ Free counseling &amp; deadline alerts connected cleanly for Chat ID <code>${escapeTelegramHtml(
            resolvedChatId
          )}</code>.`;

    const result = await sendTelegramAlert({
      chatId: resolvedChatId,
      message: safeMessage,
    });

    return NextResponse.json({
      sent: result.sent,
      status: result.status,
      detail: result.detail,
      savedToProfile: Boolean(body.saveChatId && rawChatId),
    });
  } catch {
    return NextResponse.json({
      sent: false,
      status: "failed",
      note: "Telegram notification handled gracefully.",
    });
  }
}
