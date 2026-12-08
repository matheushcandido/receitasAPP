import type { Timestamp } from '@react-native-firebase/firestore';

/** Campos estruturados de uma receita (o que a IA preenche e a pessoa revisa). */
export type RecipeFields = {
  title: string;
  ingredients: string[];
  steps: string[];
  servings?: string;
  prepTime?: string;
  notes?: string;
  tags: string[];
  /** Pasta em `users/{uid}/folders/{folderId}`. Sem pasta = null (receitas antigas). */
  folderId?: string | null;
};

/** Documento em `users/{uid}/folders/{folderId}`: pastas são pessoais de cada usuária. */
export type Folder = {
  id: string;
  name: string;
  emoji?: string;
};

/** Documento em `recipes/{recipeId}`. */
export type Recipe = RecipeFields & {
  id: string;
  /** Dono da receita: só ele edita ou apaga. */
  ownerId: string;
  ownerName?: string;
  /** UIDs com quem a receita foi compartilhada (reservado para o futuro). */
  sharedWith: string[];
  /** Miniatura JPEG em base64 (~10 KB), para a lista carregar rápido. */
  thumb?: string;
  photoCount: number;
  /** Texto em minúsculas e sem acento, para a busca. */
  searchText: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

/** Documento em `recipes/{recipeId}/photos/{photoId}`. */
export type RecipePhoto = {
  id: string;
  ownerId: string;
  /** JPEG comprimido em base64 (sem o prefixo data:). */
  data: string;
  width: number;
  height: number;
  order: number;
};

/** Foto comprimida ainda não salva. */
export type LocalPhoto = {
  uri: string;
  base64: string;
  width: number;
  height: number;
};
