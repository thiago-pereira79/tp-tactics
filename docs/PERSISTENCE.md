# Persistência e privacidade do TP TACTICS

O placar e a partida em andamento vivem no estado do React. Ao recarregar a página, o jogador inicia outra rodada com o placar zerado.

O módulo [preferences.ts](../src/storage/preferences.ts) lê e valida as preferências em `tp_tactics_prefs_v1` no localStorage. O nome é opcional e a interface usa português do Brasil.

O banco `tp_tactics_db`, versão 1, define as coleções `matches` e `achievements`. Ao terminar uma partida, a aplicação grava o resultado por identificador em `matches`. Os dados gravados não alimentam o placar da nova sessão. Se o banco estiver indisponível, registros em memória podem se perder ao recarregar.

O módulo [indexedDb.ts](../src/storage/indexedDb.ts) também contém rotinas de CSV e validação de backup JSON. São utilitários internos cobertos por testes. A tela de jogo não oferece exportação, restauração ou consulta de histórico.

As partidas ficam no perfil do navegador, sem sincronização entre dispositivos. O site pode requisitar fontes externas. Ao limpar dados da origem, o navegador pode remover dados de outros aplicativos hospedados na mesma origem.
