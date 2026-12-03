import React from 'react';
import { Delete } from 'lucide-react';

export type KeyVariant = 'digit' | 'operator' | 'function' | 'clear' | 'equals';

export interface CalcKeyConfig {
  id: string;
  label: React.ReactNode;
  ariaLabel: string;
  variant: KeyVariant;
  action: () => void;
  colSpan?: number;
  active?: boolean;
}

interface CalculatorKeypadProps {
  isScientific: boolean;
  activeKeyId: string | null;
  memoryHasValue: boolean;
  isSecondFn: boolean;
  onToggleSecondFn: () => void;
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onOperator: (op: string) => void;
  onFunction: (fn: string) => void;
  onConstant: (constant: string) => void;
  onUnary: (type: 'negate' | 'percent' | 'square' | 'reciprocal' | 'factorial' | 'power10') => void;
  onParen: (paren: '(' | ')') => void;
  onBackspace: () => void;
  onClearAll: () => void;
  onClearEntry: () => void;
  onEquals: () => void;
  onMemory: (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => void;
}

const VARIANT_CLASSES: Record<KeyVariant, string> = {
  digit:
    'bg-[#1B161C] hover:bg-[#251E27] active:bg-[#2D232E] text-[#FFF1F5] border-[#2E242B] shadow-[inset_0_1px_0_rgba(255,241,245,0.05),0_2px_0_#070507]',
  operator:
    'bg-[#331321] hover:bg-[#47182D] active:bg-[#571D37] text-[#FF7AA8] border-[#66223F] shadow-[inset_0_1px_0_rgba(255,122,168,0.12),0_2px_0_#070507]',
  function:
    'bg-[#120F14] hover:bg-[#1C161E] active:bg-[#231B26] text-[#DF9FB4] border-[#271E24] shadow-[inset_0_1px_0_rgba(255,241,245,0.03),0_2px_0_#070507]',
  clear:
    'bg-[#361018] hover:bg-[#4B1520] active:bg-[#5E1928] text-[#FF5C77] border-[#691D2C] shadow-[inset_0_1px_0_rgba(255,92,119,0.12),0_2px_0_#070507]',
  equals:
    'bg-[#E11D48] hover:bg-[#F42654] active:bg-[#BE123C] text-[#FFF1F5] border-[#FB7185]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_0_#4C0519]',
};

export const CalculatorKeypad: React.FC<CalculatorKeypadProps> = ({
  isScientific,
  activeKeyId,
  memoryHasValue,
  isSecondFn,
  onToggleSecondFn,
  onDigit,
  onDecimal,
  onOperator,
  onFunction,
  onConstant,
  onUnary,
  onParen,
  onBackspace,
  onClearAll,
  onClearEntry,
  onEquals,
  onMemory,
}) => {
  const memoryKeys: Array<{ id: 'MC' | 'MR' | 'M+' | 'M-' | 'MS'; disabled?: boolean }> = [
    { id: 'MC', disabled: !memoryHasValue },
    { id: 'MR', disabled: !memoryHasValue },
    { id: 'M+' },
    { id: 'M-' },
    { id: 'MS' },
  ];

  const scientificKeys: CalcKeyConfig[] = [
    {
      id: '2nd',
      label: '2nd',
      ariaLabel: 'Second functions',
      variant: 'function',
      active: isSecondFn,
      action: onToggleSecondFn,
    },
    {
      id: 'sin',
      label: isSecondFn ? 'sin⁻¹' : 'sin',
      ariaLabel: isSecondFn ? 'Inverse sine' : 'Sine',
      variant: 'function',
      action: () => onFunction(isSecondFn ? 'asin' : 'sin'),
    },
    {
      id: 'cos',
      label: isSecondFn ? 'cos⁻¹' : 'cos',
      ariaLabel: isSecondFn ? 'Inverse cosine' : 'Cosine',
      variant: 'function',
      action: () => onFunction(isSecondFn ? 'acos' : 'cos'),
    },
    {
      id: 'tan',
      label: isSecondFn ? 'tan⁻¹' : 'tan',
      ariaLabel: isSecondFn ? 'Inverse tangent' : 'Tangent',
      variant: 'function',
      action: () => onFunction(isSecondFn ? 'atan' : 'tan'),
    },
    {
      id: 'pi',
      label: 'π',
      ariaLabel: 'Pi',
      variant: 'function',
      action: () => onConstant('π'),
    },
    {
      id: 'square',
      label: 'x²',
      ariaLabel: 'Square',
      variant: 'function',
      action: () => onUnary('square'),
    },
    {
      id: 'sqrt',
      label: '√x',
      ariaLabel: 'Square root',
      variant: 'function',
      action: () => onFunction('sqrt'),
    },
    {
      id: 'power',
      label: 'xʸ',
      ariaLabel: 'Power',
      variant: 'function',
      action: () => onOperator('^'),
    },
    {
      id: 'log',
      label: isSecondFn ? '10ˣ' : 'log',
      ariaLabel: isSecondFn ? '10 to the power of x' : 'Base-10 logarithm',
      variant: 'function',
      action: () => (isSecondFn ? onUnary('power10') : onFunction('log')),
    },
    {
      id: 'ln',
      label: 'ln',
      ariaLabel: 'Natural logarithm',
      variant: 'function',
      action: () => onFunction('ln'),
    },
    {
      id: 'lparen',
      label: '(',
      ariaLabel: 'Left parenthesis',
      variant: 'function',
      action: () => onParen('('),
    },
    {
      id: 'rparen',
      label: ')',
      ariaLabel: 'Right parenthesis',
      variant: 'function',
      action: () => onParen(')'),
    },
    {
      id: 'reciprocal',
      label: '1/x',
      ariaLabel: 'Reciprocal',
      variant: 'function',
      action: () => onUnary('reciprocal'),
    },
    {
      id: 'factorial',
      label: 'n!',
      ariaLabel: 'Factorial',
      variant: 'function',
      action: () => onUnary('factorial'),
    },
    {
      id: 'e',
      label: 'e',
      ariaLabel: "Euler's number",
      variant: 'function',
      action: () => onConstant('e'),
    },
  ];

  const standardKeys: CalcKeyConfig[] = [
    {
      id: 'AC',
      label: 'AC',
      ariaLabel: 'All Clear',
      variant: 'clear',
      action: onClearAll,
    },
    {
      id: 'CE',
      label: 'C',
      ariaLabel: 'Clear Entry',
      variant: 'clear',
      action: onClearEntry,
    },
    {
      id: 'percent',
      label: '%',
      ariaLabel: 'Percent',
      variant: 'function',
      action: () => onUnary('percent'),
    },
    {
      id: 'divide',
      label: '÷',
      ariaLabel: 'Divide',
      variant: 'operator',
      action: () => onOperator('÷'),
    },
    {
      id: '7',
      label: '7',
      ariaLabel: '7',
      variant: 'digit',
      action: () => onDigit('7'),
    },
    {
      id: '8',
      label: '8',
      ariaLabel: '8',
      variant: 'digit',
      action: () => onDigit('8'),
    },
    {
      id: '9',
      label: '9',
      ariaLabel: '9',
      variant: 'digit',
      action: () => onDigit('9'),
    },
    {
      id: 'multiply',
      label: '×',
      ariaLabel: 'Multiply',
      variant: 'operator',
      action: () => onOperator('×'),
    },
    {
      id: '4',
      label: '4',
      ariaLabel: '4',
      variant: 'digit',
      action: () => onDigit('4'),
    },
    {
      id: '5',
      label: '5',
      ariaLabel: '5',
      variant: 'digit',
      action: () => onDigit('5'),
    },
    {
      id: '6',
      label: '6',
      ariaLabel: '6',
      variant: 'digit',
      action: () => onDigit('6'),
    },
    {
      id: 'subtract',
      label: '−',
      ariaLabel: 'Subtract',
      variant: 'operator',
      action: () => onOperator('−'),
    },
    {
      id: '1',
      label: '1',
      ariaLabel: '1',
      variant: 'digit',
      action: () => onDigit('1'),
    },
    {
      id: '2',
      label: '2',
      ariaLabel: '2',
      variant: 'digit',
      action: () => onDigit('2'),
    },
    {
      id: '3',
      label: '3',
      ariaLabel: '3',
      variant: 'digit',
      action: () => onDigit('3'),
    },
    {
      id: 'add',
      label: '+',
      ariaLabel: 'Add',
      variant: 'operator',
      action: () => onOperator('+'),
    },
    {
      id: 'negate',
      label: '±',
      ariaLabel: 'Toggle sign',
      variant: 'digit',
      action: () => onUnary('negate'),
    },
    {
      id: '0',
      label: '0',
      ariaLabel: '0',
      variant: 'digit',
      action: () => onDigit('0'),
    },
    {
      id: 'decimal',
      label: '.',
      ariaLabel: 'Decimal point',
      variant: 'digit',
      action: onDecimal,
    },
    {
      id: 'backspace',
      label: <Delete className="w-5 h-5" />,
      ariaLabel: 'Backspace',
      variant: 'function',
      action: onBackspace,
    },
  ];

  const renderKey = (k: CalcKeyConfig, compact = false) => {
    const isPressed = activeKeyId === k.id;
    const isActiveToggle = Boolean(k.active);

    return (
      <button
        key={k.id}
        type="button"
        aria-label={k.ariaLabel}
        onClick={k.action}
        className={`relative select-none rounded-xl border font-medium transition-all duration-100 ease-out flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B] ${
          compact ? 'min-h-[44px] h-11 text-sm font-mono' : 'min-h-[52px] h-14 text-lg'
        } ${
          isActiveToggle
            ? 'bg-[#F43F7B] text-[#09080A] border-[#FB719A] font-semibold'
            : VARIANT_CLASSES[k.variant]
        } ${isPressed ? 'scale-[0.95] brightness-125' : 'active:scale-[0.97]'}`}
      >
        {k.label}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Memory register strip */}
      <div className="grid grid-cols-5 gap-2">
        {memoryKeys.map((mem) => (
          <button
            key={mem.id}
            type="button"
            disabled={mem.disabled}
            onClick={() => onMemory(mem.id)}
            className="min-h-[40px] h-10 rounded-lg border border-[#251C22] bg-[#100D11] hover:bg-[#1B151D] hover:text-[#FB719A] disabled:opacity-35 disabled:pointer-events-none text-xs font-mono font-medium text-[#B38E9C] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F7B]"
          >
            {mem.id}
          </button>
        ))}
      </div>

      {/* Scientific keypad matrix */}
      {isScientific && (
        <div className="grid grid-cols-5 gap-2 pt-0.5">
          {scientificKeys.map((k) => renderKey(k, true))}
        </div>
      )}

      {/* Standard 4x5 core keypad + full-width crimson equals row */}
      <div className="grid grid-cols-4 gap-2.5">
        {standardKeys.map((k) => renderKey(k, false))}
      </div>

      {/* Full-width tactile crimson equals bar */}
      <button
        type="button"
        aria-label="Equals"
        onClick={onEquals}
        className={`w-full min-h-[54px] h-14 rounded-xl border text-2xl font-mono font-semibold transition-all duration-100 ease-out flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF1F5] ${
          VARIANT_CLASSES.equals
        } ${activeKeyId === 'equals' ? 'scale-[0.98] brightness-110' : 'active:scale-[0.98]'}`}
      >
        =
      </button>
    </div>
  );
};
