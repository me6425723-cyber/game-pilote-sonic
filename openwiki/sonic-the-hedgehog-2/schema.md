---
title: "Sonic the Hedgehog 2 — schema do conhecimento"
type: "Referência"
openwiki_generated: true
verified:
  - by: antigravity/sdd-cycle
    at: 2026-12-30T23:00:00.000Z
sources:
  - id: sonic-2-source-guide-md
    resource: repo://knowledge/sources/sonic-2-guide.md
generated: { by: "antigravity", at: "2026-12-30T23:00:00.000Z" }
---

# Sonic the Hedgehog 2 — schema do conhecimento

O conhecimento de Sonic the Hedgehog 2 segue o mesmo contrato estrutural validado pelo `scripts/check-wiki.mjs`, permitindo que o `loadKnowledge("sonic-the-hedgehog-2")` e o motor de regras compartilhado carreguem a wiki sem código específico de parser.

## Tipos de página

| `type` | Campos obrigatórios | Papel em Sonic 2 |
|---|---|---|
| `area` | `id`, `name`, `order`, `unlocks` | Zona do jogo (Emerald Hill, Chemical Plant...) ou Special Stage |
| `level` | `id`, `name`, `area`, `kind` (`main`/`side`), `exits`, `prerequisites`, `rewards`, `boss` | Ato específico de uma zona (ex.: `emerald-hill-zone-1`, `chemical-plant-zone-2`) |
| `power-up` | `id`, `name`, `effect`, `recommended-for` | Monitor ou transformação relevante (Shield, Invincibility, Speed Shoes, Super Sonic) |
| `boss` | `id`, `name`, `castle`, `defeated-unlocks` | Chefe de fim de zona (`castle` referencia o ato onde o chefe aparece) |

## Convenções

- IDs sempre em inglês `kebab-case` (ex.: `emerald-hill-zone-2`, `egg-drillster`).
- Prosa em português brasileiro (pt-BR).
- Proveniência obrigatória via `sources:` no frontmatter apontando para `repo://knowledge/sources/sonic-2-guide.md`.
- Nenhum dado de Super Mario World entra nesta pasta.
