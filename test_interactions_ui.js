// Run with playwright-cli run-code --filename=frontend/test_interactions_ui.js.
async page => {
  const origin = new URL(await page.url()).origin;
  const waitForRipple = button => button.locator('.su-ripple').waitFor({ state: 'attached' });
  await page.setViewportSize({ width: 390, height: 880 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.goto(`${origin}/index.html?lang=ru`);

  const gps = page.locator('#btnGetLocation');
  const crop = page.locator('#cropCard_tomato');
  const palette = () => page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return [style.getPropertyValue('--g-bg').trim(), style.getPropertyValue('--g-forest-700').trim(), style.getPropertyValue('--g-leaf-400').trim()];
  });
  const light = await palette();
  if (light.join(',') !== '#f3f8ee,#015133,#95d42e') throw new Error(`Original light palette missing: ${light}`);

  const glass = await page.locator('.app-header').evaluate(element => getComputedStyle(element).backdropFilter);
  if (!glass.includes('blur(20px)')) throw new Error(`Original Liquid Glass is missing: ${glass}`);
  if ((await page.locator('#heroTitle').innerText()).replace(/\s+/g, ' ') !== 'Точный полив. Живое поле.') throw new Error('Original title is missing');
  const board = page.locator('.eco-hero [data-led-board]');
  if (await board.locator('.led-lit').count() < 20 || !await board.isVisible()) throw new Error('LED drop is missing');
  if (await board.getAttribute('data-scene') !== 'drop') throw new Error('LED board did not start on the drop');
  const firstPattern = await board.locator('.led-pixels').evaluate(element => element.innerHTML);
  await page.waitForFunction(() => document.querySelector('[data-led-board]').dataset.scene === 'sprout');
  if (await board.locator('.led-pixels').evaluate(element => element.innerHTML) === firstPattern) throw new Error('LED picture did not change');
  const toggle = board.locator('.led-toggle');
  await toggle.focus();
  await toggle.press('Space');
  if (await toggle.getAttribute('aria-pressed') !== 'false' || await board.getAttribute('data-led-active') !== 'false') throw new Error('LED board did not pause from the keyboard');
  await toggle.press('Space');
  await page.waitForFunction(() => document.querySelector('[data-led-board]').dataset.scene === 'sun');
  const beam = await page.locator('.eco-hero .su-beams').evaluate(element => getComputedStyle(element).animationName);
  if (beam !== 'su-beams') throw new Error(`Background animation missing: ${beam}`);
  const arrow = page.locator('.hero-cta .motion-arrow svg:last-child');
  const arrowStart = await arrow.evaluate(element => getComputedStyle(element).transform);
  const cta = page.locator('.hero-cta');
  await cta.focus();
  await page.waitForFunction(initial => getComputedStyle(document.querySelector('.hero-cta .motion-arrow svg:last-child')).transform !== initial, arrowStart);
  await cta.hover();
  const labelColor = await cta.locator('span').first().evaluate(element => getComputedStyle(element).color);
  if (labelColor !== 'rgb(0, 56, 31)') throw new Error(`Primary label lost its original contrast on hover: ${labelColor}`);
  await cta.evaluate(element => element.addEventListener('click', event => event.preventDefault(), { once: true }));
  const ctaSize = await cta.boundingBox();
  await cta.click();
  await waitForRipple(cta);
  if (JSON.stringify(ctaSize) !== JSON.stringify(await cta.boundingBox())) throw new Error('The primary button resized on click');
  await gps.evaluate(button => {
    button.onclick = null;
    button.addEventListener('click', event => {
      const rect = button.getBoundingClientRect();
      button.dataset.press = JSON.stringify([
        event.clientX - rect.left - button.clientLeft,
        event.clientY - rect.top - button.clientTop,
      ]);
    });
  });
  await gps.scrollIntoViewIfNeeded();
  const before = await gps.boundingBox();
  await gps.click({ position: { x: 9, y: 12 } });
  await waitForRipple(gps);
  const ripple = await gps.locator('.su-ripple').evaluate(node => [parseFloat(node.style.left), parseFloat(node.style.top)]);
  const press = JSON.parse(await gps.getAttribute('data-press'));
  const during = await gps.boundingBox();
  if (ripple.some((coordinate, index) => Math.abs(coordinate - press[index]) > .05)) throw new Error(`Ripple does not start at the pointer: ${ripple}`);
  if (JSON.stringify(before) !== JSON.stringify(during)) throw new Error('The GPS button moved while animating');

  await crop.focus();
  await crop.press('Enter');
  await waitForRipple(crop);
  if (await crop.getAttribute('aria-checked') !== 'true') throw new Error('Keyboard crop selection failed');
  const edge = await crop.evaluate(element => getComputedStyle(element, '::before').animationName);
  if (edge !== 'su-edge-trail') throw new Error('The selected crop has no border animation');
  await gps.locator('.su-ripple').waitFor({ state: 'detached' });
  await gps.evaluate(button => { button.disabled = true; });
  await gps.dispatchEvent('click');
  if (await gps.locator('.su-ripple').count()) throw new Error('Disabled control animated');

  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('[data-led-board]').dataset.scene === 'drop');
  if ((await palette()).join(',') !== light.join(',') || await toggle.isVisible()) throw new Error('Dark OS or reduced motion changed the light fallback');
  await crop.locator('.su-ripple').waitFor({ state: 'detached' });
  await crop.press('Enter');
  if (await crop.locator('.su-ripple').count()) throw new Error('Reduced-motion control animated');
  const reduced = await page.locator('.eco-hero .su-beams').evaluate(element => getComputedStyle(element).animationName);
  if (reduced !== 'none') throw new Error('Background ignored reduced motion');
  const reducedLed = await board.locator('.led-lit').first().evaluate(element => getComputedStyle(element).animationName);
  if (reducedLed !== 'none') throw new Error('LED board ignored reduced motion');

  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.goto(`${origin}/demo.html?lang=ru`);
  const reset = page.locator('.reset');
  const rain = page.locator('#rain');
  await rain.focus();
  await rain.press('End');
  if (await rain.evaluate(element => element.style.getPropertyValue('--range-fill')) !== '100%') throw new Error('Rain slider does not reflect its value');
  await reset.click();
  await waitForRipple(reset);
  return { originalGlass: true, lightOnly: true, ledSequence: true, ledPause: true, heroBackground: true, slidingArrow: true, pointerRipple: true, keyboardRipple: true, selectedCard: true, disabledSafe: true, reducedMotion: true, demoRipple: true, rangeFill: true };
};
