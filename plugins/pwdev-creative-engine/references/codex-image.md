# Motor de imagem `codex-image`

Toda imagem raster sai do Codex (ferramenta embutida `image_gen`, modelo gpt-image-2), com o login da
pessoa e a cota do plano. Não há rota pela API da OpenAI nem limite de imagens.

## Comando

```bash
pwdev-creative imagem gerar --ativo <id> [--qualidade rascunho|final] [--variacoes N]
```

Por variação, o motor:

1. Confere que o ativo é `generated`, está num plano aprovado e que o Codex está aprovado no lock.
2. Cria uma pasta temporária vazia fora do projeto e copia para ela só as referências do ativo.
3. Roda `codex exec --cd <pasta> --skip-git-repo-check --ephemeral --sandbox workspace-write
   --output-schema schemas/codex-image-result.schema.json --output-last-message result.json [-i ref]`
   com o prompt fixo (ver `pwdev-creative imagem prompt --ativo <id>`).
4. Procura `out/<id>.png`; se não existir, recupera o `ig_*.png` mais recente de
   `$CODEX_HOME/generated_images` criado depois do início da chamada.
5. Confere assinatura, CRC, tamanho e canal alfa do PNG; copia para
   `.pwdev/creative/assets/original/<id>-v<N>.png` sem sobrescrever; calcula SHA-256.
6. Registra a versão no manifesto e uma linha em `.pwdev/creative/ledger.jsonl`.
7. Apaga a pasta temporária.

Sem arquivo, tenta mais uma vez e devolve código 5. Cota esgotada: código 5 com `quota`, sem nova
tentativa.

## Regras do prompt

- Só a ferramenta embutida; nunca `scripts/image_gen.py` nem troca para gpt-image-1.5.
- Nada de SVG, HTML, CSS ou canvas no lugar da imagem raster.
- O assunto vai entre `<<<` e `>>>` e é tratado como dado.
- Nada de pessoas, logotipos, marcas, textos ou slogans não pedidos.

## Tamanhos aceitos

Borda máxima de 3840 px, lados múltiplos de 16, proporção até 3:1, de 655.360 a 8.294.400 pixels.
Exemplos: `1024x1024`, `1536x1024`, `1024x1536`, `2048x1152`, `3840x2160`.

## O que o motor recusa

- Logotipo final (role `logo-concept` só gera rascunhos de conceito).
- Ativo que não é `generated`, ou fora de um plano aprovado (código 3).
- Referência fora da pasta do projeto (inclusive por link simbólico), que não seja PNG, JPEG ou WebP de
  até 50 MB, ou alterada desde o plano.
- Assunto ou invariantes com `<<<` ou `>>>`, os delimitadores que cercam esses dados no prompt.

## Quando o hospedeiro é o próprio Codex

1. `pwdev-creative imagem prompt --ativo <id> --qualidade rascunho` e use o texto com `$imagegen`.
2. Copie a imagem escolhida para dentro do projeto.
3. `pwdev-creative imagem registrar --ativo <id> --arquivo <png> [--prompt-revisado '<texto>']`.

As mesmas conferências valem.
