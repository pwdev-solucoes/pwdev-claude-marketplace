# PWDEV Motion Engine

*Read in [English](./README.md).*

Plugin para produzir vídeos locais de 10 a 60 segundos. A CLI acompanha a produção do briefing ao MP4 e registra aprovações por hash. As skills ajudam com roteiro, storyboard, direção de arte, áudio e revisão. O motor desta versão é Remotion.

## 1. Instale o plugin

Use um checkout do marketplace que já contenha `plugins/pwdev-motion-engine`. Em Bash ou Zsh, aponte a variável abaixo para a raiz desse checkout.

```sh
export PWDEV_MARKETPLACE="/caminho/para/pwdev-claude-marketplace"
```

### Claude Code

```sh
claude plugin marketplace add "$PWDEV_MARKETPLACE"
claude plugin install pwdev-motion-engine@pwdev-claude-marketplace
```

Se o marketplace já estiver cadastrado, execute `claude plugin marketplace update pwdev-claude-marketplace` antes de instalar. Abra uma sessão na pasta da produção e chame `/pwdev-motion-engine:pwdev-motion-director`.

### Codex

```sh
codex plugin marketplace add "$PWDEV_MARKETPLACE"
codex plugin add pwdev-motion-engine@pwdev-claude-marketplace
```

Em uma nova sessão na pasta da produção, peça: “Use a skill `pwdev-motion-director` para planejar um vídeo de 10 segundos e me mostrar o storyboard para aprovação.”

## 2. Prepare o projeto local

Instale Node.js 22.18 ou superior, npm, FFmpeg, FFprobe e um executável local compatível de Chrome ou Chromium. Os comandos abaixo criam um projeto separado do checkout e fixam as versões do Remotion e do React. Guarde o `package-lock.json` e use `npm ci` para reproduzir a instalação em outra máquina. [Opções do navegador no Remotion](https://www.remotion.dev/docs/cli/render#--browser-executable)

```sh
export PWDEV_MOTION_PLUGIN="$PWDEV_MARKETPLACE/plugins/pwdev-motion-engine"
pwdev-motion() {
  node "$PWDEV_MOTION_PLUGIN/packages/cli/motion.ts" "$@"
}

mkdir -p "$HOME/Videos/pwdev-motion-demo"
cd "$HOME/Videos/pwdev-motion-demo"
npm init -y
npm install --save-exact @remotion/cli@4.0.535 remotion@4.0.535 react@19.3.1 react-dom@19.3.1

# No macOS, se o Chrome estiver em /Applications.
export PWDEV_MOTION_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

pwdev-motion init --profile typography
pwdev-motion doctor
```

Em outro sistema, substitua o caminho do navegador pelo executável instalado. O `doctor` mostra se encontrou os binários, o navegador e o Remotion local. A função `pwdev-motion` fica disponível no terminal em que foi declarada. Em outra sessão, declare-a novamente ou invoque o arquivo TypeScript diretamente com Node.

## 3. Crie e valide um storyboard de 10 segundos

O exemplo usa duas cenas tipográficas. Rode o bloco na pasta de um projeto recém-inicializado.

```sh
node --input-type=module <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';

const config = JSON.parse(readFileSync('motion.json', 'utf8'));
Object.assign(config, {durationSeconds: 10, fps: 30, width: 640, height: 360});
writeFileSync('motion.json', JSON.stringify(config, null, 2) + '\n');
writeFileSync('BRIEF.md', '# Briefing\nApresentar a ideia de uma rotina simples em vídeo horizontal.\n');
writeFileSync('SCRIPT.md', '# Roteiro\n0–4 s: Um passo de cada vez.\n4–10 s: Comece hoje.\n');
writeFileSync('STORYBOARD.json', JSON.stringify({
  schemaVersion: 1,
  fps: 30,
  durationFrames: 300,
  scenes: [
    {id: 'abertura', startFrame: 0, durationFrames: 120, intent: 'Apresentar a ideia', text: 'Um passo de cada vez.', assets: []},
    {id: 'encerramento', startFrame: 120, durationFrames: 180, intent: 'Convidar à ação', text: 'Comece hoje.', assets: []}
  ]
}, null, 2) + '\n');
JS

pwdev-motion plan --brief BRIEF.md
pwdev-motion storyboard
```

O JSON de saída de `storyboard` contém o `hash` do arquivo. Abra `STORYBOARD.json`, revise o texto e a divisão dos frames, e então substitua o marcador abaixo pelo hash retornado.

```sh
pwdev-motion approve storyboard --artifact-hash 'COLE_O_HASH_DO_STORYBOARD'
```

## 4. Renderize e revise o animatic

Antes do primeiro render, revise a licença do Remotion. Se tiver autorização para usar o motor no seu contexto, altere `remotionLicenseAccepted` para `true` em `motion.json`. Como a configuração faz parte do plano, rode `plan` e `storyboard` novamente e reaprove o hash retornado após qualquer alteração nessa etapa. [Termos do Remotion](https://www.remotion.dev/docs/terms)

```sh
pwdev-motion animatic
```

Assista a `.motion/animatic.mp4`. Se o ritmo e o texto estiverem aprovados, registre o hash retornado por `animatic`.

```sh
pwdev-motion approve animatic --artifact-hash 'COLE_O_HASH_DO_ANIMATIC'
```

## 5. Gere o preview e rode o QA

O exemplo mantém a trilha silenciosa e inclui legendas de texto. Em um projeto com imagens e áudio, use os modelos em [templates](./templates) e os contratos em [schemas](./schemas). O manifesto de assets exige caminho relativo, SHA-256, autoria, origem, licença e uso permitido.

```sh
cp "$PWDEV_MOTION_PLUGIN/templates/ASSET-MANIFEST.json" ASSET-MANIFEST.json
cat > AUDIO-MAP.json <<'JSON'
{
  "schemaVersion": 1,
  "tracks": [],
  "captions": [
    {"startFrame": 0, "endFrame": 120, "text": "Um passo de cada vez."},
    {"startFrame": 120, "endFrame": 300, "text": "Comece hoje."}
  ]
}
JSON

pwdev-motion build --engine remotion
pwdev-motion preview
pwdev-motion audit
```

Revise `.motion/preview.mp4`, `.motion/QA-REPORT.json` e as folhas `.motion/QA-REPORT-contact-*.png`. O QA automático verifica decodificação, codecs, resolução, FPS e contagem de frames. Revise também legibilidade, estética, continuidade, legendas e direitos com a [rubrica por cena](./standards/review.md).

Para ajustar a composição, edite `motion-entry.tsx` e repita `build`, `preview` e `audit`. O render resolve imports relativos a partir da localização original da composição. Liste os módulos locais importados, inclusive os indiretos, em `COMPOSITION-FILES.json`, por exemplo `["scenes/Title.tsx", "scenes/tokens.ts"]`, e execute `build` novamente. Assim a CLI verifica os hashes desses arquivos e inclui os módulos na entrega.

Após o QA e a revisão humana, registre o hash devolvido por `pwdev-motion preview`. Se precisar recuperar o valor, consulte o registro `PREVIEWED` de `pwdev-motion resume`.

```sh
pwdev-motion approve preview --artifact-hash 'COLE_O_HASH_DO_PREVIEW'
```

Uma nova versão do preview requer nova aprovação antes do master.

## 6. Gere o master e exporte

```sh
pwdev-motion render --target master
```

Revise `.motion/master.mp4` e `.motion/QA-MASTER.json`. Depois de aprovar o vídeo, use o hash devolvido por `render`.

```sh
pwdev-motion approve master --artifact-hash 'COLE_O_HASH_DO_MASTER'
pwdev-motion export --target master
```

Em `dist/` ficam o MP4 H.264/AAC, as legendas SRT e VTT, as fontes editáveis, o manifesto de ativos, os relatórios de QA e `checksums.json`. As legendas são arquivos separados. A entrega existente precisa ser movida antes de uma nova exportação.

## Retomada e diagnóstico

| Situação | Ação |
|---|---|
| Dúvida sobre a etapa atual | Rode `pwdev-motion resume` para ver as etapas válidas e as aprovações registradas. |
| Roteiro, configuração ou mídia mudou | Rode `resume` e refaça o fluxo a partir da primeira etapa invalidada. |
| Dependência ausente | Rode `doctor` na pasta da produção e confira o executável indicado em `PWDEV_MOTION_BROWSER`. |
| Quer conferir a chamada antes de executar | Acrescente `--dry-run` ao comando. A opção descreve a chamada. |
| Precisa de uma peça vertical | Inicie outra produção com altura maior que a largura e revise a composição para o canal. O alvo implementado é `master`. |

## Segurança e aprovações

- Cada aprovação fica presa ao SHA-256 do artefato aprovado. Editar o storyboard, a composição ou a
  mídia invalida as etapas seguintes e as aprovações delas.
- O render se recusa a começar enquanto `remotionLicenseAccepted` não for `true` em `motion.json`.
- Os assets ficam dentro da pasta da produção; a CLI recusa caminhos absolutos e caminhos que saem do
  projeto.
- Tudo roda localmente, com os executáveis que você instalou. Nada é enviado para fora.

Para verificar o plugin no checkout, rode `npm test` e `claude plugin validate --strict .` em `plugins/pwdev-motion-engine`. Os testes de mídia usam FFmpeg e FFprobe do PATH. HyperFrames e o benchmark comparativo estão previstos para fases posteriores.

