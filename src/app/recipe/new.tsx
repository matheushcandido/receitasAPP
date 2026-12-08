import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PhotoAdder } from '../../components/PhotoAdder';
import { RecipeForm } from '../../components/RecipeForm';
import { Button, Message } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { compressPhoto, makeThumb, pickPhotos, takePhoto } from '../../lib/images';
import { createRecipe, MAX_DISH_PHOTOS } from '../../lib/recipes';
import { colors, font, space } from '../../lib/theme';
import { transcribeErrorMessage, transcribeRecipe } from '../../lib/transcribe';
import type { LocalPhoto, RecipeFields } from '../../lib/types';

const EMPTY: RecipeFields = { title: '', ingredients: [], steps: [], tags: [] };
const MAX_PHOTOS = 4;

type Step = 'photos' | 'review';

export default function NewRecipe() {
  const user = useUser();
  // Vindo de dentro de uma pasta, a receita já nasce nela.
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [dishPhotos, setDishPhotos] = useState<LocalPhoto[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('photos');
  const [fields, setFields] = useState<RecipeFields>({ ...EMPTY, folderId: folderId ?? null });
  // Muda a chave do formulário para ele recarregar quando a IA preencher os campos.
  const [formKey, setFormKey] = useState(0);

  async function addPhotos(source: 'camera' | 'gallery') {
    setError(null);
    try {
      const uris = source === 'camera' ? [await takePhoto()].filter((u): u is string => !!u) : await pickPhotos();
      if (uris.length === 0) return;
      setBusy('Preparando a foto...');
      const compressed: LocalPhoto[] = [];
      for (const uri of uris.slice(0, MAX_PHOTOS - photos.length)) compressed.push(await compressPhoto(uri));
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function transcribe() {
    setError(null);
    setBusy('Lendo a receita... isso leva alguns segundos.');
    try {
      setFields({ ...(await transcribeRecipe(photos)), folderId: fields.folderId });
      setFormKey((k) => k + 1);
      setStep('review');
    } catch (e) {
      setError(transcribeErrorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function save(values: RecipeFields) {
    const thumb = photos[0] ? await makeThumb(photos[0].uri) : undefined;
    const id = await createRecipe(user, values, photos, thumb, dishPhotos);
    router.replace({ pathname: '/recipe/[id]', params: { id } });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>1. Fotos da receita</Text>
        {photos.length > 0 && (
          <ScrollView horizontal contentContainerStyle={{ gap: space.s }}>
            {photos.map((p, i) => (
              <Pressable key={p.uri} onLongPress={() => setPhotos((prev) => prev.filter((_, j) => j !== i))}>
                <Image source={{ uri: p.uri }} style={styles.photo} />
              </Pressable>
            ))}
          </ScrollView>
        )}
        {photos.length > 0 && <Text style={styles.hint}>Segure uma foto para removê-la.</Text>}
        {photos.length < MAX_PHOTOS && (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button label="📷 Fotografar" variant="secondary" onPress={() => addPhotos('camera')} disabled={!!busy} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="🖼️ Da galeria" variant="secondary" onPress={() => addPhotos('gallery')} disabled={!!busy} />
            </View>
          </View>
        )}
        {step === 'photos' && (
          <View style={{ gap: space.s }}>
            <Button label="✨ Ler receita com IA" onPress={transcribe} disabled={photos.length === 0 || !!busy} />
            <Button label="Digitar à mão" variant="secondary" onPress={() => setStep('review')} disabled={!!busy} />
          </View>
        )}
        {busy && <Message text={busy} />}
        {error && <Message text={error} tone="danger" />}

        {step === 'review' && (
          <>
            <Text style={styles.heading}>2. Fotos do prato pronto</Text>
            <Text style={styles.hint}>Opcional. A primeira foto do prato aparece na lista de receitas.</Text>
            {dishPhotos.length > 0 && (
              <ScrollView horizontal contentContainerStyle={{ gap: space.s }}>
                {dishPhotos.map((p, i) => (
                  <Pressable key={p.uri} onLongPress={() => setDishPhotos((prev) => prev.filter((_, j) => j !== i))}>
                    <Image source={{ uri: p.uri }} style={styles.dish} />
                  </Pressable>
                ))}
              </ScrollView>
            )}
            {dishPhotos.length > 0 && <Text style={styles.hint}>Segure uma foto para removê-la.</Text>}
            <PhotoAdder
              cameraLabel="📷 Fotografar prato"
              remaining={MAX_DISH_PHOTOS - dishPhotos.length}
              onAdd={(added) => setDishPhotos((prev) => [...prev, ...added])}
            />

            <Text style={styles.heading}>3. Confira e salve</Text>
            {photos.length > 0 && fields.title !== '' && (
              <Text style={styles.hint}>A IA pode errar. Confira as quantidades antes de salvar.</Text>
            )}
            <RecipeForm key={formKey} initial={fields} submitLabel="Salvar receita" onSubmit={save} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: space.m, gap: space.m, paddingBottom: 48 },
  heading: { fontSize: font.title, fontWeight: '800', color: colors.text },
  hint: { fontSize: font.small, color: colors.muted },
  row: { flexDirection: 'row', gap: space.s },
  dish: { width: 160, height: 160, borderRadius: 10, backgroundColor: colors.border },
  photo: { width: 120, height: 160, borderRadius: 10, backgroundColor: colors.border },
});
