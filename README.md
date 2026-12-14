# 🎲 Roleta dos jogos

App web para buscar, filtrar e sortear jogos de tabuleiro da sua coleção. Usa Nunito e Material Symbols Rounded incorporados ao app.

## Como rodar

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

Para gerar a versão final (pasta `dist/`):

```bash
npm run build
npm run preview
npm test            # valida persistência, filtros e integração com respostas simuladas
```

### Acessar de outro dispositivo na mesma rede

Com `npm run dev` rodando, abra no celular (mesmo Wi-Fi): `http://SEU_IP:5173`
(ex.: `http://192.168.0.59:5173`). Se não abrir, libere a porta no Firewall do Windows
(marque "Redes privadas" no aviso do Node, ou crie uma regra de entrada para a porta 5173).

## App Android (APK)

O projeto já está configurado com **Capacitor** (pasta `android/`). As capas ficam
embarcadas no APK (funcionam offline) e a busca na Ludopedia usa requisição nativa.
O APK atual requer **Android 9 ou superior**.

Para atualizar uma instalação feita com o APK oficial anterior, exporte um **Backup**
no app e instale o APK da release `app` por cima da versão atual. A linhagem de
certificados Android v3 permite trocar a chave de assinatura preservando os dados.
O GitHub Actions verifica a atualização no emulador antes de publicar o APK.

### Opção A — Build na nuvem (sem instalar nada)

Há um workflow do GitHub Actions em `.github/workflows/android.yml`. Suba o projeto
para um repositório no GitHub e:

1. Vá em **Actions → Build Android APK → Run workflow** (ou faça um push na `main`).
2. Ao terminar, baixe o APK em **Artifacts → roleta-tabuleiro-apk**.
3. Transfira para o celular e instale (permita "fontes desconhecidas").

### Opção B — Build local

Use **Node.js 22**, **JDK 21** e **Android Studio** (ou o Android SDK com `ANDROID_HOME`).

```bash
npm run android      # build web + sync + abre no Android Studio (Run ▶ gera/instala o app)
# ou, por linha de comando (gera APK de debug):
npm run apk
# APK em: android/app/build/outputs/apk/debug/app-debug.apk
```

Sempre que mudar o código web, rode `npm run sync` antes de gerar o APK de novo.
Para atualizar a instalação oficial, use o APK assinado do GitHub. Os builds locais
de debug usam a chave de desenvolvimento do Android.

Para gerar novamente o símbolo da web, os ícones do launcher e a tela de abertura
a partir de `assets/roleta-source.png`, rode `npm run icons`.

### Assinatura de distribuição

O workflow usa os segredos do GitHub Actions `ROLETA_ANDROID_KEYSTORE` (PKCS#12
em Base64, alias `roleta`) e `ROLETA_ANDROID_KEY_PASSWORD`. O arquivo público
`android/roleta.lineage` contém os certificados e a prova de rotação. A chave
antiga saiu da versão atual do código. A linhagem permite atualizar as instalações
assinadas com ela e bloqueia a volta a essa assinatura após a migração.

## Funcionalidades

- **Busca** por nome, estilo, editora e palavras-chave (campo no topo).
- **Filtros** (botão ⚙ Filtros) por:
  - Categoria / estilo (Party, Cooperativo, Família, Cartas, Dedução…)
  - Tipo (Base / Expansão)
  - Nº de jogadores
  - Duração máxima
  - Idade do jogador mais novo
  - Só favoritos ⭐
- **Ordenação** por nota, ranking Ludopedia, nome ou duração.
- **Lista** com foto + informações principais de cada jogo.
- **🎡 Roleta**: sorteia um jogo da lista e da busca atuais. Na coleção, o resultado permite registrar uma partida. Nos desejos, ele abre a ficha do jogo.
- **Adicionar / editar / excluir** jogos (✎ e 🗑 nos cards, "+ Adicionar" no topo).
  - Ao adicionar, digite o nome e clique **🔎 Ludopedia** para buscar automaticamente
    capa, nota, ranking, idade, tempo e nº de jogadores direto da Ludopedia.
- **Clicar no jogo** abre os detalhes completos em um pop-up.
- **Histórico de partidas** (📜): botão "🎲 Joguei" registra a partida; veja contagem por jogo e quais ainda não jogou.
- Os dados ficam no aparelho (`localStorage`). Um backup antigo da Roleta pode ser restaurado pelo mesmo botão **Backup**.
- **💾 Backup**: exporta/importa todos os seus dados (jogos, favoritos, histórico) em um
  arquivo JSON. Guarde-o no Drive/e-mail para **não perder nada ao reinstalar o app** ou
  trocar de aparelho. No Android o backup automático do Google também está habilitado.

A busca e a consulta de preços da Ludopedia funcionam no APK e em `npm run dev`. Para habilitá-las
em uma hospedagem web, configure um proxy para a Ludopedia e informe seu endereço em `VITE_LUDOPEDIA_PROXY` no build.

## Capas e fichas da Ludopedia

As capas da coleção inicial já estão em `public/capas/` e funcionam offline. Para buscar as capas que faltam:

```bash
npm run enrich
```

Use `npm run enrich -- --force` para atualizar também as capas que já existem.

Enquanto não houver imagem, o card mostra um **placeholder colorido** com a inicial do jogo.
Você também pode colar uma **URL de imagem** manualmente ao editar qualquer jogo.

## Atualizar a base a partir do JSON original

O app parte de `src/data/games.json`, gerado do seu arquivo:

```bash
node scripts/build-data.mjs jogos_de_tabuleiro.json
```

O comando recria a base a partir do arquivo original. Use `npm run enrich` para baixar as capas da base recriada.

## Estrutura

```
src/
  data/games.json        # sua coleção (base do app)
  lib/                    # helpers + persistência (localStorage)
  components/             # GameCard, Filters, Roleta, Formulário, Histórico
  App.jsx                 # tela principal
scripts/
  build-data.mjs          # converte o JSON original
  enrich-images.mjs       # busca capas na Ludopedia
```
