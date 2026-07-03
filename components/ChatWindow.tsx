"use client";

import { useEffect, useRef, useState } from "react";
import { ChatTurn, ClientInfo, SubmitResult } from "@/lib/types";
import ProgressPanel from "./ProgressPanel";

const WELCOME: ChatTurn = {
  role: "assistant",
  content:
    "Hi there! I'm your Client Captain 👋 I'll ask a few quick questions to get you set up, then hand everything off to our team. First things first — what's your name?",
};

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatTurn[]>([WELCOME]);
  const [collected, setCollected] = useState<ClientInfo>({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitResult | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user", content: text } as ChatTurn];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, collected }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setCollected(data.collected || collected);
      if (data.submitResult) setSubmitResult(data.submitResult);
      if (data.reply) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12">
      <header className="mb-6 text-center lg:text-left">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Client Onboarding
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Client Captain</h1>
        <p className="mt-1 text-sm text-slate-500">
          A quick conversation now saves everyone a round of back-and-forth emails later.
        </p>
      </header>

      <div className="flex flex-col-reverse gap-6 lg:flex-row">
        <div className="flex-1 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 flex flex-col h-[70vh] lg:h-[75vh]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-brand-500 text-white rounded-br-sm"
                      : "bg-slate-100 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: "0ms" }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: "150ms" }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}

            {submitResult?.success && (
              <div className="rounded-xl bg-emerald-50 ring-1 ring-emerald-200 px-4 py-3 text-sm text-emerald-800">
                ✅ Synced to HubSpot.
                {submitResult.recordUrl && (
                  <>
                    {" "}
                    <a
                      href={submitResult.recordUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                    >
                      View contact record
                    </a>
                  </>
                )}
              </div>
            )}

            {submitResult && !submitResult.success && (
              <div className="rounded-xl bg-red-50 ring-1 ring-red-200 px-4 py-3 text-sm text-red-800">
                ⚠️ Couldn&apos;t sync to HubSpot: {submitResult.error}
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 ring-1 ring-red-200 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your reply..."
                rows={1}
                className="flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40 hover:bg-brand-600 transition"
              >
                Send
              </button>
            </div>
          </div>
        </div>

        <ProgressPanel collected={collected} />
      </div>
    </div>
  );
}
