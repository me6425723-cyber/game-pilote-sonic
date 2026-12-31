---
title: "Hill Top Zone Act 1"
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

# Hill Top Zone Act 1

Combina colinas abertas com cavernas aquecidas e teleféricos. Cuidado com as erupções de lava em pontos estreitos.

## Conexões

- **Zona**: [hill-top-zone](../areas/hill-top-zone.md)
- **Pré-requisitos**: casino-night-zone-2

## Dados

```yaml
type: level
id: hill-top-zone-1
name: Hill Top Zone Act 1
area: hill-top-zone
kind: main
exits:
  - kind: normal
    goes-to: hill-top-zone-2
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [casino-night-zone-2]
rewards: [rings, star-post]
boss: false
```
