import React, { useState } from 'react';
import { Check, Copy, CornerDownLeft, Trash2 } from 'lucide-react';
import { AngleUnit } from '../utils/calculatorEngine';

export interface TapeEntry {
  id: string;
  expression: string;
  result: string;
  angleUnit: AngleUnit;
}

interface CalculationTapeProps {
  entries: TapeEntry[];
  onSelectResult: (result: string) => void;
  onSelectExpression: (expression: string) => void;
  onClearTape: () => void;
}

export const CalculationTape: React.FC<CalculationTapeProps> = ({
  entries,
  onSelectResult,
  onSelectExpression,
  onClearTape,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyEntry = async (e: React.MouseEvent, entry: TapeEntry) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(entry.result.replace(/,/g, ''));
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1400);
    } catch {
      // Ignore clipboard failure in restricted context
    }
  };

  return (
    <section
      aria-label="Calculation Tape"
      className="rounded-2xl bg-[#131015] border border-[#281E24] p-5 flex flex-col h-full min-h-[460px] lg:min-h-[600px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#261C22]">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-[#FFF1F5] whitespace-nowrap">
            Calculation Tape
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#9E7E8B] whitespace-nowrap">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearTape}
          disabled={entries.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#FF6B86] hover:bg-[#361018] hover:text-[#FF8DA1] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Tape</span>
        </button>
      </div>

      {/* Tape list */}
      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
          <div className="w-12 h-12 rounded-xl bg-[#1C151B] border border-[#2E222A] flex items-center justify-center text-[#FB719A] font-mono text-lg font-semibold mb-4">
            =
          </div>
          <p className="text-sm font-medium text-[#F5DCE5]">No calculations recorded yet</p>
          <p className="mt-1.5 text-xs text-[#9E7E8B] max-w-xs leading-relaxed">
            Evaluate an expression with <span className="font-mono text-[#FB719A]">=</span> or{' '}
            <span className="font-mono text-[#FB719A]">Enter</span> to log it here. Click any saved
            result to reuse it.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto tape-scroll -mx-2 px-2 py-3 space-y-2 max-h-[420px] lg:max-h-[480px]">
          {entries.map((entry, idx) => {
            const serial = String(entries.length - idx).padStart(2, '0');
            const isCopied = copiedId === entry.id;

            return (
              <div
                key={entry.id}
                className="group rounded-xl bg-[#0D0A0E] hover:bg-[#19131A] border border-[#241B21] hover:border-[#4A2637] p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#8A6B78]">
                  <span className="tabular-nums">
                    {serial} · {entry.angleUnit}
                  </span>
                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => onSelectExpression(entry.expression)}
                      title="Recall expression"
                      className="px-2 py-1 rounded text-[11px] text-[#B38E9C] hover:text-[#FFF1F5] hover:bg-[#271C23] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <CornerDownLeft className="w-3 h-3" />
                      <span>Expr</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleCopyEntry(e, entry)}
                      title="Copy result"
                      className="px-2 py-1 rounded text-[11px] text-[#B38E9C] hover:text-[#FB719A] hover:bg-[#271C23] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-[#FB719A]" />
                          <span className="text-[#FB719A]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectResult(entry.result)}
                  className="mt-2 w-full text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] rounded"
                  title="Insert this result into calculator"
                >
                  <div className="font-mono tabular-nums text-xs text-[#B38E9C] truncate">
                    {entry.expression} =
                  </div>
                  <div className="mt-0.5 font-mono tabular-nums text-xl font-semibold text-[#FFF1F5] group-hover:text-[#FF8CB3] transition-colors truncate">
                    {entry.result}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Keyboard shortcut reference footer */}
      <div className="mt-auto pt-4 border-t border-[#261C22] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[#8A6B78]">
        <span>Keyboard ready</span>
        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px]">
          <span>
            <kbd className="text-[#E6A3B8]">0–9</kbd> digits
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="text-[#E6A3B8]">Enter</kbd> =
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="text-[#E6A3B8]">⌫</kbd> del
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="text-[#E6A3B8]">Esc</kbd> AC
          </span>
        </div>
      </div>
    </section>
  );
};
