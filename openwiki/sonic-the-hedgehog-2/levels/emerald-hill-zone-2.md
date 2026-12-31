---
title: "Emerald Hill Zone Act 2"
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

# Emerald Hill Zone Act 2

Encerra com o chefe Egg Drillster (Dr. Eggman em um carro com broca frontal). Mantenha anéis para errar com segurança e ataque por cima quando o veículo recuar.

## Conexões

- **Zona**: [emerald-hill-zone](../areas/emerald-hill-zone.md)
- **Pré-requisitos**: emerald-hill-zone-1

## Dados

```yaml
type: level
id: emerald-hill-zone-2
name: Emerald Hill Zone Act 2
area: emerald-hill-zone
kind: main
exits:
  - kind: normal
    goes-to: chemical-plant-zone-1
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [emerald-hill-zone-1]
rewards: [rings, star-post, chaos-emerald]
boss: true
```
