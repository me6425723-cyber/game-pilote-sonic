---
title: "Casino Night Zone Act 2"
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

# Casino Night Zone Act 2

Chefe Egg Catcher em uma arena em formato de tigela. Suba nas rampas laterais ou use o Spin Dash para alcançar o Eggmobile evitando as bombas elétricas.

## Conexões

- **Zona**: [casino-night-zone](../areas/casino-night-zone.md)
- **Pré-requisitos**: casino-night-zone-1

## Dados

```yaml
type: level
id: casino-night-zone-2
name: Casino Night Zone Act 2
area: casino-night-zone
kind: main
exits:
  - kind: normal
    goes-to: hill-top-zone-1
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [casino-night-zone-1]
rewards: [rings, star-post, chaos-emerald]
boss: true
```
