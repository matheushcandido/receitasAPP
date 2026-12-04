import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import type { LocalPhoto } from './types';

/** O Firestore aceita até 1 MiB por documento; deixamos folga. */
const MAX_PHOTO_BASE64 = 700_000;

async function compress(uri: string, maxSide: number, quality: number) {
  const context = ImageManipulator.manipulate(uri);
  const image = await context.renderAsync();
  const { width, height } = image;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const resized = await ImageManipulator.manipulate(uri)
    .resize(width >= height ? { width: Math.round(width * scale) } : { height: Math.round(height * scale) })
    .renderAsync();
  const result = await resized.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
  return { uri: result.uri, base64: result.base64 ?? '', width: result.width, height: result.height };
}

/**
 * Reduz a foto para caber num documento do Firestore, mantendo o texto legível.
 * Começa em 1600 px / 60% e vai diminuindo até caber.
 */
export async function compressPhoto(uri: string): Promise<LocalPhoto> {
  const attempts: [number, number][] = [
    [1600, 0.6],
    [1400, 0.5],
    [1200, 0.45],
    [1000, 0.4],
  ];
  let last: LocalPhoto | undefined;
  for (const [side, quality] of attempts) {
    last = await compress(uri, side, quality);
    if (last.base64.length <= MAX_PHOTO_BASE64) return last;
  }
  throw new Error(`A foto ficou grande demais (${Math.round((last?.base64.length ?? 0) / 1024)} KB).`);
}

/** Miniatura pequena para a lista de receitas. */
export async function makeThumb(uri: string): Promise<string> {
  const thumb = await compress(uri, 240, 0.5);
  return thumb.base64;
}

export async function takePhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('Precisamos da câmera para fotografar a receita.');
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? null : result.assets[0].uri;
}

export async function pickPhotos(): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 4,
    quality: 1,
  });
  return result.canceled ? [] : result.assets.map((a) => a.uri);
}

export const toDataUri = (base64: string) => `data:image/jpeg;base64,${base64}`;
