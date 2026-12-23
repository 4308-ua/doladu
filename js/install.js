// Встановлення планера як програми просто з сайту (без магазинів).
// Chrome, Edge, Opera, Android: браузер дає власне вікно встановлення — показуємо кнопку, коли воно доступне.
// Safari (Mac, iPhone) і Firefox такого вікна не мають — показуємо, куди натиснути.
(function (LP) {
  const UA = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA));
  const isMacSafari = /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome|Chromium|Edg|OPR|Firefox/i.test(UA) && !isIOS;
  const isFirefox = /Firefox\//.test(UA);
  let deferred = null;

  LP.installed = () => window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  LP.canInstall = () => !LP.installed() && (!!deferred || isIOS || isMacSafari);

  const btn = () => document.getElementById('btn-install');
  const paint = () => { const b = btn(); if (b) b.hidden = !LP.canInstall(); };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();          // власне вікно покажемо за кнопкою, а не саме
    deferred = e;
    paint();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    paint();
    LP.toast && LP.toast('Готово: «На свій лад» тепер є серед програм');
  });

  const STEPS = {
    ios: ['Натисни «Поділитися» внизу Safari (квадрат зі стрілкою вгору).', 'Обери «На початковий екран».', 'Натисни «Додати». Планер зʼявиться серед програм і відкриватиметься без адресного рядка.'],
    mac: ['У Safari відкрий меню «Файл».', 'Обери «Додати в Dock».', 'Планер зʼявиться в Dock і в «Програмах» як окрема програма.'],
    firefox: ['Firefox на компʼютері поки не вміє встановлювати сайти як програми.', 'Відкрий цю сторінку в Chrome або Edge і натисни «Встановити» — там це один клік.'],
    other: ['У Chrome чи Edge справа в адресному рядку є значок «Встановити» (монітор зі стрілкою).', 'Або меню браузера (три крапки) → «Встановити „На свій лад“» / «Застосунки» → «Встановити».'],
  };

  LP.openInstall = async function () {
    if (LP.installed()) return LP.toast && LP.toast('Планер уже відкрито як програму');
    if (deferred) {
      const e = deferred;
      deferred = null;
      e.prompt();
      try { await e.userChoice; } catch (err) { /* закрили вікно */ }
      paint();
      return;
    }
    const key = isIOS ? 'ios' : isMacSafari ? 'mac' : isFirefox ? 'firefox' : 'other';
    LP.modal({
      title: 'Встановити програму',
      body: `<p>Планер відкриватиметься окремим вікном, з іконкою серед програм, і працюватиме без інтернету. Оновлюється сам.</p>
        <ol class="inst-steps">${STEPS[key].map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="hint">Дані ті самі, що й на сайті: якщо ввійдеш в акаунт, усе синхронізується.</p>`,
      submitText: 'Зрозуміло',
      onSubmit: () => {},
    });
  };

  const bind = () => {
    const b = btn();
    if (b && !b.dataset.bound) { b.dataset.bound = '1'; b.addEventListener('click', () => LP.openInstall()); }
    paint();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})(window.LP);
