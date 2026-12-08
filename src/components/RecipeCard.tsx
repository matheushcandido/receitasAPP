import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { toDataUri } from '../lib/images';
import { colors, font, space } from '../lib/theme';
import type { Recipe } from '../lib/types';

export function RecipeCard({ recipe, subtitle }: { recipe: Recipe; subtitle?: string }) {
  const thumb = recipe.dishThumb || recipe.thumb;
  const detail = subtitle ?? (recipe.tags.length > 0 ? recipe.tags.join(' · ') : undefined);
  return (
    <Link href={{ pathname: '/recipe/[id]', params: { id: recipe.id } }} asChild>
      <Pressable style={styles.card}>
        {thumb ? (
          <Image source={{ uri: toDataUri(thumb) }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Text style={{ fontSize: 28 }}>🍲</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {recipe.title}
          </Text>
          {detail && <Text style={styles.cardTags}>{detail}</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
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
