"use client";

import { useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface AiHelpChatbotProps {
  lang: Language;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export function AiHelpChatbot({ lang }: AiHelpChatbotProps) {
  const copy = t(lang).chat;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const visibleMessages: ChatMessage[] =
    messages.length > 0
      ? messages
      : [{ role: "assistant", text: copy.welcome }];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const updated = [...visibleMessages, { role: "user" as const, text: question }];
    setMessages(updated);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, lang }),
      });
      const data = (await res.json()) as { answer?: string };
      setMessages([
        ...updated,
        {
          role: "assistant",
          text:
            data.answer ??
            "Please check TFW, MMVY, or seat details after submitting your onboarding form.",
        },
      ]);
    } catch {
      setMessages([
        ...updated,
        {
          role: "assistant",
          text: "Network busy. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="flex h-[430px] w-[340px] flex-col overflow-hidden rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:w-[370px]">
          <div className="flex items-center justify-between bg-[#2C1810] px-4 py-3.5 text-[#FFFDF9]">
            <span className="text-sm font-bold text-[#D4A359]">{copy.title}</span>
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
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  msg.role === "user"
                    ? "ml-auto bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "bg-[#F6F1E7] text-[#2C1810] ring-1 ring-[#E5D9C5] dark:bg-[#140D0A] dark:text-[#F6F1E7] dark:ring-[#3A251B]"
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#E5D9C5] p-3 dark:border-[#3A251B]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              className="min-h-[44px] flex-1 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-2 text-base text-[#2C1810] focus:border-[#B47B2B] focus:outline-none dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#FFFDF9]"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#2C1810] text-[#D4A359] transition hover:bg-[#3E2318] disabled:opacity-50 dark:bg-[#B47B2B] dark:text-[#140D0A]"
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
