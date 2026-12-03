(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = '.btn, .hero-cta, .submit-button, .gps-button, .map-toolbar button, .crop-card, .irrig-card, .chip-btn, .lang button, .language-switch button, .segmented-toggle button';

  function showRipple(control, x, y) {
    if (!control.isConnected || reducedMotion.matches) return;
    const radius = Math.hypot(Math.max(x, control.clientWidth - x), Math.max(y, control.clientHeight - y));

    control.querySelector(':scope > .su-ripple')?.remove();
    const ripple = document.createElement('span');
    ripple.className = 'su-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    Object.assign(ripple.style, {
      left: `${x}px`, top: `${y}px`, width: `${2 * radius}px`, height: `${2 * radius}px`,
    });
    control.append(ripple);
    ripple.animate([
      { transform: 'translate(-50%, -50%) scale(.04)', opacity: .32 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ], { duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)' })
      .finished.then(() => ripple.remove(), () => ripple.remove());
  }

  document.addEventListener('click', event => {
    const control = event.target.closest?.(controls);
    if (!control?.animate || reducedMotion.matches || control.matches(':disabled, [aria-disabled=true], [aria-busy=true]')) return;

    const bounds = control.getBoundingClientRect();
    const x = event.detail ? event.clientX - bounds.left - control.clientLeft : control.clientWidth / 2;
    const y = event.detail ? event.clientY - bounds.top - control.clientTop : control.clientHeight / 2;
    // Language switches and the demo reset can replace the label during the click.
    requestAnimationFrame(() => showRipple(control, x, y));
  }, { capture: true, passive: true });
})();
