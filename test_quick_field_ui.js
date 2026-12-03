// Run with playwright-cli run-code --filename=frontend/test_quick_field_ui.js.
async page => {
  const origin = new URL(await page.url()).origin;
  await page.setViewportSize({ width: 360, height: 840 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${origin}/index.html?lang=ru`);
  await page.evaluate(() => {
    window.Telegram = { WebApp: {
      initData: 'test-mini-app', platform: 'android', ready() {}, expand() {}, close() {},
      Serverless: { call(name, body, done) {
        window.quickFieldRequest = { name, payload: body.payload };
        done(null, { ok: true, bot_replied: true });
      } },
    } };
    window.dispatchEvent(new Event('telegram-ready'));
  });
  const status = page.locator('#summaryStatusBadge');
  if ((await status.textContent()) !== 'Укажите место поля') throw new Error('Missing location is not explained');
  await page.locator('#regionSelect').selectOption('kyzylorda');
  if ((await status.textContent()) !== 'Введите площадь') throw new Error('Missing area is not explained');
  await page.locator('#fieldAreaInput').fill('0.1');
  if (!(await status.textContent()).includes('Выберите стадию')) throw new Error('Missing growth stage is not explained');
  const stage = page.locator('[data-growth-stage="middle"]');
  if (!await stage.isVisible()) throw new Error('Growth stage is hidden in the initial form');
  await stage.click();
  if ((await status.textContent()) !== 'ГОТОВО К РАСЧЁТУ') throw new Error('The form requires an unnecessary answer');
  await page.locator('#btnSubmitAll').click();
  const request = await page.evaluate(() => window.quickFieldRequest);
  if (request?.name !== 'analyze' || request.payload.location_source !== 'region' ||
      !request.payload.moisture_estimated || !request.payload.soil_estimated || !request.payload.growth_estimated) throw new Error(`Quick flow sent wrong inputs: ${JSON.stringify(request)}`);
  return { mobile: true, directNextAction: true, stageByAppearance: true, noEquipmentDetailsRequired: true, deliveredToTelegramMock: true };
};
