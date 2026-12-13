# Estratégia de testes do TP TACTICS

## Vitest

Execute `npm test` para uma rodada ou `npm run test:watch` para acompanhar edições.

- [Regras](../tests/unit/gameEngine.test.ts) verifica vitórias, empate, ocupação, alternância, término e reinício.
- [IA](../tests/unit/aiEngine.test.ts) compara as buscas, verifica jogadas táticas, simula adversários ótimos e percorre as sequências humanas contra o nível Imbatível.
- [Persistência](../tests/unit/persistenceAndStats.test.ts) verifica deduplicação, sanitização, cálculos e funções internas de importação e exportação.
- [Integração](../tests/integration/app.test.tsx) cobre a tela única, o teclado, a partida até o fim, o placar, trocas de nível e peça, a vez da máquina e as preferências em português. Também verifica a ausência de seletor de idioma e de notificação de atualização.

## Playwright

Com Chromium instalado e a porta 3000 disponível, execute `npm run test:e2e`. A [suíte](../tests/e2e/app.spec.ts) abre o servidor de desenvolvimento e verifica a geometria da página em 27 dimensões, o foco nos modais e uma partida durante mudanças de orientação.

Os testes de produção constam no [registro de validação](VALIDACAO.md).
