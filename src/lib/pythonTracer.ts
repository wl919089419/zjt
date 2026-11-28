// Pure TypeScript safe Python-3 subset step-by-step execution tracer
// Built specifically for Zhejiang High School IT Gaokao / Xuekao Python code visualization.
// Zero eval / Function usage; deterministic, step-bounded, and unit-tested.

import type { ExamModuleId, ExamQuestion } from './examLabEngine';
import { parseQuestionInputSpec } from './examLabEngine';
import type {
  ExplanationVisualSequence,
  ExplanationVisualStep,
  VisualTone,
} from './explanationVisualizer';

export interface TracedVar {
  name: string;
  value: string;
  typeTag: string;
  changed?: boolean;
}

export interface TracedArrayPreview {
  name: string;
  items: {
    idx: number;
    val: string;
    state?: 'normal' | 'active' | 'changed' | 'pointer';
  }[];
  pointers?: { name: string; idx: number; tone: VisualTone }[];
}

export interface PythonExecStepSnapshot {
  lineIdx: number;
  actionTag: string;
  title: string;
  description: string;
  branchEval?: string;
  variables: TracedVar[];
  arrayPreview?: TracedArrayPreview;
  callStack: string[];
  stdout: string[];
}

export interface PythonTraceResult {
  codeLines: string[];
  filledLines: number[];
  steps: PythonExecStepSnapshot[];
  stdout: string[];
  completed: boolean;
  error?: string;
}

// ============================================================================
// 1. Safe Runtime Value Representation
// ============================================================================

type PyValue =
  | number
  | string
  | boolean
  | null
  | PyValue[]
  | { __pyDict: true; entries: Map<string, PyValue> }
  | { __pyFn: true; name: string; params: string[]; body: Stmt[]; defLine: number };

function isPyDict(v: PyValue): v is { __pyDict: true; entries: Map<string, PyValue> } {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && '__pyDict' in v;
}

function isPyFn(v: PyValue): v is { __pyFn: true; name: string; params: string[]; body: Stmt[]; defLine: number } {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && '__pyFn' in v;
}

function pyTypeTag(v: PyValue): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (Array.isArray(v)) return 'list';
  if (isPyDict(v)) return 'dict';
  if (isPyFn(v)) return 'func';
  return 'obj';
}

function pyRepr(v: PyValue, depth = 0): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toFixed(4)));
  }
  if (typeof v === 'string') return `"${v}"`;
  if (Array.isArray(v)) {
    if (depth > 2) return '[...]';
    const shown = v.slice(0, 14).map((x) => pyRepr(x, depth + 1));
    if (v.length > 14) shown.push('...');
    return `[${shown.join(', ')}]`;
  }
  if (isPyDict(v)) {
    const parts: string[] = [];
    let count = 0;
    for (const [k, val] of v.entries.entries()) {
      if (count >= 6) {
        parts.push('...');
        break;
      }
      parts.push(`${k}: ${pyRepr(val, depth + 1)}`);
      count += 1;
    }
    return `{${parts.join(', ')}}`;
  }
  if (isPyFn(v)) return `<def ${v.name}>`;
  return String(v);
}

function pyStr(v: PyValue): string {
  if (typeof v === 'string') return v;
  return pyRepr(v);
}

function pyTruthy(v: PyValue): boolean {
  if (v === null || v === false) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (isPyDict(v)) return v.entries.size > 0;
  return true;
}

function pyEquals(a: PyValue, b: PyValue): boolean {
  if (a === b) return true;
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) === b;
  if (typeof a === 'number' && typeof b === 'boolean') return a === (b ? 1 : 0);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => pyEquals(item, b[i]));
  }
  return false;
}

function pyCompare(a: PyValue, b: PyValue): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) - b;
  if (typeof a === 'number' && typeof b === 'boolean') return a - (b ? 1 : 0);
  if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const c = pyCompare(a[i], b[i]);
      if (c !== 0) return c;
    }
    return a.length - b.length;
  }
  return pyStr(a) < pyStr(b) ? -1 : pyStr(a) > pyStr(b) ? 1 : 0;
}

// ============================================================================
// 2. Expression Tokenizer & Safe Recursive-Descent Evaluator
// ============================================================================

type TokKind = 'num' | 'str' | 'id' | 'op' | 'punc' | 'eof';
interface Tok {
  kind: TokKind;
  val: string;
}

const MULTI_OPS = new Set(['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/=', '%=', '//=']);
const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '<', '>', '=']);
const PUNCS = new Set(['(', ')', '[', ']', '{', '}', ',', ':', '.']);

function tokenizeExpr(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '#') break;
    // Strings (supports f"..." as plain string fallback)
    if ((ch === 'f' || ch === 'F') && (src[i + 1] === '"' || src[i + 1] === "'")) {
      i += 1;
      const quote = src[i++];
      let s = '';
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < src.length) {
          s += src[i + 1];
          i += 2;
        } else {
          s += src[i++];
        }
      }
      if (i < src.length) i += 1;
      toks.push({ kind: 'str', val: s });
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let s = '';
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < src.length) {
          const esc = src[i + 1];
          s += esc === 'n' ? '\n' : esc === 't' ? '\t' : esc;
          i += 2;
        } else {
          s += src[i++];
        }
      }
      if (i < src.length) i += 1;
      toks.push({ kind: 'str', val: s });
      continue;
    }
    // Numbers
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1] ?? ''))) {
      let start = i;
      while (i < src.length && /[\d.]/.test(src[i])) i += 1;
      toks.push({ kind: 'num', val: src.slice(start, i) });
      continue;
    }
    // Identifiers / keywords
    if (/[A-Za-z_\u4e00-\u9fff]/.test(ch)) {
      let start = i;
      while (i < src.length && /[A-Za-z0-9_\u4e00-\u9fff]/.test(src[i])) i += 1;
      toks.push({ kind: 'id', val: src.slice(start, i) });
      continue;
    }
    // Multi-char operators
    const two = src.slice(i, i + 2);
    if (MULTI_OPS.has(two)) {
      toks.push({ kind: 'op', val: two });
      i += 2;
      continue;
    }
    if (SINGLE_OPS.has(ch)) {
      toks.push({ kind: 'op', val: ch });
      i += 1;
      continue;
    }
    if (PUNCS.has(ch)) {
      toks.push({ kind: 'punc', val: ch });
      i += 1;
      continue;
    }
    i += 1;
  }
  toks.push({ kind: 'eof', val: '' });
  return toks;
}

interface EnvFrame {
  name: string;
  vars: Map<string, PyValue>;
  parent: EnvFrame | null;
}

interface ExecContext {
  globalFrame: EnvFrame;
  frame: EnvFrame;
  stdout: string[];
  mockInputs: string[];
  inputIdx: number;
  randState: number;
  callFn: (fn: { __pyFn: true; name: string; params: string[]; body: Stmt[]; defLine: number }, args: PyValue[], callLine: number) => PyValue;
  currentLine: number;
}

function envGet(frame: EnvFrame, name: string): PyValue | undefined {
  let cur: EnvFrame | null = frame;
  while (cur) {
    if (cur.vars.has(name)) return cur.vars.get(name);
    cur = cur.parent;
  }
  return undefined;
}

function pySliceSequence<T>(seq: T[], startVal: PyValue, stopVal: PyValue, stepVal: PyValue): T[] {
  const len = seq.length;
  const step = stepVal === null ? 1 : Number(stepVal);
  if (!Number.isFinite(step) || step === 0) throw new Error('slice step cannot be zero');

  let start: number;
  let stop: number;
  if (step > 0) {
    start = startVal === null ? 0 : Number(startVal);
    stop = stopVal === null ? len : Number(stopVal);
    if (start < 0) start = Math.max(0, len + start);
    if (stop < 0) stop = Math.max(0, len + stop);
    start = Math.min(len, start);
    stop = Math.min(len, stop);
    const out: T[] = [];
    for (let i = start; i < stop; i += step) out.push(seq[i]);
    return out;
  } else {
    start = startVal === null ? len - 1 : Number(startVal);
    stop = stopVal === null ? -len - 1 : Number(stopVal);
    if (start < 0) start = len + start;
    if (stop < 0 && stopVal !== null) stop = len + stop;
    start = Math.min(len - 1, start);
    const out: T[] = [];
    for (let i = start; i > stop && i >= 0; i += step) out.push(seq[i]);
    return out;
  }
}

class ExprParser {
  private pos = 0;
  constructor(private toks: Tok[], private ctx: ExecContext) {}

  private peek(offset = 0): Tok {
    return this.toks[Math.min(this.pos + offset, this.toks.length - 1)];
  }
  private consume(): Tok {
    return this.toks[this.pos++];
  }
  private match(kind: TokKind, val?: string): boolean {
    const t = this.peek();
    if (t.kind === kind && (val === undefined || t.val === val)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  parseExpr(): PyValue {
    const val = this.parseOr();
    // Conditional ternary: a if cond else b
    if (this.peek().kind === 'id' && this.peek().val === 'if') {
      this.consume();
      const cond = this.parseOr();
      if (this.match('id', 'else')) {
        const elseVal = this.parseExpr();
        return pyTruthy(cond) ? val : elseVal;
      }
    }
    return val;
  }

  private parseOr(): PyValue {
    let left = this.parseAnd();
    while (this.match('id', 'or')) {
      const right = this.parseAnd();
      left = pyTruthy(left) ? left : right;
    }
    return left;
  }

  private parseAnd(): PyValue {
    let left = this.parseNot();
    while (this.match('id', 'and')) {
      const right = this.parseNot();
      left = pyTruthy(left) ? right : left;
    }
    return left;
  }

  private parseNot(): PyValue {
    if (this.match('id', 'not')) {
      return !pyTruthy(this.parseNot());
    }
    return this.parseComparison();
  }

  private isCompOp(): string | null {
    const t = this.peek();
    if (t.kind === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(t.val)) return t.val;
    if (t.kind === 'id' && t.val === 'in') return 'in';
    if (t.kind === 'id' && t.val === 'not' && this.peek(1).kind === 'id' && this.peek(1).val === 'in') {
      return 'not in';
    }
    return null;
  }

  private parseComparison(): PyValue {
    let left = this.parseAddSub();
    let op = this.isCompOp();
    if (!op) return left;

    // Support Python chained comparisons like: 60 <= s < 80 or 'a' <= ch <= 'z'
    let result = true;
    while (op) {
      if (op === 'not in') {
        this.consume();
        this.consume();
      } else {
        this.consume();
      }
      const right = this.parseAddSub();
      if (result) {
        if (op === '==') result = pyEquals(left, right);
        else if (op === '!=') result = !pyEquals(left, right);
        else if (op === '<') result = pyCompare(left, right) < 0;
        else if (op === '<=') result = pyCompare(left, right) <= 0;
        else if (op === '>') result = pyCompare(left, right) > 0;
        else if (op === '>=') result = pyCompare(left, right) >= 0;
        else if (op === 'in' || op === 'not in') {
          let found = false;
          if (typeof right === 'string' && typeof left === 'string') {
            found = right.includes(left);
          } else if (Array.isArray(right)) {
            found = right.some((item) => pyEquals(item, left));
          } else if (isPyDict(right)) {
            found = right.entries.has(pyStr(left));
          }
          result = op === 'in' ? found : !found;
        }
      }
      left = right;
      op = this.isCompOp();
    }
    return result;
  }

  private parseAddSub(): PyValue {
    let left = this.parseMulDiv();
    while (this.peek().kind === 'op' && (this.peek().val === '+' || this.peek().val === '-')) {
      const op = this.consume().val;
      const right = this.parseMulDiv();
      if (op === '+') {
        if (typeof left === 'string' && typeof right === 'string') left = left + right;
        else if (Array.isArray(left) && Array.isArray(right)) left = [...left, ...right];
        else left = Number(left) + Number(right);
      } else {
        left = Number(left) - Number(right);
      }
    }
    return left;
  }

  private parseMulDiv(): PyValue {
    let left = this.parseUnary();
    while (this.peek().kind === 'op' && ['*', '/', '//', '%'].includes(this.peek().val)) {
      const op = this.consume().val;
      const right = this.parseUnary();
      if (op === '*') {
        if (typeof left === 'string' && typeof right === 'number') left = left.repeat(Math.max(0, Math.floor(right)));
        else if (typeof right === 'string' && typeof left === 'number') left = right.repeat(Math.max(0, Math.floor(left)));
        else if (Array.isArray(left) && typeof right === 'number') {
          const cnt = Math.max(0, Math.min(64, Math.floor(right)));
          const out: PyValue[] = [];
          for (let k = 0; k < cnt; k++) out.push(...left.map((x) => (Array.isArray(x) ? [...x] : x)));
          left = out;
        } else {
          left = Number(left) * Number(right);
        }
      } else if (op === '/') {
        left = Number(left) / Number(right);
      } else if (op === '//') {
        left = Math.floor(Number(left) / Number(right));
      } else {
        const a = Number(left);
        const b = Number(right);
        left = ((a % b) + b) % b;
      }
    }
    return left;
  }

  private parseUnary(): PyValue {
    if (this.match('op', '-')) return -Number(this.parseUnary());
    if (this.match('op', '+')) return +Number(this.parseUnary());
    return this.parsePower();
  }

  private parsePower(): PyValue {
    const base = this.parsePostfix();
    if (this.match('op', '**')) {
      const exp = this.parseUnary();
      return Math.pow(Number(base), Number(exp));
    }
    return base;
  }

  private parsePostfix(): PyValue {
    let obj = this.parsePrimary();
    while (true) {
      if (this.match('punc', '[')) {
        // Subscript or slice
        let startVal: PyValue = null;
        let isSlice = false;
        let stopVal: PyValue = null;
        let stepVal: PyValue = null;

        if (!this.match('punc', ':')) {
          startVal = this.parseExpr();
          if (this.match('punc', ':')) {
            isSlice = true;
          }
        } else {
          isSlice = true;
        }

        if (isSlice) {
          if (this.peek().kind !== 'punc' || (this.peek().val !== ':' && this.peek().val !== ']')) {
            stopVal = this.parseExpr();
          }
          if (this.match('punc', ':')) {
            if (this.peek().kind !== 'punc' || this.peek().val !== ']') {
              stepVal = this.parseExpr();
            }
          }
          this.match('punc', ']');
          if (typeof obj === 'string') {
            obj = pySliceSequence(Array.from(obj), startVal, stopVal, stepVal).join('');
          } else if (Array.isArray(obj)) {
            obj = pySliceSequence(obj, startVal, stopVal, stepVal);
          } else {
            throw new Error('Cannot slice non-sequence');
          }
        } else {
          this.match('punc', ']');
          if (typeof obj === 'string') {
            const idx = Number(startVal);
            const norm = idx < 0 ? obj.length + idx : idx;
            obj = obj[norm] ?? '';
          } else if (Array.isArray(obj)) {
            const idx = Number(startVal);
            const norm = idx < 0 ? obj.length + idx : idx;
            if (norm < 0 || norm >= obj.length) throw new Error(`IndexError: ${idx}`);
            obj = obj[norm];
          } else if (isPyDict(obj)) {
            const key = pyStr(startVal);
            if (!obj.entries.has(key)) throw new Error(`KeyError: ${key}`);
            obj = obj.entries.get(key)!;
          } else {
            throw new Error('Object is not subscriptable');
          }
        }
        continue;
      }

      if (this.match('punc', '.')) {
        const method = this.consume().val;
        if (this.match('punc', '(')) {
          const args = this.parseArgList();
          obj = this.evalMethod(obj, method, args);
        } else {
          obj = null;
        }
        continue;
      }

      if (this.match('punc', '(')) {
        const args = this.parseArgList();
        if (isPyFn(obj)) {
          obj = this.ctx.callFn(obj, args, this.ctx.currentLine);
        } else {
          throw new Error('Object is not callable');
        }
        continue;
      }
      break;
    }
    return obj;
  }

  private parseArgList(): PyValue[] {
    const args: PyValue[] = [];
    if (this.match('punc', ')')) return args;
    while (this.peek().kind !== 'eof') {
      // Skip simple keyword args like end=" "
      if (this.peek().kind === 'id' && this.peek(1).kind === 'op' && this.peek(1).val === '=') {
        this.consume();
        this.consume();
        this.parseExpr();
      } else {
        args.push(this.parseExpr());
      }
      if (!this.match('punc', ',')) break;
      if (this.peek().kind === 'punc' && this.peek().val === ')') break;
    }
    this.match('punc', ')');
    return args;
  }

  private evalMethod(obj: PyValue, method: string, args: PyValue[]): PyValue {
    if (Array.isArray(obj)) {
      if (method === 'append') {
        obj.push(args[0] ?? null);
        return null;
      }
      if (method === 'pop') {
        if (obj.length === 0) throw new Error('pop from empty list');
        if (args.length === 0) return obj.pop()!;
        const idx = Number(args[0]);
        const norm = idx < 0 ? obj.length + idx : idx;
        return obj.splice(norm, 1)[0] ?? null;
      }
      if (method === 'insert') {
        const idx = Number(args[0] ?? 0);
        obj.splice(idx, 0, args[1] ?? null);
        return null;
      }
      if (method === 'reverse') {
        obj.reverse();
        return null;
      }
      if (method === 'sort') {
        obj.sort((a, b) => pyCompare(a, b));
        return null;
      }
      if (method === 'count') {
        return obj.filter((x) => pyEquals(x, args[0] ?? null)).length;
      }
      if (method === 'index') {
        return obj.findIndex((x) => pyEquals(x, args[0] ?? null));
      }
      if (method === 'copy') {
        return [...obj];
      }
    }
    if (typeof obj === 'string') {
      if (method === 'split') {
        const sep = args[0] !== undefined ? pyStr(args[0]) : null;
        return sep === null ? obj.trim().split(/\s+/).filter(Boolean) : obj.split(sep);
      }
      if (method === 'strip') return obj.trim();
      if (method === 'upper') return obj.toUpperCase();
      if (method === 'lower') return obj.toLowerCase();
      if (method === 'isdigit') return /^\d+$/.test(obj);
      if (method === 'isalpha') return /^[A-Za-z]+$/.test(obj);
      if (method === 'find') return obj.indexOf(pyStr(args[0] ?? ''));
      if (method === 'count') {
        const sub = pyStr(args[0] ?? '');
        if (!sub) return obj.length + 1;
        return obj.split(sub).length - 1;
      }
      if (method === 'replace') {
        return obj.split(pyStr(args[0] ?? '')).join(pyStr(args[1] ?? ''));
      }
      if (method === 'join' && Array.isArray(args[0])) {
        return args[0].map(pyStr).join(obj);
      }
    }
    if (isPyDict(obj)) {
      if (method === 'get') {
        const k = pyStr(args[0] ?? '');
        return obj.entries.has(k) ? obj.entries.get(k)! : (args[1] ?? null);
      }
      if (method === 'keys') return Array.from(obj.entries.keys());
      if (method === 'values') return Array.from(obj.entries.values());
      if (method === 'items') return Array.from(obj.entries.entries()).map(([k, v]) => [k, v]);
    }
    if (obj === '__random_mod__') {
      if (method === 'randint') {
        const lo = Number(args[0] ?? 0);
        const hi = Number(args[1] ?? 10);
        this.ctx.randState = (this.ctx.randState * 1103515245 + 12345) & 0x7fffffff;
        return lo + (this.ctx.randState % Math.max(1, hi - lo + 1));
      }
    }
    throw new Error(`Unsupported method .${method}()`);
  }

  private parsePrimary(): PyValue {
    const t = this.peek();

    if (t.kind === 'num') {
      this.consume();
      return t.val.includes('.') ? parseFloat(t.val) : parseInt(t.val, 10);
    }
    if (t.kind === 'str') {
      this.consume();
      return t.val;
    }
    if (t.kind === 'id') {
      if (t.val === 'True') {
        this.consume();
        return true;
      }
      if (t.val === 'False') {
        this.consume();
        return false;
      }
      if (t.val === 'None') {
        this.consume();
        return null;
      }
      if (t.val === 'random') {
        this.consume();
        return '__random_mod__';
      }

      const name = this.consume().val;
      if (this.match('punc', '(')) {
        const args = this.parseArgList();
        return this.evalCallByName(name, args);
      }
      const val = envGet(this.ctx.frame, name);
      if (val !== undefined) return val;
      throw new Error(`NameError: ${name}`);
    }

    // Parenthesized expr or tuple
    if (this.match('punc', '(')) {
      if (this.match('punc', ')')) return [];
      const first = this.parseExpr();
      if (this.match('punc', ',')) {
        const items: PyValue[] = [first];
        while (this.peek().kind !== 'punc' || this.peek().val !== ')') {
          items.push(this.parseExpr());
          if (!this.match('punc', ',')) break;
        }
        this.match('punc', ')');
        return items;
      }
      this.match('punc', ')');
      return first;
    }

    // List literal or simple list comprehension
    if (this.match('punc', '[')) {
      if (this.match('punc', ']')) return [];
      // Detect simple comprehension: [expr for var in iterable]
      const savePos = this.pos;
      let depth = 0;
      let forOffset = -1;
      for (let k = this.pos; k < this.toks.length; k++) {
        const tk = this.toks[k];
        if (tk.kind === 'punc' && (tk.val === '[' || tk.val === '(')) depth += 1;
        else if (tk.kind === 'punc' && (tk.val === ']' || tk.val === ')')) {
          if (depth === 0) break;
          depth -= 1;
        } else if (depth === 0 && tk.kind === 'id' && tk.val === 'for') {
          forOffset = k;
          break;
        }
      }

      if (forOffset !== -1) {
        const exprToks = [...this.toks.slice(savePos, forOffset), { kind: 'eof' as const, val: '' }];
        this.pos = forOffset + 1;
        const loopVar = this.consume().val;
        this.match('id', 'in');
        const iterVal = this.parseOr();
        let condToks: Tok[] | null = null;
        if (this.match('id', 'if')) {
          const cStart = this.pos;
          let cDepth = 0;
          while (this.pos < this.toks.length) {
            const tk = this.peek();
            if (tk.kind === 'punc' && (tk.val === '[' || tk.val === '(')) cDepth += 1;
            else if (tk.kind === 'punc' && tk.val === ']' && cDepth === 0) break;
            else if (tk.kind === 'punc' && (tk.val === ']' || tk.val === ')')) cDepth -= 1;
            this.pos += 1;
          }
          condToks = [...this.toks.slice(cStart, this.pos), { kind: 'eof' as const, val: '' }];
        }
        this.match('punc', ']');
        const seq: PyValue[] = Array.isArray(iterVal)
          ? iterVal
          : typeof iterVal === 'string'
            ? Array.from(iterVal)
            : [];
        const out: PyValue[] = [];
        const prevHad = this.ctx.frame.vars.has(loopVar);
        const prevVal = this.ctx.frame.vars.get(loopVar);
        for (const el of seq.slice(0, 64)) {
          this.ctx.frame.vars.set(loopVar, el);
          if (condToks) {
            const ok = new ExprParser(condToks, this.ctx).parseExpr();
            if (!pyTruthy(ok)) continue;
          }
          out.push(new ExprParser(exprToks, this.ctx).parseExpr());
        }
        if (prevHad) this.ctx.frame.vars.set(loopVar, prevVal!);
        else this.ctx.frame.vars.delete(loopVar);
        return out;
      }

      const items: PyValue[] = [];
      while (this.peek().kind !== 'punc' || this.peek().val !== ']') {
        items.push(this.parseExpr());
        if (!this.match('punc', ',')) break;
        if (this.peek().kind === 'punc' && this.peek().val === ']') break;
      }
      this.match('punc', ']');
      return items;
    }

    // Dict literal
    if (this.match('punc', '{')) {
      const entries = new Map<string, PyValue>();
      while (this.peek().kind !== 'punc' || this.peek().val !== '}') {
        const k = pyStr(this.parseExpr());
        this.match('punc', ':');
        const v = this.parseExpr();
        entries.set(k, v);
        if (!this.match('punc', ',')) break;
      }
      this.match('punc', '}');
      return { __pyDict: true, entries };
    }

    throw new Error(`Unexpected token: ${t.val || t.kind}`);
  }

  private evalCallByName(name: string, args: PyValue[]): PyValue {
    const userFn = envGet(this.ctx.frame, name);
    if (userFn && isPyFn(userFn)) {
      return this.ctx.callFn(userFn, args, this.ctx.currentLine);
    }

    switch (name) {
      case 'len': {
        const x = args[0];
        if (typeof x === 'string' || Array.isArray(x)) return x.length;
        if (x && isPyDict(x)) return x.entries.size;
        return 0;
      }
      case 'int': {
        const x = args[0];
        if (typeof x === 'boolean') return x ? 1 : 0;
        if (typeof x === 'number') return Math.trunc(x);
        const base = args[1] !== undefined ? Number(args[1]) : 10;
        const n = parseInt(pyStr(x), base);
        return Number.isNaN(n) ? 0 : n;
      }
      case 'float':
        return parseFloat(pyStr(args[0])) || 0;
      case 'str':
        return pyStr(args[0] ?? '');
      case 'abs':
        return Math.abs(Number(args[0] ?? 0));
      case 'round': {
        const n = Number(args[0] ?? 0);
        const d = args[1] !== undefined ? Number(args[1]) : 0;
        const p = Math.pow(10, d);
        return Math.round(n * p) / p;
      }
      case 'min': {
        const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return arr.reduce((best, cur) => (pyCompare(cur, best) < 0 ? cur : best));
      }
      case 'max': {
        const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return arr.reduce((best, cur) => (pyCompare(cur, best) > 0 ? cur : best));
      }
      case 'sum': {
        const arr = Array.isArray(args[0]) ? args[0] : args;
        return arr.reduce<number>((acc, cur) => acc + Number(cur), 0);
      }
      case 'ord': {
        const s = pyStr(args[0] ?? '');
        return s.length > 0 ? s.charCodeAt(0) : 0;
      }
      case 'chr':
        return String.fromCharCode(Number(args[0] ?? 0));
      case 'list': {
        const x = args[0];
        if (Array.isArray(x)) return [...x];
        if (typeof x === 'string') return Array.from(x);
        return [];
      }
      case 'sorted': {
        const arr = Array.isArray(args[0]) ? [...args[0]] : [];
        return arr.sort((a, b) => pyCompare(a, b));
      }
      case 'range': {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) {
          stop = Number(args[0]);
        } else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else if (args.length >= 3) {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        }
        if (step === 0) throw new Error('range() step must not be 0');
        const out: number[] = [];
        for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
          out.push(k);
          if (out.length > 100) break;
        }
        return out;
      }
      case 'enumerate': {
        const arr = Array.isArray(args[0])
          ? args[0]
          : typeof args[0] === 'string'
            ? Array.from(args[0])
            : [];
        return arr.map((v, i) => [i, v]);
      }
      case 'input': {
        const val = this.ctx.mockInputs[this.ctx.inputIdx] ?? '5';
        this.ctx.inputIdx += 1;
        return val;
      }
      case 'map': {
        const fnName = args[0];
        const seq = Array.isArray(args[1]) ? args[1] : [];
        if (fnName === '__builtin_int__') return seq.map((x) => parseInt(pyStr(x), 10) || 0);
        if (fnName === '__builtin_float__') return seq.map((x) => parseFloat(pyStr(x)) || 0);
        return seq;
      }
      case 'print': {
        const line = args.map(pyStr).join(' ');
        this.ctx.stdout.push(line);
        return null;
      }
      default:
        throw new Error(`Unsupported function: ${name}`);
    }
  }
}

function evalExpr(src: string, ctx: ExecContext): PyValue {
  // Handle built-in type names passed as first arg to map(int, ...) / map(float, ...)
  const cleaned = src
    .replace(/\bmap\(\s*int\s*,/g, 'map("__builtin_int__",')
    .replace(/\bmap\(\s*float\s*,/g, 'map("__builtin_float__",');
  const toks = tokenizeExpr(cleaned);
  return new ExprParser(toks, ctx).parseExpr();
}

// ============================================================================
// 3. Indentation-Based Python Statement Parser
// ============================================================================

type Stmt =
  | { kind: 'simple'; text: string; lineIdx: number }
  | { kind: 'if'; branches: { cond: string | null; body: Stmt[]; lineIdx: number }[]; lineIdx: number }
  | { kind: 'while'; cond: string; body: Stmt[]; lineIdx: number }
  | { kind: 'for'; target: string; iterExpr: string; body: Stmt[]; lineIdx: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; lineIdx: number };

function stripInlineComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#') return line.slice(0, i).trimEnd();
    }
  }
  return line.trimEnd();
}

function splitTopLevel(src: string, sep: string): string[] {
  const parts: string[] = [];
  let quote: string | null = null;
  let depth = 0;
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if ('([{'.includes(ch)) depth += 1;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      else if (depth === 0 && ch === sep) {
        parts.push(src.slice(start, i).trim());
        start = i + 1;
      }
    }
  }
  const tail = src.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function findTopLevelColon(src: string): number {
  let quote: string | null = null;
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if ('([{'.includes(ch)) depth += 1;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      else if (depth === 0 && ch === ':') return i;
    }
  }
  return -1;
}

function parseStatements(codeLines: string[]): Stmt[] {
  interface RawLine {
    indent: number;
    text: string;
    lineIdx: number;
  }

  const lines: RawLine[] = [];
  let inTriple = false;
  for (let idx = 0; idx < codeLines.length; idx++) {
    const raw = codeLines[idx];
    const trimmed = raw.trim();
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const marker = trimmed.slice(0, 3);
      const rest = trimmed.slice(3);
      if (!rest.includes(marker)) inTriple = !inTriple;
      continue;
    }
    if (inTriple) continue;

    const clean = stripInlineComment(raw);
    if (!clean.trim()) continue;
    const indent = clean.replace(/\t/g, '    ').match(/^ */)?.[0].length ?? 0;
    lines.push({ indent, text: clean.trim(), lineIdx: idx });
  }

  let cursor = 0;

  function parseBlock(minIndent: number): Stmt[] {
    const stmts: Stmt[] = [];
    while (cursor < lines.length && lines[cursor].indent >= minIndent) {
      const cur = lines[cursor];
      if (cur.indent > minIndent && stmts.length > 0) break;

      // def name(params):
      const defM = cur.text.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:\s*(.*)$/);
      if (defM) {
        cursor += 1;
        const params = defM[2]
          .split(',')
          .map((p) => p.split('=')[0].trim())
          .filter(Boolean);
        const body = defM[3]
          ? splitTopLevel(defM[3], ';').map((s) => ({ kind: 'simple' as const, text: s, lineIdx: cur.lineIdx }))
          : cursor < lines.length && lines[cursor].indent > cur.indent
            ? parseBlock(lines[cursor].indent)
            : [];
        stmts.push({ kind: 'def', name: defM[1], params, body, lineIdx: cur.lineIdx });
        continue;
      }

      // while cond:
      if (/^while\s+/.test(cur.text)) {
        const colonIdx = findTopLevelColon(cur.text);
        if (colonIdx !== -1) {
          const cond = cur.text.slice(6, colonIdx).trim();
          const inlineBody = cur.text.slice(colonIdx + 1).trim();
          cursor += 1;
          const body = inlineBody
            ? splitTopLevel(inlineBody, ';').map((s) => ({ kind: 'simple' as const, text: s, lineIdx: cur.lineIdx }))
            : cursor < lines.length && lines[cursor].indent > cur.indent
              ? parseBlock(lines[cursor].indent)
              : [];
          stmts.push({ kind: 'while', cond, body, lineIdx: cur.lineIdx });
          continue;
        }
      }

      // for target in iter:
      const forM = cur.text.match(/^for\s+(.+?)\s+in\s+(.+)$/);
      if (forM) {
        const colonIdx = findTopLevelColon(cur.text);
        if (colonIdx !== -1) {
          const header = cur.text.slice(0, colonIdx);
          const hm = header.match(/^for\s+(.+?)\s+in\s+(.+)$/);
          const inlineBody = cur.text.slice(colonIdx + 1).trim();
          cursor += 1;
          const body = inlineBody
            ? splitTopLevel(inlineBody, ';').map((s) => ({ kind: 'simple' as const, text: s, lineIdx: cur.lineIdx }))
            : cursor < lines.length && lines[cursor].indent > cur.indent
              ? parseBlock(lines[cursor].indent)
              : [];
          if (hm) {
            stmts.push({
              kind: 'for',
              target: hm[1].trim(),
              iterExpr: hm[2].trim(),
              body,
              lineIdx: cur.lineIdx,
            });
            continue;
          }
        }
      }

      // if / elif / else
      if (/^if\s+/.test(cur.text)) {
        const branches: { cond: string | null; body: Stmt[]; lineIdx: number }[] = [];
        const baseIndent = cur.indent;

        const readBranch = (cond: string | null, line: RawLine, inlineTail: string) => {
          cursor += 1;
          const body = inlineTail
            ? splitTopLevel(inlineTail, ';').map((s) => ({ kind: 'simple' as const, text: s, lineIdx: line.lineIdx }))
            : cursor < lines.length && lines[cursor].indent > baseIndent
              ? parseBlock(lines[cursor].indent)
              : [];
          branches.push({ cond, body, lineIdx: line.lineIdx });
        };

        const c0 = findTopLevelColon(cur.text);
        if (c0 !== -1) {
          readBranch(cur.text.slice(3, c0).trim(), cur, cur.text.slice(c0 + 1).trim());
          while (cursor < lines.length && lines[cursor].indent === baseIndent) {
            const nxt = lines[cursor];
            if (/^elif\s+/.test(nxt.text)) {
              const ci = findTopLevelColon(nxt.text);
              if (ci === -1) break;
              readBranch(nxt.text.slice(5, ci).trim(), nxt, nxt.text.slice(ci + 1).trim());
            } else if (/^else\s*:/.test(nxt.text)) {
              const ci = findTopLevelColon(nxt.text);
              readBranch(null, nxt, ci !== -1 ? nxt.text.slice(ci + 1).trim() : '');
              break;
            } else {
              break;
            }
          }
          stmts.push({ kind: 'if', branches, lineIdx: cur.lineIdx });
          continue;
        }
      }

      // Simple statement(s) separated by ;
      cursor += 1;
      for (const part of splitTopLevel(cur.text, ';')) {
        if (part) stmts.push({ kind: 'simple', text: part, lineIdx: cur.lineIdx });
      }
    }
    return stmts;
  }

  return parseBlock(0);
}

// ============================================================================
// 4. Step-by-Step Execution Engine & Array Pointer Extractor
// ============================================================================

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  constructor(public value: PyValue) {}
}

function findTopLevelAssign(stmt: string): { lhs: string; op: string; rhs: string } | null {
  let quote: string | null = null;
  let depth = 0;
  for (let i = 0; i < stmt.length; i++) {
    const ch = stmt[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if ('([{'.includes(ch)) depth += 1;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const three = stmt.slice(i, i + 3);
        if (three === '//=') {
          return { lhs: stmt.slice(0, i).trim(), op: '//=', rhs: stmt.slice(i + 3).trim() };
        }
        const two = stmt.slice(i, i + 2);
        if (['+=', '-=', '*=', '/=', '%='].includes(two)) {
          return { lhs: stmt.slice(0, i).trim(), op: two, rhs: stmt.slice(i + 2).trim() };
        }
        if (
          ch === '=' &&
          stmt[i + 1] !== '=' &&
          !['!', '<', '>', '='].includes(stmt[i - 1] ?? '')
        ) {
          return { lhs: stmt.slice(0, i).trim(), op: '=', rhs: stmt.slice(i + 1).trim() };
        }
      }
    }
  }
  return null;
}

const POINTER_NAMES = new Set([
  'i', 'j', 'm', 'mid', 'p', 'q', 'k', 'l', 'r', 'left', 'right', 'low', 'high',
  'head', 'tail', 'top', 'idx', 'pos', 'cur', 'pre', 't', 'c', 'f', 'min_idx', 'kmin', 'imax',
]);
const POINTER_TONES: VisualTone[] = ['blue', 'amber', 'emerald', 'red'];

function captureVariablesAndArray(
  frame: EnvFrame,
  globalFrame: EnvFrame,
  changedNames: Set<string>,
  changedArrayIndices: Set<number>
): { variables: TracedVar[]; arrayPreview?: TracedArrayPreview } {
  const merged = new Map<string, PyValue>();
  for (const [k, v] of globalFrame.vars.entries()) {
    if (!isPyFn(v)) merged.set(k, v);
  }
  if (frame !== globalFrame) {
    for (const [k, v] of frame.vars.entries()) {
      if (!isPyFn(v)) merged.set(k, v);
    }
  }

  const variables: TracedVar[] = [];
  let primaryArrName: string | null = null;
  let primaryArr: PyValue[] | null = null;

  for (const [name, val] of merged.entries()) {
    variables.push({
      name,
      value: pyRepr(val),
      typeTag: pyTypeTag(val),
      changed: changedNames.has(name),
    });
    if (
      Array.isArray(val) &&
      val.length >= 2 &&
      val.length <= 16 &&
      (!primaryArr || (changedNames.has(name) && !changedNames.has(primaryArrName ?? '')))
    ) {
      primaryArrName = name;
      primaryArr = val;
    }
  }

  let arrayPreview: TracedArrayPreview | undefined;
  if (primaryArr && primaryArrName) {
    const pointers: { name: string; idx: number; tone: VisualTone }[] = [];
    let toneCursor = 0;
    for (const [name, val] of merged.entries()) {
      if (
        POINTER_NAMES.has(name) &&
        typeof val === 'number' &&
        Number.isInteger(val) &&
        val >= 0 &&
        val < primaryArr.length
      ) {
        pointers.push({
          name,
          idx: val,
          tone: POINTER_TONES[toneCursor % POINTER_TONES.length],
        });
        toneCursor += 1;
      }
    }

    const pointedSet = new Set(pointers.map((p) => p.idx));
    arrayPreview = {
      name: primaryArrName,
      items: primaryArr.map((el, idx) => ({
        idx,
        val: typeof el === 'string' ? el : pyRepr(el),
        state: changedArrayIndices.has(idx)
          ? 'changed'
          : pointedSet.has(idx)
            ? 'active'
            : 'normal',
      })),
      pointers,
    };
  }

  return { variables: variables.slice(0, 12), arrayPreview };
}

export function tracePythonExecution(
  code: string,
  mockInputs: string[] = [],
  filledLines: number[] = [],
  maxRawSteps = 160
): PythonTraceResult {
  const codeLines = code.replace(/\r\n/g, '\n').split('\n');
  const stmts = parseStatements(codeLines);
  const globalFrame: EnvFrame = { name: '<module>', vars: new Map(), parent: null };
  const callStackNames: string[] = ['<module>'];
  const steps: PythonExecStepSnapshot[] = [];

  const ctx: ExecContext = {
    globalFrame,
    frame: globalFrame,
    stdout: [],
    mockInputs,
    inputIdx: 0,
    randState: 1234567,
    currentLine: 0,
    callFn: (fn, args, callLine) => {
      if (callStackNames.length > 18) throw new Error('RecursionError: max depth reached');
      const label = `${fn.name}(${args.map((a) => pyRepr(a)).join(', ')})`;
      const localFrame: EnvFrame = { name: label, vars: new Map(), parent: globalFrame };
      fn.params.forEach((p, idx) => {
        localFrame.vars.set(p, args[idx] ?? null);
      });
      const prevFrame = ctx.frame;
      ctx.frame = localFrame;
      callStackNames.push(label);
      recordStep(
        fn.defLine,
        '函数调用',
        `调用函数 ${label}`,
        `进入函数 ${label}（来自第 ${callLine + 1} 行），创建独立栈帧并传入实参。`,
        new Set(fn.params)
      );

      let retVal: PyValue = null;
      try {
        execBlock(fn.body);
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          retVal = sig.value;
        } else {
          ctx.frame = prevFrame;
          callStackNames.pop();
          throw sig;
        }
      }
      recordStep(
        ctx.currentLine,
        '函数返回',
        `${label} 返回 ${pyRepr(retVal)}`,
        `函数 ${label} 执行完毕，向调用处返回结果 ${pyRepr(retVal)} 并弹出当前栈帧。`,
        new Set(),
        undefined,
        `return ${pyRepr(retVal)}`
      );
      ctx.frame = prevFrame;
      callStackNames.pop();
      return retVal;
    },
  };

  function recordStep(
    lineIdx: number,
    actionTag: string,
    title: string,
    description: string,
    changedVars: Set<string> = new Set(),
    changedArrayIndices: Set<number> = new Set(),
    branchEval?: string
  ) {
    if (steps.length >= maxRawSteps) return;
    const { variables, arrayPreview } = captureVariablesAndArray(
      ctx.frame,
      globalFrame,
      changedVars,
      changedArrayIndices
    );
    steps.push({
      lineIdx,
      actionTag,
      title,
      description,
      branchEval,
      variables,
      arrayPreview,
      callStack: [...callStackNames],
      stdout: [...ctx.stdout],
    });
  }

  function assignTarget(
    target: string,
    value: PyValue,
    changedVars: Set<string>,
    changedArrIdx: Set<number>
  ) {
    const trimmed = target.trim();
    // Subscript target: a[i] or a[i][j]
    const subM = trimmed.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
    if (subM) {
      const container = envGet(ctx.frame, subM[1]);
      // Support 2D a[i][j]
      const twoD = trimmed.match(/^([A-Za-z_]\w*)\[([^\]]+)\]\[([^\]]+)\]$/);
      if (twoD) {
        const outer = envGet(ctx.frame, twoD[1]);
        const i1 = Number(evalExpr(twoD[2], ctx));
        const i2 = Number(evalExpr(twoD[3], ctx));
        if (Array.isArray(outer)) {
          const row = outer[i1 < 0 ? outer.length + i1 : i1];
          if (Array.isArray(row)) {
            row[i2 < 0 ? row.length + i2 : i2] = value;
            changedVars.add(twoD[1]);
            changedArrIdx.add(i1 < 0 ? outer.length + i1 : i1);
            return;
          }
        }
      }
      const keyVal = evalExpr(subM[2], ctx);
      if (Array.isArray(container)) {
        const idx = Number(keyVal);
        const norm = idx < 0 ? container.length + idx : idx;
        container[norm] = value;
        changedVars.add(subM[1]);
        changedArrIdx.add(norm);
        return;
      }
      if (container && isPyDict(container)) {
        container.entries.set(pyStr(keyVal), value);
        changedVars.add(subM[1]);
        return;
      }
    }
    ctx.frame.vars.set(trimmed, value);
    changedVars.add(trimmed);
  }

  function execSimple(stmt: { kind: 'simple'; text: string; lineIdx: number }) {
    const text = stmt.text.trim();
    ctx.currentLine = stmt.lineIdx;
    if (!text || text === 'pass' || /^import\s+|^from\s+/.test(text)) return;

    if (text === 'break') {
      recordStep(stmt.lineIdx, '跳出循环 break', `执行 break 提前退出循环`, `触发 break 语句，立即终止当前所在循环。`);
      throw new BreakSignal();
    }
    if (text === 'continue') {
      recordStep(stmt.lineIdx, '跳过本轮 continue', `执行 continue 进入下一轮`, `触发 continue 语句，跳过本轮剩余语句并进入下一次循环判断。`);
      throw new ContinueSignal();
    }
    if (/^return(?:\s+|$)/.test(text)) {
      const expr = text.slice(6).trim();
      const val = expr ? evalExpr(expr, ctx) : null;
      throw new ReturnSignal(val);
    }

    const assign = findTopLevelAssign(text);
    if (assign) {
      const changedVars = new Set<string>();
      const changedArrIdx = new Set<number>();

      if (assign.op === '=') {
        // Check chained assignment like sent = last = -1
        const chainCheck = findTopLevelAssign(assign.rhs);
        if (chainCheck && chainCheck.op === '=') {
          const val = evalExpr(chainCheck.rhs, ctx);
          assignTarget(assign.lhs, val, changedVars, changedArrIdx);
          assignTarget(chainCheck.lhs, val, changedVars, changedArrIdx);
          recordStep(
            stmt.lineIdx,
            '链式赋值',
            `执行 ${text}`,
            `将 ${assign.lhs} 与 ${chainCheck.lhs} 同时赋值为 ${pyRepr(val)}。`,
            changedVars,
            changedArrIdx
          );
          return;
        }

        const targets = splitTopLevel(assign.lhs, ',');
        const rhsParts = splitTopLevel(assign.rhs, ',');

        if (targets.length > 1) {
          // Evaluate all RHS BEFORE assigning (handles Python swap a[i], a[j] = a[j], a[i]!)
          let values: PyValue[];
          if (rhsParts.length === targets.length) {
            values = rhsParts.map((r) => evalExpr(r, ctx));
          } else {
            const single = evalExpr(assign.rhs, ctx);
            values = Array.isArray(single) ? single : [single];
          }
          targets.forEach((t, idx) => {
            assignTarget(t, values[idx] ?? null, changedVars, changedArrIdx);
          });
          const isSwap =
            targets.length === 2 &&
            rhsParts.length === 2 &&
            targets[0] === rhsParts[1] &&
            targets[1] === rhsParts[0];
          recordStep(
            stmt.lineIdx,
            isSwap ? '元素交换' : '多元赋值',
            `执行 ${text}`,
            isSwap
              ? `交换 ${targets[0]} 与 ${targets[1]} 的值，交换后分别为 ${pyRepr(values[0])} 和 ${pyRepr(values[1])}。`
              : `同步更新 ${targets.map((t, idx) => `${t} = ${pyRepr(values[idx] ?? null)}`).join('，')}。`,
            changedVars,
            changedArrIdx
          );
          return;
        }

        const val = evalExpr(assign.rhs, ctx);
        assignTarget(assign.lhs, val, changedVars, changedArrIdx);
        recordStep(
          stmt.lineIdx,
          assign.lhs.includes('[') ? '列表/字典写入' : '变量赋值',
          `执行 ${text}`,
          `计算右侧表达式得到 ${pyRepr(val)}，并存入 ${assign.lhs}。`,
          changedVars,
          changedArrIdx
        );
        return;
      }

      // Augmented assignment: +=, -=, *=, /=, //=, %=
      const oldVal = evalExpr(assign.lhs, ctx);
      const delta = evalExpr(assign.rhs, ctx);
      let nextVal: PyValue;
      if (assign.op === '+=') {
        if (typeof oldVal === 'string') nextVal = oldVal + pyStr(delta);
        else if (Array.isArray(oldVal) && Array.isArray(delta)) nextVal = [...oldVal, ...delta];
        else nextVal = Number(oldVal) + Number(delta);
      } else if (assign.op === '-=') nextVal = Number(oldVal) - Number(delta);
      else if (assign.op === '*=') nextVal = Number(oldVal) * Number(delta);
      else if (assign.op === '/=') nextVal = Number(oldVal) / Number(delta);
      else if (assign.op === '//=') nextVal = Math.floor(Number(oldVal) / Number(delta));
      else {
        const a = Number(oldVal);
        const b = Number(delta);
        nextVal = ((a % b) + b) % b;
      }
      assignTarget(assign.lhs, nextVal, changedVars, changedArrIdx);
      recordStep(
        stmt.lineIdx,
        '累加/更新',
        `执行 ${text}`,
        `${assign.lhs} 由 ${pyRepr(oldVal)} 更新为 ${pyRepr(nextVal)}。`,
        changedVars,
        changedArrIdx
      );
      return;
    }

    // Standalone expression (print(...), list.append(...), function call)
    const prevOutLen = ctx.stdout.length;
    evalExpr(text, ctx);
    if (ctx.stdout.length > prevOutLen) {
      const printed = ctx.stdout[ctx.stdout.length - 1];
      recordStep(
        stmt.lineIdx,
        '标准输出 print',
        `执行 ${text}`,
        `控制台输出：${printed}`,
        new Set(),
        new Set(),
        `stdout += "${printed}"`
      );
    } else {
      const mutObj = text.match(/^([A-Za-z_]\w*)\.(append|pop|insert|sort|reverse)\(/)?.[1];
      const changedVars = mutObj ? new Set([mutObj]) : new Set<string>();
      recordStep(
        stmt.lineIdx,
        mutObj ? '列表原位修改' : '语句执行',
        `执行 ${text}`,
        mutObj
          ? `调用 ${text} 修改列表 ${mutObj}，当前值为 ${pyRepr(envGet(ctx.frame, mutObj) ?? null)}。`
          : `执行表达式语句 ${text}。`,
        changedVars
      );
    }
  }

  function execBlock(block: Stmt[]) {
    for (const stmt of block) {
      if (steps.length >= maxRawSteps) return;
      ctx.currentLine = stmt.lineIdx;

      if (stmt.kind === 'def') {
        ctx.frame.vars.set(stmt.name, {
          __pyFn: true,
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          defLine: stmt.lineIdx,
        });
        continue;
      }

      if (stmt.kind === 'simple') {
        execSimple(stmt);
        continue;
      }

      if (stmt.kind === 'if') {
        let taken = false;
        for (const br of stmt.branches) {
          if (br.cond === null) {
            recordStep(
              br.lineIdx,
              '进入 else 分支',
              `前置条件均不成立，进入 else`,
              `执行 else 分支下的语句块。`,
              new Set(),
              new Set(),
              'else => 进入'
            );
            execBlock(br.body);
            taken = true;
            break;
          }
          const condVal = evalExpr(br.cond, ctx);
          const ok = pyTruthy(condVal);
          recordStep(
            br.lineIdx,
            ok ? '条件成立 True' : '条件不成立 False',
            `判断 ${br.cond} → ${ok ? 'True' : 'False'}`,
            ok
              ? `条件 ${br.cond} 求值为 True，进入该分支执行。`
              : `条件 ${br.cond} 求值为 False，跳过该分支。`,
            new Set(),
            new Set(),
            `${br.cond}  =>  ${ok ? 'True' : 'False'}`
          );
          if (ok) {
            execBlock(br.body);
            taken = true;
            break;
          }
        }
        void taken;
        continue;
      }

      if (stmt.kind === 'while') {
        let iterGuard = 0;
        while (iterGuard < 45 && steps.length < maxRawSteps) {
          iterGuard += 1;
          const ok = pyTruthy(evalExpr(stmt.cond, ctx));
          recordStep(
            stmt.lineIdx,
            ok ? '循环条件 True' : '循环终止 False',
            `判断 while ${stmt.cond} → ${ok ? 'True' : 'False'}`,
            ok
              ? `第 ${iterGuard} 轮判断 ${stmt.cond} 成立（True），进入循环体。`
              : `条件 ${stmt.cond} 不成立（False），退出 while 循环。`,
            new Set(),
            new Set(),
            `while ${stmt.cond}  =>  ${ok ? 'True' : 'False'}`
          );
          if (!ok) break;
          try {
            execBlock(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        continue;
      }

      if (stmt.kind === 'for') {
        const iterable = evalExpr(stmt.iterExpr, ctx);
        const seq: PyValue[] = Array.isArray(iterable)
          ? iterable
          : typeof iterable === 'string'
            ? Array.from(iterable)
            : [];
        const targets = splitTopLevel(stmt.target, ',');
        let idx = 0;
        for (const item of seq) {
          if (idx >= 35 || steps.length >= maxRawSteps) break;
          idx += 1;
          const changedVars = new Set<string>();
          const changedArr = new Set<number>();
          if (targets.length > 1 && Array.isArray(item)) {
            targets.forEach((t, ti) => assignTarget(t, item[ti] ?? null, changedVars, changedArr));
          } else {
            assignTarget(stmt.target, item, changedVars, changedArr);
          }
          recordStep(
            stmt.lineIdx,
            `第 ${idx} 轮循环`,
            `for 迭代：${stmt.target} = ${pyRepr(item)}`,
            `取出第 ${idx} 个迭代元素，令 ${stmt.target} = ${pyRepr(item)}，进入循环体执行。`,
            changedVars,
            changedArr,
            `第 ${idx}/${seq.length} 轮：${stmt.target} = ${pyRepr(item)}`
          );
          try {
            execBlock(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        continue;
      }
    }
  }

  try {
    execBlock(stmts);
    return {
      codeLines,
      filledLines,
      steps,
      stdout: [...ctx.stdout],
      completed: true,
    };
  } catch (err) {
    return {
      codeLines,
      filledLines,
      steps,
      stdout: [...ctx.stdout],
      completed: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ============================================================================
// 5. Smart Exam Code Auto-Preparer (Auto-fill Blanks + Inject Test Inputs)
// ============================================================================

function cleanAnswerCodeExpr(raw: string): string {
  const firstAlt = raw.split(/\s+或\s+/)[0].trim();
  return firstAlt
    .replace(/≠/g, '!=')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/^`+|`+$/g, '')
    .trim();
}

export function prepareRunnableExamCode(question: ExamQuestion): {
  code: string;
  filledLines: number[];
  mockInputs: string[];
} {
  let code = (question.code_snippet ?? '').trim();
  const filledLines: number[] = [];
  const mockInputs: string[] = [];

  // 1. Substitute exam blank markers (____①____, ____(1)____, etc.) with official answers
  const spec = parseQuestionInputSpec(question);
  if (/____[^_\n]+____/.test(code)) {
    const lines = code.split('\n');
    const replacements: string[] = [];

    if (spec.kind === 'blanks') {
      for (const b of spec.blanks) {
        const expr = cleanAnswerCodeExpr(b.expected);
        // Skip pure numeric/text sub-question answers if they aren't code when code only has ①②③
        replacements.push(expr);
      }
    } else if (spec.kind === 'choice' && question.options && question.options.length === 4) {
      const idx = spec.expectedLetter.charCodeAt(0) - 65;
      const optText = (question.options[idx] ?? '').trim();
      // If option text is a permutation like ③④①②, resolve each circled item from stem
      if (/^[①②③④⑤]+$/.test(optText)) {
        const stemText = question.summary_stem ?? '';
        const itemMap = new Map<string, string>();
        const itemRe = /([①②③④⑤])\s*([^①②③④⑤，。；\n]+)/g;
        let im: RegExpExecArray | null;
        while ((im = itemRe.exec(stemText)) !== null) {
          itemMap.set(im[1], cleanAnswerCodeExpr(im[2].trim()));
        }
        for (const ch of optText) {
          const resolved = itemMap.get(ch);
          if (resolved) replacements.push(resolved);
        }
      } else if (optText) {
        replacements.push(cleanAnswerCodeExpr(optText));
      }
    }

    // Match numbered blanks specifically when possible
    let cursor = 0;
    const blankMap = new Map<string, string>();
    if (spec.kind === 'blanks') {
      for (const b of spec.blanks) {
        const m = b.label.match(/([①②③④⑤]|\(\d+\)[①②③]?)/);
        if (m) blankMap.set(m[1], cleanAnswerCodeExpr(b.expected));
      }
    }

    for (let li = 0; li < lines.length; li++) {
      if (/____[^_\n]+____/.test(lines[li])) {
        lines[li] = lines[li].replace(/____([^_\n]+)____/g, (full, key: string) => {
          const k = key.trim();
          const mapped = blankMap.get(k);
          if (mapped && !/^[ABCD]$/.test(mapped)) {
            filledLines.push(li);
            return mapped;
          }
          // Try matching circled number inside key
          const cm = k.match(/[①②③④⑤]/);
          if (cm && blankMap.has(cm[0])) {
            filledLines.push(li);
            return blankMap.get(cm[0])!;
          }
          if (replacements[cursor] && !/^[ABCD]$/.test(replacements[cursor])) {
            filledLines.push(li);
            return replacements[cursor++];
          }
          return full;
        });
      }
    }
    code = lines.join('\n');
  }

  // 2. Collect concrete sample inputs from answer / preset_params / stem
  const stem = question.summary_stem ?? '';
  const needsSplitInput = /input\(\)\.split\(/.test(code);
  if (needsSplitInput) {
    mockInputs.push('7 5', '8 4', '5 3', '9 6', '6 4', '7 5');
  } else {
    const ansMatchNum = question.answer.match(/[（(](-?\d+(?:\.\d+)?)[)）]/);
    if (ansMatchNum) {
      mockInputs.push(ansMatchNum[1]);
    }
    const stemQuoted = stem.match(/["“']([A-Za-z0-9,.\s]{2,20})["”']/);
    if (stemQuoted && mockInputs.length === 0) {
      mockInputs.push(stemQuoted[1]);
    }
    if (mockInputs.length === 0) {
      mockInputs.push('10', '6', '7', '8');
    }
  }

  const ansMatchNum = question.answer.match(/[（(](-?\d+(?:\.\d+)?)[)）]/);
  const stemQuoted = stem.match(/["“']([A-Za-z0-9,.\s]{2,20})["”']/);

  // 3. Inject missing top-level initial variables referenced before assignment (e.g., s = 80, a = [...])
  const assignedTop = new Set<string>();
  const defNames = new Set<string>();
  for (const rawLine of code.split('\n')) {
    const line = stripInlineComment(rawLine).trim();
    if (!line) continue;
    const dm = line.match(/^def\s+([A-Za-z_]\w*)/);
    if (dm) {
      defNames.add(dm[1]);
      continue;
    }
    if (/^\s/.test(rawLine)) continue;
    for (const part of splitTopLevel(line, ';')) {
      const p = part.trim();
      const am = findTopLevelAssign(p);
      if (am && am.op === '=') {
        for (const t of splitTopLevel(am.lhs, ',')) {
          const idM = t.match(/^([A-Za-z_]\w*)$/);
          if (idM) assignedTop.add(idM[1]);
        }
      }
      const fm = p.match(/^for\s+([A-Za-z_]\w*)\s+in/);
      if (fm) assignedTop.add(fm[1]);
    }
  }

  const codeNoComments = code.replace(/#[^\n]*/g, '');
  const preamble: string[] = [];
  const needVar = (name: string) =>
    !assignedTop.has(name) &&
    !defNames.has(name) &&
    new RegExp(`\\b${name}\\b`).test(codeNoComments);

  // Extract array literal from stem or preset_params
  const presetArrStr =
    typeof question.preset_params?.array_data === 'string'
      ? question.preset_params.array_data
      : typeof question.preset_params?.array_input === 'string'
        ? question.preset_params.array_input
        : typeof question.preset_params?.seq_input === 'string'
          ? question.preset_params.seq_input
          : null;
  const stemArrMatch = stem.match(/\[(\s*-?\d+(?:\s*,\s*-?\d+){2,12}\s*)\]/);
  const sampleArrayLiteral = stemArrMatch
    ? `[${stemArrMatch[1]}]`
    : presetArrStr && /^\d+(?:,\d+){2,}$/.test(presetArrStr.replace(/\s+/g, ''))
      ? `[${presetArrStr}]`
      : '[2, 4, 5, 6, 8, 9, 11]';

  // Special common Zhejiang exam free variables
  if (needVar('a')) preamble.push(`a = ${sampleArrayLiteral}  # 模拟输入列表`);
  if (needVar('d') && !code.includes('def ')) {
    if (/d\[[^\]]+\]\[[01]\]/.test(codeNoComments)) {
      preamble.push(`d = [["A", 2], ["C", -1], ["B", 1]]  # 模拟静态链表`);
    } else {
      preamble.push(`d = ${sampleArrayLiteral}  # 模拟输入列表`);
    }
  }
  if (needVar('data') && !code.includes('def ')) {
    if (/data\[[^\]]+\]\[[01]\]/.test(codeNoComments)) {
      preamble.push(`data = [["A", 1], ["B", 2], ["C", 3], ["D", -1]]  # 模拟静态链表`);
    } else {
      preamble.push(`data = ${sampleArrayLiteral}  # 模拟输入列表`);
    }
  }
  if (needVar('q') && !code.includes('def ') && /q\[/.test(codeNoComments)) {
    const qLetters = stem.match(/["“']([a-zA-Z]{4,8})["”']/)?.[1];
    const items = (qLetters ? qLetters.split('') : ['t', 'h', 'e', 'r', 'e']).map((c) => `"${c}"`);
    preamble.push(`q = [${items.join(', ')}] + [""] * 12  # 模拟队列数组`);
  }
  if (needVar('lst') && !code.includes('def ')) preamble.push(`lst = ${sampleArrayLiteral}  # 模拟输入列表`);
  if (needVar('head') && !code.includes('def ')) preamble.push(`head = 0  # 链表/队列首指针`);
  if (needVar('h') && !code.includes('def ') && /\bh\b/.test(codeNoComments)) preamble.push(`h = 0  # 链表头指针`);
  if (needVar('pos') && !code.includes('def ')) preamble.push(`pos = 1  # 目标下标`);
  if (needVar('x') && !code.includes('def ')) {
    const xFromStem = stem.match(/x\s*[=＝为]\s*(\d+)/)?.[1] ?? '2';
    preamble.push(`x = ${xFromStem}  # 目标位置/数值`);
  }
  if (needVar('s')) {
    // Could be numeric score (e.g. 2024-07-T9: if 60 <= s < 80) or string (s[i], len(s))
    if (/\bs\s*[<>=]=|\d+\s*<=?\s*s\b/.test(codeNoComments)) {
      const scoreVal = ansMatchNum ? ansMatchNum[1] : '80';
      preamble.push(`s = ${scoreVal}  # 代入测试边界值`);
    } else if (/s\[|len\(s\)|for\s+\w+\s+in\s+s\b/.test(codeNoComments)) {
      const strVal = stemQuoted ? stemQuoted[1] : 'ABCDEFG';
      preamble.push(`s = "${strVal}"  # 模拟输入字符串`);
    }
  }
  if (needVar('n') && !code.includes('def ')) {
    const nFromStem = stem.match(/n\s*[=＝为]\s*(\d+)/)?.[1];
    const nVal = assignedTop.has('a') || preamble.some((p) => p.startsWith('a ='))
      ? 'len(a)'
      : needsSplitInput
        ? '4'
        : nFromStem ?? (ansMatchNum ? ansMatchNum[1] : '6');
    preamble.push(`n = ${nVal}  # 初始规模`);
  }
  if (needVar('m') && !code.includes('def ')) {
    const mFromStem = stem.match(/m\s*[=＝为]\s*(\d+)/)?.[1] ?? '3';
    preamble.push(`m = ${mFromStem}  # 初始参数`);
  }
  if (needVar('key')) {
    const keyVal =
      question.preset_params?.key !== undefined
        ? String(question.preset_params.key)
        : stem.match(/key\s*[=＝为]\s*(\d+)/)?.[1] ?? '28';
    preamble.push(`key = ${keyVal}  # 查找目标`);
  }
  if (needVar('k') && !code.includes('def ')) {
    const kVal = stem.match(/k\s*[=＝为]\s*(\d+)/)?.[1] ?? '3';
    preamble.push(`k = ${kVal}  # 参数初值`);
  }
  if (needVar('t') && !code.includes('def ') && /\bt\s*[<>=]/.test(codeNoComments)) {
    preamble.push(`t = 25; tmin = 18; tmax = 28  # 模拟测试温度`);
  }

  // Shift filledLines indices if we prepended preamble lines
  let shiftedFilled = [...filledLines];
  if (preamble.length > 0) {
    code = `${preamble.join('\n')}\n${code}`;
    shiftedFilled = shiftedFilled.map((li) => li + preamble.length);
  }

  // 4. If code defines a function def foo(...) without calling it at top level, append a clean call!
  const firstDef = code.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\):/m);
  if (firstDef) {
    const fnName = firstDef[1];
    const params = firstDef[2]
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const callRe = new RegExp(`^[^#\\n]*\\b${fnName}\\s*\\(`, 'gm');
    const matches = code.match(callRe) ?? [];
    if (matches.length <= 1) {
      // Look for an explicit call in stem like rf(5) or f("ABCDEFG", 0)
      const stemCall = stem.match(new RegExp(`\\b${fnName}\\s*\\(([^)\\n]{1,36})\\)`));
      if (stemCall) {
        code += `\nres = ${fnName}(${stemCall[1]})  # 模拟调用验证\nprint(res)`;
      } else if (params.length === 1) {
        const arg = /s|str|txt/.test(params[0]) ? '"ABCDEFG"' : '5';
        code += `\nres = ${fnName}(${arg})  # 模拟调用验证\nprint(res)`;
      } else if (params.length === 2) {
        const a0 = /s|str/.test(params[0]) ? '"ABCDEFG"' : sampleArrayLiteral;
        const a1 = /t|i|l|idx|k/.test(params[1]) ? '0' : '5';
        code += `\nres = ${fnName}(${a0}, ${a1})  # 模拟调用验证\nprint(res)`;
      }
    }
  }

  return {
    code,
    filledLines: Array.from(new Set(shiftedFilled)),
    mockInputs,
  };
}

// ============================================================================
// 6. Smart Step Sampling & Public Visual Sequence Builder
// ============================================================================

function compressTraceSteps(steps: PythonExecStepSnapshot[], maxOut = 20): PythonExecStepSnapshot[] {
  if (steps.length <= maxOut) return steps;
  // Prioritize: first step, last step, prints, function calls/returns, swaps, and evenly spaced interior steps
  const keep = new Set<number>([0, steps.length - 1]);
  for (let i = 1; i < steps.length - 1; i++) {
    const tag = steps[i].actionTag;
    if (tag.includes('输出') || tag.includes('交换') || tag.includes('返回') || tag.includes('跳出')) {
      keep.add(i);
    }
  }
  const stride = (steps.length - 1) / Math.max(1, maxOut - 1);
  for (let k = 0; k < maxOut && keep.size < maxOut; k++) {
    keep.add(Math.min(steps.length - 1, Math.round(k * stride)));
  }
  return Array.from(keep)
    .sort((a, b) => a - b)
    .slice(0, maxOut)
    .map((idx) => steps[idx]);
}

function splitAnalysisClauses(text: string): string[] {
  const raw = text
    .split(/[；。!！\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
  if (raw.length >= 2) return raw.slice(0, 6);
  if (raw.length === 1) {
    const sub = raw[0]
      .split(/[，,]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);
    if (sub.length >= 2) {
      const mid = Math.ceil(sub.length / 2);
      return [sub.slice(0, mid).join('，'), sub.slice(mid).join('，')];
    }
    return [raw[0]];
  }
  return ['定位核心控制流与初始变量状态', '结合程序执行轨迹得出最终结果'];
}

function sanitizeAscii(text: string): string {
  return text.replace(/≠/g, '!=').replace(/≤/g, '<=').replace(/≥/g, '>=');
}

/**
 * Builds a real Python step-by-step code execution visual sequence for ANY exam question.
 * - Executes runnable Python snippets via our safe pure-TS tracer to show real line highlights,
 *   live variable changes, array pointers, branch evaluations, call stack, and console output.
 * - For non-runnable external-API snippets (e.g. pandas/matplotlib/incomplete pseudocode),
 *   produces a line-by-line code walkthrough highlighting each actual code segment.
 */
export function buildPythonExecutionSequence(
  question: ExamQuestion,
  _moduleId: ExamModuleId
): ExplanationVisualSequence {
  const safeAnswer = sanitizeAscii(question.answer);
  const hasCode = Boolean(question.code_snippet && question.code_snippet.trim().length > 0);

  if (hasCode && !/\b(pd\.|plt\.|df\[|read_csv|Flask|sqlite3)\b/.test(question.code_snippet)) {
    const prepared = prepareRunnableExamCode(question);
    const trace = tracePythonExecution(prepared.code, prepared.mockInputs, prepared.filledLines);

    if (trace.steps.length >= 2) {
      const picked = compressTraceSteps(trace.steps, 20);
      const visualSteps: ExplanationVisualStep[] = picked.map((st, idx) => {
        const isLast = idx === picked.length - 1;
        return {
          title: `第 ${idx + 1} 步（第 ${st.lineIdx + 1} 行）：${st.title}`,
          caption: st.description,
          formula: isLast
            ? `程序模拟执行完毕${st.stdout.length > 0 ? ` · 输出：${st.stdout.join(' | ')}` : ''}  =>  参考答案：${safeAnswer}`
            : st.branchEval
              ? `表达式实时求值：${st.branchEval}`
              : undefined,
          visual: {
            kind: 'python_exec',
            codeLines: trace.codeLines,
            activeLine: st.lineIdx,
            filledLines: trace.filledLines,
            actionTag: st.actionTag,
            variables: st.variables,
            arrayPreview: st.arrayPreview,
            callStack: st.callStack,
            stdout: st.stdout,
            branchEval: st.branchEval,
          },
        };
      });

      return {
        themeTitle: `${question.title} · Python 代码执行可视化`,
        subtitle: `${question.year_exam} ${question.question_no} · 逐行高亮执行与实时变量追踪`,
        steps: visualSteps,
      };
    }
  }

  // Fallback for pandas/matplotlib/abstract pseudocode or code-less concept questions:
  // Step through actual code lines (or structured pseudocode lines) with key variable snapshots
  const rawCode = hasCode
    ? question.code_snippet.trim()
    : `# ${question.year_exam} ${question.question_no} · ${question.title}\n# 核心结论：${safeAnswer}`;
  const codeLines = rawCode.replace(/\r\n/g, '\n').split('\n');
  const clauses = splitAnalysisClauses(question.step_by_step_analysis);
  const meaningfulLineIndices = codeLines
    .map((line, i) => ({ line: line.trim(), i }))
    .filter(({ line }) => line.length > 0 && !line.startsWith('#'))
    .map(({ i }) => i);

  const lineAnchors =
    meaningfulLineIndices.length >= 2
      ? meaningfulLineIndices
      : codeLines.map((_, i) => i);

  const stepCount = Math.max(2, Math.min(6, Math.max(clauses.length, Math.min(4, lineAnchors.length))));
  const visualSteps: ExplanationVisualStep[] = [];

  for (let sIdx = 0; sIdx < stepCount; sIdx++) {
    const anchorPos = Math.min(
      lineAnchors.length - 1,
      Math.floor((sIdx / Math.max(1, stepCount - 1)) * (lineAnchors.length - 1))
    );
    const activeLine = lineAnchors[anchorPos] ?? 0;
    const lineCode = codeLines[activeLine]?.trim() ?? '';
    const caption =
      clauses[Math.min(sIdx, clauses.length - 1)] ??
      `结合第 ${activeLine + 1} 行语句「${lineCode}」分析数据流与状态变换。`;
    const isLast = sIdx === stepCount - 1;

    // Extract blank lines for visual highlight
    const filledLines = codeLines
      .map((l, i) => (/____[^_\n]+____/.test(l) ? i : -1))
      .filter((i) => i >= 0);

    const vars: TracedVar[] = [
      { name: '当前代码行', value: `Line ${activeLine + 1}`, typeTag: 'trace', changed: true },
      {
        name: '阶段任务',
        value: sIdx === 0 ? '初始化与输入解读' : isLast ? '结论输出与核对' : '核心逻辑拆解',
        typeTag: 'phase',
      },
      ...(isLast
        ? [{ name: '参考答案', value: safeAnswer.slice(0, 32), typeTag: 'answer', changed: true }]
        : []),
    ];

    visualSteps.push({
      title: `第 ${sIdx + 1} 步（第 ${activeLine + 1} 行）：${lineCode.slice(0, 40) || '代码结构拆解'}`,
      caption,
      formula: isLast ? `参考答案：${safeAnswer}` : undefined,
      visual: {
        kind: 'python_exec',
        codeLines,
        activeLine,
        filledLines,
        actionTag: isLast ? '结论核对' : sIdx === 0 ? '程序入口' : '逐行拆解',
        variables: vars,
        callStack: ['<module>'],
        stdout: isLast ? [safeAnswer] : [],
      },
    });
  }

  return {
    themeTitle: `${question.title} · Python 代码分步拆解`,
    subtitle: `${question.year_exam} ${question.question_no} · 逐行代码定位与执行剖析`,
    steps: visualSteps,
  };
}
