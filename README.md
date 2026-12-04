# Caderno de Receitas

App para digitalizar receitas de papel: tira foto, a IA transcreve para título, ingredientes e modo de preparo, e a receita fica guardada com a foto original. Android e iOS, só por convite, custo zero.

## Como funciona (e por que é grátis)

| Parte | Serviço | Limite gratuito |
| --- | --- | --- |
| Login | Firebase Auth com Google | sem custo |
| Receitas e fotos | Cloud Firestore (plano Spark) | 1 GiB guardado, 50 mil leituras e 20 mil gravações por dia |
| Transcrição | Firebase AI Logic + Gemini Developer API (nível gratuito) | limite diário por modelo, veja no [AI Studio](https://aistudio.google.com/rate-limit) |
| Build do APK | EAS Build (plano free) | builds limitadas por mês, na fila gratuita |

- **Nada aqui pede cartão.** O projeto Firebase fica no plano Spark. Não use Firebase Storage nem Cloud Functions: os dois exigem o plano Blaze.
- **Fotos no Firestore.** Cada foto é comprimida no celular (até 1600 px, JPEG ~60%) e salva em `recipes/{id}/photos/{fotoId}` como base64, abaixo do limite de 1 MiB por documento. Uma foto ocupa uns 150 a 300 KB, então o 1 GiB grátis comporta alguns milhares de fotos. A lista usa uma miniatura de ~10 KB guardada na própria receita.
- **IA no nível gratuito.** No plano Spark, o AI Logic só usa o nível gratuito do Gemini: se o limite do dia acabar, o app avisa e a receita pode ser digitada à mão. Nunca gera cobrança. No nível gratuito o Google pode usar os dados enviados para melhorar os produtos dele, então evite fotografar dados pessoais junto com a receita.

## Modelo de dados

```
allowlist/{email}            convites (só editado pelo console)
users/{uid}                  perfil: nome, e-mail, foto (para compartilhar no futuro)
recipes/{recipeId}           ownerId, sharedWith[], title, ingredients[], steps[], tags[], thumb, ...
recipes/{recipeId}/photos/{photoId}   ownerId, data (base64), width, height, order
```

Cada receita tem um dono (`ownerId`). O campo `sharedWith` (lista de UIDs) já está nas regras: quem estiver nele pode ler a receita e as fotos, mas só o dono edita ou apaga. Falta só a tela de compartilhar.

## Configuração (uma vez)

### 1. Firebase
1. Crie um projeto em <https://console.firebase.google.com> (pode desativar o Google Analytics). Ele já nasce no plano Spark.
2. **Authentication** > Começar > Método de login > **Google** > ativar. Anote o *ID do cliente da Web* (Web client ID).
3. **Firestore Database** > Criar banco de dados (modo produção, região `southamerica-east1`).
4. **Adicionar app Android** com o pacote `com.matheus.receitas`. Coloque a impressão digital **SHA-1** (veja o passo 3). Baixe `google-services.json` para a raiz do projeto.
5. **Adicionar app iOS** com o bundle `com.matheus.receitas`. Baixe `GoogleService-Info.plist` para a raiz do projeto.
6. **AI Logic** (menu Build > AI Logic) > Começar > escolha **Gemini Developer API**. Não vincule faturamento.
7. **App Check**: registre o app Android (Play Integrity) e o iOS (App Attest). Em *Manage debug tokens*, crie um token e guarde. O AI Logic exige App Check.
8. Convites: em Firestore, crie a coleção `allowlist` e um documento por pessoa, com o **ID = e-mail em minúsculas** (ex.: `maria@gmail.com`). O conteúdo pode ser vazio.

### 2. Regras e índices do Firestore
```bash
cd firebase
npm install
npx firebase login
npx firebase use --add          # escolha o projeto criado
npm run test:rules               # 23 testes das regras no emulador (precisa de Java)
npm run deploy:rules
```

### 3. Variáveis e build
```bash
npm install
cp .env.example .env             # preencha o Web client ID e o token de debug do App Check
npx eas-cli@latest login         # conta Expo gratuita
npx eas-cli@latest init
npx eas-cli@latest credentials   # Android > mostra o SHA-1 para colar no Firebase (passo 1.4)
```

O EAS não lê o `.env` local nem os arquivos do Firebase que estão no `.gitignore`. Cadastre-os como variáveis do EAS (confira as opções com `npx eas-cli@latest env:create --help`):
```bash
npx eas-cli@latest env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment preview --environment development
npx eas-cli@latest env:create --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value <id> --environment preview --environment development
npx eas-cli@latest env:create --name EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN --value <token> --environment preview --environment development
```

- **APK de desenvolvimento** (para testar com recarga ao vivo): `npx eas-cli@latest build -p android --profile development`, instale no celular e rode `npm start`.
- **APK para a sua mãe**: `npm run build:apk`. O link do EAS baixa o APK, é só instalar no Android.

### Sobre App Check e instalação fora da Play Store
O Play Integrity costuma recusar apps instalados fora da Play Store, e publicar lá custa uma taxa única de US$ 25. Para ficar no custo zero, o APK usa o provedor **debug** com um token registrado no console (`EXPO_PUBLIC_APPCHECK_ANDROID_PROVIDER=debug`). É seguro o bastante para um app de família: no pior caso, alguém que extraísse o token gastaria a cota gratuita do dia, sem gerar cobrança. Se um dia publicar na Play Store, troque para `playIntegrity`.

### iOS
O código já funciona no iOS, mas instalar no iPhone exige conta Apple Developer (US$ 99/ano) ou um Mac com Xcode (a assinatura gratuita vale 7 dias). Fica para quando precisar.

## Estrutura

```
src/app/            telas (Expo Router)
  login.tsx         entrar com Google
  index.tsx         lista e busca
  recipe/new.tsx    fotografar, transcrever, revisar e salvar
  recipe/[id].tsx   ver receita e foto original
  recipe/edit/[id]  editar
src/lib/            firebase, login + allowlist, receitas, imagens, transcrição
firebase/           regras, índices e testes das regras
```

Comandos úteis: `npm run typecheck`, `npm start`.
