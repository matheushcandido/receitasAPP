import { Link, router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Message } from '../components/ui';
import { useAuth, useUser } from '../lib/auth';
import { toDataUri } from '../lib/images';
import { normalize, useMyRecipes } from '../lib/recipes';
import { colors, font, space } from '../lib/theme';

export default function Home() {
  const user = useUser();
  const { signOut } = useAuth();
  const { recipes, error } = useMyRecipes(user.uid);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = normalize(search.trim());
    if (!recipes || !term) return recipes ?? [];
    return recipes.filter((r) => r.searchText.includes(term));
  }, [recipes, search]);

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
        placeholder="Buscar por nome ou ingrediente"
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />
      {error && <Message text={`Erro ao carregar: ${error}`} tone="danger" />}
      <FlatList
        data={filtered}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ gap: space.s, paddingBottom: space.l }}
        ListEmptyComponent={
          recipes === null ? (
            <Message text="Carregando..." />
          ) : (
            <Message text={search ? 'Nenhuma receita encontrada.' : 'Nenhuma receita ainda. Que tal fotografar a primeira?'} />
          )
        }
        renderItem={({ item }) => (
          <Link href={{ pathname: '/recipe/[id]', params: { id: item.id } }} asChild>
            <Pressable style={styles.card}>
              {item.thumb ? (
                <Image source={{ uri: toDataUri(item.thumb) }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Text style={{ fontSize: 28 }}>🍲</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.tags.length > 0 && <Text style={styles.cardTags}>{item.tags.join(' · ')}</Text>}
              </View>
            </Pressable>
          </Link>
        )}
      />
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: space.s,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 72, height: 72, borderRadius: 10 },
  thumbEmpty: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: font.body, fontWeight: '700', color: colors.text },
  cardTags: { fontSize: font.small, color: colors.muted, marginTop: 2 },
});
