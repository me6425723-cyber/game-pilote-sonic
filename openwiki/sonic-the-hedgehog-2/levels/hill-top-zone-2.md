---
title: "Hill Top Zone Act 2"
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

# Hill Top Zone Act 2

Enfrenta o Egg Scorch em uma arena com duas ilhas sobre lava. Atinja a máquina quando ela emergir e desvie das bolas de fogo lançadas na superfície.

## Conexões

- **Zona**: [hill-top-zone](../areas/hill-top-zone.md)
- **Pré-requisitos**: hill-top-zone-1

## Dados

```yaml
type: level
id: hill-top-zone-2
name: Hill Top Zone Act 2
area: hill-top-zone
kind: main
exits:
  - kind: normal
    goes-to: death-egg-zone-1
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [hill-top-zone-1]
rewards: [rings, star-post, chaos-emerald]
boss: true
```
