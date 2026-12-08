import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, font, space } from '../lib/theme';
import { Button } from './ui';

type Props = {
  initial?: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
};

/** Campo curto com Salvar/Cancelar (o Alert com texto só existe no iOS). */
export function NameInput({ initial = '', placeholder, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial);
  const valid = name.trim().length > 0;
  return (
    <View style={styles.box}>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        maxLength={50}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => valid && onSubmit(name)}
      />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Button label="Cancelar" variant="secondary" onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={submitLabel} onPress={() => onSubmit(name)} disabled={!valid} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s, backgroundColor: colors.card, borderRadius: 14, padding: space.m, borderWidth: 1, borderColor: colors.border },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: space.m,
    fontSize: font.body,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  row: { flexDirection: 'row', gap: space.s },
});
