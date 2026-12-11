# ADR 0002 — Codex como único motor de imagem, na versão mais recente

Data: 2026-12-07 · Status: aceito

## Decisão

Imagens raster são geradas só pelo Codex CLI (`codex exec` + `$imagegen`, gpt-image-2), com a cota
do plano da pessoa. Não há rota pela API da OpenAI nem limite de imagens. O Codex fica aprovado no
lock com política de versão `latest`; o doctor exige a versão estável mais recente e só atualiza com
aprovação. Imagens geradas podem ir para entregas comerciais a clientes.

## Alternativas descartadas

- Provedor pela API da OpenAI (cobrança por imagem): descartado por decisão de projeto.
- Delegar ao pwdev-media: descartado pelo ADR 0001.

## Consequências

- Sem rota alternativa se os termos do plano mudarem; o ledger registra cada geração.
- O comportamento de `codex exec` sem interface não tem contrato público estável: o motor verifica o
  arquivo em disco e tem busca de recuperação.
