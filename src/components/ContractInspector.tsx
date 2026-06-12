import React, { useState, useRef, useEffect } from "react";
import { SOLIDITY_HIGHLIGHTS, ERFOURS_SOLIDITY_CODE, CodeHighlight } from "../contractCode";
import { Code, BookOpen, AlertCircle, ArrowUpRight, CheckCircle } from "lucide-react";

interface ContractInspectorProps {
  onTriggerSimulationAction: (action: string) => void;
  activeActionTab: string;
}

export default function ContractInspector({
  onTriggerSimulationAction,
  activeActionTab,
}: ContractInspectorProps) {
  const [selectedHighlight, setSelectedHighlight] = useState<CodeHighlight>(SOLIDITY_HIGHLIGHTS[0]);
  const codeContainerRef = useRef<HTMLPreElement>(null);

  // Split lines to style individual lines
  const lines = ERFOURS_SOLIDITY_CODE.split("\n");

  const handleSelection = (hl: CodeHighlight) => {
    setSelectedHighlight(hl);
    // Auto Scroll if lines exist
    if (codeContainerRef.current) {
      const parent = codeContainerRef.current.parentElement;
      if (parent) {
        // Calculate approx height of a line (roughly 20px)
        const approxLineHeight = 22;
        parent.scrollTo({
          top: (hl.startLine - 4) * approxLineHeight,
          behavior: "smooth"
        });
      }
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col h-[650px]" id="contract-inspector-container">
      {/* Header bar */}
      <div className="bg-slate-900/90 px-5 py-4 border-b border-slate-700 flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Code className="size-4 text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-100 uppercase font-sans">
            Solidity Contract Inspector
          </h2>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-[11px] px-2.5 py-1 rounded font-mono font-bold">
          ERFOURS.sol • Verified (Etherscan 2021)
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-slate-700 overflow-hidden">
        {/* Solidity editor scroll */}
        <div className="lg:w-7/12 bg-slate-950 overflow-y-auto font-mono text-xs text-slate-300 relative flex flex-col min-h-[300px]">
          <div className="sticky top-0 bg-slate-900 px-4 py-2 border-b border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-bold z-10">
            <span>SOL_COMPILER: V0.6.0+COMMIT.E6F7D5A4</span>
            <span>READ-ONLY VIEW</span>
          </div>

          <pre className="p-4 flex-1 select-text overflow-x-auto leading-relaxed" ref={codeContainerRef}>
            <code>
              {lines.map((lineContent, index) => {
                const lineNum = index + 1;
                const isHighlighted = lineNum >= selectedHighlight.startLine && lineNum <= selectedHighlight.endLine;

                return (
                  <div
                    key={index}
                    className={`flex ${isHighlighted ? "bg-indigo-950/60 border-l-[3px] border-indigo-400 pl-2 -ml-[3px]" : "pl-3"}`}
                    title={isHighlighted ? selectedHighlight.title : undefined}
                  >
                    <span className="text-slate-600 select-none text-right w-8 pr-4 font-mono font-medium block">
                      {lineNum}
                    </span>
                    <span className={`whitespace-pre ${isHighlighted ? "text-indigo-200 font-semibold" : "text-slate-300"}`}>
                      {lineContent || " "}
                    </span>
                  </div>
                );
              })}
            </code>
          </pre>
        </div>

        {/* Audit annotations & controls */}
        <div className="lg:w-5/12 overflow-y-auto p-5 bg-slate-800 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 font-mono mb-3">
                <BookOpen className="size-3.5 text-slate-400" />
                Featured Contract Mechanics
              </h3>
              <p className="text-xs text-slate-400 font-sans leading-normal">
                Click a topic to audit its associated Solidity code, highlight state implications, and locate sandbox variables.
              </p>
            </div>

            {/* List highlights */}
            <div className="space-y-2">
              {SOLIDITY_HIGHLIGHTS.map((hl) => {
                const isSelected = hl.id === selectedHighlight.id;
                return (
                  <button
                    key={hl.id}
                    onClick={() => handleSelection(hl)}
                    className={`w-full text-left p-3 rounded-lg border transition text-xs flex justify-between items-start gap-3 ${
                      isSelected
                        ? "bg-slate-700/60 border-indigo-500 text-indigo-300"
                        : "bg-slate-900/30 hover:bg-slate-700/20 border-slate-700/50 text-slate-300"
                    }`}
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5 font-sans">
                        {isSelected && <CheckCircle className="size-3.5 text-indigo-400 inline shrink-0" />}
                        {hl.title}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Solidity Lines: {hl.lines}
                      </div>
                    </div>
                    {hl.associatedAction !== "none" && (
                      <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold font-mono shrink-0 ${
                        isSelected ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/20" : "bg-slate-800 text-slate-400 border border-slate-700"
                      }`}>
                        {hl.associatedAction}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Annotation detailed summary */}
            <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-3.5 space-y-2.5">
              <div className="flex justify-between items-start gap-2">
                <div className="text-xs font-bold text-slate-200 font-sans">
                  {selectedHighlight.title}
                </div>
                <div className="text-[10px] text-slate-400 font-mono border border-slate-700 bg-slate-800 px-1.5 py-0.5 rounded">
                  Lines {selectedHighlight.lines}
                </div>
              </div>
              <p className="text-xs text-slate-300 font-sans leading-normal">
                {selectedHighlight.description}
              </p>

              {/* Security Advisory */}
              {selectedHighlight.id === "safe-math" && (
                <div className="flex items-start gap-1.5 bg-amber-500/10 text-amber-300 p-2.5 rounded text-[11px] border border-amber-500/20 leading-normal font-sans">
                  <AlertCircle className="size-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Audit Advisory:</span> Since Solidity 0.8.0, arithmetic operations revert overflow out-of-the-box natively, making SafeMath assemblies legacy clutter. For version 0.6.0, this was an industry security standard.
                  </div>
                </div>
              )}
              {selectedHighlight.id === "approve" && (
                <div className="flex items-start gap-1.5 bg-amber-500/10 text-amber-300 p-2.5 rounded text-[11px] border border-amber-500/20 leading-normal font-sans">
                  <AlertCircle className="size-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Mechanism Note:</span> Requires standard pre-reducing authorization to 0 prior to setting a high allowance, which mitigates front-running vulnerabilities.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Simulate Action quick transition */}
          {selectedHighlight.associatedAction !== "none" && (
            <div className="pt-4 mt-4 border-t border-slate-700">
              <button
                onClick={() => onTriggerSimulationAction(selectedHighlight.associatedAction)}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform hover:scale-[1.01]"
              >
                <span>Interact in Sandbox Playgrounds</span>
                <ArrowUpRight className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
