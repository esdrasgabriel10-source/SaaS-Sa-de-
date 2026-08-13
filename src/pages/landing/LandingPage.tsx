import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  HeartHandshake,
  MessageCircleHeart,
  Salad,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
} from 'lucide-react'
import { brand } from '@/config/brand'
import { DemoBadge } from '@/components/ui/Display'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

/**
 * Marketing entry — clean health-SaaS aesthetic applied across the product:
 * white surfaces, teal accent, dark slate type, generous whitespace.
 */

/** smooth in-page scroll that never touches the router's location */
function scrollToSection(e: MouseEvent<HTMLAnchorElement>, id: string) {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function ProductPreview() {
  // stylized product mock, no external images
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-brand-100 via-sage-50 to-warm-50 blur-0" aria-hidden />
      <div className="relative rounded-[2rem] border border-sage-200 bg-white p-5 shadow-lift">
        <p className="text-xs font-semibold text-ink-400">Hoje · quarta-feira</p>
        <p className="mt-1 text-xl font-extrabold text-ink-900">Bom dia, Ana.</p>
        <p className="mt-1 text-sm text-ink-500">
          Seu apetite esteve mais baixo ontem. Hoje vamos simplificar.
        </p>
        <div className="mt-4 rounded-xl2 bg-brand-50 p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">
            Foco de hoje
          </p>
          <p className="mt-0.5 font-bold text-ink-900">Facilitar proteína</p>
        </div>
        <div className="mt-3 space-y-2">
          {[
            { emoji: '🍳', title: 'Ovos mexidos com pão', meta: 'Café · 07:30', done: true },
            { emoji: '🍛', title: 'Arroz, feijão e frango', meta: 'Almoço · 12:30', done: true },
            { emoji: '🍲', title: 'Sopa de legumes com frango', meta: 'Jantar · 19:30', done: false },
          ].map((m) => (
            <div
              key={m.title}
              className="flex items-center gap-3 rounded-xl2 border border-sage-100 bg-white p-3"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-sage-100 text-lg">
                {m.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink-900">{m.title}</p>
                <p className="text-[11px] text-ink-400">{m.meta}</p>
              </div>
              {m.done ? (
                <CheckCircle2 className="size-5 text-brand-600" aria-hidden />
              ) : (
                <span className="rounded-full bg-warm-100 px-2 py-0.5 text-[10px] font-bold text-warm-700">
                  Modo leve
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl2 bg-sage-50 p-3">
          <Sparkles className="size-4 shrink-0 text-brand-600" aria-hidden />
          <p className="text-xs text-ink-700">
            "Sem fome hoje? Tudo bem — preparei três opções mais fáceis."
          </p>
        </div>
      </div>
    </div>
  )
}

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Um plano que percebe você',
    description:
      'O dia se adapta ao que realmente aconteceu: apetite, energia, rotina. Nada muda sem explicação.',
  },
  {
    icon: Camera,
    title: 'Registro sem fricção',
    description:
      'Foto, voz, texto ou um toque. Fotografe o prato e a Nura organiza o registro para você.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Resgate de Refeição',
    description:
      '"Estou sem fome" não trava seu dia: o plano oferece versões menores e mais fáceis, sem culpa.',
  },
  {
    icon: Salad,
    title: 'Cobertura, não calorias',
    description:
      'Proteína, hidratação, vegetais, frutas, fibra e variedade — o essencial do dia, sem contagem obsessiva.',
  },
  {
    icon: MessageCircleHeart,
    title: 'Seu time de cuidado junto',
    description:
      'Nutricionista e médico veem resumos claros do que aconteceu — em vez de centenas de registros soltos.',
  },
  {
    icon: ShieldCheck,
    title: 'Limites claros e seguros',
    description:
      'Nada de decisões de medicação ou diagnósticos: essas conversas pertencem aos seus profissionais.',
  },
]

const STEPS = [
  {
    n: '1',
    title: 'Entenda',
    text: 'Um onboarding conversacional entende sua rotina, preferências e contexto de tratamento.',
  },
  {
    n: '2',
    title: 'Viva o dia',
    text: 'Um foco por dia, refeições realistas e registro em segundos — mesmo nos dias difíceis.',
  },
  {
    n: '3',
    title: 'Veja a adaptação',
    text: 'O plano observa, se ajusta e explica o porquê. Seus profissionais revisam e aprovam.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-sage-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo className="size-9 rounded-xl" />
            <span className="text-xl font-extrabold tracking-tight text-ink-900">{brand.name}</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-ink-500 md:flex" aria-label="Principal">
            <a href="#como-funciona" onClick={(e) => scrollToSection(e, 'como-funciona')} className="hover:text-ink-900">
              Como funciona
            </a>
            <a href="#recursos" onClick={(e) => scrollToSection(e, 'recursos')} className="hover:text-ink-900">
              Recursos
            </a>
            <a href="#profissionais" onClick={(e) => scrollToSection(e, 'profissionais')} className="hover:text-ink-900">
              Para profissionais
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/onboarding">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                Criar minha experiência
              </Button>
            </Link>
            <Link to="/app/hoje">
              <Button size="sm">Entrar no demo</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-brand-50/80 via-mist to-white"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 md:grid-cols-2 md:px-6 md:pb-24 md:pt-20">
          <div>
            <DemoBadge />
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink-900 md:text-5xl text-balance">
              Seu cuidado nutricional durante o tratamento.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-500">
              O {brand.name} acompanha adultos em tratamento com GLP-1 supervisionado por médico —
              com um plano alimentar que se adapta ao que realmente aconteceu com você, não apenas
              ao que estava no papel.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/app/hoje">
                <Button size="lg">
                  Experimentar como paciente <ArrowRight className="size-4" aria-hidden />
                </Button>
              </Link>
              <Link to="/pro/visao-geral">
                <Button size="lg" variant="secondary">
                  Ver portal profissional
                </Button>
              </Link>
            </div>
            <p className="mt-5 max-w-md text-xs leading-relaxed text-ink-400">
              O {brand.name} apoia organização e execução nutricional. Não diagnostica, não substitui
              avaliação médica e não orienta decisões de medicação — essas pertencem a quem
              prescreve.
            </p>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* Steps */}
      <section id="como-funciona" className="border-t border-sage-100 bg-mist py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <p className="text-center text-xs font-extrabold uppercase tracking-[0.16em] text-brand-700">
            Como funciona
          </p>
          <h2 className="mx-auto mt-2 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-ink-900 text-balance">
            Entender → planejar → observar → adaptar → explicar
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-xl3 border border-sage-200/70 bg-white p-6 shadow-soft">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-sm font-extrabold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink-900">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="recursos" className="py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <h2 className="mx-auto max-w-2xl text-center text-3xl font-extrabold tracking-tight text-ink-900 text-balance">
            Não é um contador de calorias. É um sistema operacional de cuidado.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-ink-500">
            Cada recurso responde a uma pergunta só:{' '}
            <em className="font-semibold not-italic text-ink-700">
              "qual é a ação mais útil para hoje?"
            </em>
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-xl3 border border-sage-200/70 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift"
              >
                <span className="inline-flex size-11 items-center justify-center rounded-xl2 bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-bold text-ink-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Professionals */}
      <section id="profissionais" className="border-t border-sage-100 bg-mist py-16 md:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2 md:px-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-700">
              Para profissionais
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-900 text-balance">
              A semana do paciente, resumida — não centenas de registros para ler.
            </h2>
            <ul className="mt-6 space-y-4">
              {[
                {
                  icon: HeartHandshake,
                  title: 'Fila de prioridade explicável',
                  text: 'Revisar agora, revisar hoje, acompanhar, estável — com o "porquê" de cada sinal.',
                },
                {
                  icon: CheckCircle2,
                  title: 'IA que rascunha, você aprova',
                  text: 'Planos com rascunho assistido, edição, bloqueio de itens e status de revisão sempre visível.',
                },
                {
                  icon: Stethoscope,
                  title: 'Handoff estruturado para o médico',
                  text: 'Padrões observados, intervenções feitas e a pergunta certa — em um resumo clínico conciso.',
                },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3.5">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <div>
                    <p className="font-bold text-ink-900">{title}</p>
                    <p className="text-sm text-ink-500">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex gap-3">
              <Link to="/pro/visao-geral">
                <Button>Abrir portal do nutricionista</Button>
              </Link>
              <Link to="/medico/pacientes">
                <Button variant="secondary">Visão do médico</Button>
              </Link>
            </div>
          </div>
          <div className="rounded-xl3 border border-sage-200/70 bg-white p-6 shadow-lift">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
              Resumo gerado para a Dra. Marina
            </p>
            <blockquote className="mt-3 rounded-xl2 bg-sage-50 p-4 text-sm leading-relaxed text-ink-700">
              "Nos últimos 7 dias, Ana relatou apetite reduzido em 4 dias. A maior dificuldade
              ocorreu no jantar. O registro alimentar sugere menor consistência proteica nos dias de
              apetite baixo…"
            </blockquote>
            <div className="mt-4 space-y-2">
              {[
                'Revisar tolerância ao plano atual',
                'Perguntar sobre facilidade de consumo à noite',
                'Revisar registro alimentar completo',
              ].map((q) => (
                <div key={q} className="flex items-center gap-2.5 rounded-xl border border-sage-100 px-3.5 py-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-brand-600" aria-hidden />
                  <p className="text-sm text-ink-700">{q}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-ink-400">
              Sugestões de revisão — nunca diagnósticos. A autoridade é sempre do profissional.
            </p>
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-brand-700 py-14 md:py-16">
        <div className="mx-auto max-w-3xl px-4 text-center md:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-white text-balance">
            Abra o demo e viva uma semana da Ana.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Quatro semanas de histórico fictício, três papéis para explorar e cenários que mudam o
            produto na hora — sem cadastro, sem chaves de API.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/app/hoje">
              <Button size="lg" className="bg-white text-brand-800 hover:bg-brand-50 active:bg-brand-100">
                Entrar como Ana <ArrowRight className="size-4" aria-hidden />
              </Button>
            </Link>
            <Link to="/onboarding">
              <Button
                size="lg"
                variant="ghost"
                className="border border-brand-400 text-white hover:bg-brand-600"
              >
                Refazer o onboarding
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sage-100 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-2.5">
            <Logo className="size-8 rounded-lg" />
            <div>
              <p className="font-extrabold text-ink-900">{brand.name}</p>
              <p className="text-xs text-ink-400">{brand.tagline}</p>
            </div>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-ink-400">
            Protótipo com dados totalmente fictícios. O {brand.name} não prescreve, não vende e não
            orienta uso de medicamentos; decisões de tratamento pertencem aos profissionais que
            acompanham você.
          </p>
        </div>
      </footer>
    </div>
  )
}
