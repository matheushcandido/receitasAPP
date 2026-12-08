import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from './firebase';
import type { LocalPhoto, Recipe, RecipeFields, RecipePhoto } from './types';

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

export function useRecipePhotos(id: string) {
  const [photos, setPhotos] = useState<RecipePhoto[]>([]);
  useEffect(() => {
    getDocs(query(collection(db, 'recipes', id, 'photos'), orderBy('order')))
      .then((snap) => setPhotos(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecipePhoto, 'id'>) }))))
      .catch(() => setPhotos([]));
  }, [id]);
  return photos;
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
) {
  const ref = doc(recipesCol);
  const batch = writeBatch(db);
  batch.set(ref, {
    ...cleanFields(fields),
    ownerId: owner.uid,
    ownerName: owner.displayName ?? '',
    sharedWith: [],
    thumb: thumb ?? null,
    photoCount: photos.length,
    searchText: buildSearchText(fields),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  photos.forEach((p, order) => {
    batch.set(doc(collection(db, 'recipes', ref.id, 'photos')), {
      ownerId: owner.uid,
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

export async function deleteRecipe(id: string) {
  const photos = await getDocs(collection(db, 'recipes', id, 'photos'));
  const batch = writeBatch(db);
  photos.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  await deleteDoc(doc(db, 'recipes', id));
}
