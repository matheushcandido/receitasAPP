import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { RecipeForm } from '../../../components/RecipeForm';
import { Message } from '../../../components/ui';
import { updateRecipe, useRecipe } from '../../../lib/recipes';
import { space } from '../../../lib/theme';

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useRecipe(id);

  if (recipe === undefined) return <Message text="Carregando..." />;
  if (recipe === null) return <Message text="Receita não encontrada." tone="danger" />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space.m, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <RecipeForm
          initial={recipe}
          submitLabel="Salvar alterações"
          onSubmit={async (fields) => {
            await updateRecipe(id, fields);
            router.back();
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
