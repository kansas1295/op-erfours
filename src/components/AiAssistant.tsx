import React, { useState, useRef, useEffect } from "react";
import { ChatMessage } from "../types";
import { Sparkles, Send, HelpCircle, Loader2 } from "lucide-react";

interface AiAssistantProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isSendingMessage: boolean;
  onClearHistory: () => void;
}

const PRESET_QUERIES = [
  {
    title: "🦊 WalletConnect Integration",
    text: "Bagaimana cara setup WalletConnect v2 / Reown AppKit di program React + TypeScript?",
  },
  {
    title: "⚡ OP L2 Gas Fee",
    text: "Bagaimana struktur gas fee di Optimism (L2 execution + L1 security fee) saat melakukan transfer?",
  },
  {
    title: "💰 USDT ABI & Address",
    text: "Berapa address contract USDT di Optimism Mainnet, dan bagaimana ABI minimal untuk membaca saldo?",
  },
  {
    title: "🧱 Express RPC Proxy",
    text: "Mengapa kita membutuhkan backend Express Node.js sebagai proxy RPC untuk DApp kita?",
  }
];

export default function AiAssistant({
  chatHistory,
  onSendMessage,
  isSendingMessage,
  onClearHistory,
}: AiAssistantProps) {
  const [userInput, setUserInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isSendingMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isSendingMessage) return;
    onSendMessage(userInput.trim());
    setUserInput("");
  };

  const handleChipClick = (queryText: string) => {
    if (isSendingMessage) return;
    onSendMessage(queryText);
  };

  // Human-friendly markdown-like text parser for bullet points, bold tags, and code snippets
  const renderMessageContent = (content: string) => {
    const paragraphs = content.split("\n\n");

    return paragraphs.map((para, pIdx) => {
      // Check if it is a preformatted code block
      if (para.startsWith("```")) {
        const lines = para.split("\n");
        // Remove ticks
        const codeLines = lines.filter(l => !l.startsWith("```")).join("\n");
        return (
          <pre key={pIdx} className="bg-slate-950 text-slate-200 p-3 rounded-lg font-mono text-[11px] overflow-x-auto my-2 border border-slate-800 leading-relaxed select-text">
            <code>{codeLines}</code>
          </pre>
        );
      }

      // Check if it's a list item (starts with * or - or digit)
      const isList = para.split("\n").every(line => {
        const trimmed = line.trim();
        return trimmed.startsWith("*") || trimmed.startsWith("-") || /^\d+\./.test(trimmed);
      });

      if (isList) {
        return (
          <ul key={pIdx} className="list-disc pl-5 space-y-1.5 text-xs text-slate-300 font-sans my-2">
            {para.split("\n").map((line, lIdx) => {
              const cleaned = line.replace(/^\s*[-*]\s*/, "").replace(/^\d+\.\s*/, "");
              return (
                <li key={lIdx} className="leading-relaxed">
                  {parseTextFormatting(cleaned)}
                </li>
              );
            })}
          </ul>
        );
      }

      return (
        <p key={pIdx} className="text-xs text-slate-300 leading-relaxed font-sans font-medium my-2 whitespace-pre-line">
          {parseTextFormatting(para)}
        </p>
      );
    });
  };

  const parseTextFormatting = (text: string) => {
    const textStr = text;
    const splitBold = textStr.split(/\*\*/);
    const boldNodes = splitBold.map((segment, idx) => {
      if (idx % 2 === 1) {
        return <strong key={idx} className="font-bold text-slate-100">{segment}</strong>;
      }
      const splitCode = segment.split(/`/);
      return splitCode.map((subSeg, subIdx) => {
        if (subIdx % 2 === 1) {
          return <code key={`${idx}-${subIdx}`} className="bg-slate-950 border border-slate-705 text-indigo-300 px-1 py-0.5 rounded font-mono text-[10px] break-all">{subSeg}</code>;
        }
        return subSeg;
      });
    });

    return boldNodes;
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-750 shadow-2xl overflow-hidden flex flex-col h-[650px]" id="ai-assistant-container">
      {/* Top Header */}
      <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-indigo-400 animate-pulse" />
          <h2 className="text-xs font-bold tracking-wider text-slate-200 uppercase font-mono">
            Optimism DApp AI Assistant
          </h2>
        </div>
        <button
          onClick={onClearHistory}
          className="text-[10px] uppercase font-bold text-slate-400 hover:text-rose-400 font-mono border border-slate-800 hover:border-rose-900/40 px-2.5 py-1 rounded-md transition"
        >
          Hapus Riwayat
        </button>
      </div>

      {/* Discussion Chat Container */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Welcome Statement */}
        <div className="bg-slate-950/60 text-slate-300 p-4 rounded-xl border border-slate-800 flex gap-3.5">
          <HelpCircle className="size-5 text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-200 font-sans tracking-wide">Developer Companion</h4>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Halo! Saya adalah asisten AI DApp Anda. Saya dapat membantu menjelaskan cara mengintegrasikan WalletConnect v2, mengambil saldo (ETH & USDT) di Optimism Mainnet, menyusun kode Express, dan memecahkan masalah Web3. Silakan pilih subjek cepat di bawah atau tik pertanyaan Anda:
            </p>
            {/* Quick Suggestion Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {PRESET_QUERIES.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleChipClick(chip.text)}
                  disabled={isSendingMessage}
                  className="text-left p-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-[11px] font-sans text-slate-300 hover:text-indigo-300 rounded-lg transition disabled:opacity-50 cursor-pointer"
                >
                  <div className="font-bold mb-0.5 text-slate-200">{chip.title}</div>
                  <div className="text-slate-500 text-[10px] line-clamp-1">{chip.text}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Stream list */}
        <div className="space-y-4">
          {chatHistory.map((msg) => {
            const isModel = msg.role === "model";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${isModel ? "mr-auto" : "ml-auto flex-row-reverse"}`}
              >
                <div className={`p-3.5 rounded-2xl border ${
                  isModel
                    ? "bg-slate-950 border-slate-800 text-slate-200 shadow-md"
                    : "bg-indigo-650 border-indigo-500/30 text-white rounded-tr-none shadow-md"
                }`}>
                  <div className="flex items-center gap-1.5 mb-1.5 justify-between">
                    <span className={`text-[9px] uppercase font-bold tracking-wider ${isModel ? "text-indigo-400 font-mono" : "text-indigo-200 font-mono"}`}>
                      {isModel ? "⚡ ASSISTANT" : "🧑 WEB3 DEVELOPER"}
                    </span>
                    <span className={`text-[8px] font-mono opacity-40`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {isModel ? (
                    <div className="select-text">{renderMessageContent(msg.content)}</div>
                  ) : (
                    <p className="text-xs font-semibold leading-relaxed font-sans">{msg.content}</p>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isSendingMessage && (
            <div className="flex gap-3 max-w-[85%] mr-auto items-center">
              <div className="p-3 bg-slate-950 border border-slate-800 text-slate-400 rounded-2xl flex items-center gap-2 shadow-md">
                <Loader2 className="size-3.5 text-indigo-400 animate-spin" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Menyusun jawaban teknis...</span>
              </div>
            </div>
          )}
        </div>
        <div ref={endRef} />
      </div>

      {/* Message Inputs */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800 shrink-0 bg-slate-950">
        <div className="flex gap-2">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            disabled={isSendingMessage}
            placeholder="Tanyakan tentang WalletConnect, cek saldo USDT, gas L2, atau template kode..."
            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs font-sans text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!userInput.trim() || isSendingMessage}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:opacity-40 text-white p-2.5 rounded-lg transition shrink-0 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
