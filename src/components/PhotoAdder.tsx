import { useState } from 'react';
import { View } from 'react-native';
import { compressPhoto, pickPhotos, takePhoto } from '../lib/images';
import { space } from '../lib/theme';
import type { LocalPhoto } from '../lib/types';
import { Button, Message } from './ui';

type Props = {
  /** Quantas fotos ainda cabem. */
  remaining: number;
  onAdd: (photos: LocalPhoto[]) => Promise<void> | void;
  cameraLabel?: string;
  disabled?: boolean;
};

/** Botões "Fotografar" e "Da galeria" que já devolvem as fotos comprimidas. */
export function PhotoAdder({ remaining, onAdd, cameraLabel = '📷 Fotografar', disabled }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function add(source: 'camera' | 'gallery') {
    setError(null);
    try {
      const uris = source === 'camera' ? [await takePhoto()].filter((u): u is string => !!u) : await pickPhotos();
      if (uris.length === 0) return;
      setBusy('Preparando a foto...');
      const compressed: LocalPhoto[] = [];
      for (const uri of uris.slice(0, remaining)) compressed.push(await compressPhoto(uri));
      setBusy('Salvando...');
      await onAdd(compressed);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (remaining <= 0) return null;
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <View style={{ flex: 1 }}>
          <Button label={cameraLabel} variant="secondary" onPress={() => add('camera')} disabled={disabled || !!busy} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="🖼️ Da galeria" variant="secondary" onPress={() => add('gallery')} disabled={disabled || !!busy} />
        </View>
      </View>
      {busy && <Message text={busy} />}
      {error && <Message text={error} tone="danger" />}
    </View>
  );
}
