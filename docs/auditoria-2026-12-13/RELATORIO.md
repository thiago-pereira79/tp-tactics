# Auditoria de responsividade — TP TACTICS

Data: 13/12/2026. Diretório validado: `/Users/thiagopereira/Desktop/jogo-da-velha` (`pwd -P`). Escopo: jogo, Configurações, Como jogar, diálogos, avisos offline, navegação por teclado e toque, mudanças de orientação, fontes ampliadas e formatos dobráveis simulados. Rota principal `#/` e redirecionamento de rota inexistente.

## 1. Parecer

**APROVADO COM RESSALVAS para o escopo testado.** Foram corrigidos o foco que se perdia ao editar preferências, os recortes observados com fonte ampliada, a sobreposição do aviso offline, o nome acessível dos controles e a hierarquia ARIA das nove casas do tabuleiro. Build, typecheck, ESLint, formatação e suites unitária e E2E passaram depois das mudanças. Não se declara compatibilidade universal.

O caminho físico é o projeto oficial da Mesa. A pasta não contém repositório Git (`git status` retorna “not a git repository”), então não foi possível registrar branch, diff ou histórico. Não foram alteradas regras do jogo ou cópias externas.

## 2. Cobertura e método

A lista fornecida foi lida integralmente. Foram exercitados 118 combinações de viewport, altura e fonte, distribuídas em 63 resoluções do pedido (62 dimensões únicas, contando a repetição de 1024 × 768), larguras a ±1 px dos breakpoints e tamanhos extremos/intermediários. Jogo, Configurações e Como jogar foram avaliados em Chromium 160, Google Chrome 158 e WebKit 27.2, com medições de recorte, posição, dimensões do tabuleiro, controles, painel e mensagens do console. A rodada final após os últimos ajustes repetiu a matriz ampliada de casos compactos, breakpoints, fonte ampliada e segmentos com WebKit e Chromium. A matriz completa de 118 linhas por tela/navegador não foi reexecutada integralmente após a última alteração; por isso, não se atribui aprovação individual universal às 354 combinações.

Foram simulados em Chromium layouts de segmento vertical 824 × 700 e horizontal 720 × 720, postura dobrada, painel de configurações, redimensionamento e persistência de jogada. A API retornou os dois segmentos em cada caso. No segmento vertical, o jogo precisa de rolagem para alcançar o tabuleiro. A simulação de três segmentos não foi suportada pelo protocolo do navegador, que aceita uma feição por vez.

Acessibilidade automatizada com axe-core foi rodada no início e depois no jogo e nas duas telas de diálogo. Inicialmente encontrou a relação ARIA grid/gridcell incorreta e contraste 4,44:1 no texto de botões de destaque. No estado final, Chromium e WebKit reportaram zero violações WCAG 2.0/2.1 A/AA e WCAG 2.2 AA nesses estados. Isso não equivale a certificação WCAG completa.

## 3. Matriz resumida

| Viewports / cenário | Orientação | Navegadores | Inicial | Final |
|---|---|---|---|---|
| 118 tamanhos, escalas de fonte e vizinhanças de breakpoints | Retrato, paisagem e proporções variadas | Chromium, Chrome, WebKit | Recortes/foco nas condições descritas | Aprovado nos casos finais repetidos; cobertura integral pós-ajuste não repetida |
| 240 × 320, 280 × 360, 320 × 568 e 390 × 844 | Retrato | Chromium, Chrome, WebKit | Reprovado com texto a 125–200%, controles cortados | Aprovado nas verificações finais ampliadas |
| 1024 × 600, 1440 × 900 e ultrawide até 7680 px | Paisagem | Chromium, Chrome, WebKit | Sem quebras visuais relatadas na inspeção | Aprovado na matriz inicial e nos smoke tests finais |
| Fonte 125%, 150% e 200% em larguras 240–1024 px | Retrato/paisagem | Chromium, WebKit | Reprovado em controles, texto e painéis | Aprovado nos casos finais reduzidos; Chrome não repetido nessa rodada |
| 824 × 700, dois segmentos verticais simulados | Dobradiça vertical | Chromium CDP | Tabuleiro cruzava a área da dobradiça | Aprovado com tabuleiro contido no primeiro segmento; requer rolagem |
| 720 × 720, dois segmentos horizontais simulados | Dobradiça horizontal | Chromium CDP | Layout não acomodava segmentos | Aprovado com jogo no segmento superior e diálogo limitado ao segmento |
| 3 segmentos | Tri-fold | Chromium CDP | Não testado | Não testado, protocolo suporta uma feição por vez |
| Interação e zoom de DPR 1,5–3, toque | Vários | Chromium, Chrome, WebKit | Nome/foco falhavam em configurações | Aprovado nos fluxos executados |
| Firefox | Todas | Firefox Playwright | Não testado | Não testado: binário instalado não inicia no ambiente, falha “Could not find profile folder” |

## 4. Problemas

| ID | Prioridade | Problema e causa | Correção / status |
|---|---|---|---|
| R-01 | P1 | Re-render em cada tecla recriava `onClose`; efeito dos diálogos restaurava foco e desmontava o campo. | Callbacks estáveis, rolagem do campo com resize e teste de regressão. Resolvido. |
| R-02 | P2 | Escala de fonte e telas estreitas excediam conteúdo de configurações/ajuda e controles do jogo. | Grades fluidas, quebras, tipografia limitada à largura do container, scroll do diálogo e regras locais para segmentos. Resolvido nos cenários finais repetidos. |
| R-03 | P2 | Aviso offline fixo encobria os controles inferiores em viewport curta. | Aviso passou ao fluxo normal da página. Resolvido. |
| R-04 | P2 | Nove `gridcell` sem pais `row` violavam a semântica ARIA requerida. | Tabuleiro agora contém três linhas com três células cada. Resolvido. |
| R-05 | P3 | Contraste do texto branco sobre o destaque era 4,44:1. | Ajustado o token do destaque para #cb4122. Axe final sem violações. Resolvido. |

Contagem: P0 0, P1 1, P2 3, P3 1.

## 5. Arquivos alterados

| Arquivo | Motivo e efeito | Validação |
|---|---|---|
| `src/features/game/GamePage.tsx` | Foco estável; ajuste responsivo do cabeçalho, controles, nomes e placar | E2E, typecheck, lint, matriz |
| `src/components/modals/SettingsModal.tsx` | Grades flexíveis, rótulos de switches, rolagem e foco após redimensionar | E2E, axe, zoom |
| `src/components/modals/HowToPlayModal.tsx` | Conteúdo e grade de exemplos adaptáveis | E2E, axe, zoom |
| `src/components/ui/TacticalBoard.tsx` | Relação grid/row/gridcell e dimensionamento dos símbolos | E2E, axe, toque |
| `src/components/feedback/PWAStatusBar.tsx` | Mensagem offline deixa de cobrir controles e rodapé | E2E e viewport curto |
| `src/styles/global.css` | Reflow de diálogos e suporte progressivo a segmentos | Build e CDP |
| `src/styles/themes.css` | Contraste do texto no botão de destaque | Axe |
| `tests/e2e/app.spec.ts` | Testes de regressão para foco/nome, zoom e aviso offline | 6/6 E2E |

## 6. Testes e comandos

Executados no diretório original:

| Comando | Resultado |
|---|---|
| `pwd -P` | `/Users/thiagopereira/Desktop/jogo-da-velha` |
| `npm run build` | Passou. Vite 8.4.2, 1689 módulos, PWA com 16 entradas, 1999,49 KiB precache |
| `npm run lint` | Passou, TypeScript sem emissão |
| `npm run lint:eslint` | Passou |
| `npm run format:check` | Passou |
| `npm test` | 23/23 testes em 4 arquivos |
| `CI=true npm run test:e2e -- --output=node_modules/.vite/pw-final --retries=0` | 6/6 testes, Chromium |
| Playwright viewport matrix | 118 combinações por tela; rodada inicial em Chromium, Chrome e WebKit; rodada final reduzida em Chromium e WebKit |
| axe-core | Zero violações finais nos três estados em Chromium e WebKit |
| CDP dobrável | 2 posturas, com partida persistida ao retornar à tela contínua |
| `npm run preview` | Produção servida para a inspeção automatizada |

Performance laboratorial, coletada antes das correções, três amostras por condição: FCP mediano 340 ms sem limitação e 788 ms com CPU 4× e rede simulada; LCP mediano 340 ms e 860 ms; CLS mediano 0,00112. Uma amostra limitada apresentou 2 tarefas longas. Não houve comparação pós-correção, portanto não se afirma melhora ou regressão de desempenho.

## 7. Evidências e limitações

Capturas e JSONs da rodada inicial e final estão em [`docs/auditoria-2026-12-13/`](./). Exemplos incluem `inicial-jogo-240-100.png`, `inicial-jogo-320-200.png`, `inicial-offline.png`, `final-dobra-824.png`, `final-dobra-824-config.png` e `final-dobras.json`. Os registros `inicial-*.json` preservam as medições de 118 viewports antes das alterações. `inicial-perf.json` contém as amostras laboratoriais.

Chromium e Chrome foram executados no macOS informado pelo ambiente. WebKit 27.2 é uma engine em Playwright, não Safari físico. Android, iOS, leitores de tela, teclado físico em hardware, dobráveis físicos, rede de campo e Firefox não foram testados. A emulação de dobradiça só cobriu duas telas. O teste do aviso offline percorreu o fluxo curto; nenhum dispositivo físico foi usado.

Durante os testes, o Vite emitiu aviso de glob sem correspondência para `dev-dist`; essa pasta contém `sw.js` e `workbox-7b16fee0.js`, gerados para desenvolvimento. Foi preservada por estar sincronizada com iCloud e protegida por instrução anterior. O preview e o build de produção não dependem desses arquivos. Nenhum arquivo em `dev-dist` foi removido. Nenhuma dependência de produção foi adicionada. Não houve commit, push ou publicação.
