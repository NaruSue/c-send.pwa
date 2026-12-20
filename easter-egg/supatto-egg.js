(() => {
  const logo = document.getElementById('nekoTitle');
  if (!logo) return;

  const TAP_WINDOW_MS = 1800;
  const TAPS_REQUIRED = 5;
  let count = 0;
  let firstTap = 0;
  let opening = false;
  let dialog = null;

  function reset() {
    count = 0;
    firstTap = 0;
  }

  async function splitLogo() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof logo.animate !== 'function') return;
    const box = logo.getBoundingClientRect();
    const style = getComputedStyle(logo);
    const effect = document.createElement('div');
    effect.setAttribute('aria-hidden', 'true');
    effect.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none';
    Object.assign(effect.style, {
      top: box.top + 'px', left: box.left + 'px', width: box.width + 'px', height: box.height + 'px',
      color: style.color, font: style.font, letterSpacing: style.letterSpacing,
    });
    const halves = [
      ['polygon(0 0,100% 0,100% 10%,0 90%)', 'translate(-7px,-7px) rotate(-4deg)'],
      ['polygon(0 90%,100% 10%,100% 100%,0 100%)', 'translate(7px,7px) rotate(4deg)'],
    ];
    const previousOpacity = logo.style.opacity;
    document.body.append(effect);
    logo.style.opacity = '0';
    try {
      await Promise.all(halves.map(([clipPath, transform]) => {
        const part = document.createElement('span');
        part.textContent = logo.textContent;
        Object.assign(part.style, { position: 'absolute', inset: '0', clipPath, whiteSpace: 'nowrap' });
        effect.append(part);
        return part.animate([{ opacity: 1 }, { opacity: 0, transform }], { duration: 200, fill: 'forwards' }).finished;
      }));
    } finally {
      logo.style.opacity = previousOpacity;
      effect.remove();
    }
  }

  function openGame() {
    if (dialog || document.getElementById('nekoGameLayer')) return;
    const layer = document.createElement('dialog');
    dialog = layer;
    layer.id = 'supattoGameLayer';
    layer.setAttribute('aria-label', 'スパッとカット！');
    layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);box-sizing:border-box;background:#162d27;color:#f7f1df;overflow:hidden';
    const layout = document.createElement('div');
    layout.style.cssText = 'height:100%;display:grid;grid-template-rows:46px minmax(0,1fr)';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'ゲームを閉じる ×';
    close.style.cssText = 'justify-self:end;align-self:center;margin-right:12px;padding:5px 10px;border:1px solid #597061;border-radius:8px;background:#203a30;color:inherit;font:inherit;cursor:pointer';
    close.addEventListener('click', () => layer.close());
    const frame = document.createElement('iframe');
    frame.title = 'スパッとカット！';
    frame.allow = 'web-share; clipboard-write';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-downloads');
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
    const controller = new AbortController();
    frame.addEventListener('load', () => frame.contentDocument?.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      layer.close();
    }, { signal: controller.signal }));
    layer.addEventListener('close', () => {
      controller.abort();
      frame.remove();
      layer.remove();
      dialog = null;
      logo.focus({ preventScroll: true });
    }, { once: true });
    layout.append(close, frame);
    layer.append(layout);
    document.body.append(layer);
    layer.showModal();
    close.focus();
    frame.src = 'easter-egg/supatto-cut/index.html?v=7';
  }

  logo.addEventListener('click', event => {
    if (opening || dialog || document.getElementById('nekoGameLayer')) return;
    const now = performance.now();
    if (!count || now - firstTap > TAP_WINDOW_MS) {
      reset();
      firstTap = now;
    }
    if (++count < TAPS_REQUIRED) return;
    event.preventDefault();
    event.stopPropagation();
    reset();
    opening = true;
    void splitLogo().catch(() => {}).then(openGame).finally(() => { opening = false; });
  });
  document.addEventListener('pointerdown', event => {
    if (!logo.contains(event.target)) reset();
  });
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
})();
