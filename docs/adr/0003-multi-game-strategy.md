# ADR-0003: Estratégia multi-jogo por adaptadores (`GameAdapter`)

- **Status:** Aceito
- **Data:** 2026-12-30
- **Spec relacionada:** Issue #1 (`[SPEC] Adicionar Sonic the Hedgehog 2 como segundo jogo do Game Copilot`)
- **Ticket:** #2 (T1 — Contrato de seleção do jogo e arquitetura multi-jogo)

## Contexto

O Game Copilot nasceu focado em **Super Mario World**, com alguns pressupostos específicos acoplados diretamente aos módulos de aplicação e domínio (`loadKnowledge("super-mario-world")`, área inicial `"yoshis-island"`, regras de loop da Forest of Illusion e recomendação de Cape Feather para castelos).

Ao adicionar **Sonic the Hedgehog 2 (Mega Drive)** como segundo jogo suportado, precisávamos evitar duas armadilhas:

1. **Duplicar o motor** (criar `SonicProfilerService`, `SonicAdvisorService`, outro `EventBus` ou outro runner).
2. **Espalhar condicionais `if (game === "sonic")` pelo core**, o que dificultaria a evolução para um terceiro jogo.

## Decisão

Separar o que é **comum** do que é **específico de cada jogo** por meio de uma interface de estratégia (`GameAdapter`) definida em `src/domain/game/game-context.ts`:

### O que é comum (motor compartilhado)

- Transporte e contrato de eventos (`EventBusService`, `MqttEventBus`, broker EMQX 5).
- Serviços de aplicação (`PlayerProfilerService`, `ProgressionAdvisorService`).
- Loader e validador estrutural da wiki (`loadKnowledge`, `scripts/check-wiki.mjs`).
- Runner de fitas JSON e formatação de console (`playthrough-runner.ts`, `console-ui.ts`).
- Contrato de recomendação (`source`, `profile`, `message`, `evidence.wikiPage`).

### O que é específico de cada jogo

- Adaptador de regras (`GameAdapter<TState>`): estado inicial da sessão, atualização de estado (`observeWorld`), inferência determinística de perfil (`inferProfile`) e recomendação de progressão (`recommend`).
- Base de conhecimento independente em `openwiki/<game-slug>/` com proveniência própria.
- Fitas de playthrough JSON reproduzíveis.
- Vocabulário e eventos de telemetria próprios quando necessário (mantendo o prefixo `game/telemetry/*`).

### Registro e compatibilidade

- Um `GameRegistry` explícito (em `src/game/game-registry.ts`, na borda de composição) registra os adaptadores suportados e resolve a seleção com validação *fail-fast* (`UnknownGameError`).
- `super-mario-world` permanece como o jogo padrão quando nenhum jogo é especificado, garantindo retrocompatibilidade total com a demo e os testes originais.
- O core (`src/domain/game/game-context.ts` e serviços de aplicação) **não importa** IDs, fases ou regras de Mario ou Sonic.

## Consequências

- **Positivas:** adicionar um terceiro jogo exige apenas uma nova pasta em `openwiki/<slug>/`, um novo `GameAdapter`, suas fitas e o registro no `game-registry.ts` — sem alterar o barramento, o profiler ou o advisor.
- **Positivas:** regras permanecem puras, determinísticas e testáveis sem NestJS nem LLM.
- **Trade-off:** um pequeno nível extra de indireção via DI (`GAME_ADAPTER`, `GAME_CONTEXT`) e factory `forGame(gameId)`.

## Alternativas descartadas

- **Subclasses duplicadas por jogo (`MarioAdvisor`, `SonicAdvisor`):** duplicaria ciclo de vida NestJS, deduplicação e publicação MQTT.
- **Condicionais `switch (game)` dentro de `progression-rules.ts`:** misturaria vocabulários e cresceria linearmente com cada jogo adicionado.
- **Deixar um LLM decidir o perfil ou a rota no caminho determinístico:** viola a decisão vinculante do projeto (ADR-0002).
