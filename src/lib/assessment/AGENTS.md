# Assessment rules

- Centralize hypertrophy-potential eligibility in `podeMostrarPotencialHipertrofia` in `hypertrophy-potential.ts`; calculation and screen visibility share it so excluded assessments cannot leak estimates into exports.
- Keep the per-meal copy rule in food-diary.ts (opcoesCopiarRefeicao + copiarRefeicao) and pass the source meal list explicitly, so the 24h recall and the atypical day share one behaviour and the source record is never mutated.
