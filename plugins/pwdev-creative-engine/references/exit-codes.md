# Códigos de saída da CLI `pwdev-creative`

| Código | Significado | O que fazer |
|---|---|---|
| 0 | ok | — |
| 1 | uma checagem ou gate rodou e falhou; limite de ciclos de correção atingido | ler a lista de problemas; no limite de ciclos, escalar para a pessoa |
| 2 | uso errado, configuração ou arquivo inválido, erro interno | corrigir o comando ou o arquivo apontado |
| 3 | falta uma aprovação registrada (plano de ativos, release); em `provedores novidades` e `provedores atualizar`, há revisão nova de provedor aguardando revisão | mostrar o plano ou o inventário e pedir o "sim"; registrar com `--por <nome>` |
| 5 | o Codex ou um provedor falhou ou não entregou arquivo utilizável | mostrar a mensagem; com `quota`, marcar a execução como `blocked` |
| 6 | ferramenta ausente ou sem login (Codex, Node) | pedir à pessoa que instale ou faça login; nunca instalar sem aprovação |
| 7 | recurso desabilitado, versão desatualizada ou provedor não aprovado | rodar o doctor; atualizar só com aprovação |

Um número nunca muda de significado. Resultado ausente é `not_run` ou `blocked`, jamais `passed`.
