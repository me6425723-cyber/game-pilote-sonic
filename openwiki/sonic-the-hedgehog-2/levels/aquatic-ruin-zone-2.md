---
title: "Aquatic Ruin Zone Act 2"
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

# Aquatic Ruin Zone Act 2

Encontro contra o Egg Hammer Tank entre dois totens que disparam flechas. Use as flechas fincadas no totem como plataforma para acertar Eggman com segurança.

## Conexões

- **Zona**: [aquatic-ruin-zone](../areas/aquatic-ruin-zone.md)
- **Pré-requisitos**: aquatic-ruin-zone-1

## Dados

```yaml
type: level
id: aquatic-ruin-zone-2
name: Aquatic Ruin Zone Act 2
area: aquatic-ruin-zone
kind: main
exits:
  - kind: normal
    goes-to: casino-night-zone-1
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: [aquatic-ruin-zone-1]
rewards: [rings, star-post, chaos-emerald]
boss: true
```
