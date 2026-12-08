import { Schema } from '@react-native-firebase/ai';
import { getModel } from './firebase';
import type { LocalPhoto, RecipeFields } from './types';

const recipeSchema = Schema.object({
  properties: {
    title: Schema.string(),
    ingredients: Schema.array({ items: Schema.string() }),
    steps: Schema.array({ items: Schema.string() }),
    servings: Schema.string(),
    prepTime: Schema.string(),
    notes: Schema.string(),
    tags: Schema.array({ items: Schema.string() }),
  },
  optionalProperties: ['servings', 'prepTime', 'notes'],
});

const PROMPT = `Você recebe fotos de uma receita culinária escrita à mão ou impressa, em português.
Transcreva fielmente para os campos pedidos:
- title: o nome da receita (se não houver, crie um nome curto e descritivo).
- ingredients: um item por ingrediente, com quantidade e unidade como escrito (ex.: "2 xícaras de farinha de trigo").
- steps: o modo de preparo dividido em passos curtos, na ordem.
- servings e prepTime: só se estiverem escritos.
- notes: dicas, observações ou trechos que não couberam nos outros campos.
- tags: de 1 a 3 categorias simples em minúsculas (ex.: "bolo", "doce", "salgado", "massa").
Não invente ingredientes nem quantidades. Se uma palavra estiver ilegível, escreva [ilegível].
Se houver mais de uma foto, são páginas da mesma receita.`;

export async function transcribeRecipe(photos: LocalPhoto[]): Promise<RecipeFields> {
  if (photos.length === 0) throw new Error('Tire ao menos uma foto da receita.');
  const model = getModel({
    generationConfig: { responseMimeType: 'application/json', responseSchema: recipeSchema, temperature: 0.1 },
  });
  const result = await model.generateContent([
    PROMPT,
    ...photos.map((p) => ({ type: 'inlineData' as const, inlineData: { mimeType: 'image/jpeg', data: p.base64 } })),
  ]);
  const parsed = JSON.parse(result.response.text()) as Partial<RecipeFields>;
  return {
    title: parsed.title?.trim() ?? '',
    ingredients: (parsed.ingredients ?? []).map((s) => s.trim()).filter(Boolean),
    steps: (parsed.steps ?? []).map((s) => s.trim()).filter(Boolean),
    servings: parsed.servings?.trim() || undefined,
    prepTime: parsed.prepTime?.trim() || undefined,
    notes: parsed.notes?.trim() || undefined,
    tags: (parsed.tags ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean),
  };
}

/** Traduz erros comuns da IA para mensagens que a usuária entende, com o erro original no fim. */
export function transcribeErrorMessage(error: unknown): string {
  const e = error as { code?: string; message?: string } | undefined;
  const text = [e?.code, e?.message ?? String(error)].filter(Boolean).join(': ');
  return `${friendlyMessage(text)}\n\nDetalhe do erro: ${text.slice(0, 400)}`;
}

function friendlyMessage(text: string): string {
  if (/timeout|timed out|deadline|aborted/i.test(text)) {
    return 'A leitura demorou demais e foi cancelada. Tente de novo, de preferência com menos fotos.';
  }
  if (/429|quota|RESOURCE_EXHAUSTED/i.test(text)) {
    return 'O limite gratuito de leituras por IA acabou. Tente mais tarde ou digite a receita.';
  }
  if (/app.?check|401|403/i.test(text)) {
    return 'O app não conseguiu se identificar para usar a IA (App Check). Avise o Matheus.';
  }
  if (/network|fetch/i.test(text)) return 'Sem internet. Confira a conexão e tente de novo.';
  return 'Não consegui ler a receita. Tente uma foto mais nítida ou digite à mão.';
}
