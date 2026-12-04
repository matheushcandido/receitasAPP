import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { RecipeFields } from '../lib/types';
import { colors, font, space } from '../lib/theme';
import { Button, Field } from './ui';

const toLines = (items: string[]) => items.join('\n');
const fromLines = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);

type Props = {
  initial: RecipeFields;
  submitLabel: string;
  onSubmit: (fields: RecipeFields) => Promise<void>;
};

/** Formulário de revisão: listas são editadas como texto, uma linha por item. */
export function RecipeForm({ initial, submitLabel, onSubmit }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [ingredients, setIngredients] = useState(toLines(initial.ingredients));
  const [steps, setSteps] = useState(toLines(initial.steps));
  const [servings, setServings] = useState(initial.servings ?? '');
  const [prepTime, setPrepTime] = useState(initial.prepTime ?? '');
  const [notes, setNotes] = useState(initial.notes ?? '');
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!title.trim()) {
      setError('Dê um nome para a receita.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        title,
        ingredients: fromLines(ingredients),
        steps: fromLines(steps),
        servings,
        prepTime,
        notes,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      });
    } catch (e) {
      setError(`Não foi possível salvar: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <Field label="Nome da receita" value={title} onChangeText={setTitle} placeholder="Bolo de cenoura" />
      <Field
        label="Ingredientes (um por linha)"
        value={ingredients}
        onChangeText={setIngredients}
        multiline
        style={styles.multi}
      />
      <Field label="Modo de preparo (um passo por linha)" value={steps} onChangeText={setSteps} multiline style={styles.multi} />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field label="Rendimento" value={servings} onChangeText={setServings} placeholder="8 fatias" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Tempo" value={prepTime} onChangeText={setPrepTime} placeholder="40 min" />
        </View>
      </View>
      <Field label="Observações" value={notes} onChangeText={setNotes} multiline />
      <Field label="Categorias (separadas por vírgula)" value={tags} onChangeText={setTags} placeholder="bolo, doce" />
      {error && <Text style={styles.error}>{error}</Text>}
      <Button label={submitLabel} onPress={submit} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.m },
  multi: { minHeight: 140, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: space.m },
  error: { color: colors.danger, fontSize: font.body },
});
