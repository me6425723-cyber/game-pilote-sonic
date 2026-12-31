---
title: "Chemical Plant Zone Act 1"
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

# Chemical Plant Zone Act 1

Ato focado em velocidade e plataformas alternadas. Speedrunners devem priorizar a rota superior para evitar as câmaras de líquido químico.

## Conexões

- **Zona**: [chemical-plant-zone](../areas/chemical-plant-zone.md)
- **Pré-requisitos**: emerald-hill-zone-2

## Dados

```yaml
type: level
id: chemical-plant-zone-1
name: Chemical Plant Zone Act 1
area: chemical-plant-zone
kind: main
exits:
  - kind: normal
    goes-to: chemical-plant-zone-2
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [emerald-hill-zone-2]
rewards: [rings, star-post, speed-shoes]
boss: false
```
