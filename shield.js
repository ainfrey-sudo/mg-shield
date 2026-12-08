/* MG shield v4
   - счётчик повторов больше не задваивается (одна отправка = один раз)
   - площадка извлекается только как домен
   - новые мусорные площадки из декабрьской выгрузки
   Во время заполнения формы ничего не трогает. */
(function () {
  try { console.log('MG shield: v4'); } catch (e) {}

  var BLOCK_PHONES = [
    '79152110792','79773925505','79055816252','79997511343','79260266663',
    '79955852753','79955843325','79001684044','79014683303','79824876805',
    '79082409070','79999999999','74951427419','74951423284',
    '79638585888','79635858889','79638582458','79638585858',
    '79299999877','79162646663','74967128172'
  ];
  var BLOCK_PREFIXES = ['999'];
  var BLOCK_SITES = [
    'kto-zvonili.ru','dzen.ru','m.dzen.ru','igroutka.ru','gorodzovet.ru',
    'pikabu.ru','games.pikabu.ru','gismeteo.ru','ya.ru','yandex.ru',
    'tgstickers.su','tlgrms.ru','files.student-it.ru','delo-ruk-moih.ru',
    'com.svcapp.magic.new','forms.yandex.ru','24calc.ru','testua.ru','insta-stories.ru'
  ];
  var BAD_MAIL = ['gmai.com','.ry','jhgiojkrk.ru','mailinator.com','grr.la',
                  'guerrillamail','10minutemail','tempmail','internet.ru'];

  var MIN_MS = 1000, MIN_KEYS = 1;
  var CID = '', t0 = Date.now(), typed = 0;

  document.addEventListener('keydown', function (e) { if (e.isTrusted) typed++; }, true);
  document.addEventListener('input',   function (e) { if (e.isTrusted) typed++; }, true);

  function val(f, n) { var el = f.querySelector('[name="' + n + '"]'); return el ? el.value : ''; }

  function add(f, n, v) {
    var el = f.querySelector('input[name="' + n + '"]');
    if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = n; f.appendChild(el); }
    el.value = v;
  }

  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    return d;
  }

  function srcSite() {
    var u = location.href, m, s = '';
    if ((m = u.match(/_s:([A-Za-z0-9\.\-]+)/))) s = m[1];
    else if ((m = u.match(/[?&]roistat_referrer=([^&#]+)/))) s = decodeURIComponent(m[1]);
    else if ((m = u.match(/[?&]utm_source=([^&#]+)/))) s = decodeURIComponent(m[1]);
    s = String(s).toLowerCase();
    if (!s || s.indexOf('.') === -1) return '';
    return s;
  }

  /* считаем номер один раз за визит: повторные попытки и двойные события не задваивают */
  function repeats(phone) {
    try {
      var store = JSON.parse(localStorage.getItem('mg_repeat') || '{}');
      var counted = JSON.parse(sessionStorage.getItem('mg_counted') || '{}');
      if (phone && !counted[phone]) {
        store[phone] = (store[phone] || 0) + 1;
        counted[phone] = 1;
        localStorage.setItem('mg_repeat', JSON.stringify(store));
        sessionStorage.setItem('mg_counted', JSON.stringify(counted));
      }
      return store[phone] || 1;
    } catch (e) { return 1; }
  }

  function botHard() {
    try {
      if (navigator.webdriver) return 'webdriver';
      if (/HeadlessChrome|Puppeteer|PhantomJS|Selenium|Playwright/i.test(navigator.userAgent)) return 'headless-ua';
      var cdp = ['cdc_adoQpoasnfa76pfcZLmcfl_Array','$cdc_asdjflasutopfhvcZLmcfl_','__nightmare',
                 '_phantom','callPhantom','domAutomation','__selenium_unwrapped','__webdriver_evaluate','__playwright'];
      for (var i = 0; i < cdp.length; i++) { if (cdp[i] in window) return 'cdp'; }
    } catch (e) {}
    return '';
  }

  function showReason(f, phoneEl, text) {
    try {
      var box = f.querySelector('.mg-shield-reason');
      if (!box) {
        box = document.createElement('div');
        box.className = 'mg-shield-reason';
        box.style.cssText = 'margin:8px 0 0;font-size:13px;line-height:1.4;color:#c0392b;';
        var anchor = (phoneEl && phoneEl.parentNode) ? phoneEl.parentNode : f;
        anchor.appendChild(box);
      }
      box.textContent = text;
    } catch (e) {}
  }

  function clearReason(f) {
    try { var b = f.querySelector('.mg-shield-reason'); if (b) b.parentNode.removeChild(b); } catch (e) {}
  }

  function onSend(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;

      var btn = t.closest('.t-submit');
      var f = null;
      if (btn) {
        f = btn.closest('form');
      } else {
        if (!(e.key === 'Enter' || e.keyCode === 13)) return;
        f = t.closest('form');
      }
      if (!f) return;

      /* защита от двойного срабатывания (клик + Enter) */
      if (f.dataset.mgBusy === '1') return;
      f.dataset.mgBusy = '1';
      setTimeout(function () { f.dataset.mgBusy = ''; }, 2000);

      var phoneEl = f.querySelector('[name="Phone"]') || f.querySelector('[name="phone"]');
      var phone = phoneEl ? normPhone(phoneEl.value) : '';
      var email = (val(f, 'Email') || val(f, 'email')).toLowerCase();
      var site  = srcSite();

      var kill = false, why = '';

      var hard = botHard();
      if (hard) { kill = true; why = 'автоматизация: ' + hard; }
      if (!kill && e.isTrusted === false) { kill = true; why = 'синтетический клик'; }

      if (!kill && phone) {
        if (!/^79\d{9}$/.test(phone)) { kill = true; why = 'не мобильный номер РФ'; }
        else if (BLOCK_PHONES.indexOf(phone) !== -1) { kill = true; why = 'номер в чёрном списке'; }
        else if (BLOCK_PREFIXES.some(function (p) { return phone.indexOf('7' + p) === 0; })) { kill = true; why = 'номер начинается на ' + phone.slice(1, 4); }
        else if (/^(\d)\1+$/.test(phone)) { kill = true; why = 'номер-фейк'; }
        else if (/9999999999|1234567890|0000000000/.test(phone)) { kill = true; why = 'шаблонный номер'; }
      }
      if (!kill && email && BAD_MAIL.some(function (d) { return email.indexOf(d) !== -1; })) { kill = true; why = 'мусорная почта'; }
      if (!kill && site && BLOCK_SITES.indexOf(site) !== -1) { kill = true; why = 'площадка ' + site; }
      if (!kill && (Date.now() - t0) < MIN_MS) { kill = true; why = 'слишком быстро'; }
      if (!kill && typed < MIN_KEYS) { kill = true; why = 'поля заполнены без ввода'; }

      if (kill) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (phoneEl) phoneEl.style.borderColor = '#c0392b';
        showReason(f, phoneEl, 'Заявка не отправлена: ' + why);
        console.log('MG shield: отсечено —', why);
        return;
      }

      clearReason(f);
      var rep = phone ? repeats(phone) : 1;
      add(f, 'js_ok', String(Math.round((window.performance && performance.now) ? performance.now() : 0)));
      add(f, 'trust', (rep >= 3 || !CID) ? 'red' : (rep === 2 ? 'yellow' : 'green'));
      add(f, 'repeat', String(rep));
      add(f, 'site', site);
      add(f, 'wait', Math.round((Date.now() - t0) / 1000) + 's');
      add(f, 'page', location.href);
      add(f, 'ref', document.referrer || '');
      add(f, 'ym_client_id', CID || '');
      try {
        add(f, 'roistat_visit', (document.cookie.match(/roistat_visit=([^;]+)/) || [])[1] || '');
        var y = sessionStorage.getItem('yclid') || '';
        if (!y) { var m = location.search.match(/[?&]yclid=([^&#]+)/); if (m) { y = decodeURIComponent(m[1]); sessionStorage.setItem('yclid', y); } }
        add(f, 'yclid', y);
      } catch (e2) {}
    } catch (err) {}
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('.t-submit')) onSend(e);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.keyCode === 13) onSend(e);
  }, true);

  function grab() {
    try {
      if (window.ym && window.mainMetrikaId) {
        ym(window.mainMetrikaId, 'getClientID', function (cid) { CID = cid; });
        return true;
      }
    } catch (e) {}
    return false;
  }
  if (!grab()) {
    var n = 0, t = setInterval(function () { if (grab() || ++n > 20) clearInterval(t); }, 300);
  }
})();