---
title: "Chemical Plant Zone Act 2"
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

# Chemical Plant Zone Act 2

Inclui a subida em blocos móveis sobre líquido rosa e o confronto contra o Egg Mega Mack. Colete o escudo se estiver disponível antes da arena.

## Conexões

- **Zona**: [chemical-plant-zone](../areas/chemical-plant-zone.md)
- **Pré-requisitos**: chemical-plant-zone-1

## Dados

```yaml
type: level
id: chemical-plant-zone-2
name: Chemical Plant Zone Act 2
area: chemical-plant-zone
kind: main
exits:
  - kind: normal
    goes-to: aquatic-ruin-zone-1
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [chemical-plant-zone-1]
rewards: [rings, star-post, chaos-emerald]
boss: true
```
