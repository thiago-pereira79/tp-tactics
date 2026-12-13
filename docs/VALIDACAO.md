# TP TACTICS · Validação de 12 de dezembro de 2026

Execução local em macOS, Node.js 24.22.3 e npm 11.19.1. A publicação no GitHub Pages e a execução em runners do GitHub dependem do envio do código e da configuração do repositório.

## Como reproduzir

Execute na raiz do projeto. Deixe a porta 3000 livre para a suíte E2E. Instale o Chromium do Playwright caso necessário.

```sh
npm ci
npm ls --depth=0
npm run lint
npm run lint:eslint
npm run format:check
npm test
npm run test:e2e
npm run build
npm run preview -- --host 127.0.0.1 --port 4187 --strictPort
```

| Etapa | Resultado observado |
| --- | --- |
| Dependências | Instalação limpa concluída. O npm avisou sobre scripts de instalação de quatro dependências. A árvore direta e a conferência do lockfile com `npm ci --dry-run` passaram. |
| Tipos, ESLint e Prettier | Os três comandos terminaram com sucesso. |
| Vitest | 17 testes unitários e 6 de integração aprovados em quatro arquivos. Nenhuma falha. |
| Playwright | 3 cenários aprovados em Chromium, incluindo a matriz de 27 dimensões entre 240 × 320 e 3840 × 2160, orientação, teclado, foco e modais. |
| Build Vite | 325,89 kB de JS principal e 35,69 kB de CSS. Estimativas gzip de 100,34 e 7,63 kB, respectivamente. |
| Preview | Os 13 arquivos servidos em `/tp-tactics/` coincidiram byte a byte com `dist/`. Os seis arquivos públicos também coincidiram com os originais. |
| PWA | Manifesto em pt-BR, ícones presentes, início, identificador e escopo em `/tp-tactics/`. O navegador ativou `/tp-tactics/sw.js` e reabriu a página offline. |
| Workflows | `actionlint` 1.7.12 aceitou os arquivos de CI e deploy. Esta análise local não executa os jobs remotos. |

## Conferências adicionais no build

No Chromium, configurei um nome, recarreguei, terminei uma partida e conferi o ponto da máquina. Após outra recarga, confirmei o nome salvo, o placar reiniciado e exatamente um registro em `tp_tactics_db/matches`. Outro contexto do navegador começou sem o nome. Uma rota desconhecida retornou ao tabuleiro. A tela mostrou **© 2026 Thiago Pereira**. Não observei erros de console nos fluxos online.

Comparei capturas da tela inicial do build anterior servido na raiz com o build para Pages, usando Chromium com movimento reduzido. As imagens tiveram SHA-256 idênticos em 1366 × 850, 390 × 844, 280 × 600, 768 × 1024 e 844 × 390. Os arquivos de referência [desktop](screenshots/desktop.png) e [celular](screenshots/mobile.png) mostram a página completa. Essa verificação é restrita à tela e às dimensões medidas.

## Ressalvas

O `npm audit` retornou quatro alertas moderados na cadeia de geração da PWA, envolvendo `minimatch`, `glob`, `workbox-build` e `vite-plugin-pwa`. A correção forçada indicava rebaixar o plugin para 1.1.0. A versão usada no build foi preservada. Não foram medidos cobertura, Lighthouse ou desempenho em aparelhos físicos. A validação local não certifica acessibilidade integral.
