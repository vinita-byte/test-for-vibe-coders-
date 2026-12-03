import React, { useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { AngleUnit } from '../utils/calculatorEngine';

interface CalculatorDisplayProps {
  expression: string;
  resultDisplay: string;
  livePreview: string | null;
  errorMessage: string | null;
  justEvaluated: boolean;
  isScientific: boolean;
  angleUnit: AngleUnit;
  memoryValue: number | null;
  onToggleAngleUnit: () => void;
}

function renderStyledExpression(expr: string) {
  if (!expr) {
    return <span className="text-[#6E5661]">0</span>;
  }

  // Highlight operators in rose-pink and parentheses in soft red-pink for instant visual parsing
  const parts = expr.split(/([+\-−×÷*/^()])/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^[+\-−×÷*/^]$/.test(part)) {
      return (
        <span key={idx} className="text-[#FB719A] mx-0.5 font-semibold">
          {part}
        </span>
      );
    }
    if (part === '(' || part === ')') {
      return (
        <span key={idx} className="text-[#F43F5E] font-medium">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export const CalculatorDisplay: React.FC<CalculatorDisplayProps> = ({
  expression,
  resultDisplay,
  livePreview,
  errorMessage,
  justEvaluated,
  isScientific,
  angleUnit,
  memoryValue,
  onToggleAngleUnit,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const valueToCopy = resultDisplay.replace(/,/g, '');
    if (!valueToCopy || errorMessage) return;
    try {
      await navigator.clipboard.writeText(valueToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard fallback ignored if blocked in restricted iframe
    }
  };

  // Scale main readout gracefully as digits grow
  const readoutLength = resultDisplay.length;
  const readoutSizeClass =
    readoutLength > 16
      ? 'text-2xl sm:text-3xl'
      : readoutLength > 12
        ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-[2.75rem]';

  return (
    <div className="rounded-xl bg-[#0A080B] border border-[#2C2026] p-4 sm:p-5 flex flex-col justify-between min-h-[156px] relative overflow-hidden">
      {/* Subtle top hairline highlight */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F43F7B]/40 to-transparent"
      />

      {/* Top instrument metadata row: clean unboxed text with separators */}
      <div className="flex items-center justify-between gap-4 text-xs font-mono text-[#9E7E8B]">
        <div className="flex items-center gap-2 min-w-0">
          {isScientific ? (
            <button
              type="button"
              onClick={onToggleAngleUnit}
              className="text-[#FB719A] hover:text-[#FFF1F5] font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] rounded px-1 -ml-1"
              title="Toggle Degrees / Radians"
            >
              {angleUnit}
            </button>
          ) : (
            <span className="text-[#9E7E8B] tracking-wide whitespace-nowrap">STD</span>
          )}
          {memoryValue !== null && (
            <>
              <span aria-hidden="true" className="text-[#4F3B44]">
                ·
              </span>
              <span className="text-[#F43F5E] font-medium truncate tabular-nums">
                M {memoryValue}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={Boolean(errorMessage)}
          aria-label="Copy current result"
          className="inline-flex items-center gap-1.5 text-xs text-[#9E7E8B] hover:text-[#FFF1F5] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] rounded px-1.5 py-0.5"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#FB719A]" />
              <span className="text-[#FB719A]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Expression trail */}
      <div className="mt-3 text-right overflow-x-auto tape-scroll whitespace-nowrap font-mono tabular-nums text-sm sm:text-base text-[#C4A3B0] min-h-[24px]">
        {justEvaluated ? (
          <span>
            {renderStyledExpression(expression)}{' '}
            <span className="text-[#E11D48] font-semibold">=</span>
          </span>
        ) : (
          renderStyledExpression(expression)
        )}
      </div>

      {/* Primary numeric readout or explicit error banner */}
      <div className="mt-2 flex items-end justify-end min-h-[52px]">
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-center justify-end gap-2 text-[#FF4D6D] font-sans text-base sm:text-lg font-semibold"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : (
          <div className="w-full text-right overflow-x-auto tape-scroll whitespace-nowrap">
            <div
              className={`font-mono tabular-nums font-semibold tracking-tight leading-none transition-colors duration-150 ${readoutSizeClass} ${
                justEvaluated ? 'text-[#FFF1F5]' : 'text-[#FCE7EE]'
              }`}
            >
              {resultDisplay}
            </div>
            {!justEvaluated && livePreview !== null && (
              <div className="mt-1.5 font-mono tabular-nums text-xs sm:text-sm text-[#FB719A]/90">
                = {livePreview}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
