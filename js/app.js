// Точка входу: шапка, вкладки, тижні, експорт/імпорт, налаштування (кольори й фон).
window.LP = window.LP || {};

(function (LP) {
  const u = LP.u;
  const TG_BOT = 'NA_SVIY_LAD_Bot';
  const main = document.getElementById('main');
  const TITLES = { board: 'ДЕНЬ', year: 'РІК', goals: 'ЦІЛІ', habits: 'ЗВИЧКИ', balance: 'БАЛАНС', calm: 'ОПОРА' };

  // основний колір
  let accentNow = null;
  function applyAccent() {
    const a = LP.ACCENTS[LP.data.settings.accent] || LP.ACCENTS.red;
    if (accentNow === a.c) return;
    accentNow = a.c;
    const root = document.documentElement.style;
    root.setProperty('--bad', a.c);
    root.setProperty('--on-accent', a.on);
    // свої курсори: чорний / білий / основний колір — з контуром, щоб було видно на будь-якому фоні
    const cur = (svg, x, y, fb) => `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fb}`;
    const w = (inner) => `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'>${inner}</svg>`;
    const arrow = 'M3,2 L3,19.5 L7.6,15.4 L10.6,22.4 L13.8,21 L10.9,14.3 L16.8,14.3 Z';
    root.setProperty('--c-arrow', cur(w(`<path d='${arrow}' fill='#0a0a0a' stroke='#fff' stroke-width='1.6' stroke-linejoin='round'/>`), 3, 2, 'default'));
    root.setProperty('--c-pointer', cur(w(`<path d='${arrow}' fill='${a.c}' stroke='#0a0a0a' stroke-width='1.6' stroke-linejoin='round'/>`), 3, 2, 'pointer'));
    root.setProperty('--c-grab', cur(w(`<circle cx='13' cy='13' r='8' fill='#fff' stroke='#0a0a0a' stroke-width='2.2'/><circle cx='13' cy='13' r='2.6' fill='${a.c}'/>`), 13, 13, 'grab'));
    root.setProperty('--c-grabbing', cur(w(`<circle cx='13' cy='13' r='7' fill='#0a0a0a' stroke='${a.c}' stroke-width='3'/><circle cx='13' cy='13' r='10.5' fill='none' stroke='#fff' stroke-width='1.2'/>`), 13, 13, 'grabbing'));
    root.setProperty('--c-cross', cur(w(`<path d='M13,2 V24 M2,13 H24' stroke='#fff' stroke-width='4.5'/><path d='M13,2 V24 M2,13 H24' stroke='#0a0a0a' stroke-width='2'/><circle cx='13' cy='13' r='3' fill='${a.c}' stroke='#0a0a0a' stroke-width='1'/>`), 13, 13, 'crosshair'));
    root.setProperty('--c-text', cur(`<svg xmlns='http://www.w3.org/2000/svg' width='20' height='26' viewBox='0 0 20 26'><path d='M6,3 H14 M10,3 V23 M6,23 H14' stroke='#fff' stroke-width='4.2' stroke-linecap='square'/><path d='M6,3 H14 M10,3 V23 M6,23 H14' stroke='#0a0a0a' stroke-width='1.8' stroke-linecap='square'/><rect x='8.6' y='11.5' width='2.8' height='3' fill='${a.c}'/></svg>`, 10, 13, 'text'));
    root.setProperty('--c-resize', cur(w(`<path d='M13,2 L18,8 H15 V18 H18 L13,24 L8,18 H11 V8 H8 Z' fill='#0a0a0a' stroke='#fff' stroke-width='1.4' stroke-linejoin='round'/>`), 13, 13, 'ns-resize'));
  }

  function weekTitle(ws) {
    const a = u.parse(ws), b = u.parse(u.addDays(ws, 6));
    const dd = (d) => String(d.getDate()).padStart(2, '0');
    const mm = (d) => String(d.getMonth() + 1).padStart(2, '0');
    return a.getMonth() === b.getMonth() ? `${dd(a)}—${dd(b)}.${mm(b)}` : `${dd(a)}.${mm(a)}—${dd(b)}.${mm(b)}`;
  }

  // Плавність: перед перемальовуванням запамʼятовуємо, де стояли справи й картки,
  // після — нові плавно доїжджають на місце, нові зʼявляються, прибрані тануть.
  const FLIP_SEL = '.cal-col .ev, .wg-card, .bl-item, .scard, .bl-row, .reward, .nn-row';
  const keyOf = (el) => {
    if (el.classList.contains('ev')) return 'ev' + el.dataset.id + el.dataset.date + (el.dataset.seg || '');
    if (el.classList.contains('wg-card')) return 'wg' + el.dataset.wgid;
    if (el.classList.contains('bl-item')) return 'bl' + el.dataset.task;
    if (el.classList.contains('scard')) return 'sc' + el.dataset.task;
    if (el.classList.contains('bl-row')) { const b = el.querySelector('[data-edit]'); return b ? 'br' + b.dataset.edit : null; }
    if (el.classList.contains('reward')) { const b = el.querySelector('[data-use-reward]'); return b ? 'rw' + b.dataset.useReward : null; }
    if (el.classList.contains('nn-row')) return 'nn' + (el.dataset.nn || el.textContent.slice(0, 12));
    return null;
  };
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastTab = null, lastWs = null;
  function flip(run) {
    const main = document.getElementById('main');
    const sameTab = lastTab === LP.view.tab && lastWs === LP.view.weekStart;
    if (reduced() || !main.animate) return run();
    const before = new Map();
    if (sameTab) main.querySelectorAll(FLIP_SEL).forEach((el) => {
      const k = keyOf(el);
      if (k) before.set(k, { r: el.getBoundingClientRect(), el });
    });
    run();
    if (!sameTab) {
      main.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
      return;
    }
    const seen = new Set();
    main.querySelectorAll(FLIP_SEL).forEach((el) => {
      const k = keyOf(el);
      if (!k) return;
      seen.add(k);
      const old = before.get(k);
      const r = el.getBoundingClientRect();
      if (!old) {
        if (before.size) el.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
        return;
      }
      const dx = old.r.left - r.left, dy = old.r.top - r.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    });
    // прибране — тане на старому місці
    before.forEach((v, k) => {
      if (seen.has(k) || !v.r.width) return;
      const ghost = v.el.cloneNode(true);
      Object.assign(ghost.style, { position: 'fixed', left: v.r.left + 'px', top: v.r.top + 'px', width: v.r.width + 'px', height: v.r.height + 'px', margin: 0, pointerEvents: 'none', zIndex: 50 });
      document.body.appendChild(ghost);
      ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 200, easing: 'ease-out' }).onfinish = () => ghost.remove();
    });
  }

  // висота шапки потрібна бічним закладкам (вони починаються під нею)
  const mastEl = document.querySelector('.masthead');
  function syncMastHeight() { document.documentElement.style.setProperty('--mast-h', mastEl.offsetHeight + 'px'); }
  window.addEventListener('resize', syncMastHeight);

  LP.render = function () {
    flip(renderNow);
    lastTab = LP.view.tab;
    lastWs = LP.view.weekStart;
  };
  function renderNow() {
    applyAccent();
    const soft = true; // одне оформлення — «спокійне» (старе редакційне прибрано)
    document.documentElement.classList.toggle('theme-soft', soft);
    try { localStorage.setItem('life-planner.theme', soft ? 'soft' : 'editorial'); } catch (e) {}
    document.body.classList.toggle('no-grain', LP.data.settings.grain === false || soft);
    if (LP.view.tab === 'habits') LP.view.tab = 'stats';
    const tab = LP.view.tab;
    document.querySelectorAll('.mast-nav [data-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    const weekish = tab === 'week' || tab === 'stats';
    document.getElementById('page-title').textContent = weekish ? weekTitle(LP.view.weekStart) : TITLES[tab];
    document.getElementById('week-ctrl').hidden = !weekish;
    document.getElementById('btn-today').disabled = LP.view.weekStart === u.weekStart(u.today());
    const ws = LP.view.weekStart;
    document.getElementById('mast-issue').textContent = `КНИГА ${u.parse(u.addDays(ws, 3)).getFullYear()} — РОЗДІЛ ${u.isoWeek(ws)}`;
    document.body.dataset.view = tab;
    LP.views[tab].render(main);
    syncMastHeight();
  }

  document.querySelectorAll('.mast-nav [data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      if (LP.view.tab !== b.dataset.tab) { main.scrollTop = 0; window.scrollTo(0, 0); }
      LP.view.tab = b.dataset.tab;
      try { localStorage.setItem('life-planner.tab', LP.view.tab); } catch (e) {}
      LP.render();
    })
  );
  try {
    const t = localStorage.getItem('life-planner.tab');
    if (t && LP.views[t]) LP.view.tab = t === 'habits' ? 'week' : t;
  } catch (e) {}
  // ярлики встановленої програми (правий клік по іконці): ?go=board|week|calm|ai
  const go = new URLSearchParams(location.search).get('go');
  if (go && LP.views[go]) LP.view.tab = go;

  const shiftWeek = (n) => {
    LP.view.weekStart = u.addDays(LP.view.weekStart, 7 * n);
    LP.render();
  };
  document.getElementById('btn-prev').addEventListener('click', () => shiftWeek(-1));
  document.getElementById('btn-next').addEventListener('click', () => shiftWeek(1));
  document.getElementById('btn-today').addEventListener('click', () => {
    LP.view.weekStart = u.weekStart(u.today());
    LP.render();
  });
  // Ctrl+Z — відкотити, Ctrl+Shift+Z або Ctrl+Y — повернути (за кодом клавіші, тож працює і в українській розкладці)
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (e.code !== 'KeyZ' && e.code !== 'KeyY') return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; // у полях — звичайний відкат тексту
    if (document.querySelector('.modal-backdrop:not(.is-leaving)')) return;
    e.preventDefault();
    const redo = e.code === 'KeyY' || e.shiftKey;
    const ok = redo ? LP.redo() : LP.undo();
    LP.toast(ok ? (redo ? 'ПОВЕРНУТО ↷' : 'СКАСОВАНО ↶') : redo ? 'НЕМАЄ ЩО ПОВЕРТАТИ' : 'НЕМАЄ ЩО СКАСОВУВАТИ');
  });

  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.modal-backdrop:not(.is-leaving)')) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (LP.view.tab !== 'week' && LP.view.tab !== 'stats') return;
    if (e.key === 'ArrowLeft') shiftWeek(-1);
    if (e.key === 'ArrowRight') shiftWeek(1);
  });

  // календар: клік по «Книга … — Розділ …» або по датах тижня
  const title = document.getElementById('page-title');
  title.addEventListener('click', () => {
    if (LP.view.tab === 'week' || LP.view.tab === 'stats') LP.openCalendar(title);
  });
  const helpBtn = document.getElementById('btn-help');
  helpBtn.addEventListener('click', () => LP.openPageHelp(LP.view.tab, helpBtn));
  const radioBtn = document.getElementById('btn-radio');
  radioBtn.addEventListener('click', () => LP.openRadio(radioBtn));

  LP.exportFile = () => {
    if (!LP.embedded) return LP.storage.exportFile(LP.data);
    // на сторінці за посиланням файли не завантажуються — показуємо дані текстом, щоб скопіювати
    const json = JSON.stringify(LP.data);
    LP.modal({
      title: 'Експорт',
      submitText: 'Закрити',
      body: `<p class="hint">Тут файл не завантажується. Скопіюй текст нижче й збережи в нотатках або надішли собі. Це повна копія твоїх даних.</p>
        <textarea name="dump" rows="8" readonly>${u.esc(json)}</textarea>
        <button type="button" class="btn" data-copy>КОПІЮВАТИ</button>
        <p class="hint">Щоб перенести дані з компʼютера, зроби там «Експорт», а тут вибери збережений файл або встав текст:</p>
        <textarea name="paste" rows="3" placeholder="Встав сюди скопійований текст експорту"></textarea>
        <button type="button" class="btn" data-paste>ІМПОРТУВАТИ З ТЕКСТУ</button>`,
      onOpen: (form) => {
        form.querySelector('[data-copy]').addEventListener('click', () => {
          const done = () => LP.toast('СКОПІЙОВАНО');
          navigator.clipboard && navigator.clipboard.writeText(json).then(done).catch(() => { form.dump.select(); LP.toast('ВИДІЛЕНО — СКОПІЮЙ ВРУЧНУ'); });
        });
        form.querySelector('[data-paste]').addEventListener('click', () => {
          try {
            const d = JSON.parse(form.paste.value);
            LP.closeModal();
            LP.replaceData(d);
            LP.toast('ДАНІ ІМПОРТОВАНО');
          } catch (e) { LP.showErrors(form, ['Це не схоже на текст експорту. Скопіюй його повністю.']); }
        });
      },
      onSubmit: () => {},
    });
  };
  const fileInput = document.getElementById('file-import');
  LP.importFile = () => fileInput.click();
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files[0];
    fileInput.value = '';
    if (!f) return;
    try {
      const d = await LP.storage.readFile(f);
      if (!LP.embedded && !confirm('Замінити всі дані даними з файлу? Теперішні дані зникнуть. Якщо вони потрібні, спершу зроби експорт.')) return;
      LP.replaceData(d);
    } catch (e) {
      alert('Не вдалося прочитати файл: ' + e.message);
    }
  });

  // ---- відгук: текст і, за бажанням, скриншот ----
  const shrink = (file) => new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('img'))), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
  LP.openFeedback = function () {
    let blob = null, busy = false;
    LP.modal({
      title: 'Відгук',
      submitText: 'Надіслати',
      body: `
        <label class="field"><span>Що не так або чого бракує</span><textarea name="text" rows="5" maxlength="2000" placeholder="Наприклад: на телефоні не можу перетягнути справу на інший день"></textarea></label>
        <div class="fb-file">
          <label class="btn fb-pick"><input type="file" name="img" accept="image/*" hidden>+ Додати скриншот</label>
          <span class="fb-prev" hidden><img alt=""><button type="button" class="icon-btn" data-fb-clear aria-label="Прибрати картинку">✕</button></span>
        </div>
        <p class="hint">Можна вставити картинку з буфера (Ctrl+V). Разом із відгуком надішлеться назва сторінки й розмір екрана, щоб було легше знайти помилку. Твої записи з планера не надсилаються.</p>`,
      onOpen: (form) => {
        const prev = form.querySelector('.fb-prev'), pick = form.querySelector('.fb-pick');
        const take = async (file) => {
          if (!file || !/^image\//.test(file.type)) return;
          try {
            blob = await shrink(file);
            prev.querySelector('img').src = URL.createObjectURL(blob);
            prev.hidden = false; pick.hidden = true;
          } catch (e) { LP.toast('Не вдалося прочитати картинку'); }
        };
        form.img.addEventListener('change', () => take(form.img.files[0]));
        form.addEventListener('paste', (e) => {
          const it = Array.from((e.clipboardData && e.clipboardData.items) || []).find((x) => x.type.startsWith('image/'));
          if (it) { e.preventDefault(); take(it.getAsFile()); }
        });
        form.querySelector('[data-fb-clear]').addEventListener('click', () => { blob = null; prev.hidden = true; pick.hidden = false; form.img.value = ''; });
        if (!LP.isMobile()) form.text.focus();
      },
      onSubmit: (form) => {
        const text = form.text.value.trim();
        const err = form.querySelector('.form-errors');
        const say = (t) => { err.textContent = t; err.hidden = false; };
        if (busy) return false;
        if (!text && !blob) { say('Напиши кілька слів або додай картинку.'); return false; }
        if (!LP.sync || !LP.sync.signedIn) { say('Щоб надіслати відгук, увійди в акаунт.'); return false; }
        busy = true;
        const btn = form.querySelector('button[type=submit]');
        btn.disabled = true; btn.textContent = 'Надсилаю…';
        const meta = { tab: LP.view.tab, screen: `${window.innerWidth}×${window.innerHeight}`, ua: navigator.userAgent.slice(0, 180), v: 20 };
        LP.sync.feedback(text, blob, meta).then(() => { LP.closeModal(); LP.toast('Дякую, відгук надіслано'); })
          .catch(() => { busy = false; btn.disabled = false; btn.textContent = 'Надіслати'; say('Не вдалося надіслати. Перевір інтернет і спробуй ще раз.'); });
        return false;
      },
    });
  };
  document.getElementById('btn-feedback').addEventListener('click', LP.openFeedback);

  document.getElementById('btn-settings').addEventListener('click', () => {
    const s = LP.data.settings;
    const hourOpts = (sel, from, to) => {
      let o = '';
      for (let h = from; h <= to; h++) o += `<option value="${h}" ${h === sel ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`;
      return o;
    };
    const TABS = [['plan', 'Розклад'], ['look', 'Вигляд'], ['remind', 'Нагадування'], ['apps', 'Звʼязки'], ['data', 'Дані']];
    const tab0 = TABS.some(([k]) => k === LP.view.setTab) ? LP.view.setTab : 'plan';
    const pane = (k, html) => `<section class="set-pane" data-pane="${k}" ${k === tab0 ? '' : 'hidden'}>${html}</section>`;
    LP.modal({
      title: 'Налаштування',
      body: `
        <div class="set-tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" class="set-tab ${k === tab0 ? 'on' : ''}" data-set-tab="${k}" aria-selected="${k === tab0}">${t}</button>`).join('')}</div>
        ${pane('plan', `        <div class="row">
          <label class="field"><span>День у розкладі починається</span><select name="dayStart">${hourOpts(s.dayStart, 0, 12)}</select></label>
          <label class="field"><span>і закінчується</span><select name="dayEnd">${hourOpts(s.dayEnd, 13, 24)}</select></label>
        </div>
        <label class="check"><input type="checkbox" name="orderWarnings" ${s.orderWarnings !== false ? 'checked' : ''}> Попереджати про важкі справи підряд</label>
        <label class="check"><input type="checkbox" name="fitDay" ${s.fitDay !== false ? 'checked' : ''}> Весь день на екрані без прокрутки</label>
        <p class="hint">Ctrl+Z скасовує останню дію, Ctrl+Y повертає. Історія дій зберігається, поки відкрита сторінка.</p>`)}
        ${pane('look', `        <div class="field"><span>Основний колір</span><div class="accent-row">${Object.entries(LP.ACCENTS).map(([k, a]) =>
          `<label class="accent-opt"><input type="radio" name="accent" value="${k}" ${k === (s.accent || 'red') ? 'checked' : ''}><span><i style="background:${a.c}"></i>${a.name}</span></label>`).join('')}</div></div>
`)}
        ${pane('remind', `        <div class="field tg-set"><span>Нагадування в Telegram</span>
          <div class="tg-link">
            <div class="tg-link-row">
              <button type="button" class="btn btn-primary" data-tg-link>${s.tgChat ? 'ПІДКЛЮЧИТИ ЗАНОВО' : 'ПІДКЛЮЧИТИ TELEGRAM →'}</button>
              ${s.tgChat ? '<button type="button" class="link-btn" data-tg-off>ВІДКЛЮЧИТИ</button>' : ''}
            </div>
            <p class="hint tg-status ${s.tgChat ? 'is-on' : ''}">${s.tgChat ? '✓ Telegram підключено.' : 'Відкриється бот. Натисни «Старт» і повернись сюди, далі все підключиться саме.'}</p>
            <details class="tg-manual"><summary>або вручну за ID</summary>
              <label class="field"><span>Твій Telegram ID</span><input type="text" name="tgChat" inputmode="numeric" value="${LP.u.esc(s.tgChat || '')}" placeholder="123456789"></label>
              <p class="hint">ID дізнаєшся в боті @userinfobot (рядок «Id»), потім напиши @${TG_BOT} /start.</p>
            </details>
          </div>
          <div class="row">
            <label class="field"><span>Нагадувати</span><select name="remindBefore">${[[-1, 'не нагадувати'], [0, 'на початку'], [5, 'за 5 хв'], [10, 'за 10 хв'], [15, 'за 15 хв'], [30, 'за 30 хв'], [60, 'за годину']].map(([v, t]) => `<option value="${v}" ${v === s.remindBefore ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            <label class="field"><span>План на день</span><select name="morningAt">${[[-1, 'не надсилати']].concat([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((h) => [h * 60, LP.u.fmtTime(h * 60)])).map(([v, t]) => `<option value="${v}" ${v === s.morningAt ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          </div>
          <label class="field"><span>Нагадати про «Як ти?», якщо ще не записано</span><select name="journalAt">${[[-1, 'не нагадувати']].concat([20, 20.5, 21, 21.5, 22, 22.5, 23].map((h) => [h * 60, 'о ' + LP.u.fmtTime(h * 60)])).map(([v, t]) => `<option value="${v}" ${v === s.journalAt ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <div class="field city-field"><span>Місто для погоди в плані дня</span>
            <div class="city-row">
              <input type="text" name="cityQ" value="${LP.u.esc(s.city ? s.city.name : '')}" placeholder="Київ, Львів, Berlin…" autocomplete="off">
              <button type="button" class="btn btn-sm" data-city-find>ЗНАЙТИ</button>
              <button type="button" class="btn btn-sm" data-city-geo title="Визначити за геолокацією">📍</button>
            </div>
            <div class="city-results"></div>
            <p class="hint city-chosen">${s.city ? 'Обрано: ' + LP.u.esc(s.city.label || s.city.name) : 'Не обрано. План дня прийде без погоди.'}</p>
          </div>
          <p class="hint">Щоб бот знав, коли писати, у хмару йдуть розклад і дати з «Року» на 3 тижні вперед: назви, дати й час. Решта даних зашифрована. Без підключення нічого не передається.</p>
        </div>
`)}
        ${pane('apps', `
        <div class="set-file"><span class="mono">GOOGLE CALENDAR, OUTLOOK</span><button type="button" class="btn btn-sm" data-set-cals>Календарі →</button></div>
        <div class="set-file"><span class="mono">ПОМІЧНИК · ${LP.data.settings.aiOk ? 'УВІМКНЕНО' : 'ВИМКНЕНО'}</span><button type="button" class="btn btn-sm" data-set-ai>${LP.data.settings.aiOk ? 'Вимкнути' : 'Що це →'}</button></div>
        <div class="set-file"><span class="mono">ПРОГРАМА НА КОМПʼЮТЕРІ Й ТЕЛЕФОНІ${LP.installed && LP.installed() ? ' · ВСТАНОВЛЕНО' : ''}</span><button type="button" class="btn btn-sm" data-set-install>${LP.installed && LP.installed() ? 'Як це працює' : 'Встановити →'}</button></div>
        <div class="set-file"><span class="mono">ФІНАНСИ НА СВІЙ ЛАД</span><a class="btn btn-sm" href="https://4308-ua.github.io/finansy-na-sviy-lad/" target="_blank" rel="noopener">Відкрити →</a></div>
        <p><button type="button" class="link-btn" data-tour-again>ПОКАЗАТИ ТУР ЩЕ РАЗ →</button> &nbsp; <button type="button" class="link-btn" data-set-feedback>НАПИСАТИ ВІДГУК →</button></p>`)}
        ${pane('data', `        <div class="storage-meter"><span class="label">ДАНІ</span>
          <p class="hint">Дані зберігаються в цьому браузері, а зашифрована копія лежить у хмарі й синхронізується між пристроями. Зайнято ${(JSON.stringify(LP.data).length * 2 / 1024).toFixed(0)} КБ з приблизно 5 000 КБ. Найбільше місця беруть картинки цілей.</p></div>
        <div class="set-file"><span class="mono">КОПІЯ У ФАЙЛІ</span><button type="button" class="btn btn-sm" data-set-export>Експорт</button><button type="button" class="btn btn-sm" data-set-import>Імпорт</button></div>
        <p class="hint">Час від часу роби «Експорт». Це твоя резервна копія у файлі.</p>
        <div class="set-danger"><button type="button" class="btn btn-danger" data-wipe>Стерти всі дані</button><span class="hint">Цілі, справи, звички й оцінки зникнуть назавжди.</span></div>
        ${LP.sync && LP.sync.signedIn ? '<div class="set-danger"><button type="button" class="btn btn-danger" data-del-acc>Видалити акаунт</button><span class="hint">Акаунт і все на сервері зникнуть назавжди.</span></div>' : ''}
        <p class="hint"><a href="privacy.html" target="_blank" rel="noopener">Політика приватності</a> — що й де зберігається.</p>`)}`,
      onOpen: (form) => {
        // місто: пошук через Open-Meteo (без ключа) або геолокація
        let city = s.city || null;
        const chosen = form.querySelector('.city-chosen');
        const results = form.querySelector('.city-results');
        const pick = (c) => { city = c; form.cityQ.value = c ? c.name : ''; chosen.textContent = c ? 'Обрано: ' + (c.label || c.name) : 'Не обрано. План дня прийде без погоди.'; results.innerHTML = ''; };
        form._city = () => (form.cityQ.value.trim() ? city : null);
        const find = async () => {
          const q = form.cityQ.value.trim();
          if (q.length < 2) return;
          results.innerHTML = '<p class="hint">Шукаю…</p>';
          try {
            const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=uk&format=json&name=' + encodeURIComponent(q)).then((x) => x.json());
            const list = (r.results || []).map((x) => ({ name: x.name, label: [x.name, x.admin1 !== x.name ? x.admin1 : null, x.country].filter(Boolean).join(', '), lat: +x.latitude.toFixed(3), lon: +x.longitude.toFixed(3) }));
            results.innerHTML = list.length ? list.map((c, i) => `<button type="button" class="city-opt" data-i="${i}">${LP.u.esc(c.label)}</button>`).join('') : '<p class="hint">Нічого не знайшлося. Спробуй написати інакше, можна латиницею.</p>';
            results.querySelectorAll('.city-opt').forEach((b) => b.addEventListener('click', () => pick(list[+b.dataset.i])));
          } catch (e) { results.innerHTML = '<p class="hint warn">Не вдалося знайти. Перевір інтернет.</p>'; }
        };
        form.querySelector('[data-city-find]').addEventListener('click', find);
        form.cityQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
        form.querySelector('[data-city-geo]').addEventListener('click', () => {
          if (!navigator.geolocation) return (results.innerHTML = '<p class="hint warn">Цей браузер не вміє визначати місце.</p>');
          results.innerHTML = '<p class="hint">Визначаю…</p>';
          navigator.geolocation.getCurrentPosition(
            (p) => pick({ name: 'Моє місце', label: `Моє місце (${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)})`, lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }),
            () => { results.innerHTML = '<p class="hint warn">Немає доступу до геолокації. Введи місто вручну.</p>'; },
            { timeout: 10000 }
          );
        });
        // Telegram за посиланням
        const tgStatus = form.querySelector('.tg-status');
        const tgSay = (t, on) => { tgStatus.textContent = t; tgStatus.classList.toggle('is-on', !!on); };
        let tgTimer = null;
        form.querySelector('[data-tg-link]').addEventListener('click', () => {
          if (!LP.sync || !LP.sync.signedIn) return tgSay('Спершу увійди в акаунт.');
          const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
          const url = `https://t.me/${TG_BOT}?start=${code}`;
          const w = window.open(url, '_blank');
          tgSay('Чекаю на «Старт» у Telegram…');
          LP.sync.tgLink(code).then(() => {
            if (!w) tgStatus.innerHTML = `Відкрий бота: <a href="${url}" target="_blank" rel="noopener">@${TG_BOT}</a> — і натисни «Старт».`;
            const t0 = Date.now();
            clearInterval(tgTimer);
            const check = async () => {
              if (!document.body.contains(form)) return clearInterval(tgTimer);
              if (Date.now() - t0 > 10 * 60 * 1000) { clearInterval(tgTimer); return tgSay('Час вийшов. Натисни «Підключити» ще раз.'); }
              try {
                const chat = await LP.sync.tgCheck(code);
                if (!chat) return;
                clearInterval(tgTimer);
                form.tgChat.value = chat;
                s.tgChat = chat;
                LP.save({ render: false });
                tgSay('✓ Підключено. Бот уже написав тобі в Telegram.', true);
              } catch (e) { /* мережа — спробуємо ще */ }
            };
            tgTimer = setInterval(check, 2500);
            document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
          }).catch(() => tgSay('Не вдалося створити посилання. Перевір інтернет і спробуй ще раз.'));
        });
        const off = form.querySelector('[data-tg-off]');
        if (off) off.addEventListener('click', () => { form.tgChat.value = ''; s.tgChat = ''; LP.save({ render: false }); off.remove(); tgSay('Відключено. Нагадувань більше не буде.'); });
        // вкладки
        form.querySelectorAll('[data-set-tab]').forEach((b) => b.addEventListener('click', () => {
          LP.view.setTab = b.dataset.setTab;
          form.querySelectorAll('[data-set-tab]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
          form.querySelectorAll('.set-pane').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.setTab; });
        }));
        form.querySelector('[data-set-install]').addEventListener('click', () => { LP.closeModal(); setTimeout(() => LP.openInstall(), 200); });
        const delAcc = form.querySelector('[data-del-acc]');
        if (delAcc) delAcc.addEventListener('click', () => { LP.closeModal(); setTimeout(LP.openDeleteAccount, 200); });
        form.querySelector('[data-wipe]').addEventListener('click', () => {
          if (!confirm('Стерти всі цілі, справи, звички й оцінки? Повернути їх не вийде.')) return;
          LP.closeModal();
          LP.replaceData({ settings: Object.assign({}, LP.data.settings) });
        });
        form.querySelector('[data-tour-again]').addEventListener('click', () => { LP.closeModal(); setTimeout(LP.startTour, 200); });
        form.querySelector('[data-set-export]').addEventListener('click', () => { LP.closeModal(); setTimeout(LP.exportFile, 200); });
        form.querySelector('[data-set-import]').addEventListener('click', () => { LP.importFile(); LP.closeModal(); });
        form.querySelector('[data-set-cals]').addEventListener('click', () => { LP.closeModal(); setTimeout(LP.openCalendars, 200); });
        form.querySelector('[data-set-ai]').addEventListener('click', (e) => {
          if (LP.data.settings.aiOk) {
            LP.data.settings.aiOk = false;
            LP.save({ render: false });
            e.target.textContent = 'Що це →';
            e.target.previousElementSibling.textContent = 'ПОМІЧНИК · ВИМКНЕНО';
            LP.toast('Помічника вимкнено');
          } else { LP.closeModal(); setTimeout(() => LP.openAssistant(), 200); }
        });
        form.querySelector('[data-set-feedback]').addEventListener('click', () => { LP.closeModal(); setTimeout(LP.openFeedback, 200); });
      },
      onSubmit: (form) => {

        s.dayStart = parseInt(form.dayStart.value, 10);
        s.dayEnd = parseInt(form.dayEnd.value, 10);
        s.fitDay = form.fitDay.checked;
        s.orderWarnings = form.orderWarnings.checked;
        s.accent = form.querySelector('input[name=accent]:checked').value;
        s.tgChat = form.tgChat.value.trim();
        s.remindBefore = parseInt(form.remindBefore.value, 10);
        s.morningAt = parseInt(form.morningAt.value, 10);
        s.journalAt = parseInt(form.journalAt.value, 10);
        s.city = form._city ? form._city() : s.city;
        LP.view.calScroll = null;
        LP.save();
      },
    });
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'life-planner.v1' && !document.querySelector('.modal-backdrop:not(.is-leaving)')) LP.reload();
  });

  LP.render();
  // посилання з нагадування в Telegram: одразу відкрити «Як ти?» на сьогодні
  if (go === 'ai') setTimeout(() => LP.openAssistant && LP.openAssistant(), 500);
  if (go) history.replaceState(null, '', location.pathname);
  if (location.hash === '#journal') {
    history.replaceState(null, '', location.pathname + location.search);
    setTimeout(() => LP.openJournal(LP.u.today()), 400);
  }
})(window.LP);

// Робота без інтернету й «Додати на головний екран» (лише коли планер відкрито з сайту, не з файлу)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
