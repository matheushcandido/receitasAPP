import { Link, router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NameInput } from '../components/NameInput';
import { RecipeCard } from '../components/RecipeCard';
import { Button, Message } from '../components/ui';
import { useAuth, useUser } from '../lib/auth';
import { createFolder, NO_FOLDER_ID, recipesInFolder, useFolders } from '../lib/folders';
import { normalize, useMyRecipes } from '../lib/recipes';
import { colors, font, space } from '../lib/theme';

type Tile = { id: string; name: string; emoji: string; count: number };

export default function Home() {
  const user = useUser();
  const { signOut } = useAuth();
  const { recipes, error } = useMyRecipes(user.uid);
  const folders = useFolders(user.uid);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  const term = normalize(search.trim());

  const tiles = useMemo<Tile[]>(() => {
    if (!folders || !recipes) return [];
    const list = folders.map((f) => ({
      id: f.id,
      name: f.name,
      emoji: f.emoji ?? '📁',
      count: recipesInFolder(recipes, f.id, folders).length,
    }));
    const loose = recipesInFolder(recipes, NO_FOLDER_ID, folders).length;
    if (loose > 0) list.push({ id: NO_FOLDER_ID, name: 'Sem pasta', emoji: '📥', count: loose });
    return list;
  }, [folders, recipes]);

  const found = useMemo(() => (recipes && term ? recipes.filter((r) => r.searchText.includes(term)) : []), [recipes, term]);
  const folderName = (id?: string | null) => folders?.find((f) => f.id === id)?.name ?? 'Sem pasta';

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={signOut} hitSlop={12}>
              <Text style={styles.link}>Sair</Text>
            </Pressable>
          ),
        }}
      />
      <TextInput
        style={styles.search}
        placeholder="Buscar em todas as pastas"
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />
      {error && <Message text={`Erro ao carregar: ${error}`} tone="danger" />}

      {term ? (
        <FlatList
          data={found}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ gap: space.s, paddingBottom: space.l }}
          ListEmptyComponent={<Message text="Nenhuma receita encontrada." />}
          renderItem={({ item }) => <RecipeCard recipe={item} subtitle={`📁 ${folderName(item.folderId)}`} />}
        />
      ) : (
        <FlatList
          data={tiles}
          keyExtractor={(t) => t.id}
          numColumns={2}
          columnWrapperStyle={{ gap: space.s }}
          contentContainerStyle={{ gap: space.s, paddingBottom: space.l }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={recipes === null || folders === null ? <Message text="Carregando..." /> : undefined}
          renderItem={({ item }) => (
            <Link href={{ pathname: '/folder/[id]', params: { id: item.id } }} asChild>
              <Pressable style={styles.tile}>
                <Text style={styles.tileEmoji}>{item.emoji}</Text>
                <Text style={styles.tileName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.tileCount}>
                  {item.count === 0 ? 'vazia' : item.count === 1 ? '1 receita' : `${item.count} receitas`}
                </Text>
              </Pressable>
            </Link>
          )}
          ListFooterComponent={
            folders === null ? undefined : creating ? (
              <NameInput
                placeholder="Nome da pasta (ex.: Salgados)"
                submitLabel="Criar pasta"
                onCancel={() => setCreating(false)}
                onSubmit={(name) => {
                  createFolder(user.uid, name);
                  setCreating(false);
                }}
              />
            ) : (
              <Button label="➕  Nova pasta" variant="secondary" onPress={() => setCreating(true)} />
            )
          }
        />
      )}
      <Button label="📷  Nova receita" onPress={() => router.push('/recipe/new')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.m, gap: space.m },
  link: { color: colors.primary, fontSize: font.body, fontWeight: '600' },
  search: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.m,
    fontSize: font.body,
    color: colors.text,
  },
  tile: {
    flex: 1,
    maxWidth: '50%',
    minHeight: 130,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.m,
    gap: space.xs,
    justifyContent: 'center',
  },
  tileEmoji: { fontSize: 36 },
  tileName: { fontSize: font.body, fontWeight: '800', color: colors.text },
  tileCount: { fontSize: font.small, color: colors.muted },
});
