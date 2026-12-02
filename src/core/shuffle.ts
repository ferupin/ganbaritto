import type { McQuestion } from "./schema";

/** Letras exibidas na tela, por posição (os ids a–d do arquivo não mudam). */
export const DISPLAY_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;

// O texto cita outra alternativa por letra ou depende da ordem: embaralhar deixaria errado.
const OPTION_REF =
  /\b(todas|nenhuma)\s+(as|das|d[ao]s?)\s+(anteriores|alternativas|opç(?:ões|oes))\b|\b(as\s+)?(alternativas?|letras?|opç(?:ão|ões|ao|oes))\s+\(?[a-f]\b|\b[a-f]\s*(?:e|ou)\s*[a-f]\b\s+(?:est[ãa]o|s[ãa]o|corretas?)/i;
const EXPLANATION_REF = /\b(alternativas?|letras?|opç(?:ão|ões|ao|oes)|gabarito)\s+(?:é\s+)?(?:a\s+)?\(?[A-Fa-f]\)?(?![\p{L}])/iu;

/** Questões que citam letras ("alternativa C", "todas as anteriores") ficam na ordem original. */
export function canShuffle(q: McQuestion): boolean {
  if (q.options.some((o) => OPTION_REF.test(o.text))) return false;
  if (EXPLANATION_REF.test(q.explanation)) return false;
  return true;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Ordem em que as alternativas aparecem. Sem semente, ou em questão que não pode embaralhar,
 * é a original. A mesma semente + o mesmo id de questão dão sempre a mesma ordem (retomar a
 * prova não muda nada). Os ids das alternativas e o gabarito nunca mudam.
 */
export function optionOrder(q: McQuestion, seed: number | undefined): McQuestion["options"] {
  if (seed === undefined || !canShuffle(q)) return q.options;
  const out = q.options.slice();
  const rand = rng(hash(`${seed}:${q.id}`));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
