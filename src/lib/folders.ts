import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from './firebase';
import type { Folder, Recipe } from './types';

/** Pastas criadas na primeira vez que a pessoa abre o app. Ids fixos para não duplicar. */
const DEFAULT_FOLDERS: Folder[] = [
  { id: 'bolos', name: 'Bolos', emoji: '🎂' },
  { id: 'doces', name: 'Doces', emoji: '🍬' },
  { id: 'paes', name: 'Pães', emoji: '🍞' },
];

/** Pasta "virtual" para receitas sem pasta (ou cuja pasta foi apagada). Não existe no Firestore. */
export const NO_FOLDER_ID = 'sem-pasta';

const foldersCol = (uid: string) => collection(db, 'users', uid, 'folders');

/**
 * Cria as pastas padrão uma única vez por pessoa. A marca `foldersSeeded` no perfil
 * impede que voltem depois de ela apagar alguma de propósito.
 */
async function seedDefaultFolders(uid: string) {
  const profile = doc(db, 'users', uid);
  const snap = await getDoc(profile);
  if (snap.data()?.foldersSeeded) return;
  const batch = writeBatch(db);
  for (const f of DEFAULT_FOLDERS) {
    batch.set(doc(foldersCol(uid), f.id), { name: f.name, emoji: f.emoji, createdAt: serverTimestamp() });
  }
  batch.set(profile, { foldersSeeded: true }, { merge: true });
  await batch.commit();
}

export function useFolders(uid: string) {
  const [folders, setFolders] = useState<Folder[] | null>(null);
  useEffect(() => {
    seedDefaultFolders(uid).catch(() => {});
    return onSnapshot(
      foldersCol(uid),
      (snap) =>
        setFolders(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Folder, 'id'>) }))
            .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })),
        ),
      () => setFolders([]),
    );
  }, [uid]);
  return folders;
}

/** Receitas da pasta. Em "Sem pasta" entram também as de pastas que não existem mais. */
export function recipesInFolder(recipes: Recipe[], folderId: string, folders: Folder[]) {
  if (folderId !== NO_FOLDER_ID) return recipes.filter((r) => r.folderId === folderId);
  const ids = new Set(folders.map((f) => f.id));
  return recipes.filter((r) => !r.folderId || !ids.has(r.folderId));
}

export function cleanFolderName(name: string) {
  return name.trim().replace(/\s+/g, ' ').slice(0, 50);
}

export function createFolder(uid: string, name: string) {
  const ref = doc(foldersCol(uid));
  // Sem await: com o cache offline a pasta aparece na hora, mesmo sem internet.
  writeBatch(db)
    .set(ref, { name: cleanFolderName(name), emoji: '📁', createdAt: serverTimestamp() })
    .commit()
    .catch(() => {});
  return ref.id;
}

export async function renameFolder(uid: string, folderId: string, name: string) {
  await updateDoc(doc(foldersCol(uid), folderId), { name: cleanFolderName(name) });
}

/** Apaga a pasta. As receitas dela não são apagadas: vão para "Sem pasta". */
export async function deleteFolder(uid: string, folderId: string, recipeIds: string[]) {
  const batch = writeBatch(db);
  for (const id of recipeIds) batch.update(doc(db, 'recipes', id), { folderId: null });
  await batch.commit();
  await deleteDoc(doc(foldersCol(uid), folderId));
}
