# Publicação do TP TACTICS

O [workflow de publicação](../.github/workflows/deploy.yml) atende a pushes e execuções manuais em `main`. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions**. O job de build usa Node 24, instala com `npm ci` e exige tipos, ESLint, formatação, Vitest e Playwright. O job de deploy recebe apenas o artefato de `dist/` e tem as permissões de publicação.

## Caminho do site

O Vite serve o desenvolvimento em `/`. O build e o preview usam `/tp-tactics/` por padrão. Em Actions, `configure-pages` informa o caminho usado em `VITE_BASE_PATH`. O manifesto, o escopo do service worker e os caminhos dos recursos acompanham essa configuração. O HashRouter mantém a rota após o fragmento.

```bash
npm ci
npm run build
npm run preview
```

Abra [o preview](http://localhost:4173/tp-tactics/) e confira o endereço exibido no terminal. Teste a recarga, o ícone, uma partida e uma recarga sem rede após a ativação do service worker. Para simular outro caminho, forneça o mesmo valor de `VITE_BASE_PATH` no build e no preview, com barras inicial e final. Para servir na raiz, use `/`.

Confira o resultado em **Actions** e a URL do ambiente **github-pages**. Uma validação local não confirma publicação. Consulte o [guia do Vite](https://vite.dev/guide/static-deploy.html#github-pages) e a [documentação do Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
