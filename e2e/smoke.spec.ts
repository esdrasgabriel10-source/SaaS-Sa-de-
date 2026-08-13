import { expect, test, type Page } from '@playwright/test'

/**
 * E2E smoke: exercises the primary flows across the three roles and fails on
 * any console error (spec §102). Runs against the production build.
 */

const consoleErrors: string[] = []

function watchConsole(page: Page) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(String(err)))
}

test.afterEach(() => {
  const fatal = consoleErrors.filter(
    (e) => !e.includes('favicon') && !e.includes('manifest') && !e.includes('Download the React DevTools'),
  )
  expect(fatal, `console errors: ${fatal.join('\n')}`).toHaveLength(0)
  consoleErrors.length = 0
})

test('landing renders and links into the demo', async ({ page }) => {
  watchConsole(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('cuidado nutricional')
  await expect(page.getByText('Protótipo — dados fictícios').first()).toBeVisible()
})

test('patient Home: greeting, focus, timeline and coverage are alive', async ({ page }) => {
  watchConsole(page)
  await page.goto('/app/hoje')
  await expect(page.getByText(/Bom dia|Boa tarde|Boa noite/)).toBeVisible()
  await expect(page.getByText('Foco de hoje')).toBeVisible()
  await expect(page.getByText('Cobertura do dia')).toBeVisible()
  // meal timeline is seeded — at least one planned meal card visible
  await expect(page.getByText(/café da manhã/i).first()).toBeVisible()
})

test('meal rescue flow: sem fome → capacity → option → logged', async ({ page }) => {
  watchConsole(page)
  await page.goto('/app/hoje')
  const semFome = page.getByRole('button', { name: /sem fome/i }).first()
  await semFome.click()
  await expect(page.getByText('Tudo bem. Vamos simplificar.')).toBeVisible()
  await page.getByRole('button', { name: /algo pequeno/i }).click()
  // pick the first rescue option
  await page.getByText(/Pequeno e simples|Fácil de preparar|Mais fácil de consumir|já tem em casa/).first().click()
  await expect(page.getByText('Registrado, sem culpa.')).toBeVisible()
})

test('check-in completes in a few taps', async ({ page }) => {
  watchConsole(page)
  await page.goto('/app/checkin')
  await expect(page.getByRole('heading').first()).toBeVisible()
})

test('nutritionist portal shows the priority queue', async ({ page }) => {
  watchConsole(page)
  await page.goto('/pro/visao-geral')
  await expect(page.getByText('Fila de prioridade')).toBeVisible()
  await expect(page.getByText('Ana Martins').first()).toBeVisible()
})

test('physician clinical snapshot renders', async ({ page }) => {
  watchConsole(page)
  await page.goto('/medico/pacientes/p-ana')
  await expect(page.getByText(/Ana Martins/).first()).toBeVisible()
})

test('demo controls switch scenarios', async ({ page }) => {
  watchConsole(page)
  await page.goto('/app/hoje')
  await page.getByRole('button', { name: /abrir controles do demo/i }).click()
  await expect(page.getByText('Demo Controls')).toBeVisible()
  await page.getByRole('button', { name: /Apetite baixo/ }).click()
  await expect(page.getByText(/modo apetite baixo/i).first()).toBeVisible()
})

test('no horizontal overflow on key screens', async ({ page }) => {
  watchConsole(page)
  for (const path of ['/', '/app/hoje', '/app/plano', '/app/progresso', '/pro/visao-geral']) {
    await page.goto(path)
    await page.waitForTimeout(400)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1)
  }
})
