# Algoritmos de Inteligência Artificial — TP TACTICS

## Níveis de Dificuldade

| Nível | Algoritmo | Comportamento |
| :--- | :--- | :--- |
| 01. Iniciante | `random.ts` | Seleção uniforme sobre casas livres (PRNG injetável para determinismo em testes). |
| 02. Fácil | `heuristic-noisy` | Avaliação heurística de 1 passo com 45% de chance de sortear o lance quando há mais de uma casa livre. |
| 03. Intermediário | `heuristic-tactical` | Captura vitórias imediatas, bloqueia derrotas imediatas e prioriza centro/cantos sem detectar garfos futuros. |
| 04. Difícil | `minimax-depth-limited` | Minimax com poda Alpha-Beta limitado a profundidade `3` e função heurística nas folhas não terminais. |
| 05. Imbatível | `minimax-alpha-beta` | Busca exaustiva até estados terminais (`profundidade = 9`). |

## Pontuação e Profundidade

- Vitória da IA na profundidade `d`: `100 - d` (prioriza vitórias mais rápidas).
- Derrota da IA na profundidade `d`: `d - 100` (adia derrotas inevitáveis ao máximo).
- Empate: `0`.

## Poda Alpha-Beta e Limites de Avaliação

O motor `alphaBeta.ts` aplica ordenação estratégica inicial (`[4, 0, 2, 6, 8, 1, 3, 5, 7]`) para maximizar podas. Cada candidato raiz registra explicitamente se sua pontuação é `exact` ou `upper` (limite superior obtido por poda quando `score <= alpha`) nas métricas internas da decisão.
