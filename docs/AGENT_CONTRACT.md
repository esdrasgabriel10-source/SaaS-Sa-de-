# NURA — Implementation Contract (read fully before writing code)

You are implementing one vertical of NURA, a GLP-1 care & nutrition operating system
(demo/prototype, Brazilian Portuguese UI, English code). The scaffold, design system,
domain model, engines, seed data, store and AI layer are DONE and FROZEN. Do not edit
shared files — build your screens on top of them.

## Absolute rules

1. Own ONLY the files assigned to you. You may create new files inside your assigned
   component namespace. NEVER edit: `src/App.tsx`, `src/domain/*`, `src/state/*`,
   `src/data/*`, `src/services/*`, `src/components/ui/*`, `src/components/charts/*`,
   `src/app/*`, `src/styles/*`, other pages.
2. No new npm dependencies. Available: react, react-router-dom, zustand, zod,
   lucide-react, clsx (via `cn`), tailwindcss v4 tokens below.
3. UI copy: natural Brazilian Portuguese, warm, never guilt-tripping ("Você falhou" is
   forbidden). Code/comments/identifiers: English. Estimates phrased as estimates
   ("Parece que…", "Com base no que você registrou…"). Never diagnose, never mention
   doses/medication instructions, never present foods as morally good/bad.
4. Every button must work. If something can't work in demo, don't render it (or label
   it clearly as unavailable in demo). No dead controls.
5. TypeScript strict must pass: run `npx tsc --noEmit` (whole project) and fix errors
   in YOUR files before finishing. `npx eslint src/pages/<yours>` too (no `any`,
   no unused vars).
6. Accessibility: semantic HTML, labels on inputs, buttons are `<button>`,
   aria-pressed on toggles, don't rely on color alone.
7. Mobile-first: design for 390px, adapt up. Patient pages: content in
   `<div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">`. Pro pages are inside a
   desktop shell that already provides padding — use `max-w-6xl` grids.

## Design tokens (Tailwind v4 classes)

- Surfaces: `bg-mist` (page bg), `bg-white`, `bg-sage-50/100`, `bg-brand-50`
- Brand teal: `brand-50…950` (primary `brand-600`), ink text: `text-ink-900/700/500/400/300`
- Warm attention: `warm-50/100/500/600/700`; serious (rare): `serious-50/600/700`
- Radii: `rounded-xl2` (cards), `rounded-xl3` (hero cards); shadows `shadow-soft`, `shadow-lift`
- Animations: `animate-fade-up`, `animate-fade-in`, `animate-pop`, `animate-sheet-up`
- Typography: font is preloaded; headings `font-extrabold tracking-tight text-ink-900`

## Reference implementation (STUDY THESE FIRST)

- `src/pages/app/HojePage.tsx` — the idiom for patient pages
- `src/pages/landing/LandingPage.tsx` — visual voice
- `src/components/meals/MealCard.tsx`, `RescueSheet.tsx`, `SubstituteSheet.tsx`

## Shared building blocks

UI primitives (import from `@/components/ui/...`):
- `Button` (variant: primary|secondary|soft|ghost|warm|danger; size sm|md|lg; full)
- `Card` (tone: paper|sage|brand|warm; interactive)
- `Sheet` (accessible bottom-sheet/dialog: open, onClose, title, size md|lg)
- `Chip` (tone sage|brand|warm|serious|plain), `ChoiceChip` (selected)
- `Feedback`: `Skeleton`, `EmptyState` (emoji,title,description,action), `ErrorState`, `AITyping`
- `Form`: `Input`, `Textarea`, `Field` (label,hint), `OptionCards` (options[{value,label,description?,emoji?}], value:T[], onChange, multi?, columns?)
- `Display`: `Avatar` (name,hue,size), `PageHeader` (title,subtitle,action), `SectionTitle`,
  `PlanStatusBadge` (status), `PriorityBadge` (priority), `MealVisualPlate` (emojis,tone,size sm|md|lg), `DemoBadge`
- `Coverage`: `CoverageGrid` (categories)
- Charts `@/components/charts/TrendCharts`: `RatioBars` (data,ariaLabel,formatValue),
  `LevelDots` (data,levels,ariaLabel), `StatTile` (label,value,hint), `TrendChip` (trend)

State (import from `@/state/store` and `@/state/selectors`):
- `useDb()` → DemoDb (see `src/data/seed.ts`) — fields: users, profile, checkIns, mealLogs,
  hydration, planVersions, quickMeals, threads, messages, notes, reports, timeline,
  notifications, aiMemory, chat, audit, scenario, onboardingDone, reportSeenIds
- `useAppStore((s)=>s.X)` actions: setRole, applyScenario, resetDemo, startOnboarding,
  completeOnboarding(answers), logMeal(input), updateMealLog(id,patch), addHydrationCup,
  submitCheckIn(data), sendMessage(threadId,body,attachment?), markThreadRead(threadId),
  appendChat({role,body,category?,action?}), addMemory(text,source?), updateMemory(id,text),
  removeMemory(id), markNotificationRead(id), markAllNotificationsRead(role),
  markReportSeen(id), shareReportWithProfessional(id), addProfessionalNote(body,kind?),
  addMealComment(mealLogId,comment), startDraftPlan(draft), updateDraftMeal(mealId,patch),
  toggleDraftLock(mealId), setDraftMeta(patch), discardDraft, approveDraftPlan,
  addTimeline(kind,title,description?) — plus `draftPlan` state (DraftPlanState|null)
- Selectors: getActivePlan, getPatientState, getCoverageToday, getSignals,
  getReviewPriority, getTodayCheckIn, getTodayHydration, getTodayLogs,
  getLoggedSlotsToday, getLatestReport, getNBA, getAppetiteSeries, getCompletionSeries,
  getHydrationSeries, getUnreadNotifications(db,role), getHairObservations
- Extra pro-portal data: `EXTRA_PATIENTS` from `@/data/proPatients` (display-only patients;
  only Ana `p-ana` is interactive — extra patients get a compact read-only summary view)

Domain (from `@/domain/types`) and engines:
- `slotLabel(slot)` from `@/domain/engine/patientState`
- `buildRescueOptions` from `@/domain/engine/mealRescue`
- `classifyRequest` from `@/domain/engine/safetyRouter`
- foods/recipes: `FOODS`, `RECIPES`, `foodByName` from `@/data/foods`

AI (from `@/services/ai`):
- `getAIProvider()` → methods: analyzeMealPhoto(slot,fileName?), analyzeAfterPhoto(slot),
  parseTextMeal(text), analyzeMenu({kind,text?},ctx), pantrySuggestions(available,ctx),
  answerCareQuestion(question,ctx), generateProfessionalSummary(ctx,{lowAppetiteDays,hairMentions}),
  generateDoctorPrep(ctx,{sinceLabel,hairMentions})
- `buildCareContext(db)`, `countLowAppetiteDays(db)`, `countHairMentions(db)`
- All async with simulated latency — ALWAYS show a loading state (`AITyping` or `Skeleton`),
  and label photo/menu analysis as "Estimativa visual — confirme…". Demo mode note where
  relevant: analysis is simulated (never pretend an external API ran).

Dates (`@/lib/dates`): todayISO, daysAgoISO, formatShort, formatLong, formatDateTime,
relativeLabel, weekdayName, greetingForNow, nowISO, nowTime.

Brand: `import { brand } from '@/config/brand'` — never hardcode the product name.

## Safety model (verbatim behaviors)

- Medication/dose questions → never instructions; offer "Preparar para o médico"
  (route `/app/preparar-consulta`). Diagnosis questions → decline + offer professional
  summary. Urgent-sounding symptoms → advise seeking medical care, no thresholds invented.
- Plan status labels via `PlanStatusBadge`. Never show AI-generated content as
  professionally reviewed unless status is `revisado`.
- Attention signals show their "why" (`signal.why`) — explainability is a product principle
  ("Nada muda sem explicação").

## Route table (already wired in App.tsx — your files just fill the pages)

Patient: /app/hoje /app/plano /app/registrar /app/progresso /app/nura /app/checkin
/app/mercado /app/cabelo /app/linha-do-tempo /app/profissionais /app/relatorios
/app/relatorios/:id /app/perfil /app/notificacoes /app/restaurante /app/despensa
/app/viagem /app/preparar-consulta /app/receitas/:id
Pro: /pro/visao-geral /pro/pacientes /pro/pacientes/:id /pro/fila /pro/mensagens /pro/planos
Médico: /medico/pacientes /medico/pacientes/:id /medico/mensagens
Entry: / (landing), /onboarding

Query-param conventions already used: `/app/registrar?m=foto|texto&slot=cafe|almoco|lanche|jantar`,
`/app/hoje?rescue=1`, `/app/checkin?dificil=1`.
