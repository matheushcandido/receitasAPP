import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PhotoAdder } from '../../components/PhotoAdder';
import { Button, Message } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { toDataUri } from '../../lib/images';
import { addDishPhotos, deleteDishPhoto, deleteRecipe, MAX_DISH_PHOTOS, useRecipe, useRecipePhotos } from '../../lib/recipes';
import { colors, font, space } from '../../lib/theme';
import type { RecipePhoto } from '../../lib/types';

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const recipe = useRecipe(id);
  const photos = useRecipePhotos(id);
  const { width } = useWindowDimensions();

  if (recipe === undefined) return <Message text="Carregando..." />;
  if (recipe === null) return <Message text="Receita não encontrada." tone="danger" />;

  const isOwner = recipe.ownerId === user.uid;
  const dishPhotos = photos.filter((p) => p.kind === 'dish');
  const recipePhotos = photos.filter((p) => p.kind !== 'dish');
  const fullWidth = width - space.m * 2;

  function confirmDeleteDish(photo: RecipePhoto) {
    Alert.alert('Remover esta foto do prato?', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => deleteDishPhoto(recipe!, photos, photo).catch((e) => Alert.alert('Erro', (e as Error).message)),
      },
    ]);
  }

  function confirmDelete() {
    Alert.alert('Apagar receita?', `"${recipe!.title}" será apagada para sempre.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          await deleteRecipe(id);
          router.back();
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: isOwner
            ? () => (
                <Pressable onPress={() => router.push({ pathname: '/recipe/edit/[id]', params: { id } })} hitSlop={12}>
                  <Text style={styles.link}>Editar</Text>
                </Pressable>
              )
            : undefined,
        }}
      />
      <Text style={styles.title}>{recipe.title}</Text>
      {(recipe.servings || recipe.prepTime) && (
        <Text style={styles.meta}>{[recipe.servings, recipe.prepTime].filter(Boolean).join(' · ')}</Text>
      )}

      {(dishPhotos.length > 0 || isOwner) && (
        <View style={styles.section}>
          <Text style={styles.heading}>Prato pronto</Text>
          {dishPhotos.map((p) => (
            <Pressable key={p.id} onLongPress={isOwner ? () => confirmDeleteDish(p) : undefined}>
              <Image
                source={{ uri: toDataUri(p.data) }}
                style={{ width: fullWidth - space.m * 2, height: ((fullWidth - space.m * 2) * p.height) / p.width, borderRadius: 10 }}
                resizeMode="cover"
              />
            </Pressable>
          ))}
          {isOwner && dishPhotos.length > 0 && <Text style={styles.hint}>Segure uma foto para removê-la.</Text>}
          {isOwner && dishPhotos.length === 0 && <Text style={styles.hint}>Fotografe o prato quando ficar pronto.</Text>}
          {isOwner && (
            <PhotoAdder
              cameraLabel="📷 Fotografar prato"
              remaining={MAX_DISH_PHOTOS - dishPhotos.length}
              onAdd={(added) => addDishPhotos(recipe, photos, added)}
            />
          )}
        </View>
      )}

      {recipe.ingredients.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading}>Ingredientes</Text>
          {recipe.ingredients.map((item, i) => (
            <Text key={i} style={styles.body}>
              • {item}
            </Text>
          ))}
        </View>
      )}

      {recipe.steps.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading}>Modo de preparo</Text>
          {recipe.steps.map((item, i) => (
            <Text key={i} style={styles.body}>
              {i + 1}. {item}
            </Text>
          ))}
        </View>
      )}

      {recipe.notes ? (
        <View style={styles.section}>
          <Text style={styles.heading}>Observações</Text>
          <Text style={styles.body}>{recipe.notes}</Text>
        </View>
      ) : null}

      {recipePhotos.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading}>Receita original</Text>
          {recipePhotos.map((p) => (
            <Image
              key={p.id}
              source={{ uri: toDataUri(p.data) }}
              style={{ width: width - space.m * 2, height: ((width - space.m * 2) * p.height) / p.width, borderRadius: 10 }}
              resizeMode="contain"
            />
          ))}
        </View>
      )}

      {isOwner && <Button label="Apagar receita" variant="danger" onPress={confirmDelete} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: space.m, gap: space.m, paddingBottom: 48 },
  link: { color: colors.primary, fontSize: font.body, fontWeight: '600' },
  title: { fontSize: font.big, fontWeight: '800', color: colors.text },
  meta: { fontSize: font.body, color: colors.muted },
  section: { gap: space.s, backgroundColor: colors.card, borderRadius: 14, padding: space.m },
  heading: { fontSize: font.title, fontWeight: '700', color: colors.primary },
  hint: { fontSize: font.small, color: colors.muted },
  body: { fontSize: font.body, lineHeight: 26, color: colors.text },
});
