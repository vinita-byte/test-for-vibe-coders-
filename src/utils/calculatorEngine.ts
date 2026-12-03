export type AngleUnit = 'DEG' | 'RAD';

export interface EvaluationResult {
  ok: true;
  value: number;
  formatted: string;
}

export interface EvaluationError {
  ok: false;
  message: string;
}

export type EvalOutcome = EvaluationResult | EvaluationError;

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: '!' | '%' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  'π': Math.PI,
  e: Math.E,
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'ln',
  'log',
  'sqrt',
  'abs',
]);

/**
 * Normalizes display symbols (×, ÷, −, √, π) into parser-friendly tokens
 * and tokenizes an arithmetic/scientific expression safely without eval().
 */
function tokenize(raw: string): Token[] {
  const normalized = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, '')
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number literal (including decimals and scientific notation like 1e-5)
    if (/[0-9.]/.test(ch)) {
      let start = i;
      let hasDot = ch === '.';
      i++;
      while (i < normalized.length) {
        const c = normalized[i];
        if (/[0-9]/.test(c)) {
          i++;
        } else if (c === '.' && !hasDot) {
          hasDot = true;
          i++;
        } else if ((c === 'e' || c === 'E') && i + 1 < normalized.length) {
          const next = normalized[i + 1];
          if (/[0-9]/.test(next)) {
            i += 2;
          } else if ((next === '+' || next === '-') && i + 2 < normalized.length && /[0-9]/.test(normalized[i + 2])) {
            i += 3;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      const numStr = normalized.slice(start, i);
      if (numStr === '.') {
        throw new Error('Invalid decimal');
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) {
        throw new Error('Number out of range');
      }
      tokens.push({ type: 'number', value: num });
      continue;
    }

    // Identifiers (functions or constants like pi, π, e)
    if (/[a-zA-Zπ]/.test(ch)) {
      let start = i;
      i++;
      while (i < normalized.length && /[a-zA-Z0-9π]/.test(normalized[i])) {
        i++;
      }
      const ident = normalized.slice(start, i).toLowerCase();
      tokens.push({ type: 'ident', value: ident });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === '!' || ch === '%') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected symbol "${ch}"`);
  }

  // Insert implicit multiplication where appropriate:
  // e.g. 2π -> 2 * π, 2(3) -> 2 * (3), (2)(3) -> (2) * (3), 2sin(30) -> 2 * sin(30), 5!2 -> 5! * 2
  const withImplicit: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    if (withImplicit.length > 0) {
      const prev = withImplicit[withImplicit.length - 1];
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix' ||
        (prev.type === 'ident' && prev.value in CONSTANTS);

      const currStartsValue =
        curr.type === 'number' ||
        curr.type === 'lparen' ||
        curr.type === 'ident';

      if (prevEndsValue && currStartsValue) {
        withImplicit.push({ type: 'op', value: '*' });
      }
    }
    withImplicit.push(curr);
  }

  return withImplicit;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new Error('Overflow');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

export function evaluateExpression(expression: string, angleUnit: AngleUnit = 'DEG'): EvalOutcome {
  if (!expression.trim()) {
    return { ok: true, value: 0, formatted: '0' };
  }

  try {
    const tokens = tokenize(expression);
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }

    let pos = 0;

    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const toRadians = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
    const fromRadians = (v: number) => (angleUnit === 'DEG' ? (v * 180) / Math.PI : v);

    function parseExpression(): number {
      let left = parseTerm();
      while (true) {
        const t = peek();
        if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
          consume();
          const right = parseTerm();
          left = t.value === '+' ? left + right : left - right;
        } else {
          break;
        }
      }
      return left;
    }

    function parseTerm(): number {
      let left = parseUnary();
      while (true) {
        const t = peek();
        if (t && t.type === 'op' && (t.value === '*' || t.value === '/')) {
          consume();
          const right = parseUnary();
          if (t.value === '/') {
            if (right === 0) {
              throw new Error('Cannot divide by zero');
            }
            left = left / right;
          } else {
            left = left * right;
          }
        } else {
          break;
        }
      }
      return left;
    }

    function parseUnary(): number {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const val = parseUnary();
        return t.value === '-' ? -val : val;
      }
      return parsePower();
    }

    function parsePower(): number {
      const base = parsePostfix();
      const t = peek();
      if (t && t.type === 'op' && t.value === '^') {
        consume();
        // Right-associative exponentiation, allowing unary minus in exponent (e.g. 2^-2)
        const exp = parseUnary();
        const result = Math.pow(base, exp);
        if (!Number.isFinite(result)) {
          throw new Error('Math error');
        }
        return result;
      }
      return base;
    }

    function parsePostfix(): number {
      let val = parsePrimary();
      while (true) {
        const t = peek();
        if (t && t.type === 'postfix') {
          consume();
          if (t.value === '!') {
            val = factorial(val);
          } else if (t.value === '%') {
            val = val / 100;
          }
        } else {
          break;
        }
      }
      return val;
    }

    function parsePrimary(): number {
      const t = peek();
      if (!t) {
        throw new Error('Incomplete expression');
      }

      if (t.type === 'number') {
        consume();
        return t.value;
      }

      if (t.type === 'ident') {
        consume();
        if (t.value in CONSTANTS) {
          return CONSTANTS[t.value];
        }
        if (FUNCTIONS.has(t.value)) {
          const next = peek();
          let arg: number;
          if (next && next.type === 'lparen') {
            consume();
            arg = parseExpression();
            const close = peek();
            if (!close || close.type !== 'rparen') {
              throw new Error('Missing closing parenthesis');
            }
            consume();
          } else {
            // Allow shorthand like √9 -> sqrt 9
            arg = parseUnary();
          }

          switch (t.value) {
            case 'sin': {
              const rad = toRadians(arg);
              const res = Math.sin(rad);
              return Math.abs(res) < 1e-14 ? 0 : res;
            }
            case 'cos': {
              const rad = toRadians(arg);
              const res = Math.cos(rad);
              return Math.abs(res) < 1e-14 ? 0 : res;
            }
            case 'tan': {
              const rad = toRadians(arg);
              if (Math.abs(Math.cos(rad)) < 1e-12) {
                throw new Error('Undefined tangent');
              }
              const res = Math.tan(rad);
              return Math.abs(res) < 1e-14 ? 0 : res;
            }
            case 'asin': {
              if (arg < -1 || arg > 1) throw new Error('Domain error');
              return fromRadians(Math.asin(arg));
            }
            case 'acos': {
              if (arg < -1 || arg > 1) throw new Error('Domain error');
              return fromRadians(Math.acos(arg));
            }
            case 'atan': {
              return fromRadians(Math.atan(arg));
            }
            case 'ln': {
              if (arg <= 0) throw new Error('Domain error');
              return Math.log(arg);
            }
            case 'log': {
              if (arg <= 0) throw new Error('Domain error');
              return Math.log10(arg);
            }
            case 'sqrt': {
              if (arg < 0) throw new Error('Imaginary root');
              return Math.sqrt(arg);
            }
            case 'abs': {
              return Math.abs(arg);
            }
          }
        }
        throw new Error(`Unknown function "${t.value}"`);
      }

      if (t.type === 'lparen') {
        consume();
        const val = parseExpression();
        const close = peek();
        if (!close || close.type !== 'rparen') {
          throw new Error('Missing closing parenthesis');
        }
        consume();
        return val;
      }

      throw new Error('Invalid syntax');
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing input');
    }
    if (!Number.isFinite(result)) {
      throw new Error('Overflow');
    }

    return {
      ok: true,
      value: result,
      formatted: formatCalculatorNumber(result),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}

/**
 * Cleans IEEE-754 floating point drift (like 0.1 + 0.2 = 0.30000000000000004)
 * and formats numbers with readable grouping or scientific notation when extreme.
 */
export function formatCalculatorNumber(value: number): string {
  if (Object.is(value, -0) || value === 0) return '0';
  if (!Number.isFinite(value)) return 'Error';

  // Clean precision artifacts up to 12 significant digits
  const rounded = Number(value.toPrecision(12));
  const abs = Math.abs(rounded);

  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return rounded.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const str = String(rounded);
  const [intPart, decPart] = str.split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function autoBalanceParens(expr: string): string {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open++;
    else if (ch === ')') open = Math.max(0, open - 1);
  }
  return open > 0 ? expr + ')'.repeat(open) : expr;
}
