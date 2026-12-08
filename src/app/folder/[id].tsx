import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NameInput } from '../../components/NameInput';
import { RecipeCard } from '../../components/RecipeCard';
import { Button, Message } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { deleteFolder, NO_FOLDER_ID, recipesInFolder, renameFolder, useFolders } from '../../lib/folders';
import { useMyRecipes } from '../../lib/recipes';
import { colors, font, space } from '../../lib/theme';

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const { recipes } = useMyRecipes(user.uid);
  const folders = useFolders(user.uid);
  const [renaming, setRenaming] = useState(false);

  if (!recipes || !folders) return <Message text="Carregando..." />;

  const isLoose = id === NO_FOLDER_ID;
  const folder = folders.find((f) => f.id === id);
  if (!isLoose && !folder) return <Message text="Esta pasta não existe mais." tone="danger" />;

  const items = recipesInFolder(recipes, id, folders);
  const title = isLoose ? 'Sem pasta' : folder!.name;

  function confirmDelete() {
    const extra =
      items.length === 0
        ? ''
        : items.length === 1
          ? ' A receita dela não será apagada: vai para "Sem pasta".'
          : ` As ${items.length} receitas dela não serão apagadas: vão para "Sem pasta".`;
    Alert.alert(`Apagar a pasta "${title}"?`, extra.trim() || undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar pasta',
        style: 'destructive',
        onPress: async () => {
          router.back();
          await deleteFolder(
            user.uid,
            id,
            items.map((r) => r.id),
          ).catch((e) => Alert.alert('Não foi possível apagar', (e as Error).message));
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen
        options={{
          title,
          headerRight: isLoose
            ? undefined
            : () => (
                <Pressable onPress={() => setRenaming(true)} hitSlop={12}>
                  <Text style={styles.link}>Renomear</Text>
                </Pressable>
              ),
        }}
      />
      {renaming && (
        <NameInput
          initial={folder!.name}
          placeholder="Nome da pasta"
          submitLabel="Salvar"
          onCancel={() => setRenaming(false)}
          onSubmit={(name) => {
            setRenaming(false);
            renameFolder(user.uid, id, name).catch(() => {});
          }}
        />
      )}
      {isLoose && <Message text="Para mover uma receita, abra ela, toque em Editar e escolha a pasta." />}
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ gap: space.s, paddingBottom: space.l }}
        ListEmptyComponent={<Message text="Nenhuma receita nesta pasta ainda." />}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
        ListFooterComponent={
          isLoose ? undefined : (
            <View style={{ marginTop: space.l }}>
              <Button label="Apagar pasta" variant="danger" onPress={confirmDelete} />
            </View>
          )
        }
      />
      <Button
        label="📷  Nova receita aqui"
        onPress={() => router.push({ pathname: '/recipe/new', params: isLoose ? {} : { folderId: id } })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.m, gap: space.m },
  link: { color: colors.primary, fontSize: font.body, fontWeight: '600' },
});
