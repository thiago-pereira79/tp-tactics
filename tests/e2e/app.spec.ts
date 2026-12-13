import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 240, height: 320, twoCol: false },
  { width: 280, height: 360, twoCol: false },
  { width: 320, height: 256, twoCol: false },
  { width: 320, height: 568, twoCol: false },
  { width: 360, height: 740, twoCol: false },
  { width: 375, height: 667, twoCol: false },
  { width: 390, height: 844, twoCol: false },
  { width: 393, height: 851, twoCol: false },
  { width: 412, height: 915, twoCol: false },
  { width: 430, height: 932, twoCol: false },
  { width: 480, height: 854, twoCol: false },
  { width: 600, height: 960, twoCol: false },
  { width: 640, height: 480, twoCol: false },
  { width: 667, height: 375, twoCol: false },
  { width: 768, height: 1024, twoCol: false },
  { width: 820, height: 1180, twoCol: false },
  { width: 844, height: 390, twoCol: false },
  { width: 1023, height: 768, twoCol: false },
  { width: 1024, height: 600, twoCol: true },
  { width: 1024, height: 768, twoCol: true },
  { width: 1280, height: 800, twoCol: true },
  { width: 1366, height: 768, twoCol: true },
  { width: 1440, height: 900, twoCol: true },
  { width: 1920, height: 1080, twoCol: true },
  { width: 2560, height: 1440, twoCol: true },
  { width: 3440, height: 1440, twoCol: true },
  { width: 3840, height: 2160, twoCol: true },
] as const;

test.describe('TP TACTICS Responsive & Quality Audit E2E Suite', () => {
  test('preserva foco, nome composto e preferências com o teclado aberto', async ({
    page,
  }) => {
    await page.goto('/');
    await page.setViewportSize({ width: 390, height: 844 });
    const settings = page.getByRole('button', { name: 'Configurações' });
    await settings.focus();
    await settings.press('Enter');
    const name = page.getByRole('textbox');
    await name.focus();
    await page.keyboard.type('Mariana Silva');
    await expect(name).toBeFocused();
    await expect(name).toHaveValue('Mariana Silva');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    await page.setViewportSize({ width: 320, height: 200 });
    await expect(name).toBeInViewport({ ratio: 0.99 });
    await expect(name).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(settings).toBeFocused();
    await page.reload();
    await settings.click();
    await expect(name).toHaveValue('Mariana Silva');
    for (const label of ['Efeitos sonoros', 'Animações']) {
      const toggle = page.getByRole('switch', { name: label });
      await toggle.focus();
      await toggle.press('Space');
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
    }
  });

  test('acomoda texto ampliado no jogo e nos dois diálogos', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
    });
    await expect(page.getByRole('row')).toHaveCount(3);
    for (const width of [240, 320, 390]) {
      await page.setViewportSize({ width, height: 320 });
      for (const title of ['', 'Configurações', 'Como jogar']) {
        if (title) await page.getByRole('button', { name: title }).click();
        const scope = page.locator(title ? '[role="dialog"] > div' : 'body');
        const failures = await scope.evaluate((root) => {
          const bounds = root.getBoundingClientRect();
          return [
            root,
            ...root.querySelectorAll('button, input, h1, h2, p, li, .tp-player-name'),
          ]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.left < bounds.left - 1 ||
                r.right > bounds.right + 1 ||
                (!(el instanceof HTMLInputElement) && el.scrollWidth > el.clientWidth + 1)
              );
            })
            .map((el) => el.getAttribute('aria-label') || el.tagName);
        });
        expect(failures).toEqual([]);
        if (title) await page.keyboard.press('Escape');
      }
    }
  });

  test('o aviso offline não cobre o rodapé nem os controles', async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto('/');
    await expect(page.getByRole('grid')).toBeVisible();
    await context.setOffline(true);
    const badge = page.getByText(/Sem internet/);
    await expect(badge).toBeVisible();
    await badge.scrollIntoViewIfNeeded();
    const footer = await page.locator('footer').boundingBox();
    const notice = await badge.boundingBox();
    expect(footer).not.toBeNull();
    expect(notice).not.toBeNull();
    expect(notice!.y).toBeGreaterThanOrEqual(footer!.y + footer!.height);
    await context.setOffline(false);
    await expect(badge).toHaveCount(0);
  });

  test('renders cleanly without overflow, truncation, or board overlap across all target viewports', async ({
    page,
  }) => {
    const runtimeErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(msg.text());
    });
    page.on('pageerror', (err) => runtimeErrors.push(String(err)));

    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('JOGO DA VELHA!');
    await expect(page.getByText(/TP TACTICS/i)).toHaveCount(0);
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Idioma' })).toHaveCount(0);
    await expect(page.getByText(/Dois jogadores/i)).toHaveCount(0);
    await expect(page.locator('footer')).toHaveText('© 2026 Thiago Pereira');
    await expect(page.getByText(/Nova versão pronta!/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Atualizar/i })).toHaveCount(0);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const layout = await page.evaluate(() => {
        const hasOverflow = document.documentElement.scrollWidth > window.innerWidth;
        const scrollHeight = document.documentElement.scrollHeight;
        const board = document.querySelector('[role="grid"]')?.getBoundingClientRect();
        const status = document.querySelector('[role="status"]')?.getBoundingClientRect();
        const title = document.querySelector('h1')?.getBoundingClientRect();
        const scoreLabels = Array.from(
          document.querySelectorAll(
            'section[aria-label="Placar da partida"] span.tp-player-name, section[aria-label="Placar da partida"] > div:nth-child(2) > span:first-child'
          )
        ).map((el) => ({
          text: el.textContent,
          truncated: el.scrollWidth > el.clientWidth + 1,
        }));
        return { hasOverflow, scrollHeight, board, status, title, scoreLabels };
      });

      expect(layout.hasOverflow).toBe(false);
      expect(layout.board).toBeTruthy();
      expect(layout.status).toBeTruthy();
      expect(layout.title).toBeTruthy();

      for (const lbl of layout.scoreLabels) {
        expect(lbl.truncated).toBe(false);
      }

      if (vp.width === 1024 && vp.height === 600) {
        expect(layout.scrollHeight).toBeLessThanOrEqual(600);
      }

      if (layout.board && layout.status && layout.title) {
        expect(Math.abs(layout.board.width - layout.status.width)).toBeLessThanOrEqual(2);
        expect(Math.abs(layout.board.width - layout.board.height)).toBeLessThanOrEqual(2);

        if (vp.twoCol) {
          expect(layout.board.left).toBeGreaterThanOrEqual(layout.title.right);
        } else {
          expect(layout.board.top).toBeGreaterThanOrEqual(layout.title.bottom);
        }
      }
    }

    expect(runtimeErrors).toEqual([]);
  });

  test('modals fit ultra-compact 240x320 screens without clipping and trap keyboard focus', async ({
    page,
  }) => {
    await page.goto('/');

    for (const vp of [
      { width: 240, height: 320 },
      { width: 280, height: 360 },
      { width: 320, height: 568 },
      { width: 667, height: 375 },
    ]) {
      await page.setViewportSize(vp);

      await page.getByRole('button', { name: 'Configurações' }).click();
      const settingsDialog = page.locator('[role="dialog"] > div');
      await expect(settingsDialog).toBeVisible();

      const settingsMetrics = await settingsDialog.evaluate((panel) => {
        const pr = panel.getBoundingClientRect();
        const closeBtn = panel
          .querySelector('button[aria-label="Fechar"]')
          ?.getBoundingClientRect();
        return {
          horizontalOverflow: panel.scrollWidth > panel.clientWidth + 1,
          closeInsidePanel: closeBtn ? closeBtn.right <= pr.right + 1 : false,
        };
      });
      expect(settingsMetrics.horizontalOverflow).toBe(false);
      expect(settingsMetrics.closeInsidePanel).toBe(true);

      // Verify Tab key remains trapped inside SettingsModal
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() =>
          Boolean(document.activeElement?.closest('[role="dialog"]'))
        );
        expect(inside).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(settingsDialog).toHaveCount(0);

      await page.getByRole('button', { name: 'Como jogar' }).click();
      const helpDialog = page.locator('[role="dialog"] > div');
      await expect(helpDialog).toBeVisible();

      const helpMetrics = await helpDialog.evaluate((panel) => {
        const pr = panel.getBoundingClientRect();
        const closeBtn = panel
          .querySelector('button[aria-label="Fechar"]')
          ?.getBoundingClientRect();
        return {
          horizontalOverflow: panel.scrollWidth > panel.clientWidth + 1,
          closeInsidePanel: closeBtn ? closeBtn.right <= pr.right + 1 : false,
        };
      });
      expect(helpMetrics.horizontalOverflow).toBe(false);
      expect(helpMetrics.closeInsidePanel).toBe(true);

      await page.keyboard.press('Escape');
      await expect(helpDialog).toHaveCount(0);
    }
  });

  test('preserves active match state across orientation and viewport resizes and supports keyboard grid play', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const centerCell = page.getByRole('gridcell', { name: /Linha 2, coluna 2, vazia/i });
    await centerCell.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('gridcell', { name: /Linha 2, coluna 2, X/i })).toBeVisible();

    // Wait for AI move
    await page.waitForTimeout(600);
    const occupiedBeforeResize = await page
      .locator('[role="gridcell"][aria-label*="X"], [role="gridcell"][aria-label*="O"]')
      .count();
    expect(occupiedBeforeResize).toBe(2);

    // Resize across tablet, desktop, and ultra-compact mid-match
    for (const vp of [
      { width: 844, height: 390 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 280, height: 360 },
    ]) {
      await page.setViewportSize(vp);
      const occupiedNow = await page
        .locator('[role="gridcell"][aria-label*="X"], [role="gridcell"][aria-label*="O"]')
        .count();
      expect(occupiedNow).toBe(2);
    }

    // Keyboard arrow navigation & move still works after resizes (center -> right is always empty on turn 2)
    await page.getByRole('gridcell', { name: /Linha 2, coluna 2/i }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');

    const occupiedAfterNav = await page
      .locator('[role="gridcell"][aria-label*="X"], [role="gridcell"][aria-label*="O"]')
      .count();
    expect(occupiedAfterNav).toBeGreaterThanOrEqual(3);
  });
});
