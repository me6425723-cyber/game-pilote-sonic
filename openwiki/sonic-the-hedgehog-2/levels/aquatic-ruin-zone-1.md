---
title: "Aquatic Ruin Zone Act 1"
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

# Aquatic Ruin Zone Act 1

A rota superior evita o afogamento e é muito mais rápida. A rota inferior exige atenção às bolhas de ar.

## Conexões

- **Zona**: [aquatic-ruin-zone](../areas/aquatic-ruin-zone.md)
- **Pré-requisitos**: chemical-plant-zone-2

## Dados

```yaml
type: level
id: aquatic-ruin-zone-1
name: Aquatic Ruin Zone Act 1
area: aquatic-ruin-zone
kind: main
exits:
  - kind: normal
    goes-to: aquatic-ruin-zone-2
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [chemical-plant-zone-2]
rewards: [rings, star-post]
boss: false
```
