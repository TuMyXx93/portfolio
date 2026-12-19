import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home renders and main navigation is visible', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page).toHaveTitle(/TumiDev/i);
  await expect(
    page.getByRole('navigation', {
      name: /navegación principal|main navigation/i,
    })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /ir a sección|go to .* section/i }).first()
  ).toBeVisible();
});

// spec:0002#RF-07
test('metadata assets resolve for social sharing', async ({
  page,
  request,
}) => {
  const expectedR2Origin = new URL(
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev'
  ).origin;

  const homeResponse = await request.get('/');
  const csp = homeResponse.headers()['content-security-policy'];
  expect(csp).toContain(
    "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com"
  );
  expect(csp).toContain(`img-src 'self' blob: data: ${expectedR2Origin}`);
  expect(csp).toContain(
    "connect-src 'self' https://vitals.vercel-insights.com"
  );

  await page.goto('/es', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /^https?:\/\/[^/]+\/es\/?$/
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/opengraph-image$/
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    /\/opengraph-image$/
  );

  await page.goto('/en', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/opengraph-image$/
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    /\/opengraph-image$/
  );

  const imageResponse = await request.get('/opengraph-image');
  expect(imageResponse.ok()).toBeTruthy();
  expect(imageResponse.headers()['content-type']).toContain('image/png');

  const manifestResponse = await request.get('/manifest.json');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ src: '/icons/icon-192.png', purpose: 'any' }),
      expect.objectContaining({
        src: '/icons/icon-512.png',
        purpose: 'maskable',
      }),
      expect.objectContaining({ src: '/images/logo.png', purpose: 'any' }),
    ])
  );
});

test('i18n routing redirects / to localized route and supports /es and /en', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(page.url()).toMatch(/\/(es|en)$/);

  await page.goto('/es', { waitUntil: 'domcontentloaded' });
  expect(page.url()).toContain('/es');
  await expect(page).toHaveTitle(/Portfolio Profesional/i);
  await expect(page.locator('#experience')).toContainText(
    'Diccionario Cultural Misak'
  );
  await expect(page.locator('#experience')).toContainText('2025 - Presente');
  await expect(page.locator('footer')).toContainText(
    'Todos los derechos reservados'
  );
  await expect(page.locator('footer')).toContainText('Navegación');

  await page.goto('/en', { waitUntil: 'domcontentloaded' });
  expect(page.url()).toContain('/en');
  await expect(page).toHaveTitle(/Software Engineer/i);
  await expect(page.locator('#experience')).toContainText(
    'Misak Cultural Dictionary'
  );
  await expect(page.locator('#experience')).toContainText('2025 - Present');
  await expect(page.locator('footer')).toContainText('All rights reserved');
  await expect(page.locator('footer')).toContainText('Navigation');
});

async function runAxeAudit(page: import('@playwright/test').Page) {
  await page.waitForFunction(
    () =>
      !(navigator.serviceWorker as { installing?: unknown })?.installing &&
      !(navigator.serviceWorker as { waiting?: unknown })?.waiting
  );
  await page.waitForTimeout(800);
  let results;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      results = await new AxeBuilder({ page }).analyze();
      break;
    } catch (error) {
      if (
        attempt === 1 ||
        !(error instanceof Error) ||
        !error.message.includes('Execution context was destroyed')
      ) {
        throw error;
      }
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(500);
    }
  }

  if (!results) throw new Error('Accessibility analysis did not complete.');
  return results.violations.filter(
    violation =>
      violation.impact === 'critical' || violation.impact === 'serious'
  );
}

test('home has no critical accessibility violations on /es, /en, and 360x800 mobile', async ({
  page,
}) => {
  test.setTimeout(90_000);

  await page.goto('/es', { waitUntil: 'networkidle' });
  const esLangButton = page.getByRole('button', {
    name: /^ES\b.*Idioma: Español/i,
  });
  await expect(esLangButton).toBeVisible();
  expect(await runAxeAudit(page)).toEqual([]);
  await esLangButton.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  expect(await runAxeAudit(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();

  await page.goto('/en', { waitUntil: 'networkidle' });
  await expect(
    page.getByRole('button', { name: /^EN\b.*Language: English/i })
  ).toBeVisible();
  expect(await runAxeAudit(page)).toEqual([]);

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/es', { waitUntil: 'networkidle' });
  expect(await runAxeAudit(page)).toEqual([]);
});

test('contact API health endpoint responds correctly', async ({ request }) => {
  const response = await request.get('/api/contact');

  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.message).toContain('Contact API endpoint is working');
});

test('contact API rejects invalid payload', async ({ request }) => {
  const response = await request.post('/api/contact', {
    data: {
      name: '',
      email: 'invalid-email',
      subject: '',
      message: '',
    },
  });

  expect(response.status()).toBe(400);
  const body = await response.json();
  expect(body.error).toContain('Validation failed');
});

// spec:0001#RF-11
test('contact POST is not intercepted by the service worker', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Service worker coverage runs on Chromium; API coverage runs on all browsers.'
  );
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() =>
    Boolean(navigator.serviceWorker?.controller)
  );

  let status: number | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      status = await page.evaluate(async () => {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: '',
            email: 'bad',
            subject: '',
            message: '',
          }),
        });
        return response.status;
      });
      break;
    } catch (error) {
      if (
        attempt === 1 ||
        !(error instanceof Error) ||
        !error.message.includes('Execution context was destroyed')
      ) {
        throw error;
      }
      await page.waitForLoadState('domcontentloaded');
      await page.waitForFunction(() =>
        Boolean(navigator.serviceWorker?.controller)
      );
    }
  }

  expect(status).toBe(400);
});

// spec:0002#RF-09 #RF-10 #RF-11
test('projects gallery modal opens Misak Dictionary via Stretched Link, supports Play/Pause + keyboard navigation, and passes axe-core', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/es', { waitUntil: 'domcontentloaded' });

  const misakCardLink = page
    .locator('#projects')
    .getByRole('link', { name: /abrir demo en vivo de wamtɵrmarɵpik/i });
  await expect(misakCardLink).toBeVisible();
  await expect(misakCardLink).toHaveAttribute(
    'href',
    'https://misak-dictionary.pages.dev'
  );

  // Secondary link must remain clickable above stretched overlay
  await misakCardLink.scrollIntoViewIfNeeded();
  const demoBox = await misakCardLink.boundingBox();
  expect(demoBox).not.toBeNull();
  const topTagAtDemo = await page.evaluate(
    ({ x, y }) =>
      document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href'),
    {
      x: (demoBox?.x ?? 0) + (demoBox?.width ?? 0) / 2,
      y: (demoBox?.y ?? 0) + (demoBox?.height ?? 0) / 2,
    }
  );
  expect(topTagAtDemo).toBe('https://misak-dictionary.pages.dev');

  // Clicking on the card heading triggers the Stretched Link modal opener via real pointer hit-testing
  const misakTitle = page
    .locator('#projects')
    .getByRole('heading', { level: 3, name: /Wamtɵrmarɵpik/i });
  await misakTitle.scrollIntoViewIfNeeded();
  const titleBox = await misakTitle.boundingBox();
  expect(titleBox).not.toBeNull();
  await page.mouse.click(
    (titleBox?.x ?? 0) + (titleBox?.width ?? 0) / 2,
    (titleBox?.y ?? 0) + (titleBox?.height ?? 0) / 2
  );

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { level: 2 })).toContainText(
    /Wamtɵrmarɵpik/i
  );

  const modalZIndex = await dialog.evaluate(el =>
    Number.parseInt(window.getComputedStyle(el).zIndex || '0', 10)
  );
  expect(modalZIndex).toBeGreaterThanOrEqual(100);

  const modalDemoLink = dialog.getByRole('link', {
    name: /abrir demo en vivo de wamtɵrmarɵpik/i,
  });
  await expect(modalDemoLink).toHaveAttribute(
    'href',
    'https://misak-dictionary.pages.dev'
  );

  const counter = dialog.getByText(/^\d+\s*\/\s*\d+$/);
  if ((await counter.count()) > 0) {
    const initialCounter = (await counter.textContent())?.trim() || '';
    expect(initialCounter).toMatch(/^1\s*\/\s*\d+$/);

    const playBtn = dialog.getByRole('button', {
      name: /reproducir presentación automática/i,
    });
    await expect(playBtn).toHaveAttribute('aria-pressed', 'false');
    await playBtn.click();
    const pauseBtn = dialog.getByRole('button', {
      name: /pausar presentación automática/i,
    });
    await expect(pauseBtn).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText(/^2\s*\/\s*\d+$/);
    await expect(playBtn).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('ArrowLeft');
    await expect(counter).toHaveText(/^1\s*\/\s*\d+$/);

    // Verify touch-accessible Zoom Lightbox navigation and axe-core
    await dialog.getByRole('button', { name: /ampliar imagen/i }).click();
    const lightbox = page.getByTestId('zoom-lightbox');
    await expect(lightbox).toBeVisible();
    await expect(
      lightbox.getByRole('button', { name: /cerrar vista ampliada/i })
    ).toBeVisible();

    const lightboxCounter = lightbox.locator('[role="status"]');
    await expect(lightboxCounter).toContainText(/^1\s*\/\s*\d+/);
    await lightbox
      .getByRole('button', { name: /vista siguiente/i })
      .last()
      .click();
    await expect(lightboxCounter).toContainText(/^2\s*\/\s*\d+/);

    const lightboxAxe = await new AxeBuilder({ page })
      .include('[data-testid="zoom-lightbox"]')
      .analyze();
    const lightboxViolations = lightboxAxe.violations.filter(
      violation =>
        violation.impact === 'critical' || violation.impact === 'serious'
    );
    expect(lightboxViolations).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
  } else {
    await expect(
      dialog.getByText(/las capturas de este proyecto se están actualizando/i)
    ).toBeVisible();
  }

  const axeResults = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .analyze();
  const blockingViolations = axeResults.violations.filter(
    violation =>
      violation.impact === 'critical' || violation.impact === 'serious'
  );
  expect(blockingViolations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
