# Game Copilot — Sonic the Hedgehog 2 Edition

Evolução multi-jogo do **Game Copilot** (NestJS, TypeScript strict, MQTT/EMQX e OpenWiki) seguindo o ciclo de **Spec-Driven Development (SDD)** do desafio da DIO.

> **Spec principal:** [Issue #1 — Adicionar Sonic the Hedgehog 2 como segundo jogo do Game Copilot](https://github.com/me6425723-cyber/game-pilote-sonic/issues/1)
> **Tickets:** #2 (T1) · #3 (T2) · #4 (T3) · #5 (T4) · #6 (T5) · #7 (T6) · #8 (T7)
> **Repositório original:** [thpoiani/dio-spec-driven-development-hands-on](https://github.com/thpoiani/dio-spec-driven-development-hands-on)

---

## Jogo escolhido e decisões da spec

- **Segundo jogo:** **Sonic the Hedgehog 2 (Mega Drive, 1992)**, rodando lado a lado com **Super Mario World** (que permanece como padrão).
- **Perfis mantidos:** `casual`, `completionist` e `speedrunner`, sempre inferidos por **regras determinísticas** em TypeScript (nunca por LLM).
- **Regra explícita de Sonic 2:** **anéis isoladamente nunca determinam o perfil** (mesmo 150+ anéis).
  - `speedrunner`: mediana de duração de ato `< 45s`, `0` Chaos Emeralds e no máximo `1` checkpoint (`Star Post`).
  - `completionist`: `2+` Chaos Emeralds, ou `1+` esmeralda com `2+` checkpoints, ou `2+` checkpoints com rota opcional (`exit !== "normal"`).
  - `casual`: fallback para progresso regular sem foco em tempo ou coleta de esmeraldas.
- **Wiki independente:** criada em [`openwiki/sonic-the-hedgehog-2/`](./openwiki/sonic-the-hedgehog-2/) com proveniência em [`knowledge/sources/sonic-2-guide.md`](./knowledge/sources/sonic-2-guide.md) (7 zonas, 11 atos, 4 power-ups/monitores, 6 chefes e checkpoint `Star Post`).
- **Eventos de telemetria próprios sob `game/telemetry/*`:** `checkpoint_activated`, `rings_collected` e `chaos_emerald_collected`, reaproveitando os tópicos comuns (`area_entered`, `level_started`, `level_completed`, `boss_engaged`) e o filtro MQTT `game/#`.
- **Fitas JSON reproduzíveis:** 3 sessões em `src/game/fitas/sonic-the-hedgehog-2/` (`casual.json`, `completionist.json`, `speedrunner.json`).

### O que ficou de fora (fora de escopo)

- Captura direta de emulador/console, screenshots, OCR, visão computacional e overlay.
- Novo broker/transporte (mantém EMQX 5 + MQTT QoS 1).
- Duplicar `EventBus`, `PlayerProfilerService`, `ProgressionAdvisorService`, `console-ui` ou `playthrough-runner`.
- Zonas intermediárias do cartucho entre Hill Top e Death Egg nesta v1 (Mystic Cave, Oil Ocean, Metropolis, Sky Chase e Wing Fortress).
- Conteúdo de wiki sem fontes/proveniência.

---

## Como o motor separa o que é comum do que é de cada jogo

Decisão registrada em [ADR-0003](./docs/adr/0003-multi-game-strategy.md).

| Camada | O que é **comum** (compartilhado) | O que é **específico de cada jogo** |
|---|---|---|
| **Transporte** | `EventBusService`, `MqttEventBus`, EMQX 5 (`game/#`, QoS 1) | Payload dos tópicos próprios de Sonic (`sonic-events.ts`) |
| **Contrato** | `GameContext`, `GameAdapter`, `GameRegistry` (`src/domain/game/game-context.ts`) | `src/game/game-registry.ts` registra Mario (default) e Sonic |
| **Regras e perfis** | `PlayerProfilerService` e `ProgressionAdvisorService` (delegam ao `GameAdapter` injetado) | `src/domain/games/mario/mario-adapter.ts` e `src/domain/games/sonic/sonic-rules.ts` + `sonic-adapter.ts` |
| **Conhecimento** | `KnowledgeLoader` + `scripts/check-wiki.mjs` (aceita `--game=<slug>`) | `openwiki/super-mario-world/` e `openwiki/sonic-the-hedgehog-2/` |
| **Execução e saída** | `playthrough-runner.ts`, `demo.ts` (flag `--game=`), `console-ui.ts` | `src/game/fitas/*.json` (Mario) e `src/game/fitas/sonic-the-hedgehog-2/*.json` (Sonic) |

Os arquivos de core (`game-context.ts`, `player-profiler.service.ts`, `progression-advisor.service.ts`) **não importam nem contêm** IDs de Mario ou Sonic — verificado automaticamente em `tests/multi-game-e2e.test.ts`.

---

## Como executar

Requisitos: **Node 22+**, `npm` e **Podman com `podman compose`** (broker MQTT na porta `1883`).

```bash
npm install
```

### Demo — Sonic the Hedgehog 2

```bash
# Casual (padrão)
npm run demo -- game=sonic-the-hedgehog-2 fita=casual speed=2

# Completionist (Star Post + 50 anéis + Chaos Emeralds)
npm run demo -- game=sonic-the-hedgehog-2 fita=completionist speed=2

# Speedrunner (rota direta, atos < 45s)
npm run demo -- game=sonic-the-hedgehog-2 fita=speedrunner speed=2
```

Também aceita aliases: `game=sonic`, `game=sonic-2`, `game=mario`.

### Demo — Super Mario World (padrão preservado)

```bash
npm run demo
npm run demo -- fita=casual speed=2
```

### Exemplo de saída no console (Sonic 2 — `casual` / `completionist` / `speedrunner`)

Formato emitido por `attachConsole` (`src/presentation/console/console-ui.ts`):

```text
▶ Game Copilot — jogo "Sonic the Hedgehog 2" · fita "completionist" (speed 2x)

[0ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avance em emerald-hill-zone até o chefe em Emerald Hill Zone Act 2.
  evidência: openwiki/sonic-the-hedgehog-2/areas/emerald-hill-zone.md
[600ms] [progression-advisor] (perfil: casual)
  Você tem 56 anéis e Star Post ativo: entre no Special Stage para buscar uma Chaos Emerald (0/7).
  evidência: openwiki/sonic-the-hedgehog-2/areas/special-stage.md
[1950ms] [progression-advisor] (perfil: completionist)
  Você tem 62 anéis e Star Post ativo: entre no Special Stage para buscar uma Chaos Emerald (2/7).
  evidência: openwiki/sonic-the-hedgehog-2/areas/special-stage.md
[2450ms] [progression-advisor] (perfil: completionist)
  Chefe Egg Catcher em casino-night-zone-2: use Shield (absorve 1 golpe sem perder anéis).
  evidência: openwiki/sonic-the-hedgehog-2/power-ups/shield.md
```

```text
▶ Game Copilot — jogo "Sonic the Hedgehog 2" · fita "speedrunner" (speed 2x)

[0ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avance em emerald-hill-zone até o chefe em Emerald Hill Zone Act 2.
  evidência: openwiki/sonic-the-hedgehog-2/areas/emerald-hill-zone.md
[280ms] [progression-advisor] (perfil: speedrunner)
  Rota direta: avance pelo caminho superior de chemical-plant-zone até Chemical Plant Zone Act 2, evitando desvios para Special Stage.
  evidência: openwiki/sonic-the-hedgehog-2/levels/chemical-plant-zone-2.md
[570ms] [progression-advisor] (perfil: speedrunner)
  Chefe Egg Mega Mack em chemical-plant-zone-2: use Speed Shoes (aumento temporário de velocidade de corrida).
  evidência: openwiki/sonic-the-hedgehog-2/power-ups/speed-shoes.md
```

---

## Qualidade e validação

```bash
npm run typecheck                  # tsc --noEmit
npm test                           # suíte completa (vitest)
npm run check:wiki                 # valida todas as wikis (Mario + Sonic)
npm run check:wiki -- game=sonic-the-hedgehog-2   # valida apenas Sonic 2
```

> Se você usar o agente opcional em Python ([`agents/world-advisor/README.md`](./agents/world-advisor/README.md)), configure a chave do OpenRouter apenas em `.env` (nunca commitada no repositório).

### Broker à parte e App Nest

```bash
npm run broker:up     # podman compose up -d
npm start
npm run broker:down   # podman compose down
```

### Wiki visual (OpenWiki)

```bash
npm install -g openwiki
openwiki visualize
```

---

## Estrutura do projeto

```text
src/
├── domain/
│   ├── events/        # contratos comuns + sonic-events.ts + validate-event.ts
│   ├── game/          # seam multi-jogo (GameContext, GameAdapter, GameRegistry)
│   ├── games/
│   │   ├── mario/     # mario-adapter.ts
│   │   └── sonic/     # sonic-rules.ts + sonic-adapter.ts
│   ├── knowledge/     # KnowledgeIndex (+ KnowledgeCheckpoint)
│   ├── profiler/      # regras puras padrão
│   └── progression/   # regras puras padrão
├── application/       # serviços Nest compartilhados (EventBus, Profiler, Advisor)
├── infrastructure/    # knowledge-loader (validação cruzada) + mqtt
├── presentation/      # console-ui
└── game/              # game-registry.ts, fitas/ (Mario + Sonic), runner e demo
```

---

## Documentação

| Documento | Conteúdo |
|---|---|
| [SCOPE.md](./SCOPE.md) | Escopo, decisões registradas e non-goals |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitetura, componentes e contratos |
| [GLOSSARY.md](./GLOSSARY.md) | Vocabulário canônico e regras de naming |
| [ADR-0001](./docs/adr/0001-mqtt-emqx.md) | Transporte MQTT/EMQX |
| [ADR-0002](./docs/adr/0002-world-advisor-python-mcp.md) | WorldAdvisor em Python + MCP |
| [ADR-0003](./docs/adr/0003-multi-game-strategy.md) | Estratégia multi-jogo por adaptadores (`GameAdapter`) |
| [AGENTS.md](./AGENTS.md) | Guia de sessão, estado atual e decisões vinculantes |
| [knowledge/sources/sonic-2-guide.md](./knowledge/sources/sonic-2-guide.md) | Fontes factuais da wiki de Sonic 2 |
