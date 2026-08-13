# NURA — Seu cuidado nutricional durante o tratamento

Protótipo funcional de um **sistema operacional de cuidado e nutrição para GLP-1**:
um SaaS mobile-first para adultos em tratamento com GLP-1/GIP supervisionado por
médico, com portal do nutricionista e visão clínica do médico.

> **Protótipo — dados fictícios.** O produto apoia organização e execução
> nutricional. Não diagnostica, não substitui avaliação médica e não orienta
> decisões de medicação.

## Como rodar

```bash
npm install
npm run dev        # desenvolvimento (http://localhost:5173)

npm run build      # typecheck + build de produção
npm run preview    # serve o build (http://localhost:4173)
```

Nenhuma chave de API é necessária: o **Demo Mode** funciona 100% offline com um
`MockAIProvider` determinístico e ~4 semanas de histórico fictício gerado
relativo à data de hoje.

## Demo

- **Paciente (Ana Martins)** → `/app/hoje` — experiência mobile-first completa
- **Nutricionista (Dra. Marina Costa)** → `/pro/visao-geral` — portal desktop-first
- **Médico (Dr. Rafael Almeida)** → `/medico/pacientes` — snapshot clínico enxuto
- **Onboarding** → `/onboarding`
- Botão flutuante **“Demo”** (canto inferior direito): troca de papel e de cenário
  (semana normal, apetite baixo, dificuldade no jantar, fora de casa, cabelo,
  plano revisado, médico precisa revisar) — os cenários regeneram o histórico e
  mudam o comportamento do produto na hora.

## Validação

```bash
npm run typecheck  # TypeScript estrito
npm run lint       # ESLint
npm test           # Vitest — engines, safety router, seed, mock AI
npm run e2e        # Playwright — smoke dos fluxos principais (mobile + desktop)
```

## Arquitetura

- **Vite + React 19 + TypeScript estrito + Tailwind CSS 4 + React Router 7**
- `src/config/brand.ts` — marca centralizada (troque o nome em um lugar só)
- `src/domain/` — modelo de domínio + engines puros e testados:
  Patient State, Nutrition Coverage, Meal Rescue, Attention Signals
  (regras explicáveis, não-diagnósticas), Next Best Action, AI Safety Router
- `src/data/` — catálogo de alimentos brasileiros, receitas e seed de 4 semanas
- `src/state/` — store (zustand + persistência local) e seletores derivados
- `src/services/ai/` — abstração `AIProvider` + `MockAIProvider`; um provedor
  real (server-side) pode ser plugado depois sem tocar nas telas
- `src/services/repository.ts` — costura de persistência (localStorage hoje,
  Supabase/PostgreSQL depois, sem reescrever UI)
- `src/pages/` — paciente, nutricionista, médico, onboarding e landing

### Princípios do produto

1. **Adaptação contextual** — entender → planejar → observar → interpretar →
   adaptar → explicar → escalar → aprender.
2. **“Nada muda sem explicação.”** — toda adaptação tem um “Por que mudou?”.
3. **Cobertura, não calorias** — proteína, hidratação, vegetais, frutas, fibra
   e variedade, com linguagem de estimativa (“Parece que hoje…”).
4. **Segurança clínica** — o roteador de segurança da IA nunca responde decisões
   de medicação nem diagnósticos; encaminha para os profissionais.
5. **Hierarquia de autoridade** — Regras de segurança → instruções profissionais
   (incl. itens travados) → assistência personalizada → sugestões gerais.
