"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send, Info } from "lucide-react";
import { Language } from "@/types/edupath";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { getPublicTurnstileEnv } from "@/lib/env";

interface TelegramAlertsCardProps {
  lang: Language;
  sarthiApplicationId: string;
  studentName: string;
  telegramChatId?: string;
  firebaseUid?: string | null;
  onSaveChatId?: (chatId: string) => void;
}

export function TelegramAlertsCard({
  lang,
  sarthiApplicationId,
  studentName,
  telegramChatId = "",
  firebaseUid,
  onSaveChatId,
}: TelegramAlertsCardProps) {
  const [chatId, setChatId] = useState(telegramChatId);
  const [sending, setSending] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    setChatId(telegramChatId);
  }, [telegramChatId]);

  const handleSendTestAlert = async () => {
    const trimmed = chatId.trim();
    if (onSaveChatId) {
      onSaveChatId(trimmed);
    }

    const { isConfigured: turnstileRequired } = getPublicTurnstileEnv();
    if (turnstileRequired && !turnstileToken) {
      setFeedback({
        ok: false,
        text:
          lang === "hi"
            ? "कृपया एक क्षण प्रतीक्षा करें जब तक सुरक्षा सत्यापन पूरा होता है, फिर पुनः प्रयास करें।"
            : "Please wait a moment for the security check to complete, then click Send Test Alert again.",
      });
      setTurnstileResetKey((k) => k + 1);
      return;
    }

    setSending(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/telegram-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: trimmed || undefined,
          firebase_uid: firebaseUid ?? undefined,
          sarthiApplicationId,
          saveChatId: Boolean(trimmed),
          turnstileToken: turnstileToken ?? undefined,
          lang,
          message: `<b>🎓 AdmissionSarthi AI — Test Alert</b>\nNamaste ${
            studentName || "Student"
          }! Free Telegram deadline &amp; counseling alerts are connected for Application ID <code>${sarthiApplicationId}</code>.`,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        sent?: boolean;
        status?: string;
        detail?: string;
        note?: string;
        error?: string;
      };

      if (data.sent) {
        setFeedback({
          ok: true,
          text:
            lang === "hi"
              ? "✅ टेस्ट अलर्ट सफलतापूर्वक Telegram पर भेज दिया गया!"
              : "✅ Test alert delivered cleanly to Telegram!",
        });
      } else {
        const reason =
          data.error ||
          data.detail ||
          data.note ||
          `HTTP ${res.status} (${data.status || "failed"})`;
        setFeedback({
          ok: false,
          text:
            lang === "hi"
              ? `Telegram अलर्ट विफल: ${reason}`
              : `Telegram alert failed: ${reason}`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setFeedback({
        ok: false,
        text:
          lang === "hi"
            ? `Telegram अनुरोध त्रुटि: ${msg}`
            : `Could not reach Telegram alert endpoint: ${msg}`,
      });
    } finally {
      setSending(false);
      setTurnstileToken(null);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  return (
    <section className="no-print rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
          <Send className="h-5 w-5 text-[#1E6B52]" />
          <span>
            {lang === "hi"
              ? "मुफ़्त Telegram अलर्ट सेटिंग्स (वैकल्पिक)"
              : "Free Telegram Deadline & Counseling Alerts (Optional)"}
          </span>
        </div>
        <span className="rounded-full bg-[#1E6B52]/10 px-3 py-0.5 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
          100% Free Bot Alerts
        </span>
      </div>

      <p className="mt-1.5 flex items-start gap-1.5 text-sm text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B47B2B]" />
        <span>
          {lang === "hi"
            ? "परीक्षा तिथियों व काउंसलिंग राउंड के मुफ़्त अलर्ट पाने के लिए पहले हमारे Telegram बॉट को स्टार्ट/मैसेज करें और @userinfobot से मिला अपना Chat ID नीचे दर्ज करें।"
            : "Message our AdmissionSarthi Telegram bot first, then enter your numeric Telegram Chat ID (get it from @userinfobot) to receive free deadline & counseling alerts."}
        </span>
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="sarthi-telegram-chat-id"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#2C1810]/75 dark:text-[#D4A359]"
          >
            Telegram Chat ID
          </label>
          <input
            id="sarthi-telegram-chat-id"
            type="text"
            value={chatId}
            onChange={(e) => {
              const val = e.target.value;
              setChatId(val);
              if (onSaveChatId) onSaveChatId(val);
            }}
            placeholder="e.g., 123456789 (from @userinfobot)"
            className="min-h-[46px] w-full rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm font-medium text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />
        </div>

        <button
          type="button"
          onClick={handleSendTestAlert}
          disabled={sending}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2.5 text-sm font-bold text-[#FFFDF9] transition hover:bg-[#3E2318] disabled:opacity-60 dark:bg-[#B47B2B] dark:text-[#140D0A]"
        >
          {sending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>
                {lang === "hi" ? "टेस्ट अलर्ट भेजें" : "Send Test Alert"}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="mt-3">
        <TurnstileWidget
          lang={lang}
          resetKey={turnstileResetKey}
          onTokenChange={setTurnstileToken}
        />
      </div>

      {feedback && (
        <p
          className={`mt-3 flex items-center gap-1.5 text-xs font-bold ${
            feedback.ok
              ? "text-[#1E6B52] dark:text-emerald-300"
              : "text-[#8A5A19] dark:text-[#D4A359]"
          }`}
        >
          {feedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </p>
      )}
    </section>
  );
}
