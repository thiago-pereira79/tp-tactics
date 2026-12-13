# ❌⭕ TP TACTICS — Jogo da Velha

**O clássico que nunca fica velho.**

[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-FFD65A?labelColor=50372E)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-FF7657?labelColor=50372E)
![TypeScript](https://img.shields.io/badge/TypeScript-6-A6CE72?labelColor=50372E)
![Vite](https://img.shields.io/badge/Vite-8-FFD65A?labelColor=50372E)
![IA local](https://img.shields.io/badge/IA-Minimax_%2B_Alpha--Beta-F5A9BF?labelColor=50372E)
![Single-player](https://img.shields.io/badge/single--player-5_n%C3%ADveis-FF7657?labelColor=50372E)
![PWA](https://img.shields.io/badge/PWA-pt--BR-A6CE72?labelColor=50372E)

[Como jogar](#como-jogar) · [Dificuldades](#cinco-formas-de-jogar-contra-a-máquina) · [Inteligência artificial](#inteligência-artificial) · [Execução local](#como-executar-localmente) · [Publicação](#publicação-no-github-pages)

## Sobre o projeto

O que muda quando o adversário deixa de olhar só para a próxima casa e começa a prever suas respostas? No **TP TACTICS**, basta trocar a dificuldade para ver a diferença no mesmo tabuleiro de nove casas.

Thiago Pereira recriou a brincadeira de papel e lápis como um jogo **single-player em português do Brasil**. A primeira tela já é a partida. Você enfrenta uma máquina que escolhe os lances no próprio navegador, sem conta ou sala de espera.

### Acesso ao jogo

**Publicação pendente.** O endereço previsto é [thiago-pereira79.github.io/tp-tactics/](https://thiago-pereira79.github.io/tp-tactics/). Até o primeiro deploy, veja [como executar localmente](#como-executar-localmente).

## Capturas do jogo

[![Tela inicial com controles e placar à esquerda, turno e tabuleiro à direita](docs/screenshots/desktop.png)](docs/screenshots/desktop.png)

| Partida em andamento | Empate no nível Imbatível |
| :---: | :---: |
| [![Seis casas ocupadas e três livres](docs/screenshots/partida.png)](docs/screenshots/partida.png) | [![Nove casas ocupadas, um empate no placar e a mensagem Deu velha](docs/screenshots/empate.png)](docs/screenshots/empate.png) |

<details>
<summary>Ver a tela completa no celular</summary>

<img src="docs/screenshots/mobile.png" width="320" alt="Controles, placar, turno e tabuleiro em uma coluna">

</details>

Capturas reais do build de produção no Chromium. A janela de desktop mede 1366 × 850 pixels CSS. A de celular mede 390 × 844 e a captura inclui o conteúdo abaixo da dobra.

## Principais recursos

| Recurso | Como funciona |
| --- | --- |
| Cinco dificuldades | A máquina pode sortear uma casa, reconhecer ameaças ou simular a partida até o fim. |
| Peça e primeiro turno | Você pode começar com O ou deixar a máquina abrir com X. |
| Placar | Três contadores separam suas vitórias, os empates e as vitórias da máquina. |
| Feedback | O texto indica a vez, os símbolos animam a jogada e a linha vencedora destaca o resultado. Os sons têm volume ajustável. |
| Dados locais | O navegador guarda preferências e partidas concluídas. A rodada ativa e o placar ficam em memória. |
| Acesso offline | Após a ativação do service worker e o preenchimento do cache, o jogo pode reabrir sem rede. |

## Como jogar

1. Escolha a dificuldade. O padrão é **Intermediário**.
2. Em **Sua peça**, escolha X ou O. Em **Quem começa**, escolha **Você** ou **Máquina**. A peça e o primeiro turno são independentes. Para sortear quem começa, use **Aleatório** em **Configurações**.
3. Marque uma casa livre na grade **3 × 3** e espere a máquina responder.
4. Alinhe três peças na horizontal, vertical ou diagonal. Se a máquina completar a linha primeiro, ela vence. Se as nove casas forem preenchidas sem vencedor, **Deu velha!**
5. Escolha **Nova partida** para limpar o tabuleiro e manter os pontos. **Zerar placar** também começa uma rodada, com os três contadores em zero. Mudar o nível, a peça ou quem começa pelos controles da tela principal reinicia a rodada.

**No computador**, clique em uma casa ou use Tab para chegar à grade. As setas movem o foco. Enter ou Espaço confirma o lance.

**No celular ou tablet**, toque na casa. É possível girar o aparelho durante a partida. Em telas curtas, role a página para alcançar os controles.

**Como jogar** abre as instruções sobre a própria tela. Em **Configurações**, você pode informar um nome, ajustar o volume, desativar sons ou animações e restaurar os padrões. Sem nome, o placar mostra **Você**.

## Cinco formas de jogar contra a máquina

| Nível | Como a máquina escolhe | O que esperar |
| --- | --- | --- |
| Iniciante | Sorteia uma das casas livres. | Pode deixar uma linha aberta mesmo tendo como fechá-la. |
| Fácil | Avalia um lance. Com mais de uma opção, há 45% de chance de sortear a jogada. No restante, busca vitória imediata ou a melhor avaliação. | O sorteio também pode acertar. A taxa de erros depende da posição. |
| Intermediário | Primeiro tenta vencer, depois bloqueia uma vitória imediata. Em seguida prioriza centro, cantos e laterais. | Uma ameaça dupla ainda pode surpreendê-lo. |
| Difícil | Minimax com poda alfa-beta e limite de três jogadas individuais. Estima o valor das posições ainda abertas. | Consegue antecipar respostas, mas uma sequência mais longa pode escapar. |
| Imbatível | Busca até o fim da partida, com limite de nove jogadas individuais. | Partindo do tabuleiro vazio, o melhor resultado humano contra a estratégia ótima é o empate. |

## Inteligência artificial

A [decisão da máquina](src/engines/ai/difficulty.ts) usa inteligência artificial clássica. Cada casa livre representa uma alternativa e cada resposta possível abre outro ramo da árvore de jogo. Todos os cálculos acontecem localmente, sem IA generativa, modelo de linguagem ou API de inferência.

### Exemplo didático — a armadilha dos cantos

É a vez de O. Você jogaria no canto ou na lateral?

```text
X · ·
· O ·
· · X
```

Se O tomar o canto superior direito, X pode marcar o inferior esquerdo. Agora X ameaça vencer pela coluna esquerda **e** pela linha de baixo. O só consegue bloquear uma delas. Se O jogar no meio da linha superior, cria uma ameaça pela coluna central e obriga X a responder.

O [teste dessa posição](tests/unit/aiEngine.test.ts) mostra a diferença entre o Intermediário, que escolhe um canto, e o Imbatível, que joga na lateral e preserva o empate.

### Minimax e poda alfa-beta

O [Minimax](src/engines/ai/minimax.ts) simula um lance e chama a mesma função para o próximo turno. A máquina maximiza o valor da posição. No turno humano, a busca considera a resposta que minimiza esse valor. O resultado de cada ramo volta pela árvore até a escolha da jogada.

Na profundidade `d`, a vitória da máquina vale `100 − d`, a derrota vale `d − 100` e o empate vale zero. A máquina prefere vencer logo e adiar uma derrota inevitável.

A [poda alfa-beta](src/engines/ai/alphaBeta.ts) evita avaliar alternativas que já não podem melhorar a decisão. Se um lance garante empate e outro permite que o adversário force uma derrota, a máquina pode abandonar a análise do segundo. O corte ocorre quando `α ≥ β`. Na mesma profundidade e com a mesma avaliação, a poda preserva o valor ótimo do Minimax.

### Quando a busca termina antes da partida

A [heurística](src/engines/ai/heuristic.ts) atribui 12 pontos a uma linha aberta com duas peças próprias e 2 a uma linha aberta com uma. A posição também conta. O centro vale 3 pontos, os cantos 2 e as laterais 1. As vantagens do adversário são subtraídas. O nível Fácil considera o tabuleiro após um lance. O Difícil limita a estimativa nas folhas não terminais ao intervalo de −50 a 50.

**Por que o Imbatível não perde?** A partir do tabuleiro vazio, a estratégia ótima de jogo da velha garante pelo menos o empate. Para verificar a implementação, a suíte percorre as sequências humanas possíveis contra as escolhas do algoritmo em dois casos, com a máquina começando como X e respondendo como O. Isso delimita o que o teste exaustivo cobre.

## Identidade visual e experiência

A direção **Playful Retro** vem da papelaria escolar e dos jogos de mesa. O fundo creme `#FFF9ED`, a moldura amarela `#FFD65A` e os contornos chocolate `#50372E` delimitam o tabuleiro. O X coral `#F25430` e o O verde `#498A22` também se distinguem pela forma. Toques de rosa, cantos arredondados e sombras dão aos botões a aparência de peças físicas. Fredoka dá peso aos títulos e ao placar. Nunito mantém os rótulos e instruções legíveis.

### Decisões de UX e interface

- **Proximidade e hierarquia.** Os controles que definem a partida ficam agrupados. O espaço ao redor do tabuleiro o separa do placar e a mensagem da vez aparece junto à grade. A organização segue o princípio de proximidade da Gestalt.
- **Escolhas em etapas.** Nível, peça e primeiro jogador ficam à vista. Nome, volume e animações ficam em Configurações. A intenção é reduzir as decisões antes do primeiro lance, seguindo a lei de Hick.
- **Precisão do toque.** A casa inteira recebe o lance. A área maior reduz a precisão necessária para acertar o alvo, em linha com a lei de Fitts.

### Responsividade e acessibilidade

Em smartphones e tablets estreitos, os blocos se empilham. A partir de 1024 px, controles e placar ficam à esquerda, com turno e tabuleiro à direita. Em notebooks e monitores grandes, o contêiner limita a largura e a grade permanece quadrada, com até 400 px. A tipografia usa uma escala com `clamp()`, o layout considera áreas seguras e os modais permitem rolagem interna.

A grade identifica linha, coluna e ocupação de cada casa. Há foco visível, anúncios de turno, navegação por setas e suporte a `prefers-reduced-motion`. Tab mantém o foco dentro do modal e Escape fecha a janela. Forma e texto complementam a cor dos símbolos.

As decisões de design expressam intenções do projeto. As medições de layout em Chromium não equivalem a testes com usuários, certificação WCAG ou testes em aparelhos físicos.

## Placar, histórico e privacidade

| Dado | Onde fica | O que acontece ao recarregar |
| --- | --- | --- |
| Rodada e placar de vitórias, empates e derrotas | Estado React | O tabuleiro e o placar recomeçam. |
| Nome e preferências | `localStorage` em `tp_tactics_prefs_v1` | O jogo lê e valida os valores salvos. |
| Partidas concluídas, lances e métricas | IndexedDB em `tp_tactics_db`, coleção `matches` | Os registros continuam no navegador. A tela de jogo não oferece consulta de histórico. |
| Arquivos para jogar offline | Cache do service worker | Dependem da instalação anterior e da retenção pelo navegador. |

Em uma sessão normal, preferências e registros podem sobreviver ao fechamento do navegador. O jogo não usa `sessionStorage` para eles. Se o IndexedDB estiver indisponível, o armazenamento em memória é temporário. **Zerar placar** preserva os registros das partidas anteriores.

Os dados pertencem ao perfil do navegador e à origem do site. Duas pessoas no mesmo perfil podem compartilhar dados. Outro perfil ou aparelho começa separado, sem sincronização pelo jogo. Para excluir os registros, limpe os dados do site nas configurações do navegador. Essa ação também pode afetar outras aplicações na mesma origem.

O GitHub Pages entrega arquivos estáticos. Não há autenticação, servidor de partidas, banco remoto ou telemetria do jogo. A página pode solicitar fontes ao Google Fonts e usar fontes alternativas quando estiver offline.

## Arquitetura e desempenho

1. **Entrada.** [GamePage](src/features/game/GamePage.tsx) confere a vez e bloqueia lances enquanto a máquina pensa. O motor rejeita índices inválidos, casas ocupadas e jogadas após o encerramento.
2. **Regras.** O motor produz um novo tabuleiro sem alterar o anterior. Verifica as oito linhas vencedoras, o empate e a troca de turno.
3. **Resposta.** Na vez da máquina, um efeito agenda o cálculo. Antes de aplicar o lance, a página confere o identificador da partida e o contador de reinícios. A limpeza do temporizador evita que uma resposta atrasada apareça na rodada seguinte.
4. **Resultado.** A página marca o identificador como processado, atualiza o placar e entrega o registro ao contexto. Processar cada identificador uma vez impede que o resultado seja contado em dobro no Strict Mode.

A separação entre regras puras, efeitos do navegador e componentes permite testar a busca sem renderizar a página. A poda reduz o trabalho nos níveis mais altos. O Vite empacota o código e o Workbox prepara o cache para recargas.

### Conceitos explorados

O projeto aplica imutabilidade na transição de estados, recursividade na busca adversarial e avaliação heurística nas buscas limitadas. Na interface, combina componentes React, Hooks, Context API e um sistema de design compartilhado. O fluxo de entrega liga testes automatizados ao build estático.

### Ferramentas e tecnologias

| Etapa | Tecnologia | Finalidade |
| --- | --- | --- |
| Aplicação | React 19, React DOM e React Router | Componentes, estado da partida e navegação por fragmento com `HashRouter`. |
| Interface | HTML, CSS Grid, Flexbox, SVG e Lucide React | Estrutura, controles responsivos, símbolos e ícones. |
| Áudio | Web Audio API | Síntese de efeitos para lances e resultados, sem arquivos de áudio. |
| Persistência | Web Storage e IndexedDB | Preferências e registros no navegador. |
| Desenvolvimento | TypeScript 6, ESLint e Prettier | Verificação de tipos, análise estática e formatação. |
| Build | Vite 8, Tailwind CSS, vite-plugin-pwa e Workbox | Compilação, estilos, manifesto e cache offline. |
| Testes de unidade e integração | Vitest, Testing Library e jsdom | Regras, IA, persistência e interação com componentes. |
| Testes de ponta a ponta | Playwright e Chromium | Layout, foco, teclado e mudança de orientação. |
| Entrega | Node.js 24, npm, Git, GitHub Actions e Pages | Instalação reproduzível, verificações e publicação do artefato estático. |

### Estrutura principal

```text
tp-tactics/
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
├── docs/
│   └── screenshots/
├── public/
├── scripts/generate-icons.mjs
├── src/
│   ├── app/
│   ├── components/
│   ├── domain/
│   ├── engines/
│   │   ├── ai/
│   │   └── game/
│   ├── features/game/
│   ├── hooks/
│   ├── i18n/
│   ├── services/
│   ├── storage/
│   ├── styles/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── playwright.config.ts
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── LICENSE
└── README.md
```

| Arquivo ou pasta | Responsabilidade |
| --- | --- |
| [main.tsx](src/main.tsx) e [App.tsx](src/App.tsx) | Montagem da aplicação, contexto, rota principal e avisos de conectividade. |
| [GamePage](src/features/game/GamePage.tsx) e [TacticalBoard](src/components/ui/TacticalBoard.tsx) | Coordenação dos turnos, placar e interação com as casas. |
| [ticTacToe.ts](src/engines/game/ticTacToe.ts) | Validação, alternância, oito linhas de vitória e empate. |
| [AppContext](src/app/AppContext.tsx) e [storage](src/storage) | Preferências e gravação dos resultados. |
| [public](public) e [vite.config.ts](vite.config.ts) | Ícones, recursos estáticos, caminho de publicação e PWA. |

## Como executar localmente

Use **Node.js 24**, a partir de 24.15.0, e npm. Se já tem a pasta do projeto, abra o terminal nela e comece por `npm ci`. Para obter o código depois do primeiro envio ao GitHub, use os dois primeiros comandos abaixo.

```bash
git clone https://github.com/thiago-pereira79/tp-tactics.git
cd tp-tactics
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000/) ou a porta indicada pelo Vite. Para limitar o acesso à própria máquina, use `npm run dev -- --host 127.0.0.1`. O jogo dispensa arquivo `.env`. O fluxo de instalação e publicação usa `package-lock.json`.

Para conferir o mesmo caminho do Pages, execute os comandos a seguir e abra [localhost:4173/tp-tactics/](http://localhost:4173/tp-tactics/).

```bash
npm run build
npm run preview
```

### Comandos disponíveis

| Comando | Efeito |
| --- | --- |
| `npm ci` | Reinstala as dependências fixadas pelo npm. |
| `npm run dev` | Inicia o Vite na raiz local. |
| `npm run lint` | Verifica os tipos com `tsc --noEmit`. |
| `npm run lint:eslint` | Analisa o código e os testes com ESLint. |
| `npm run format:check` | Confere o padrão de formatação nos arquivos cobertos pelo script. |
| `npm run format` | Reescreve esses arquivos com Prettier. |
| `npm test` | Executa os testes unitários e de integração uma vez. |
| `npm run test:watch` | Mantém o Vitest em modo interativo. |
| `npm run test:e2e` | Executa os cenários do Playwright em Chromium na porta 3000. |
| `npm run build` | Gera a versão estática em `dist/`. |
| `npm run preview` | Serve a última compilação para inspeção local. |
| `npm run clean` | Remove `dist/` e `server.js`. É destrutivo e dispensável para publicar. |

### Testes e verificações

Para executar a suíte, use `npm test` e `npm run test:e2e`. Se necessário, instale o navegador com `npx --no-install playwright install chromium`. Deixe a porta 3000 livre.

**Validação local de 13 de dezembro de 2026** · macOS, Node.js 24.22.3 e npm 11.19.1.

| Verificação | Resultado | O que foi verificado |
| --- | --- | --- |
| Unidade | 17 aprovados | Oito linhas de vitória, empates, lances inválidos, alternância, estratégias de IA e persistência. |
| Integração | 6 aprovados | Tela de jogo, teclado, configurações, placar, reinício e cancelamento da resposta da máquina. |
| Ponta a ponta | 3 aprovados | Matriz de 27 dimensões, incluindo 240 × 320 e 3840 × 2160, foco nos modais e preservação da rodada ao redimensionar. |
| Qualidade e build | Aprovados | Instalação com `npm ci`, TypeScript, ESLint, Prettier e build de produção. |
| Preview de produção | Aprovado localmente | Cinco dificuldades, empate, histórico interno, preferências, recarga offline e caminhos em `/tp-tactics/`. |

O Vite estimou **100,34 kB** em gzip para o JavaScript principal e **7,63 kB** para o CSS. Esses números medem o tamanho dos arquivos. O preview e a análise local do workflow não comprovam uma publicação no GitHub.

Veja a [estratégia de testes](docs/TESTING.md) e o [registro da validação anterior](docs/VALIDACAO.md).

## Publicação no GitHub Pages

1. Acesse [thiago-pereira79/tp-tactics](https://github.com/thiago-pereira79/tp-tactics) e envie o projeto para a branch `main`. Inclua a pasta oculta `.github/`, o lockfile npm, os testes, o código, a documentação e os recursos públicos.
2. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
3. Abra **Actions → Verificar e publicar no GitHub Pages**. Um push em `main` dispara [deploy.yml](.github/workflows/deploy.yml). Se o primeiro envio ocorreu antes da ativação do Pages, use **Run workflow** na `main`.
4. Acompanhe os jobs `build` e `deploy`. A publicação exige instalação, verificação de tipos, ESLint, formatação, testes, build e validação dos caminhos da PWA. O [workflow de pull requests](.github/workflows/ci.yml) executa verificações sem publicar.
5. Após a conclusão do deploy, abra a URL exibida no ambiente **github-pages**. Confirme o carregamento dos ícones, jogue uma rodada e teste a recarga.

O Vite serve o desenvolvimento em `/` e usa `/tp-tactics/` no build e no preview por padrão. O workflow passa a base informada pelo Pages em `VITE_BASE_PATH`. O manifesto e o service worker seguem o mesmo escopo. O `HashRouter` mantém a navegação depois de `#`, sem exigir reescrita de URLs no servidor.

O workflow gera `dist/` automaticamente e envia somente essa pasta como artefato. Mantenha-a fora do versionamento. Consulte o [guia de publicação](docs/DEPLOYMENT.md) se precisar trocar o caminho.

### Atualizações futuras

Depois de conectar o repositório local à origem correta, revise cada atualização antes de enviá-la.

```bash
git status --short
git add .
git diff --cached --stat
git commit -m "Descreva a atualização"
git push
```

Cada novo push na `main` inicia outra publicação, condicionada à aprovação das verificações.

## Sobre a autoria

TP TACTICS é um projeto autoral de [Thiago Pereira](https://github.com/thiago-pereira79) para estudo, prática, diversão e portfólio. A implementação combina desenvolvimento de software, UX Engineering, design de interface, design emocional e inteligência artificial aplicada às regras tradicionais do jogo da velha.

## 📄 Licença

Este projeto está sob a licença **MIT**.

Sinta-se livre para estudar, utilizar, adaptar e evoluir o código de acordo com os termos da licença.

Consulte o arquivo [LICENSE](LICENSE) para mais informações.

---

💻 Desenvolvido por **Thiago Pereira**
