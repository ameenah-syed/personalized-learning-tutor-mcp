# Contributing

Thanks for helping improve Personalized Learning Tutor MCP.

## Before a substantial change

Open an issue describing the learner problem, proposed behavior, and any research or design rationale. For small documentation fixes, direct pull requests are welcome.

## Principles for contributions

- Preserve source fidelity and make uncertainty visible.
- Keep the server provider-neutral and stateless unless a change is explicitly discussed first.
- Prefer learner agency and formative guidance over grading or answer dumping.
- Explain any analogy's limits and distinguish examples from source claims.
- Avoid adding learner-data collection or external network calls without a clear, documented need.
- Give credit to research, code, and other contributions where due.

## Local workflow

```bash
npm ci
npm run typecheck
npm run smoke
npm run dev
# After editing, build before running the Inspector:
npm run build
npm run inspect
```

Describe the behavior you reviewed in your pull request. Do not include confidential learner material in issues or examples.
