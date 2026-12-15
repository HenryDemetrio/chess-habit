# Chess Habit · V2

Xadrez para iniciantes em português. Faça uma posição para manter o hábito ou cinco para completar o treino de 5 a 10 minutos. O progresso fica no aparelho. Sem anúncios, conta ou assinatura.

<p>
<img src="docs/hoje.png" width="205" alt="Treino do dia">
<img src="docs/tabuleiro.png" width="205" alt="Pistas com seta para o destino">
<img src="docs/explicacao.png" width="205" alt="Explicação e alternativas">
<img src="docs/abertura.png" width="205" alt="Espanhola em modo escuro">
</p>

## Testar no iPhone antes de publicar

1. No GitHub, abra o pull request de `v2` para `main`. No resultado do Netlify, abra **Details** ou o endereço de **Deploy Preview**. Se ele não aparecer, confira os Deploy Previews nas configurações de deploy do projeto e o log de build. O site de produção permanece na `main`.
2. Abra o preview no Safari. O endereço é diferente do app já instalado. É normal começar sem progresso. Para testar com seu histórico, exporte uma cópia no app original e importe no preview. Não apague o app original.
3. Toque em **Compartilhar → Adicionar à Tela de Início**, ative **Abrir como App da Web** se aparecer e confirme. Abra pelo ícone ainda com internet. Para outro testador, compartilhe o link do preview respeitando a proteção de acesso do projeto. Cada instalação tem seu próprio histórico.
4. Teste as cinco abas com o painel do Netlify ativo. Arraste uma peça, experimente dois toques e compare o tamanho do tabuleiro antes e depois da resposta. A barra soma a área segura do iOS a uma faixa livre para sobreposições. A V1 remontava o componente ao trocar o lance e limitava a largura da revisão a 40% da altura da tela. A V2 mantém o tabuleiro e a largura, sem bloquear o zoom do Safari.
5. Teste **Ouvir**, **Parar** e **Ouvir de novo** com volume audível. Em **Evolução**, aguarde a confirmação do modo offline. Para todas as vozes e o bot, toque em **Baixar vozes e motor** (cerca de 13 MB). Feche o app, ative o modo avião e reabra. Sem esse download, os arquivos são guardados à medida que são usados. O sistema pode limpar o cache por falta de espaço e cada atualização pode exigir novo download.
6. Depois de aprovar no aparelho, faça o merge pelo GitHub. Com o deploy automático ativo, o Netlify publica a `main`. No ícone de produção, abra uma vez online e feche todas as janelas antes de reabrir para ativar a atualização.

[Guia do Safari](https://support.apple.com/en-lamr/guide/iphone/iphea86e5236/ios) · [Deploy Previews](https://docs.netlify.com/deploy/deploy-types/deploy-previews/)

## Como funciona

- **Hoje** começa com um mate direto, tática, material, promoção e nova posição fácil. Depois de dez acertos, entram finais mais difíceis e mates em dois. Revisões vencidas têm prioridade. A sessão já iniciada mantém as cinco posições.
- **Pense antes** pede o plano em parte das posições. O toque na peça mostra as casas legais. Mova o rei duas casas para fazer o roque e escolha a peça ao promover. As dicas revelam o conceito, a peça e o destino. Depois da resposta, use as setas e compare as linhas alternativas.
- **Aberturas** oferece Italiana, Espanhola, Gambito da Dama e London com as brancas. Com as pretas, Caro-Kann, Francesa, Siciliana e Escandinava. Veja o motivo de cada lance e repita os cinco da sua cor. As datas de revisão aparecem nos cartões.
- **Finais** começa com promoção e mates de dama e torre. Depois seguem posições reais de promoção e finais de peões.
- **Treinar** permite praticar um tema ou jogar contra Stockfish. Os cinco níveis de 400 a 1400 são referências aproximadas, sem aferição de Elo. Variam profundidade, escolha entre linhas e frequência de lances aleatórios legais. A opção de comentários destaca perdas de pelo menos 110 centipeões estimadas pelo motor. A revisão ordena até cinco momentos por perda estimada, com menos exemplos em partidas muito curtas. A partida em andamento é temporária.
- **Evolução** conta um dia com um exercício diário ou livre concluído, um final guiado ou uma linha de abertura repetida. Acerto independente exige resolver sem erros, pistas, professor ou solução revelada. Os alvos por tema começam em 400, sobem 65 por acerto e caem 115 com ajuda ou erro ao concluir, entre 400 e 1200. A seleção prioriza revisões, posições novas e proximidade ao alvo. Revisões de erros e de aberturas seguem intervalos de 1, 3, 7 e 14 dias. Acertar cedo mantém a data agendada.
- **Preferências** no topo permite seguir o sistema ou escolher claro e escuro, mudar o tabuleiro entre lilás, verde, madeira e azul e silenciar efeitos.

Na notação das variantes, R é rei, D é dama, T é torre, B é bispo, C é cavalo, x é captura, + é xeque e # é mate.

### Histórico e backup

A leitura migra `chess-habit-v1` em memória e grava em `chess-habit-v2` na próxima alteração. A chave antiga fica intacta. A V2 mantém estatísticas, fila, dias, posições e aberturas. A V1 não registrava a data de cada prática livre. Apenas as datas recuperáveis contam na migração. Se a leitura falhar, o app protege os dados até uma restauração explícita.

Em **Evolução → Exportar**, salve o JSON em Arquivos. Para restaurar um backup V1 ou V2, use **Importar** e confirme a substituição. Faça uma cópia antes de trocar de aparelho, apagar dados ou remover o ícone. Safari, PWA e domínios diferentes podem ter armazenamentos separados. Não há sincronização.

## Rodar e verificar

Use Node 24 e npm, com React, TypeScript, Vite e chess.js.

```sh
npm ci
npm run dev
```

Para testar o service worker, use a versão compilada. O build descompacta as gravações em `public/voice`, copia o motor para `public/engine` e gera o cache versionado da interface. Os arquivos grandes ficam fora da instalação inicial.

```sh
npm run lint
npm test
npm run build
npx playwright install --with-deps webkit chromium
npm run test:mobile
npm run preview
```

O Playwright usa WebKit com perfil iPhone 13 e Chromium com perfil Pixel 5. A suíte passa pelas 167 posições, oito aberturas, migração, backup, dicas, promoção, finais, preferências, faixas de MP3, motor WASM e modo offline. O provedor e o armazenamento do teste da função são simulados. Teste também no aparelho físico.

## Netlify e professor opcional

Para uma nova instalação, em [Netlify](https://app.netlify.com/) escolha **Add new project → Import an existing project → GitHub** e selecione `HenryDemetrio/chess-habit`. Use `main` como produção, raiz do repositório, comando `npm run build`, diretório `dist` e funções em `netlify/functions`. O [netlify.toml](netlify.toml) já define esses caminhos e o Node. Para o projeto existente, mantenha a conexão atual e o domínio.

**Nenhuma chave é obrigatória.** O professor usa os textos, as regras de chess.js e variantes do Stockfish já gravadas ou calculadas no Web Worker. Pergunte pelo plano, por ameaças ou pela captura de um peão em uma casa. O professor distingue peças sob ataque de capturas seguras e sinaliza quando não há linha para justificar uma avaliação. As perguntas são contextualizadas pela posição atual. A conversa é temporária.

Para experimentar a seleção online de explicações, use uma conta **GroqCloud Free** sem ativar cobrança. Confira [limites da organização](https://console.groq.com/docs/rate-limits) e [condições de cobrança](https://console.groq.com/docs/billing-faqs). O modo local dispensa chamadas ao provedor. Para manter custo zero, mantenha também as cotas gratuitas do Netlify, sem recarga automática.

Em **Project configuration → Environment variables**, defina as variáveis no escopo **Functions**, nos contextos desejados. Faça novo deploy. Nunca use prefixo `VITE_`, nunca publique uma chave no repositório e preserve a proteção de segredos em previews de código não confiável.

| Variável | Valor |
| --- | --- |
| `COACH_API_KEY` | Chave da conta Free. Necessária apenas para a opção online. |
| `COACH_MODEL` | Opcional. Padrão `openai/gpt-oss-20b`. |
| `COACH_BASE_URL` | Opcional. Padrão `https://api.groq.com/openai/v1`. Aceita API HTTPS compatível com chat completions e JSON. |

A pessoa precisa marcar **Permitir ajuda online**. Com dados do motor, a função encaminha pergunta, FEN, avaliações, variantes e trechos da lição. O modelo escolhe e ordena até dois trechos. A interface descarta texto livre do modelo para evitar análises inventadas. Respostas diretas sobre regras de peões ficam locais. Sem chave, conexão, dados suficientes ou cota, o app recorre às regras e aos textos disponíveis. Evite dados pessoais nas perguntas.

[Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) guarda índices das respostas em cache por hash e contadores diários com escrita condicional. Até cinco consultas novas por identificador local e dez por IP por dia UTC. Sem conta, é uma aproximação por instalação. A função não armazena perguntas em texto claro. `npm run preview` serve só os arquivos estáticos. Para funções, use o preview do Netlify ou Netlify Dev.

## Conteúdo, licenças e reprodução

- [167 posições](src/puzzles.json) da [base aberta do Lichess](https://database.lichess.org/#puzzles), CC0, com rating dos exercícios de 400 a 1097. O primeiro lance UCI é o do adversário. Cada item guarda ID, partida, FEN, solução, alternativas, lição e explicação em português. Exemplo de origem em [lichess.org/training/0R8P3](https://lichess.org/training/0R8P3). Os três finais introdutórios são exercícios didáticos separados.
- Stockfish 17.1 a profundidade 15 conferiu 286 decisões, 571 alternativas e os lances das oito linhas de estudo. As explicações usam essas linhas e verificações de legalidade, captura e mate. Uma busca finita não prova que essa é a única linha boa nem certifica cada frase. As aberturas são exemplos de desenvolvimento. Para repetir, instale o [motor 17.1](https://github.com/official-stockfish/Stockfish/releases/tag/sf_17.1), instale `chess` via pip e rode `python scripts/engine.py /caminho/para/stockfish`.
- O motor das partidas é [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2), de Nathan Rugg, Stockfish e colaboradores, variante Lite Single distribuída sem alterações, GPLv3. [Código-fonte correspondente e instruções](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2). O build inclui a licença em `/engine/Copying.txt`. As avaliações rápidas do navegador podem diferir da análise de preparação.
- Peças SVG em [Board.tsx](src/Board.tsx) e efeitos sintetizados em [sound.ts](src/sound.ts) são originais do Chess Habit e disponibilizados sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Mascote próprio. Ícones [Lucide](https://lucide.dev/license), fonte [Nunito sob SIL OFL](public/Nunito-LICENSE.txt) e [chess.js sob BSD-2-Clause](https://github.com/jhlywa/chess.js).
- Voz neural brasileira [Cadu medium](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/cadu/medium/MODEL_CARD) via Piper, 22.050 Hz. O repositório de vozes declara MIT e o cartão de Cadu identifica a base de treino e os dados como CC0. Só as gravações são incluídas. Os 246 MP3 em [voices](voices) narram o motivo central de cada exercício, os 76 lances das aberturas e os três finais. Textos dinâmicos e fallback usam Web Speech, priorizando voz local pt-BR quando disponível.

### Regenerar a voz opcionalmente

Instale FFmpeg no PATH e use um ambiente virtual Python. O script pula arquivos já existentes. Para atualizar um trecho, remova seu MP3 gerado em `public/voice` antes da síntese. Execute na raiz, sem rodar o build entre a síntese e o empacotamento.

```sh
python -m pip install piper-tts==1.9.1
base=https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/cadu/medium
curl -fL "$base/pt_BR-cadu-medium.onnx" -o /tmp/cadu.onnx
curl -fL "$base/pt_BR-cadu-medium.onnx.json" -o /tmp/cadu.onnx.json
python scripts/voice.py /tmp/cadu.onnx
python scripts/pack.py
npm run build
```
