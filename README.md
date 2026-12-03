# @cricheroes/scoring-engine

Deterministic, event-sourced cricket scoring engine. Shared by `CricHeroes-BE` (NestJS) and `CricHeroes` (React Native) so the server and the app score every match identically — online or offline.

```
reduce(rules, events) -> MatchState
validate(rules, state, event) -> { ok: true } | { ok: false, reason: string }
```

All source lives under [`src/`](./src). See [`docs/scoring-rules-spec.md`](./docs/scoring-rules-spec.md) for the full rules contract this engine implements.

## Develop

```bash
npm install
npm test
npm run build
```

## Consume (from BE or mobile, before this is published)

Until this package is published to GitHub Packages, consume it as a local workspace/file dependency:

```json
{
  "dependencies": {
    "@cricheroes/scoring-engine": "file:../CricHeroes-Engine"
  }
}
```

After the first push to `main` and a GitHub Packages publish, switch to a versioned registry dependency instead.
