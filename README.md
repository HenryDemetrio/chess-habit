# Chess Habit

*play chess, turn into a habit*

Cinco exercícios de xadrez por dia para iniciantes, com explicações em português e uma meta de 5 a 10 minutos. O app funciona no navegador e pode ser instalado na Tela de Início do iPhone. Sem conta, anúncios, assinatura ou servidor de aplicação.

<p>
  <img src="docs/hoje.png" width="235" alt="Treino diário com cinco etapas">
  <img src="docs/tabuleiro.png" width="235" alt="Tabuleiro de um exercício de mate">
  <img src="docs/explicacao.png" width="235" alt="Reprodução dos lances e explicação do exercício">
</p>

## Publicar no Netlify pelo GitHub

1. Entre no [Netlify](https://app.netlify.com/) e selecione a equipe que vai hospedar o projeto.
2. Em **Projects**, escolha **Add new project** → **Import an existing project**.
3. Selecione **GitHub**, autorize o acesso ao repositório e escolha **HenryDemetrio/chess-habit**. Se o repositório não aparecer, ajuste a seleção de repositórios do aplicativo Netlify no GitHub.
4. Escolha a branch **main**. Deixe o diretório base na raiz. O [netlify.toml](netlify.toml) já define Node 24, o comando de build `npm run build` e a pasta de publicação `dist`. Não há chaves ou variáveis secretas.
5. Escolha o nome do projeto e clique em **Deploy**. Quando o deploy estiver publicado, abra a URL HTTPS fornecida pelo Netlify. Para atualizar, faça um novo push na `main`.
6. Mantenha o mesmo endereço para preservar o acesso aos dados locais. O site usa a raiz do domínio. Se mudar de domínio, exporte o progresso primeiro.

[Guia de importação do Netlify](https://docs.netlify.com/manage/projects/add-new-project/)

## Instalar no iPhone

1. No **Safari**, abra o endereço HTTPS publicado pelo Netlify.
2. Toque em **Compartilhar** e em **Adicionar à Tela de Início**. Dependendo da versão do iOS, o botão de compartilhar fica no menu de opções.
3. Se aparecer **Abrir como App da Web**, ative essa opção. Confirme o nome **Chess Habit** e toque em **Adicionar**.
4. Abra o ícone pela primeira vez com internet. Em **Evolução**, espere a mensagem **Exercícios disponíveis offline** no fim da página. Feche o app, ligue o modo avião e abra pelo ícone para conferir.
5. Use **Ouvir** em uma explicação. O app solicita uma voz em português e prioriza uma voz local brasileira. A disponibilidade e o áudio offline dependem das vozes instaladas no sistema. Todo o texto fica disponível mesmo sem voz.

[Guia do Safari para iPhone](https://support.apple.com/en-lamr/guide/iphone/iphea86e5236/ios)

## Como treinar

- **Hoje** reúne aquecimento, melhor jogada, punição de um erro, estratégia de finais e desafio ou revisão. Toque na peça e depois em uma casa marcada. Para fazer o roque curto, mova o rei duas casas. Na promoção, escolha a nova peça.
- **Entenda a posição** depois de jogar. Toque em **Rever** e use as setas para percorrer a solução. Os botões abaixo dos erros mostram respostas possíveis às alternativas. Na notação, R é rei, D é dama, T é torre, B é bispo, C é cavalo, x é captura, + é xeque e # é mate.
- **Aberturas** mostra uma linha da Italiana com as brancas e uma da Caro-Kann com as pretas. Leia a ideia dos dois lados e repita os cinco lances da sua cor.
- **Treinar** permite jogar por tema. A prática livre entra nas estatísticas e nas revisões, sem completar a meta diária.
- **Evolução** conta os dias em que você terminou os cinco exercícios, mesmo com ajuda. Um acerto exige resolver a posição inteira sem errar, pedir dica ou revelar a solução. A sequência usa o calendário local do aparelho.

Um erro ou pedido de ajuda agenda a posição a partir do dia seguinte. As revisões mais antigas têm prioridade na etapa correspondente. A quinta vaga também pode recuperar uma revisão extra. Acertar no mesmo dia mantém a revisão futura. Depois que a revisão vencer, acerte sem ajuda para retirá-la da fila. Sem revisões nem treino livre, são 12 dias até a primeira repetição.

### Backup

Em **Evolução**, escolha **Exportar** e guarde o JSON em Arquivos. Para restaurar, escolha **Importar**, selecione o arquivo e confirme a substituição. Não há sincronização entre aparelhos. O app usa `localStorage` e a chave `chess-habit-v1`. O navegador e o ícone instalado podem usar armazenamentos separados. Faça o backup onde estiver o progresso antes de apagar dados, remover o app ou trocar de aparelho.

## Conteúdo e verificação

[60 posições](src/puzzles.json) da [base aberta de exercícios do Lichess](https://database.lichess.org/#puzzles), distribuição CC0 de 02/12/2026. Os ratings de 528 a 1097 são dos exercícios. Há 30 posições para cada cor, em nove temas. Cada registro guarda o ID, o link da partida, a FEN original, os lances UCI, os comentários e as variantes. Para consultar um exercício na origem, use o ID no formato [lichess.org/training/0R8P3](https://lichess.org/training/0R8P3).

A primeira jogada da lista é a do adversário, aplicada antes de mostrar o tabuleiro. O app reproduz a linha da base. Outras defesas do adversário podem existir. Os [comentários das aberturas](src/openings.json) explicam linhas de estudo, sem exigir que cada escolha seja o único lance possível.

O Stockfish 17.1, com profundidade 15, conferiu as 108 decisões das soluções e avaliou 215 alternativas com busca restrita ao lance candidato. A busca livre e as alternativas estão em `steps`, com até seis meios-lances por variante. A avaliação está em centipeões para quem joga, com mates codificados a partir de ±30000. A análise em profundidade finita orienta os comentários escritos em português. O chess.js valida a legalidade, as promoções e os mates. Nenhum motor ou serviço de IA é consultado durante o treino.

## Desenvolvimento

Use Node 24 e npm. A interface foi feita com React, TypeScript e Vite.

```sh
npm ci
npm run dev
```

Para testar o modo offline, use o build de produção no endereço local indicado pelo preview.

```sh
npm test
npm run build
npm run preview
```

O build gera um service worker com os arquivos locais e uma versão baseada no conteúdo. Depois de um novo deploy, abra online, feche todas as janelas do app e reabra para ativar a atualização.

### Testes móveis e análise opcional

Depois do build, rode os testes com WebKit no perfil iPhone 13 e Chromium no perfil Pixel 5. O Playwright inicia o preview na porta 4175. A voz é simulada no teste da API de fala.

```sh
npx playwright install --with-deps webkit chromium
npm run test:mobile
```

Para repetir a análise, instale o [Stockfish 17.1](https://github.com/official-stockfish/Stockfish/releases/tag/sf_17.1) à parte e use Python em um ambiente virtual. Versões diferentes podem escolher outras linhas. Essa etapa não faz parte do deploy.

```sh
python -m pip install chess
python scripts/engine.py /caminho/para/stockfish
```

O app usa ícones Lucide, peças e mascote em SVG e a fonte [Nunito sob a SIL Open Font License](public/Nunito-LICENSE.txt).
