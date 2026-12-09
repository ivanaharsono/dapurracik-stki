import type {
  IrSearchHit,
  IrSearchResponse,
  IrTermContribution,
  TopKOption,
} from "@/domain/types";
import {
  buildHitSnippet,
  sortAndSliceIrHits,
  type InvertedIndex,
} from "./index-builder";
import { preprocessText, type PreprocessOptions } from "./preprocessing";

export class BooleanQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BooleanQueryError";
  }
}

type LexToken =
  | { type: "LPAREN" }
  | { type: "RPAREN" }
  | { type: "AND" }
  | { type: "OR" }
  | { type: "NOT" }
  | { type: "TERM"; value: string };

export type BooleanAstNode =
  | { type: "TERM"; raw: string; stems: string[] }
  | { type: "NOT"; operand: BooleanAstNode }
  | { type: "AND"; left: BooleanAstNode; right: BooleanAstNode }
  | { type: "OR"; left: BooleanAstNode; right: BooleanAstNode };

export function tokenizeBooleanQuery(input: string): LexToken[] {
  const tokens: LexToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "LPAREN" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN" });
      i++;
      continue;
    }

    if (ch === '"') {
      let j = i + 1;
      while (j < input.length && input[j] !== '"') j++;
      const phrase = input.slice(i + 1, j).trim();
      if (phrase) tokens.push({ type: "TERM", value: phrase });
      i = j < input.length ? j + 1 : j;
      continue;
    }

    let j = i;
    while (
      j < input.length &&
      !/\s/.test(input[j]) &&
      input[j] !== "(" &&
      input[j] !== ")"
    ) {
      j++;
    }
    const word = input.slice(i, j);
    const upper = word.toUpperCase();
    if (upper === "AND") tokens.push({ type: "AND" });
    else if (upper === "OR") tokens.push({ type: "OR" });
    else if (upper === "NOT") tokens.push({ type: "NOT" });
    else tokens.push({ type: "TERM", value: word });

    i = j;
  }

  return tokens;
}

/**
 * Parser rekursif dengan prioritas operator: NOT > AND > OR, serta tanda kurung (...).
 * Mendukung implicit AND antar term/grup yang bersebelahan tanpa operator biner.
 */
export function parseBooleanQuery(
  rawQuery: string,
  preprocessOptions: PreprocessOptions = {}
): BooleanAstNode {
  const tokens = tokenizeBooleanQuery(rawQuery);
  if (tokens.length === 0) {
    throw new BooleanQueryError("Query Boolean tidak boleh kosong.");
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr(): BooleanAstNode {
    let left = parseAnd();
    while (peek()?.type === "OR") {
      consume();
      if (!peek() || peek()?.type === "RPAREN") {
        throw new BooleanQueryError("Operator OR memerlukan operand di sebelah kanan.");
      }
      const right = parseAnd();
      left = { type: "OR", left, right };
    }
    return left;
  }

  function isImplicitAndNext(): boolean {
    const next = peek();
    if (!next) return false;
    return (
      next.type === "TERM" ||
      next.type === "LPAREN" ||
      next.type === "NOT"
    );
  }

  function parseAnd(): BooleanAstNode {
    let left = parseNot();
    while (peek()?.type === "AND" || isImplicitAndNext()) {
      if (peek()?.type === "AND") {
        consume();
        if (!peek() || peek()?.type === "RPAREN" || peek()?.type === "OR") {
          throw new BooleanQueryError("Operator AND memerlukan operand di sebelah kanan.");
        }
      }
      const right = parseNot();
      left = { type: "AND", left, right };
    }
    return left;
  }

  function parseNot(): BooleanAstNode {
    if (peek()?.type === "NOT") {
      consume();
      if (!peek() || peek()?.type === "RPAREN" || peek()?.type === "AND" || peek()?.type === "OR") {
        throw new BooleanQueryError("Operator NOT memerlukan term atau ekspresi sesudahnya.");
      }
      return { type: "NOT", operand: parseNot() };
    }
    return parsePrimary();
  }

  function parsePrimary(): BooleanAstNode {
    const tok = peek();
    if (!tok) {
      throw new BooleanQueryError("Ekspresi Boolean berakhir secara tidak terduga.");
    }
    if (tok.type === "LPAREN") {
      consume();
      if (peek()?.type === "RPAREN") {
        throw new BooleanQueryError("Tanda kurung kosong () tidak valid.");
      }
      const expr = parseOr();
      if (peek()?.type !== "RPAREN") {
        throw new BooleanQueryError("Tanda kurung buka '(' tidak memiliki penutup ')'.");
      }
      consume();
      return expr;
    }
    if (tok.type === "TERM") {
      consume();
      const trace = preprocessText(tok.value, preprocessOptions);
      return {
        type: "TERM",
        raw: tok.value,
        stems: trace.stemmed,
      };
    }
    throw new BooleanQueryError(`Token tidak terduga pada query Boolean: ${tok.type}`);
  }

  const ast = parseOr();
  if (pos < tokens.length) {
    const extra = tokens[pos];
    throw new BooleanQueryError(
      extra.type === "RPAREN"
        ? "Tanda kurung tutup ')' berlebih."
        : `Token berlebih pada query Boolean: ${extra.type}`
    );
  }

  return ast;
}

export function intersectPostings(a: Set<string>, b: Set<string>): Set<string> {
  const result = new Set<string>();
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const docCode of smaller) {
    if (larger.has(docCode)) result.add(docCode);
  }
  return result;
}

export function unionPostings(a: Set<string>, b: Set<string>): Set<string> {
  const result = new Set<string>(a);
  for (const docCode of b) {
    result.add(docCode);
  }
  return result;
}

export function complementPostings(
  allDocCodes: string[],
  excluded: Set<string>
): Set<string> {
  const result = new Set<string>();
  for (const docCode of allDocCodes) {
    if (!excluded.has(docCode)) result.add(docCode);
  }
  return result;
}

function evaluateAst(node: BooleanAstNode, index: InvertedIndex): Set<string> {
  switch (node.type) {
    case "TERM": {
      if (node.stems.length === 0) return new Set<string>();
      let current = new Set<string>(index.postings.get(node.stems[0])?.keys() ?? []);
      for (let i = 1; i < node.stems.length; i++) {
        const nextSet = new Set<string>(index.postings.get(node.stems[i])?.keys() ?? []);
        current = intersectPostings(current, nextSet);
      }
      return current;
    }
    case "NOT":
      if (node.operand.type === "TERM") {
        const excluded = new Set<string>();
        for (const docCode of index.allDocCodes) {
          const recipe = index.recipesByDocCode.get(docCode);
          if (!recipe) continue;
          if (recipe.ingredients.length > 0) {
            const isUsedAsIngredient = recipe.ingredients.some((ingredient) => {
              if (node.operand.type !== "TERM") return false;
              const slugsAndNames = `${ingredient.slug} ${ingredient.canonicalName}`.toLowerCase();
              return node.operand.stems.some((stem) =>
                stem.length >= 2 && slugsAndNames.includes(stem)
              );
            });
            if (isUsedAsIngredient) excluded.add(docCode);
          } else {
            for (const stem of node.operand.stems) {
              if (index.postings.get(stem)?.has(docCode)) excluded.add(docCode);
            }
          }
        }
        return complementPostings(index.allDocCodes, excluded);
      }
      return complementPostings(index.allDocCodes, evaluateAst(node.operand, index));
    case "AND":
      return intersectPostings(
        evaluateAst(node.left, index),
        evaluateAst(node.right, index)
      );
    case "OR":
      return unionPostings(
        evaluateAst(node.left, index),
        evaluateAst(node.right, index)
      );
  }
}

export function formatBooleanAst(node: BooleanAstNode): string {
  switch (node.type) {
    case "TERM": {
      if (node.stems.length === 0) return node.raw.toLowerCase();
      if (node.stems.length === 1) return node.stems[0];
      return `(${node.stems.join(" AND ")})`;
    }
    case "NOT": {
      const inner = formatBooleanAst(node.operand);
      return node.operand.type === "TERM" ? `NOT ${inner}` : `NOT (${inner})`;
    }
    case "AND": {
      const leftStr =
        node.left.type === "OR" ? `(${formatBooleanAst(node.left)})` : formatBooleanAst(node.left);
      const rightStr =
        node.right.type === "OR" ? `(${formatBooleanAst(node.right)})` : formatBooleanAst(node.right);
      return `${leftStr} AND ${rightStr}`;
    }
    case "OR":
      return `${formatBooleanAst(node.left)} OR ${formatBooleanAst(node.right)}`;
  }
}

function collectPositiveTerms(
  node: BooleanAstNode,
  negated = false,
  acc = new Set<string>()
): Set<string> {
  switch (node.type) {
    case "TERM":
      if (!negated) {
        for (const s of node.stems) acc.add(s);
      }
      return acc;
    case "NOT":
      return collectPositiveTerms(node.operand, !negated, acc);
    case "AND":
    case "OR":
      collectPositiveTerms(node.left, negated, acc);
      collectPositiveTerms(node.right, negated, acc);
      return acc;
  }
}

export function searchBoolean(
  index: InvertedIndex,
  rawQuery: string,
  topK: TopKOption = 10
): IrSearchResponse {
  const startedAt = performance.now();
  const strippedForTrace = rawQuery.replace(/\b(AND|OR|NOT)\b/gi, " ");
  const queryPreprocessing = preprocessText(
    strippedForTrace,
    index.preprocessOptions
  );

  if (!rawQuery.trim() || index.totalDocs === 0) {
    return {
      method: "BOOLEAN",
      rawQuery,
      normalizedExpression: "",
      topK,
      totalMatched: 0,
      totalCorpusDocs: index.totalDocs,
      queryPreprocessing,
      hits: [],
      elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  const ast = parseBooleanQuery(rawQuery, index.preprocessOptions);
  const normalizedExpression = formatBooleanAst(ast);
  const matchedDocCodes = evaluateAst(ast, index);
  const positiveTerms = Array.from(collectPositiveTerms(ast));

  const rawHits: Array<Omit<IrSearchHit, "rank">> = [];

  for (const docCode of matchedDocCodes) {
    const recipe = index.recipesByDocCode.get(docCode);
    if (!recipe) continue;

    const matchedTerms: string[] = [];
    const termBreakdown: IrTermContribution[] = [];

    for (const term of positiveTerms) {
      const tfDoc = index.postings.get(term)?.get(docCode) ?? 0;
      if (tfDoc > 0) {
        matchedTerms.push(term);
        const df = index.df.get(term) ?? 0;
        const idf = index.idf.get(term) ?? 0;
        termBreakdown.push({
          term,
          tfDoc,
          tfQuery: 1,
          df,
          idf,
          weightDoc: tfDoc * idf,
          weightQuery: idf,
          contribution: 1,
        });
      }
    }

    const score = matchedTerms.length > 0 ? matchedTerms.length : 1;
    rawHits.push({
      docCode,
      recipe,
      score,
      scoreLabel:
        matchedTerms.length > 0
          ? `Boolean (${matchedTerms.length} term)`
          : "Boolean Cocok",
      matchedTerms,
      termBreakdown,
      snippet: buildHitSnippet(recipe),
    });
  }

  const hits = sortAndSliceIrHits(rawHits, topK);

  return {
    method: "BOOLEAN",
    rawQuery,
    normalizedExpression,
    topK,
    totalMatched: rawHits.length,
    totalCorpusDocs: index.totalDocs,
    queryPreprocessing,
    hits,
    elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
  };
}
