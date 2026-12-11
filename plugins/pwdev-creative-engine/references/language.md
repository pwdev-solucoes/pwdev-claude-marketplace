# Idioma

Conversa, artefatos e relatórios seguem o idioma da pessoa: pt-BR por padrão, inglês se ela
escrever em inglês. Para decidir:

1. Campo `locale` de `.pwdev/creative.yaml`, se existir.
2. Senão, o idioma do pedido.
3. Ambíguo: pt-BR.

A saída da CLI `pwdev-creative` é em pt-BR; traduza o resumo quando a conversa for em inglês.
**Nunca traduza** id de ativo, nome de skill, comando, campo JSON, estado da execução nem mensagem
de erro de ferramenta: cite como veio. O prompt enviado ao Codex é sempre em inglês; mostre à
pessoa a versão em pt-BR do assunto.
