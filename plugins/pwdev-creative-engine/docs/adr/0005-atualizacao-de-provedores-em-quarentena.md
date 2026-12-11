# ADR 0005 — Atualização de provedores em quarentena, com inventário

Data: 2026-12-07 · Status: aceito

## Contexto

Hallmark, Taste e Impeccable mudam com frequência (o Impeccable publicou revisões no mesmo dia da
primeira revisão). A homologação manual (clonar, revisar, calcular o hash) não escala e não mostra o
que mudou entre uma revisão e outra.

## Decisão

- `provedores atualizar` baixa cada revisão nova numa quarentena fora do projeto e lê a árvore pelo
  tar do `git archive`. Nenhum script, hook, instalador ou `npx` do provedor roda.
- O `treeSha256` do lock é o SHA-256 desse tar; a aprovação confere de novo a cópia em quarentena.
- O inventário é estático e gerado (`providers/inventario/`), com as mudanças desde a revisão
  homologada. Ele aponta o que revisar; a decisão continua humana.
- O lock só muda com `provedores aprovar --por`, depois do "sim" da pessoa. Uma revisão nova de um
  provedor homologado não move o lock.
- `atualizar`, `aprovar` e `rejeitar` são comandos de mantenedor: gravam arquivos que acompanham o
  plugin e só rodam num checkout do repositório (código 7 na cópia instalada, que a próxima
  atualização substituiria). A homologação chega às pessoas por commit e nova versão do plugin.

## Alternativas descartadas

- Atualizar com o instalador do provedor (`npx skills add`): executa código não revisado.
- Seguir sempre a revisão mais recente: perde a garantia do lock.

## Consequências

- A checagem pode ser agendada (`provedores novidades`, saída 3 quando há novidade).
- O inventário marca termos de telemetria, hosts e variáveis por ocorrência no código; citar não
  prova uso. Os trechos copiados do provedor são dados, não instruções.
