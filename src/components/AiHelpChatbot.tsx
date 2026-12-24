"use client";

import { useState } from "react";
import { MessageCircle, Mic, MicOff, Send, Sparkles, X } from "lucide-react";
import { CollegeMatch, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface AiHelpChatbotProps {
  lang: Language;
  student?: StudentProfile;
  shortlistedColleges?: CollegeMatch[];
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderCleanChatText(text: string) {
  const parts = text.split(/(\*\*[^*\n]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part.replace(/\*\*/g, "");
  });
}

export function AiHelpChatbot({
  lang,
  student,
  shortlistedColleges = [],
}: AiHelpChatbotProps) {
  const copy = t(lang).chat;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const visibleMessages: ChatMessage[] =
    messages.length > 0
      ? messages
      : [{ role: "assistant", text: copy.welcome }];

  const handleVoiceInput = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const updated = [...visibleMessages, { role: "user" as const, text: question }];
    setMessages(updated);
    setInput("");
    setLoading(true);

    const studentContext = student
      ? {
          full_name: student.full_name,
          category: student.category,
          income_slab: student.income_slab,
          budget_cap: student.budget_cap,
          home_state: student.state,
          gender: student.gender,
          class_12_status: student.class_12_status,
          preferred_branches: student.preferred_branches,
          shortlisted_colleges: shortlistedColleges.slice(0, 5).map((c) => ({
            college_name: c.short_name || c.name_en,
            branch_name: c.branch_name,
            net_annual_fee_inr: c.effective_annual_fee_inr,
            admission_probability: c.admission_probability_band,
            official_url: c.official_url,
          })),
        }
      : undefined;

    const assistantIndex = updated.length;
    setMessages([...updated, { role: "assistant", text: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          lang,
          studentContext,
          stream: true,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setMessages((prev) =>
          prev.map((m, i) =>
            i === assistantIndex
              ? {
                  ...m,
                  text:
                    errData.error ??
                    "Please check TFW, MMVY, or seat details after submitting your onboarding form.",
                }
              : m
          )
        );
        return;
      }

      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("text/plain") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m, i) =>
              i === assistantIndex ? { ...m, text: snapshot } : m
            )
          );
        }

        if (!accumulated.trim()) {
          setMessages((prev) =>
            prev.map((m, i) =>
              i === assistantIndex
                ? {
                    ...m,
                    text: "Please check TFW, MMVY, or seat details after submitting your onboarding form.",
                  }
                : m
            )
          );
        }
      } else {
        const data = (await res.json()) as { answer?: string };
        setMessages((prev) =>
          prev.map((m, i) =>
            i === assistantIndex
              ? {
                  ...m,
                  text:
                    data.answer ??
                    "Please check TFW, MMVY, or seat details after submitting your onboarding form.",
                }
              : m
          )
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m, i) =>
          i === assistantIndex
            ? { ...m, text: "Network busy. Please try again in a moment." }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="flex h-[450px] w-[340px] flex-col overflow-hidden rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:w-[385px]">
          <div className="flex items-center justify-between bg-[#2C1810] px-4 py-3 text-[#FFFDF9]">
            <div>
              <span className="flex items-center gap-1.5 text-sm font-bold text-[#D4A359]">
                <Sparkles className="h-4 w-4" />
                {copy.title}
              </span>
              <span className="block text-[11px] text-[#F6F1E7]/75">
                {lang === "hi"
                  ? "24×7 प्रोफाइल-आधारित सेल्फ-सर्विस AI • हिंदी/EN वॉइस"
                  : "24×7 Profile-Aware Self-Service AI • Voice Enabled"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/75 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-[15px]">
            {visibleMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  msg.role === "user"
                    ? "ml-auto bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "bg-[#F6F1E7] text-[#2C1810] ring-1 ring-[#E5D9C5] dark:bg-[#140D0A] dark:text-[#F6F1E7] dark:ring-[#3A251B]"
                }`}
              >
                {renderCleanChatText(msg.text)}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#E5D9C5] p-3 dark:border-[#3A251B]"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label={lang === "hi" ? "वॉइस इनपुट" : "Voice input"}
              title={lang === "hi" ? "हिंदी / English में बोलें" : "Speak in Hindi or English"}
              className={`inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? "border-rose-500 bg-rose-600 text-white"
                  : "border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] hover:border-[#B47B2B] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              className="min-h-[44px] flex-1 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 py-2 text-base text-[#2C1810] focus:border-[#B47B2B] focus:outline-none dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#FFFDF9]"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2C1810] text-[#D4A359] transition hover:bg-[#3E2318] disabled:opacity-50 dark:bg-[#B47B2B] dark:text-[#140D0A]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={copy.title}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2C1810] text-[#D4A359] shadow-xl ring-2 ring-[#B47B2B]/70 transition hover:scale-105"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
