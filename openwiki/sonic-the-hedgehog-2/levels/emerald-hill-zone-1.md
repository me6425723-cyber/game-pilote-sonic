---
title: "Emerald Hill Zone Act 1"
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

# Emerald Hill Zone Act 1

Ato introdutório rápido com loopings e monitores de anéis. Ótimo ponto para juntar 50 anéis e ativar o primeiro Star Post para o Special Stage.

## Conexões

- **Zona**: [emerald-hill-zone](../areas/emerald-hill-zone.md)
- **Pré-requisitos**: nenhum (início do jogo)

## Dados

```yaml
type: level
id: emerald-hill-zone-1
name: Emerald Hill Zone Act 1
area: emerald-hill-zone
kind: main
exits:
  - kind: normal
    goes-to: emerald-hill-zone-2
  - kind: secret
    goes-to: special-stage
    requirement: 50-rings-star-post
prerequisites: []
rewards: [rings, star-post, chaos-emerald]
boss: false
```
