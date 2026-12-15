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
            "Please check TFW, MMVY, or CLC details inside your Final Action Desk.",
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
        <div className="flex h-[400px] w-[320px] flex-col overflow-hidden rounded-3xl border border-[#C59B27]/50 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#132743] sm:w-[350px]">
          <div className="flex items-center justify-between bg-[#0B192C] px-4 py-3 text-white">
            <span className="text-xs font-bold text-[#D4AF37]">{copy.title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            {visibleMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] rounded-2xl px-3 py-2 leading-relaxed ${
                  msg.role === "user"
                    ? "ml-auto bg-[#0B192C] text-white dark:bg-[#C59B27] dark:text-[#0B192C]"
                    : "bg-[#FAF8F5] text-[#0B192C] ring-1 ring-[#E6DFD3] dark:bg-[#0B192C] dark:text-[#FAF8F5] dark:ring-slate-700"
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#E6DFD3] p-2.5 dark:border-slate-700"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2 text-xs text-[#0B192C] focus:border-[#C59B27] focus:outline-none dark:border-slate-700 dark:bg-[#0B192C] dark:text-white"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B192C] text-[#C59B27] transition hover:bg-[#132743] disabled:opacity-50 dark:bg-[#C59B27] dark:text-[#0B192C]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={copy.title}
          className="flex h-13 w-13 items-center justify-center rounded-full bg-[#0B192C] p-3.5 text-[#C59B27] shadow-xl ring-2 ring-[#C59B27]/60 transition hover:scale-105"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
