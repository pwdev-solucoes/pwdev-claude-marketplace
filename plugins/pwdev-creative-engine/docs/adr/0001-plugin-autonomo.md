# ADR 0001 — Plugin autônomo, com skills próprias

Data: 2026-12-07 · Status: aceito

## Contexto

O marketplace já tem plugins que cobrem partes do fluxo (pwdev-media, pwdev-uiux, pwdev-qa,
pwdev-prd, pwdev-copy, plugins de vídeo). Depender deles em execução exigiria instalá-los todos e
acoplaria versões.

## Decisão

O Creative Engine não chama nenhum plugin do marketplace em execução. Todas as skills são próprias,
com prefixo `pwdev-`. Os plugins existentes servem como referência de implementação; o que for
adaptado é reescrito para o fluxo de sites e registrado no CHANGELOG com a versão de referência.

## Consequências

- Instalação de um só plugin.
- Lógica parecida mantida em dois lugares: correções num plugin não chegam ao outro sozinhas.
