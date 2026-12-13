# Design System — TP TACTICS (Playful Retro)

## Direção Criativa

Identidade **Playful Retro — Happy Childhood — Casual Game Design**: luminosa, colorida, amigável e tátil, inspirada em jogos de tabuleiro e papelaria escolar, sem estética corporativa, azul, azul-marinho ou preto puro.

## Paleta Cromática (`src/styles/themes.css`)

- **Base Neutra**:
  - Vanilla (Canvas principal): `#FFF9ED`
  - Superfície clara das casas e cards: `#FFFDF8` / `#FFFDF7`
  - Contorno e tipografia principal (Chocolate): `#50372E` · Texto secundário: `#755346`
- **Cores Expressivas**:
  - Sunny Yellow (Moldura do tabuleiro e destaques): `#FFD65A`
  - Papaya (Símbolo X / ações principais): `#FF7657` (SVG `#F25430`, botão AA `#CF4424`)
  - Apple Green (Símbolo O / vitória / níveis ativos): `#A6CE72` (SVG `#498A22`)
  - Bubblegum Pink (Detalhes geométricos e acentos sutis): `#F5A9BF`

## Tipografia (`src/styles/tokens.css`, `src/styles/typography.css`)

- **Títulos / Identidade / Placar**: `Fredoka` (arredondada, expressiva, com `tabular-nums` no placar).
- **Textos / Controles / Modais**: `Nunito` (amigável, clara e de alta legibilidade).

## Acessibilidade e Movimento

- Navegação completa por teclado no tabuleiro (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Enter`, `Space`) com rótulos internos acessíveis sem expor coordenadas A1–C3 visualmente.
- Foco visível (`:focus-visible`), casas inteiras como alvos de toque, anúncios em região `aria-live="polite"`, ícones semânticos além da cor e suporte a `prefers-reduced-motion` e à preferência do usuário em Configurações.
