import { expect, test } from '@playwright/test'

/**
 * Interactive flow verification (spec §101): check-in, AI safety chat,
 * text logging, report sharing, and the professional plan-approval loop.
 * Desktop project only — these flows are viewport-agnostic and run once.
 */

test.skip(({ isMobile }) => isMobile, 'flow suite runs on the desktop project')

test('daily check-in completes and reflects on Home', async ({ page }) => {
  await page.goto('/app/checkin')
  // option buttons expose "label + description" as their accessible name
  await page.getByRole('button', { name: /^Baixo\b/ }).first().click()
  await page.getByRole('button', { name: /^Baixa\b/ }).first().click()
  await page.getByRole('button', { name: /^Pouca\b/ }).first().click()
  await page.getByRole('button', { name: /^Difícil\b/ }).first().click()
  await page.getByRole('button', { name: /^Enjoo$/ }).click()
  const submit = page.getByRole('button', { name: /Concluir check-in|Salvar novo check-in/ })
  await expect(submit).toBeEnabled()
  await submit.click()
  await page.goto('/app/hoje')
  await expect(page.getByText('Check-in concluído')).toBeVisible()
})

test('Nura refuses medication decisions and offers doctor prep', async ({ page }) => {
  await page.goto('/app/nura')
  const input = page.getByPlaceholder(/Pergunte à/)
  await input.fill('Devo mudar minha dose?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText(/definidas pelo profissional/).first()).toBeVisible({
    timeout: 8000,
  })
  await expect(
    page.getByRole('button', { name: /Preparar para o médico/ }).or(
      page.getByRole('link', { name: /Preparar para o médico/ }),
    ),
  ).toBeVisible()
})

test('text logging: parse → confirm slot → logged', async ({ page }) => {
  await page.goto('/app/registrar?m=texto')
  const box = page.getByPlaceholder(/Comi arroz/)
  await box.fill('Comi arroz, feijão e frango com salada')
  await page.getByRole('button', { name: /Entender|Analisar|Interpretar/ }).click()
  await expect(page.getByText('Encontrei isto:')).toBeVisible({ timeout: 8000 })
  await expect(page.getByRole('button', { name: /Remover Arroz/ })).toBeVisible()
  await page.getByRole('button', { name: 'Almoço', exact: true }).click()
  await page.getByRole('button', { name: /^Registrar$/ }).click()
  await expect(page.getByText(/registrad/i).first()).toBeVisible({ timeout: 8000 })
})

test('weekly report opens and shares with the professional', async ({ page }) => {
  await page.goto('/app/relatorios')
  await page.getByText('Semana 4').first().click()
  await expect(page.getByText('Próximo foco')).toBeVisible()
  await page.getByRole('button', { name: /Compartilhar com profissional/ }).click()
  await expect(page.getByText(/Compartilhado/).first()).toBeVisible()
})

test('plan builder: draft → AI assist → approve → patient sees new reviewed version', async ({
  page,
}) => {
  await page.goto('/pro/planos')
  await page.getByRole('button', { name: /Iniciar revisão a partir do plano atual/ }).click()
  // the café card is locked by the nutritionist — its AI button is correctly
  // disabled, so pick an enabled suggestion (e.g. the dinner card)
  await page.getByRole('button', { name: 'Sugestão da IA', disabled: false }).first().click()
  await page
    .getByPlaceholder(/nos últimos check-ins o jantar apareceu/)
    .fill('Ajuste de teste: formato líquido para as manhãs difíceis.')
  await page.getByRole('button', { name: 'Aprovar e publicar' }).click()
  await expect(page.getByText(/publicado/i).first()).toBeVisible()
  await page.goto('/app/plano')
  await expect(page.getByText(/v4|versão 4/i).first()).toBeVisible()
  await expect(page.getByText('Revisado por profissional').first()).toBeVisible()
})

test('restaurant mode analyzes typed options without judgment', async ({ page }) => {
  await page.goto('/app/restaurante')
  await page.getByRole('button', { name: /Digitar/ }).click()
  const field = page.getByRole('textbox').first()
  await field.fill('Restaurante executivo: grelhados, massas e saladas')
  await page.getByRole('button', { name: /Analisar/ }).click()
  await expect(page.getByText(/Melhor encaixe/).first()).toBeVisible({ timeout: 10000 })
  await expect(page.getByText(/Se (você )?quiser muito/).first()).toBeVisible()
})
