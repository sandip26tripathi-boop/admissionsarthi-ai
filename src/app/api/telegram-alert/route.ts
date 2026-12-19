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
      try {
        const admin = createSupabaseAdminClient();
        if (admin) {
          if (body.firebase_uid) {
            const { error: dbErr } = await admin
              .from("student_profiles")
              .update({
                telegram_chat_id: rawChatId,
                updated_at: new Date().toISOString(),
              })
              .eq("firebase_uid", body.firebase_uid);
            if (dbErr) {
              console.error("[/api/telegram-alert] Supabase saveChatId (uid) error:", dbErr.message);
            }
          } else if (body.sarthiApplicationId) {
            const { error: dbErr } = await admin
              .from("student_profiles")
              .update({
                telegram_chat_id: rawChatId,
                updated_at: new Date().toISOString(),
              })
              .eq("sarthi_id", body.sarthiApplicationId);
            if (dbErr) {
              console.error("[/api/telegram-alert] Supabase saveChatId (sarthi_id) error:", dbErr.message);
            }
          }
        }
      } catch (dbCatchErr) {
        console.error("[/api/telegram-alert] Unexpected Supabase error:", dbCatchErr);
      }
    }

    if (!telegramBotToken) {
      console.error("[/api/telegram-alert] Missing TELEGRAM_BOT_TOKEN on server.");
      return NextResponse.json(
        {
          sent: false,
          status: "skipped_unconfigured",
          savedToProfile: Boolean(body.saveChatId && rawChatId),
          error: "Missing TELEGRAM_BOT_TOKEN in server environment variables.",
          note: "Set TELEGRAM_BOT_TOKEN in Vercel Environment Variables and redeploy.",
        },
        { status: 500 }
      );
    }

    if (!resolvedChatId) {
      console.error("[/api/telegram-alert] Missing chatId and TELEGRAM_ADMIN_CHAT_ID.");
      return NextResponse.json(
        {
          sent: false,
          status: "skipped_no_chat_id",
          error: "No numeric Telegram Chat ID provided (and TELEGRAM_ADMIN_CHAT_ID is unset).",
          note: "Provide a numeric Telegram Chat ID from @userinfobot.",
        },
        { status: 400 }
      );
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

    if (!result.sent) {
      console.error("[/api/telegram-alert] Delivery failed:", {
        status: result.status,
        detail: result.detail,
        chatId: resolvedChatId,
      });
      return NextResponse.json(
        {
          sent: false,
          status: result.status,
          error: result.detail ?? "Telegram API rejected the message.",
          detail: result.detail,
          savedToProfile: Boolean(body.saveChatId && rawChatId),
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      sent: true,
      status: result.status,
      savedToProfile: Boolean(body.saveChatId && rawChatId),
    });
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err);
    console.error("[/api/telegram-alert] Unexpected route error:", err);
    return NextResponse.json(
      {
        sent: false,
        status: "failed",
        error: `Telegram route error: ${errMessage}`,
        detail: errMessage,
      },
      { status: 500 }
    );
  }
}
