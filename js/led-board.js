(() => {
  'use strict';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visiblePixels = 11 * 12;
  const sceneDuration = 2400;
  const drawings = {
    drop: [
      '.....1.....', '....111....', '...11111...', '...11111...',
      '..1111111..', '.121111111.', '.221111111.', '.121111111.',
      '.112111111.', '..1111111..', '...11111...', '.....1.....',
    ],
    sprout: [
      '...........', '.......111.', '......1211.', '.....1211..',
      '.111.111...', '.112111....', '..11211....', '...1111....',
      '.....1.....', '.....1.....', '..1111111..', '...11111...',
    ],
    sun: [
      '.....1.....', '.1...1...1.', '..1.....1..', '....111....',
      '...11211...', '11.12221.11', '11.12221.11', '...11211...',
      '....111....', '..1.....1..', '.1...1...1.', '.....1.....',
    ],
    waves: [
      '...........', '..22....22.', '.1111..1111', '11..1111..1',
      '.....11....', '...........', '..22....22.', '.1111..1111',
      '11..1111..1', '.....11....', '...........', '...........',
    ],
  };
  const scenes = Object.entries(drawings).map(([name, rows]) => [name, rows.join('')]);
  const labels = { ru: 'LED-анимация', kk: 'LED анимациясы', kz: 'LED анимациясы', en: 'LED animation' };

  function mount(board) {
    const screen = document.createElement('div');
    screen.className = 'led-pixels';
    screen.setAttribute('aria-hidden', 'true');
    const pixels = Array.from({ length: visiblePixels }, (_, index) => {
      const pixel = document.createElement('span');
      pixel.style.setProperty('--led-delay', `${(index % 11 + Math.floor(index / 11)) * 19}ms`);
      return pixel;
    });
    screen.append(...pixels);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'led-toggle';
    const labelToggle = () => toggle.setAttribute('aria-label', labels[document.documentElement.lang] || labels.en);
    labelToggle();
    new MutationObserver(labelToggle).observe(document.documentElement, { attributeFilter: ['lang'] });
    board.append(screen, toggle);

    let scene = 0;
    let enabled = true;
    let inView = true;
    let timer;

    function renderScene() {
      const [name, drawing] = scenes[scene];
      board.dataset.scene = name;
      pixels.forEach((pixel, index) => {
        pixel.classList.toggle('led-lit', drawing[index] !== '.');
        pixel.classList.toggle('led-highlight', drawing[index] === '2');
      });
    }

    function syncPlayback() {
      const active = enabled && inView && !document.hidden && !motion.matches;
      toggle.setAttribute('aria-pressed', String(enabled));
      board.dataset.ledActive = String(active);
      if (active && timer === undefined) {
        timer = window.setInterval(() => {
          scene = (scene + 1) % scenes.length;
          renderScene();
        }, sceneDuration);
      } else if (!active && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    }

    toggle.addEventListener('click', () => {
      enabled = !enabled;
      syncPlayback();
    });
    motion.addEventListener('change', () => {
      if (motion.matches) {
        scene = 0;
        renderScene();
      }
      syncPlayback();
    });
    document.addEventListener('visibilitychange', syncPlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      }).observe(board);
    }
    board.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      const bounds = board.getBoundingClientRect();
      board.style.setProperty('--led-x', `${event.clientX - bounds.left}px`);
      board.style.setProperty('--led-y', `${event.clientY - bounds.top}px`);
    }, { passive: true });

    renderScene();
    syncPlayback();
  }

  document.querySelectorAll('[data-led-board]').forEach(mount);
})();
