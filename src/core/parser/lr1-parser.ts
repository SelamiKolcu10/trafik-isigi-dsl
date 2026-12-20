import type { CompileError } from '../errors';
import { tokenEnd, type Pos, type Token } from '../lexer/tokens';
import { expectedTerminals, type Action, type ParseTable } from '../lr1/table';
import { syntaxErrorMessage } from './errors';
import type { ParseNode } from './parse-tree';

export type StepAction = Action | { kind: 'error'; expected: string[] };

/** Shift/reduce sürücüsünün bir adımı (Parse Trace paneli ve ağacın canlı büyümesi için). */
export interface ParseStep {
  index: number;
  stateStack: number[]; // eylemden ÖNCEKİ yığın
  symbolStack: string[];
  inputPos: number; // lookahead token indeksi
  lookahead: Token;
  action: StepAction;
  tableCell: [number, string]; // ACTION[state, lookahead]
  /** reduce sonrası kullanılan GOTO hücresi */
  gotoCell?: [number, string];
  /** shift'te oluşan yaprak ya da reduce'ta oluşan ebeveyn düğüm */
  newNodeId?: number;
  /** reduce'ta yeni ebeveynin çocukları olan düğümler */
  childNodeIds?: number[];
}

export interface ParseResult {
  tree?: ParseNode;
  steps: ParseStep[];
  errors: CompileError[];
  /** düğüm id → düğüm (adım adım oynatırken hızlı erişim için) */
  nodes: Map<number, ParseNode>;
}

export function parse(tokens: Token[], table: ParseTable, maxSteps = 100_000): ParseResult {
  const g = table.automaton.grammar;
  const states: number[] = [0];
  const symbols: string[] = [];
  const nodeStack: ParseNode[] = [];
  const steps: ParseStep[] = [];
  const nodes = new Map<number, ParseNode>();
  let nextId = 0;
  let ip = 0;

  const newNode = (n: Omit<ParseNode, 'id'>): ParseNode => {
    const node = { id: nextId++, ...n };
    nodes.set(node.id, node);
    return node;
  };

  while (steps.length < maxSteps) {
    const state = states[states.length - 1];
    const la = tokens[ip];
    const action = table.action[state].get(la.type);
    const step: ParseStep = {
      index: steps.length,
      stateStack: [...states],
      symbolStack: [...symbols],
      inputPos: ip,
      lookahead: la,
      action: action ?? { kind: 'error', expected: expectedTerminals(table, state) },
      tableCell: [state, la.type],
    };
    steps.push(step);

    if (!action) {
      const expected = expectedTerminals(table, state);
      return {
        steps,
        nodes,
        errors: [{ kind: 'Syntax', line: la.line, col: la.col, message: syntaxErrorMessage(expected, la) }],
      };
    }

    if (action.kind === 'shift') {
      const from: Pos = { line: la.line, col: la.col, offset: la.offset };
      const leaf = newNode({ symbol: la.type, token: la, children: [], span: { from, to: tokenEnd(la) } });
      step.newNodeId = leaf.id;
      states.push(action.to);
      symbols.push(la.type);
      nodeStack.push(leaf);
      ip++;
    } else if (action.kind === 'reduce') {
      const p = g.productions[action.prod];
      const n = p.rhs.length;
      const children = n ? nodeStack.splice(-n) : [];
      states.splice(states.length - n, n);
      symbols.splice(symbols.length - n, n);
      const at: Pos = { line: la.line, col: la.col, offset: la.offset };
      const parent = newNode({
        symbol: p.lhs,
        production: p.id,
        children,
        span: n ? { from: children[0].span.from, to: children[n - 1].span.to } : { from: at, to: at },
      });
      const top = states[states.length - 1];
      const target = table.goto[top].get(p.lhs);
      if (target === undefined) throw new Error(`GOTO[${top}, ${p.lhs}] boş — tablo tutarsız`);
      step.gotoCell = [top, p.lhs];
      step.newNodeId = parent.id;
      step.childNodeIds = children.map((c) => c.id);
      states.push(target);
      symbols.push(p.lhs);
      nodeStack.push(parent);
    } else {
      return { tree: nodeStack[0], steps, nodes, errors: [] };
    }
  }
  throw new Error(`Parser ${maxSteps} adımı aştı`);
}
