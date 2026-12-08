import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from './firebase';
import { makeThumb } from './images';
import type { LocalPhoto, Recipe, RecipeFields, RecipePhoto } from './types';

/** Máximo de fotos do prato por receita (cada uma ocupa até ~700 KB no Firestore). */
export const MAX_DISH_PHOTOS = 4;

const recipesCol = collection(db, 'recipes');

export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function buildSearchText(f: RecipeFields) {
  return normalize([f.title, ...f.tags, ...f.ingredients].join(' '));
}

function cleanFields(f: RecipeFields) {
  return {
    title: f.title.trim(),
    ingredients: f.ingredients.map((s) => s.trim()).filter(Boolean),
    steps: f.steps.map((s) => s.trim()).filter(Boolean),
    servings: f.servings?.trim() || null,
    prepTime: f.prepTime?.trim() || null,
    notes: f.notes?.trim() || null,
    tags: f.tags.map((s) => s.trim().toLowerCase()).filter(Boolean),
    folderId: f.folderId ?? null,
  };
}

/** Receitas da própria pessoa, em tempo real (funciona offline com o cache do Firestore). */
export function useMyRecipes(uid: string) {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const q = query(recipesCol, where('ownerId', '==', uid), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setRecipes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Recipe, 'id'>) }))),
      (e) => setError(e.message),
    );
  }, [uid]);
  return { recipes, error };
}

export function useRecipe(id: string) {
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(undefined);
  useEffect(() => {
    return onSnapshot(
      doc(db, 'recipes', id),
      (snap) => setRecipe(snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Recipe, 'id'>) } : null),
      () => setRecipe(null),
    );
  }, [id]);
  return recipe;
}

/** Fotos em tempo real, para as fotos do prato aparecerem assim que forem adicionadas. */
export function useRecipePhotos(id: string) {
  const [photos, setPhotos] = useState<RecipePhoto[]>([]);
  useEffect(() => {
    return onSnapshot(
      query(collection(db, 'recipes', id, 'photos'), orderBy('order')),
      (snap) => setPhotos(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecipePhoto, 'id'>) }))),
      () => setPhotos([]),
    );
  }, [id]);
  return photos;
}

type Batch = ReturnType<typeof writeBatch>;

/** Põe as fotos do prato no lote e devolve a miniatura da primeira. */
async function addDishPhotosToBatch(batch: Batch, recipeId: string, ownerId: string, photos: LocalPhoto[], firstOrder: number) {
  let firstThumb: string | null = null;
  for (const [i, p] of photos.entries()) {
    const thumb = await makeThumb(p.uri);
    firstThumb ??= thumb;
    batch.set(doc(collection(db, 'recipes', recipeId, 'photos')), {
      ownerId,
      kind: 'dish',
      data: p.base64,
      thumb,
      width: p.width,
      height: p.height,
      order: firstOrder + i,
      createdAt: serverTimestamp(),
    });
  }
  return firstThumb;
}

/**
 * Cria a receita e suas fotos num único lote.
 * Cada foto vai num documento separado para não estourar o limite de 1 MiB.
 */
export async function createRecipe(
  owner: { uid: string; displayName: string | null },
  fields: RecipeFields,
  photos: LocalPhoto[],
  thumb?: string,
  dishPhotos: LocalPhoto[] = [],
) {
  const ref = doc(recipesCol);
  const batch = writeBatch(db);
  const dishThumb = await addDishPhotosToBatch(batch, ref.id, owner.uid, dishPhotos, photos.length);
  batch.set(ref, {
    ...cleanFields(fields),
    ownerId: owner.uid,
    ownerName: owner.displayName ?? '',
    sharedWith: [],
    thumb: thumb ?? null,
    photoCount: photos.length,
    dishThumb,
    dishCount: dishPhotos.length,
    searchText: buildSearchText(fields),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  photos.forEach((p, order) => {
    batch.set(doc(collection(db, 'recipes', ref.id, 'photos')), {
      ownerId: owner.uid,
      kind: 'recipe',
      data: p.base64,
      width: p.width,
      height: p.height,
      order,
      createdAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return ref.id;
}

export async function updateRecipe(id: string, fields: RecipeFields) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'recipes', id), {
    ...cleanFields(fields),
    searchText: buildSearchText(fields),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Adiciona fotos do prato pronto a uma receita já salva. */
export async function addDishPhotos(recipe: Recipe, existing: RecipePhoto[], photos: LocalPhoto[]) {
  const batch = writeBatch(db);
  const nextOrder = existing.reduce((max, p) => Math.max(max, p.order + 1), 0);
  const thumb = await addDishPhotosToBatch(batch, recipe.id, recipe.ownerId, photos, nextOrder);
  const hasDish = existing.some((p) => p.kind === 'dish');
  batch.update(doc(db, 'recipes', recipe.id), {
    dishCount: increment(photos.length),
    ...(hasDish ? {} : { dishThumb: thumb }),
  });
  await batch.commit();
}

/** Remove uma foto do prato. Se era a miniatura da lista, passa para a próxima foto do prato. */
export async function deleteDishPhoto(recipe: Recipe, photos: RecipePhoto[], photo: RecipePhoto) {
  const remaining = photos.filter((p) => p.kind === 'dish' && p.id !== photo.id);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'recipes', recipe.id, 'photos', photo.id));
  batch.update(doc(db, 'recipes', recipe.id), {
    dishCount: remaining.length,
    dishThumb: remaining[0]?.thumb ?? null,
  });
  await batch.commit();
}

export async function deleteRecipe(id: string) {
  const photos = await getDocs(collection(db, 'recipes', id, 'photos'));
  const batch = writeBatch(db);
  photos.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  await deleteDoc(doc(db, 'recipes', id));
}
