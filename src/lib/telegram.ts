import { getServerEnv } from "@/lib/env";

export interface TelegramSendResult {
  sent: boolean;
  status:
    | "sent"
    | "skipped_unconfigured"
    | "skipped_no_chat_id"
    | "skipped_empty_message"
    | "failed";
  detail?: string;
}

export function escapeTelegramHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Sends a server-side Telegram Bot message using TELEGRAM_BOT_TOKEN.
 * Falls back to TELEGRAM_ADMIN_CHAT_ID when `chatId` is omitted.
 */
export async function sendTelegramAlert({
  chatId,
  message,
}: {
  chatId?: string | null;
  message: string;
}): Promise<TelegramSendResult> {
  const { telegramBotToken, telegramAdminChatId } = getServerEnv();
  if (!telegramBotToken) {
    console.error("[Telegram] TELEGRAM_BOT_TOKEN is missing in server environment.");
    return {
      sent: false,
      status: "skipped_unconfigured",
      detail: "TELEGRAM_BOT_TOKEN is not configured in server environment variables.",
    };
  }

  const targetChatId = (chatId ?? "").trim() || telegramAdminChatId.trim();
  if (!targetChatId) {
    console.error("[Telegram] No targetChatId or TELEGRAM_ADMIN_CHAT_ID provided.");
    return {
      sent: false,
      status: "skipped_no_chat_id",
      detail: "No student Chat ID or TELEGRAM_ADMIN_CHAT_ID available.",
    };
  }

  if (!/^-?\d+$/.test(targetChatId)) {
    console.error("[Telegram] Invalid non-numeric Chat ID:", targetChatId);
    return {
      sent: false,
      status: "failed",
      detail: `Invalid Telegram Chat ID "${targetChatId}". Enter only the numeric ID from @userinfobot.`,
    };
  }

  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    return {
      sent: false,
      status: "skipped_empty_message",
      detail: "Message text is empty.",
    };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: "POST",
        signal: AbortSignal.timeout(6500),
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: targetChatId,
          text: trimmedMessage.slice(0, 4000),
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as {
        description?: string;
        error_code?: number;
      };
      const detail =
        errData.description ?? `Telegram API returned HTTP ${res.status}`;
      console.error("[Telegram] API error:", {
        httpStatus: res.status,
        errorCode: errData.error_code,
        description: detail,
        chatId: targetChatId,
      });
      return {
        sent: false,
        status: "failed",
        detail: `Telegram API (${res.status}): ${detail}`,
      };
    }

    return { sent: true, status: "sent" };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error("[Telegram] Network/fetch error:", errMsg);
    return {
      sent: false,
      status: "failed",
      detail: `Network error reaching Telegram Bot API: ${errMsg}`,
    };
  }
}

export function dispatchTelegramAlertNonBlocking(opts: {
  chatId?: string | null;
  message: string;
}): void {
  void sendTelegramAlert(opts).catch(() => null);
}
