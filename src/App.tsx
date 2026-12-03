import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, Calculator } from 'lucide-react';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import { CalculatorKeypad } from './components/CalculatorKeypad';
import { CalculationTape, TapeEntry } from './components/CalculationTape';
import {
  AngleUnit,
  autoBalanceParens,
  evaluateExpression,
  formatCalculatorNumber,
} from './utils/calculatorEngine';

const TAPE_STORAGE_KEY = 'noircalc_tape_v1';
const MEMORY_STORAGE_KEY = 'noircalc_memory_v1';

const OPERATORS = new Set(['+', '−', '×', '÷', '^']);

function isOperatorChar(ch: string): boolean {
  return OPERATORS.has(ch);
}

export default function App() {
  const [expression, setExpression] = useState<string>('');
  const [resultDisplay, setResultDisplay] = useState<string>('0');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [isScientific, setIsScientific] = useState<boolean>(false);
  const [isSecondFn, setIsSecondFn] = useState<boolean>(false);
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('DEG');
  const [mobilePanel, setMobilePanel] = useState<'calc' | 'tape'>('calc');
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);

  const [memoryValue, setMemoryValue] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(MEMORY_STORAGE_KEY);
      if (saved === null) return null;
      const parsed = Number(saved);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  const [tape, setTape] = useState<TapeEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(TAPE_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const flashTimerRef = useRef<number | null>(null);

  const flashKey = useCallback((keyId: string) => {
    setActiveKeyId(keyId);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setActiveKeyId(null);
    }, 120);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(TAPE_STORAGE_KEY, JSON.stringify(tape));
    } catch {
      // Ignore storage quota errors
    }
  }, [tape]);

  useEffect(() => {
    try {
      if (memoryValue === null) {
        window.localStorage.removeItem(MEMORY_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMORY_STORAGE_KEY, String(memoryValue));
      }
    } catch {
      // Ignore storage errors
    }
  }, [memoryValue]);

  // Compute live preview when typing a multi-token expression
  const livePreview = useMemo(() => {
    if (justEvaluated || !expression || errorMessage) return null;
    // Only show live preview when there is at least one operator or function call
    if (!/[+\-−×÷^%(]/.test(expression) && !/[a-zA-Zπ]/.test(expression)) {
      return null;
    }
    const lastChar = expression.slice(-1);
    if (isOperatorChar(lastChar) || lastChar === '(') {
      return null;
    }
    const balanced = autoBalanceParens(expression);
    const outcome = evaluateExpression(balanced, angleUnit);
    if (!outcome.ok) return null;
    return outcome.formatted;
  }, [expression, justEvaluated, errorMessage, angleUnit]);

  const handleDigit = useCallback(
    (digit: string) => {
      setErrorMessage(null);
      if (justEvaluated) {
        setExpression(digit);
        setResultDisplay(digit);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        // Avoid leading double zeros on an isolated zero token
        const match = prev.match(/(^|[+\-−×÷^(])(0)$/);
        if (match) {
          const updated = prev.slice(0, -1) + digit;
          setResultDisplay(updated);
          return updated;
        }
        const updated = prev + digit;
        setResultDisplay(updated);
        return updated;
      });
    },
    [justEvaluated]
  );

  const handleDecimal = useCallback(() => {
    setErrorMessage(null);
    if (justEvaluated) {
      setExpression('0.');
      setResultDisplay('0.');
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      if (!prev) {
        setResultDisplay('0.');
        return '0.';
      }
      const lastChar = prev.slice(-1);
      if (isOperatorChar(lastChar) || lastChar === '(') {
        const updated = prev + '0.';
        setResultDisplay(updated);
        return updated;
      }
      // Check trailing numeric token for existing decimal point
      const trailingNumber = prev.match(/([0-9.]+)$/);
      if (trailingNumber && trailingNumber[1].includes('.')) {
        return prev;
      }
      if (lastChar === ')' || lastChar === 'π' || lastChar === 'e' || lastChar === '!') {
        const updated = prev + '×0.';
        setResultDisplay(updated);
        return updated;
      }
      const updated = prev + '.';
      setResultDisplay(updated);
      return updated;
    });
  }, [justEvaluated]);

  const handleOperator = useCallback(
    (op: string) => {
      setErrorMessage(null);
      if (justEvaluated) {
        const seed = resultDisplay.replace(/,/g, '');
        const next = `${seed}${op}`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        if (!prev) {
          if (op === '−') {
            setResultDisplay('−');
            return '−';
          }
          const next = `0${op}`;
          setResultDisplay(next);
          return next;
        }
        const lastChar = prev.slice(-1);
        if (lastChar === '(' && op !== '−') {
          return prev;
        }
        if (isOperatorChar(lastChar)) {
          // Allow unary minus after power or multiply/divide if desired, or replace operator
          const updated = prev.slice(0, -1) + op;
          setResultDisplay(updated);
          return updated;
        }
        const updated = prev + op;
        setResultDisplay(updated);
        return updated;
      });
    },
    [justEvaluated, resultDisplay]
  );

  const handleFunction = useCallback(
    (fn: string) => {
      setErrorMessage(null);
      const token = fn === 'sqrt' ? '√(' : `${fn}(`;
      if (justEvaluated) {
        const seed = resultDisplay.replace(/,/g, '');
        const next = `${token}${seed})`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        const next = prev + token;
        setResultDisplay(next);
        return next;
      });
    },
    [justEvaluated, resultDisplay]
  );

  const handleConstant = useCallback(
    (constant: string) => {
      setErrorMessage(null);
      if (justEvaluated) {
        setExpression(constant);
        setResultDisplay(constant);
        setJustEvaluated(false);
        return;
      }
      setExpression((prev) => {
        const next = prev + constant;
        setResultDisplay(next);
        return next;
      });
    },
    [justEvaluated]
  );

  const handleParen = useCallback(
    (paren: '(' | ')') => {
      setErrorMessage(null);
      if (justEvaluated) {
        if (paren === '(') {
          setExpression('(');
          setResultDisplay('(');
          setJustEvaluated(false);
        }
        return;
      }

      setExpression((prev) => {
        if (paren === ')') {
          const openCount = (prev.match(/\(/g) || []).length;
          const closeCount = (prev.match(/\)/g) || []).length;
          if (openCount <= closeCount) return prev;
          const last = prev.slice(-1);
          if (last === '(' || isOperatorChar(last)) return prev;
        }
        const next = prev + paren;
        setResultDisplay(next);
        return next;
      });
    },
    [justEvaluated]
  );

  const handleUnary = useCallback(
    (type: 'negate' | 'percent' | 'square' | 'reciprocal' | 'factorial' | 'power10') => {
      setErrorMessage(null);

      if (type === 'negate') {
        if (justEvaluated) {
          const num = Number(resultDisplay.replace(/,/g, ''));
          if (Number.isFinite(num)) {
            const negated = formatCalculatorNumber(-num);
            const raw = String(-num);
            setExpression(raw);
            setResultDisplay(negated);
            setJustEvaluated(false);
          }
          return;
        }
        setExpression((prev) => {
          if (!prev) {
            setResultDisplay('−');
            return '−';
          }
          if (prev === '−') {
            setResultDisplay('0');
            return '';
          }
          // Toggle wrapped negative e.g. (-5) -> 5
          const wrappedMatch = prev.match(/\((?:−|-)([0-9.]+)\)$/);
          if (wrappedMatch) {
            const updated = prev.slice(0, wrappedMatch.index) + wrappedMatch[1];
            setResultDisplay(updated);
            return updated;
          }
          const numMatch = prev.match(/([0-9.]+)$/);
          if (numMatch) {
            const startIdx = numMatch.index ?? 0;
            const prefix = prev.slice(0, startIdx);
            if (startIdx === 0) {
              const updated = `−${numMatch[1]}`;
              setResultDisplay(updated);
              return updated;
            }
            const updated = `${prefix}(−${numMatch[1]})`;
            setResultDisplay(updated);
            return updated;
          }
          return prev;
        });
        return;
      }

      const targetExpr = justEvaluated ? resultDisplay.replace(/,/g, '') : expression;
      if (!targetExpr) return;

      if (type === 'percent') {
        const next = `${targetExpr}%`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      if (type === 'factorial') {
        const next = `${targetExpr}!`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      if (type === 'square') {
        const next = justEvaluated ? `(${targetExpr})^2` : `${targetExpr}^2`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      if (type === 'reciprocal') {
        const next = `1÷(${targetExpr})`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
        return;
      }

      if (type === 'power10') {
        const next = `10^(${targetExpr})`;
        setExpression(next);
        setResultDisplay(next);
        setJustEvaluated(false);
      }
    },
    [expression, justEvaluated, resultDisplay]
  );

  const handleBackspace = useCallback(() => {
    setErrorMessage(null);
    if (justEvaluated) {
      setExpression('');
      setResultDisplay('0');
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      if (!prev) return '';
      // Remove function tokens cleanly if at the end (e.g. "sin(" -> "")
      const fnMatch = prev.match(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|√\()$/);
      const next = fnMatch ? prev.slice(0, -fnMatch[1].length) : prev.slice(0, -1);
      setResultDisplay(next || '0');
      return next;
    });
  }, [justEvaluated]);

  const handleClearAll = useCallback(() => {
    setExpression('');
    setResultDisplay('0');
    setErrorMessage(null);
    setJustEvaluated(false);
  }, []);

  const handleClearEntry = useCallback(() => {
    setErrorMessage(null);
    if (justEvaluated) {
      setExpression('');
      setResultDisplay('0');
      setJustEvaluated(false);
      return;
    }
    setExpression((prev) => {
      if (!prev) return '';
      // Remove the last operand or operator block
      const trimmed = prev.replace(/([0-9.]+|[a-zA-Z]+\(|√\(|[+\-−×÷^()])$/, '');
      setResultDisplay(trimmed || '0');
      return trimmed;
    });
  }, [justEvaluated]);

  const handleEquals = useCallback(() => {
    if (!expression.trim()) {
      setResultDisplay('0');
      return;
    }

    const balanced = autoBalanceParens(expression);
    const outcome = evaluateExpression(balanced, angleUnit);

    if (!outcome.ok) {
      setErrorMessage(outcome.message);
      return;
    }

    setErrorMessage(null);
    setExpression(balanced);
    setResultDisplay(outcome.formatted);
    setJustEvaluated(true);

    setTape((prev) => {
      const entry: TapeEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: balanced,
        result: outcome.formatted,
        angleUnit,
      };
      return [entry, ...prev].slice(0, 60);
    });
  }, [expression, angleUnit]);

  const handleMemory = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
      if (action === 'MC') {
        setMemoryValue(null);
        return;
      }

      if (action === 'MR') {
        if (memoryValue === null) return;
        const formattedMem = String(memoryValue);
        setErrorMessage(null);
        if (justEvaluated || !expression) {
          setExpression(formattedMem);
          setResultDisplay(formatCalculatorNumber(memoryValue));
          setJustEvaluated(false);
        } else {
          const next = expression + formattedMem;
          setExpression(next);
          setResultDisplay(next);
        }
        return;
      }

      // Resolve current numeric value for MS, M+, M-
      let currentNum: number | null = null;
      if (justEvaluated) {
        const parsed = Number(resultDisplay.replace(/,/g, ''));
        if (Number.isFinite(parsed)) currentNum = parsed;
      } else if (expression) {
        const outcome = evaluateExpression(autoBalanceParens(expression), angleUnit);
        if (outcome.ok) currentNum = outcome.value;
      } else {
        currentNum = 0;
      }

      if (currentNum === null) return;

      if (action === 'MS') {
        setMemoryValue(Number(currentNum.toPrecision(12)));
      } else if (action === 'M+') {
        setMemoryValue((prev) => Number(((prev ?? 0) + currentNum).toPrecision(12)));
      } else if (action === 'M-') {
        setMemoryValue((prev) => Number(((prev ?? 0) - currentNum).toPrecision(12)));
      }
    },
    [memoryValue, justEvaluated, resultDisplay, expression, angleUnit]
  );

  // Keyboard bindings with visual key feedback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        flashKey(key);
        handleDigit(key);
      } else if (key === '.') {
        e.preventDefault();
        flashKey('decimal');
        handleDecimal();
      } else if (key === '+') {
        e.preventDefault();
        flashKey('add');
        handleOperator('+');
      } else if (key === '-') {
        e.preventDefault();
        flashKey('subtract');
        handleOperator('−');
      } else if (key === '*') {
        e.preventDefault();
        flashKey('multiply');
        handleOperator('×');
      } else if (key === '/') {
        e.preventDefault();
        flashKey('divide');
        handleOperator('÷');
      } else if (key === '^') {
        e.preventDefault();
        flashKey('power');
        handleOperator('^');
      } else if (key === '%') {
        e.preventDefault();
        flashKey('percent');
        handleUnary('percent');
      } else if (key === '(') {
        e.preventDefault();
        flashKey('lparen');
        handleParen('(');
      } else if (key === ')') {
        e.preventDefault();
        flashKey('rparen');
        handleParen(')');
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        flashKey('equals');
        handleEquals();
      } else if (key === 'Backspace') {
        e.preventDefault();
        flashKey('backspace');
        handleBackspace();
      } else if (key === 'Escape' || key === 'Delete') {
        e.preventDefault();
        flashKey('AC');
        handleClearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    flashKey,
    handleDigit,
    handleDecimal,
    handleOperator,
    handleUnary,
    handleParen,
    handleEquals,
    handleBackspace,
    handleClearAll,
  ]);

  const handleSelectResultFromTape = (res: string) => {
    const raw = res.replace(/,/g, '');
    setErrorMessage(null);
    if (justEvaluated || !expression) {
      setExpression(raw);
      setResultDisplay(res);
      setJustEvaluated(false);
    } else {
      const last = expression.slice(-1);
      const next = isOperatorChar(last) || last === '(' ? `${expression}${raw}` : `${expression}×${raw}`;
      setExpression(next);
      setResultDisplay(next);
    }
    setMobilePanel('calc');
  };

  const handleSelectExprFromTape = (expr: string) => {
    setErrorMessage(null);
    setExpression(expr);
    setResultDisplay(expr);
    setJustEvaluated(false);
    setMobilePanel('calc');
  };

  return (
    <div className="min-h-screen bg-[#09080A] text-[#FFF1F5] flex flex-col relative overflow-x-hidden">
      {/* Subtle deep crimson ambient gradient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(225,29,72,0.09),transparent_52%),radial-gradient(ellipse_at_bottom_right,rgba(244,63,123,0.07),transparent_50%)]"
      />

      {/* Minimal Top Bar: 3 clean zones */}
      <header className="relative z-10 border-b border-[#22191F] bg-[#09080A]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line brand mark */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded-md bg-gradient-to-br from-[#FB719A] to-[#E11D48] flex items-center justify-center text-[#09080A] font-mono text-xs font-bold"
            >
              ±
            </span>
            <span className="text-base font-bold tracking-tight text-[#FFF1F5]">NoirCalc</span>
          </div>

          {/* Mobile view switch (< lg) */}
          <div className="flex lg:hidden items-center gap-1 p-1 rounded-lg bg-[#141015] border border-[#281E24]">
            <button
              type="button"
              onClick={() => setMobilePanel('calc')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mobilePanel === 'calc'
                  ? 'bg-[#E11D48] text-[#FFF1F5]'
                  : 'text-[#B38E9C] hover:text-[#FFF1F5]'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Calculator</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePanel('tape')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mobilePanel === 'tape'
                  ? 'bg-[#E11D48] text-[#FFF1F5]'
                  : 'text-[#B38E9C] hover:text-[#FFF1F5]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">Tape ({tape.length})</span>
            </button>
          </div>

          {/* Desktop subtle mode/precision cue */}
          <div className="hidden lg:flex items-center gap-3 text-xs text-[#9E7E8B] whitespace-nowrap shrink-0">
            <span>Precision Arithmetic</span>
            <span aria-hidden="true" className="text-[#45333C]">
              ·
            </span>
            <span className="font-mono text-[#FB719A]">{isScientific ? 'Scientific' : 'Standard'}</span>
          </div>
        </div>
      </header>

      {/* Main Responsive Instrument Workspace */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-start justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] gap-6 items-stretch">
          {/* Left Column: Calculator Hardware Chassis */}
          <section
            aria-label="Calculator"
            className={`${
              mobilePanel === 'calc' ? 'block' : 'hidden'
            } lg:block rounded-2xl bg-[#131015] border border-[#2A2026] p-4 sm:p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]`}
          >
            {/* Workspace Toolbar: Mode Segmented Control + Angle Unit */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <div
                role="tablist"
                aria-label="Calculator mode"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A080B] border border-[#261C22]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isScientific}
                  onClick={() => setIsScientific(false)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] ${
                    !isScientific
                      ? 'bg-[#2C1420] text-[#FF8CB3] border border-[#5B233C]'
                      : 'text-[#9E7E8B] hover:text-[#FFF1F5] border border-transparent'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isScientific}
                  onClick={() => setIsScientific(true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] ${
                    isScientific
                      ? 'bg-[#2C1420] text-[#FF8CB3] border border-[#5B233C]'
                      : 'text-[#9E7E8B] hover:text-[#FFF1F5] border border-transparent'
                  }`}
                >
                  Scientific
                </button>
              </div>

              {isScientific && (
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A080B] border border-[#261C22]">
                  {(['DEG', 'RAD'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setAngleUnit(unit)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] ${
                        angleUnit === unit
                          ? 'bg-[#E11D48] text-[#FFF1F5]'
                          : 'text-[#9E7E8B] hover:text-[#FFF1F5]'
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <CalculatorDisplay
                expression={expression}
                resultDisplay={resultDisplay}
                livePreview={livePreview}
                errorMessage={errorMessage}
                justEvaluated={justEvaluated}
                isScientific={isScientific}
                angleUnit={angleUnit}
                memoryValue={memoryValue}
                onToggleAngleUnit={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
              />

              <CalculatorKeypad
                isScientific={isScientific}
                activeKeyId={activeKeyId}
                memoryHasValue={memoryValue !== null}
                isSecondFn={isSecondFn}
                onToggleSecondFn={() => setIsSecondFn((s) => !s)}
                onDigit={handleDigit}
                onDecimal={handleDecimal}
                onOperator={handleOperator}
                onFunction={handleFunction}
                onConstant={handleConstant}
                onUnary={handleUnary}
                onParen={handleParen}
                onBackspace={handleBackspace}
                onClearAll={handleClearAll}
                onClearEntry={handleClearEntry}
                onEquals={handleEquals}
                onMemory={handleMemory}
              />
            </div>
          </section>

          {/* Right Column: Persistent Calculation Tape */}
          <div className={`${mobilePanel === 'tape' ? 'block' : 'hidden'} lg:block h-full`}>
            <CalculationTape
              entries={tape}
              onSelectResult={handleSelectResultFromTape}
              onSelectExpression={handleSelectExprFromTape}
              onClearTape={() => setTape([])}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
