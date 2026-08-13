import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Skeleton } from './components/ui/Feedback'
import { useAppStore } from './state/store'
import { DemoControls } from './components/demo/DemoControls'

// Marketing / entry
const LandingPage = lazy(() => import('./pages/landing/LandingPage'))
const OnboardingPage = lazy(() => import('./pages/onboarding/OnboardingPage'))

// Patient app
const AppShell = lazy(() => import('./app/AppShell'))
const HojePage = lazy(() => import('./pages/app/HojePage'))
const PlanoPage = lazy(() => import('./pages/app/PlanoPage'))
const RegistrarPage = lazy(() => import('./pages/app/RegistrarPage'))
const ProgressoPage = lazy(() => import('./pages/app/ProgressoPage'))
const NuraPage = lazy(() => import('./pages/app/NuraPage'))
const CheckinPage = lazy(() => import('./pages/app/CheckinPage'))
const MercadoPage = lazy(() => import('./pages/app/MercadoPage'))
const CabeloPage = lazy(() => import('./pages/app/CabeloPage'))
const LinhaDoTempoPage = lazy(() => import('./pages/app/LinhaDoTempoPage'))
const ProfissionaisPage = lazy(() => import('./pages/app/ProfissionaisPage'))
const RelatoriosPage = lazy(() => import('./pages/app/RelatoriosPage'))
const RelatorioDetailPage = lazy(() => import('./pages/app/RelatorioDetailPage'))
const PerfilPage = lazy(() => import('./pages/app/PerfilPage'))
const NotificacoesPage = lazy(() => import('./pages/app/NotificacoesPage'))
const RestaurantePage = lazy(() => import('./pages/app/RestaurantePage'))
const DespensaPage = lazy(() => import('./pages/app/DespensaPage'))
const ViagemPage = lazy(() => import('./pages/app/ViagemPage'))
const PrepararConsultaPage = lazy(() => import('./pages/app/PrepararConsultaPage'))
const ReceitaPage = lazy(() => import('./pages/app/ReceitaPage'))

// Nutritionist portal
const ProShell = lazy(() => import('./app/ProShell'))
const ProVisaoGeralPage = lazy(() => import('./pages/pro/ProVisaoGeralPage'))
const ProPacientesPage = lazy(() => import('./pages/pro/ProPacientesPage'))
const ProPacienteDetailPage = lazy(() => import('./pages/pro/ProPacienteDetailPage'))
const ProFilaPage = lazy(() => import('./pages/pro/ProFilaPage'))
const ProMensagensPage = lazy(() => import('./pages/pro/ProMensagensPage'))
const ProPlanoBuilderPage = lazy(() => import('./pages/pro/ProPlanoBuilderPage'))

// Physician portal
const MedicoShell = lazy(() => import('./app/MedicoShell'))
const MedicoPacientesPage = lazy(() => import('./pages/medico/MedicoPacientesPage'))
const MedicoPacienteDetailPage = lazy(() => import('./pages/medico/MedicoPacienteDetailPage'))
const MedicoMensagensPage = lazy(() => import('./pages/medico/MedicoMensagensPage'))

function PageFallback() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-8" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const ensureFreshSeed = useAppStore((s) => s.ensureFreshSeed)
  useEffect(() => {
    // reseed relative dates if the calendar day changed since last visit
    ensureFreshSeed()
  }, [ensureFreshSeed])

  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="/app/hoje" replace />} />
            <Route path="hoje" element={<HojePage />} />
            <Route path="plano" element={<PlanoPage />} />
            <Route path="registrar" element={<RegistrarPage />} />
            <Route path="progresso" element={<ProgressoPage />} />
            <Route path="nura" element={<NuraPage />} />
            <Route path="checkin" element={<CheckinPage />} />
            <Route path="mercado" element={<MercadoPage />} />
            <Route path="cabelo" element={<CabeloPage />} />
            <Route path="linha-do-tempo" element={<LinhaDoTempoPage />} />
            <Route path="profissionais" element={<ProfissionaisPage />} />
            <Route path="relatorios" element={<RelatoriosPage />} />
            <Route path="relatorios/:id" element={<RelatorioDetailPage />} />
            <Route path="perfil" element={<PerfilPage />} />
            <Route path="notificacoes" element={<NotificacoesPage />} />
            <Route path="restaurante" element={<RestaurantePage />} />
            <Route path="despensa" element={<DespensaPage />} />
            <Route path="viagem" element={<ViagemPage />} />
            <Route path="preparar-consulta" element={<PrepararConsultaPage />} />
            <Route path="receitas/:id" element={<ReceitaPage />} />
          </Route>

          <Route path="/pro" element={<ProShell />}>
            <Route index element={<Navigate to="/pro/visao-geral" replace />} />
            <Route path="visao-geral" element={<ProVisaoGeralPage />} />
            <Route path="pacientes" element={<ProPacientesPage />} />
            <Route path="pacientes/:id" element={<ProPacienteDetailPage />} />
            <Route path="fila" element={<ProFilaPage />} />
            <Route path="mensagens" element={<ProMensagensPage />} />
            <Route path="planos" element={<ProPlanoBuilderPage />} />
          </Route>

          <Route path="/medico" element={<MedicoShell />}>
            <Route index element={<Navigate to="/medico/pacientes" replace />} />
            <Route path="pacientes" element={<MedicoPacientesPage />} />
            <Route path="pacientes/:id" element={<MedicoPacienteDetailPage />} />
            <Route path="mensagens" element={<MedicoMensagensPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <DemoControls />
    </ErrorBoundary>
  )
}
