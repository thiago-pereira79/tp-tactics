# Arquitetura do TP TACTICS

O ponto de entrada [main.tsx](../src/main.tsx) monta o React. [App.tsx](../src/App.tsx) envolve a tela de jogo com o contexto e o HashRouter. A rota principal carrega diretamente a partida. Qualquer outra rota retorna ao início.

- `src/engines/game/` valida e aplica jogadas sem depender de React ou do DOM.
- `src/engines/ai/` seleciona o algoritmo por dificuldade, avalia as posições e produz métricas.
- `src/features/game/GamePage.tsx` coordena a vez, o placar, as configurações e a resposta da máquina.
- `src/components/` contém o tabuleiro, os símbolos, os modais e a camada de conectividade.
- `src/app/AppContext.tsx` carrega as preferências e recupera registros por meio de `src/storage/`.
- `src/services/` reúne áudio, estatísticas e funções de avaliação de conquistas.

O reinício limpa a resposta agendada e incrementa `epochRef`. O callback verifica a época e o `matchId` antes de aplicar um lance. Uma coleção de identificadores já processados evita registrar o mesmo resultado duas vezes. O fluxo é exercitado nos [testes de integração](../tests/integration/app.test.tsx).
