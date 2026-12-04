import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Message } from '../components/ui';
import { useAuth } from '../lib/auth';
import { colors, font, space } from '../lib/theme';

export default function Login() {
  const auth = useAuth();
  const error = auth.status === 'signedOut' ? auth.error : undefined;
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.hero}>
        <Text style={styles.emoji}>📖</Text>
        <Text style={styles.title}>Caderno de Receitas</Text>
        <Text style={styles.subtitle}>Suas receitas de papel, guardadas no celular.</Text>
      </View>
      <View style={{ gap: space.m }}>
        <Button label="Entrar com Google" onPress={auth.signIn} />
        {error && <Message text={error} tone="danger" />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.l, justifyContent: 'space-between' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s },
  emoji: { fontSize: 64 },
  title: { fontSize: font.big, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: font.body, color: colors.muted, textAlign: 'center' },
});
