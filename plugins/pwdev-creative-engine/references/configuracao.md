# Configuração do projeto (`.pwdev/creative.yaml`)

Schema: `<plugin-root>/schemas/config.schema.json`. Modelo: `<plugin-root>/templates/creative.yaml`.
Obrigatórios: `schemaVersion`, `profile`, `mode`. O resto usa os padrões abaixo.

| Campo | Padrão | Valores |
|---|---|---|
| `stack` | `auto` | `auto` ou identificador (`laravel-vue`) |
| `locale` | `pt-BR` | código de idioma |
| `providers.structure` | `hallmark` | `hallmark`, `none` |
| `providers.conception` | `taste` | `taste`, `none` |
| `providers.critique` | `impeccable` | `impeccable`, `none` |
| `quality.maxCorrectionCycles` | `4` | 0 a 4 |
| `quality.minimumScore` | `85` | 0 a 100 |
| `quality.viewports` | `[320, 390, 768, 1024, 1440]` | larguras em px |
| `quality.accessibility` | `WCAG-2.2-AA` | — |
| `quality.lighthousePerformance` | `90` | 0 a 100 |
| `quality.pages` | `[/]` | caminhos testados pelos gates de navegador |
| `quality.commands` | detectados | `build`, `lint`, `test`, `e2e` (comandos do projeto) |
| `quality.commandTimeoutSeconds` | `600` | 10 a 3600 |
| `quality.allowedHosts` | `[]` | hosts além dos locais em que os gates podem rodar |
| `permissions.network` | `allowlist` | `allowlist`, `none` |
| `permissions.deployment` | `false` | sempre `false` |
| `permissions.externalUploads` | `false` | booleano |
| `permissions.dependencyChanges` | `approval-required` | `approval-required`, `forbidden` |
| `assets.imageEngine` | `codex-image` | único motor |
| `assets.codexVersion` | `latest` | `latest` ou versão exata |
| `assets.draftVariations` | `2` | 1 a 4 |
| `assets.approval` | `per-stage` | — |
| `assets.formats` | `[avif, webp]` | `avif`, `webp`, `png`, `jpeg` |
| `assets.widths` | `[480, 960, 1440, 1920]` | larguras em px |
| `motion.runtime` | `auto` | `auto`, `css`, `motion-vue`, `gsap` |
| `motion.video` | `hyperframes` | `hyperframes`, `remotion`, `none` |
| `motion.autoplayMaxSeconds` | `5` | segundos |

`providers.<papel>: none` desativa o provedor externo daquela etapa por decisão explícita; a etapa
segue só com a skill do plugin. Não há limite de imagens geradas.
