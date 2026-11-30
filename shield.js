/* ---------------------------------------------------------------
   MG shield: метки js_ok, атрибуция и отсев мусора для mandaringarden.ru
   Проект Tilda 23972386
   v2: проверки только на отправку + счётчик реального ввода
   --------------------------------------------------------------- */
(function () {
  var LIVE = ['form2128572181','form2140000791','form2118761221','form2139128781'];

  /* мусорные номера целиком: 11 цифр, формат 7XXXXXXXXXX */
  var BLOCK_PHONES = [
    '79152110792',
    '79638585888','79635858889','79638582458','79638585858',
    '79299999877','79999999999','79162646663',
    '74967128172','74951427419'
  ];

  /* блокировка по началу номера (после семёрки) */
  var BLOCK_PREFIXES = ['999'];

  /* мусорные площадки Директа */
  var BLOCK_SITES = [
    'kto-zvonili.ru','dzen.ru','ya.ru','yandex.ru','gismeteo.ru',
    'tgstickers.su','tlgrms.ru','files.student-it.ru','delo-ruk-moih.ru',
    'com.svcapp.magic.new','forms.yandex.ru','24calc.ru','testua.ru','insta-stories.ru'
  ];

  /* мусорная почта */
  var BAD_MAIL = ['gmai.com','.ry','jhgiojkrk.ru','mailinator.com','grr.la',
                  'guerrillamail','10minutemail','tempmail','internet.ru'];

  var MIN_MS = 1500, MIN_KEYS = 1;
  var HONEY = 'company_web_' + Math.floor(Math.random() * 100000);
  var CID = '', t0 = Date.now(), typed = 0;

  /* считаем реальный ввод: нажатия клавиш и autofill.
     Бот, который ставит значение программно, не даёт ни одного события. */
  document.addEventListener('keydown', function (e) { if (e.isTrusted) typed++; }, true);
  document.addEventListener('input',   function (e) { if (e.isTrusted) typed++; }, true);

  function ms() { try { return Math.round(performance.now()); } catch (e) { return 0; } }
  function val(f, n) { var el = f.querySelector('[name="' + n + '"]'); return el ? el.value : ''; }

  function ensure(f, n, v) {
    var el = f.querySelector('input[name="' + n + '"]');
    if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = n; f.appendChild(el); }
    if (v !== undefined && !el.value) el.value = v;
    return el;
  }

  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    return d;
  }

  function srcSite() {
    var u = location.href, m;
    if ((m = u.match(/_s:([A-Za-z0-9\.\-]+)/))) return m[1].toLowerCase();
    if ((m = u.match(/[?&]roistat_referrer=([^&#]+)/))) return decodeURIComponent(m[1]).toLowerCase();
    if ((m = u.match(/[?&]utm_source=([^&#]+)/))) return decodeURIComponent(m[1]).toLowerCase();
    return '';
  }

  function repeats(phone) {
    try {
      var s = JSON.parse(localStorage.getItem('mg_repeat') || '{}');
      s[phone] = (s[phone] || 0) + 1;
      localStorage.setItem('mg_repeat', JSON.stringify(s));
      return s[phone];
    } catch (e) { return 1; }
  }

  /* лимит отправок из одного браузера за час */
  function tooMany() {
    try {
      var s = JSON.parse(localStorage.getItem('mg_sent') || '[]');
      var now = Date.now();
      s = s.filter(function (t) { return now - t < 3600000; });
      if (s.length >= 2) return true;
      s.push(now);
      localStorage.setItem('mg_sent', JSON.stringify(s));
      return false;
    } catch (e) { return false; }
  }

  /* жёсткие признаки автоматизации — блокируем */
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

  /* мягкие признаки — только помечаем заявку, не блокируем */
  function botSoft() {
    var s = [];
    try {
      if (navigator.languages && navigator.languages.length === 0) s.push('нет языков');
      if (window.outerWidth === 0 || window.outerHeight === 0) s.push('окно 0');
      if (navigator.hardwareConcurrency === 0) s.push('cpu 0');
      try {
        var gl = document.createElement('canvas').getContext('webgl');
        var d = gl && gl.getExtension('WEBGL_debug_renderer_info');
        var r = d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : '';
        if (/SwiftShader|llvmpipe|Mesa|Software/i.test(r)) s.push('программный рендер');
      } catch (e) {}
    } catch (e) {}
    return s;
  }

  function honeypot(f) {
    if (f.querySelector('[name="' + HONEY + '"]')) return;
    var w = document.createElement('div');
    w.setAttribute('aria-hidden', 'true');
    w.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;';
    w.innerHTML = '<input type="text" name="' + HONEY + '" value="" tabindex="-1" autocomplete="off">';
    f.appendChild(w);
  }

  function prep(f) {
    if (f.dataset.mgPrep === '1') return;
    f.dataset.mgPrep = '1';
    ensure(f, 'js_ok', '1');
    ['ym_client_id','yclid','roistat_visit','page','ref'].forEach(function (n) { ensure(f, n, ''); });
    honeypot(f);
  }

  function fill(f) {
    try {
      ensure(f, 'js_ok').value = String(ms());
      ensure(f, 'ym_client_id').value = CID || '';
      f.querySelector('[name="page"]').value = location.href;
      f.querySelector('[name="ref"]').value = document.referrer || '';
      var y = sessionStorage.getItem('yclid') || '';
      if (!y) {
        var m = location.search.match(/[?&]yclid=([^&#]+)/);
        if (m) { y = decodeURIComponent(m[1]); sessionStorage.setItem('yclid', y); }
      }
      f.querySelector('[name="yclid"]').value = y;
      f.querySelector('[name="roistat_visit"]').value =
        (document.cookie.match(/roistat_visit=([^;]+)/) || [])[1] || '';
    } catch (e) {}
  }

  function activate(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;

      var btn = t.closest('.t-submit');
      var isSubmit = false, f = null;

      if (btn) {
        f = btn.closest('form');
        isSubmit = true;
      } else {
        f = t.closest('form');
        if (f && (e.key === 'Enter' || e.keyCode === 13)) isSubmit = true;
      }
      if (!f) return;

      prep(f);
      if (LIVE.indexOf(f.id) === -1) return;
      fill(f);

      /* обычные клики по полям ничего не проверяют */
      if (!isSubmit) return;

      var phoneEl = f.querySelector('[name="Phone"]') || f.querySelector('[name="phone"]');
      var phone = phoneEl ? normPhone(phoneEl.value) : '';
      var email = (val(f, 'Email') || val(f, 'email')).toLowerCase();
      var site  = srcSite();
      var trap  = f.querySelector('[name="' + HONEY + '"]');

      var kill = false, why = '';

      /* автоматизация */
      var hard = botHard();
      if (hard) { kill = true; why = 'автоматизация: ' + hard; }
      if (!kill && e.isTrusted === false) { kill = true; why = 'синтетический клик'; }
      if (!kill && trap && trap.value) { kill = true; why = 'honeypot'; }

      /* телефон: только мобильные РФ */
      if (!kill && phone) {
        if (!/^79\d{9}$/.test(phone))                { kill = true; why = 'не мобильный РФ'; }
        else if (BLOCK_PHONES.indexOf(phone) !== -1) { kill = true; why = 'чёрный список'; }
        else if (BLOCK_PREFIXES.some(function (p) { return phone.indexOf('7' + p) === 0; })) {
          kill = true; why = 'префикс ' + phone.slice(1, 4);
        }
        else if (/^(\d)\1+$/.test(phone))            { kill = true; why = 'номер-фейк'; }
        else if (/9999999999|1234567890|0000000000/.test(phone)) { kill = true; why = 'шаблонный номер'; }
      }

      /* почта */
      if (!kill && email && BAD_MAIL.some(function (d) { return email.indexOf(d) !== -1; })) {
        kill = true; why = 'мусорная почта';
      }

      /* площадка */
      if (!kill && site && BLOCK_SITES.indexOf(site) !== -1) { kill = true; why = 'площадка ' + site; }

      /* поведение: время на странице и реальный ввод */
      if (!kill && (Date.now() - t0) < MIN_MS) { kill = true; why = 'слишком быстро'; }
      if (!kill && typed < MIN_KEYS)           { kill = true; why = 'нет ввода в поля'; }

      var rep = phone ? repeats(phone) : 1;

      if (kill) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (phoneEl) { phoneEl.style.borderColor = '#c0392b'; phoneEl.focus(); }
        console.log('MG shield:', why);
        return;
      }

      /* лимит отправок — последним, счётчик тратится только при успехе */
      if (tooMany()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (phoneEl) { phoneEl.style.borderColor = '#c0392b'; phoneEl.focus(); }
        console.log('MG shield: лимит отправок с браузера');
        return;
      }

      /* метки для CRM, MAX и анализа */
      var soft = botSoft();
      ensure(f, 'trust').value      = (rep >= 3 || !CID || soft.length) ? 'red' : (rep === 2 ? 'yellow' : 'green');
      ensure(f, 'botsignals').value = soft.join(', ');
      ensure(f, 'repeat').value     = String(rep);
      ensure(f, 'site').value       = site;
      ensure(f, 'wait').value       = Math.round((Date.now() - t0) / 1000) + 's';
    } catch (err) {}
  }

  document.addEventListener('click', activate, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.keyCode === 13) activate(e);
  }, true);

  function scan() { document.querySelectorAll('form').forEach(prep); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
  setInterval(scan, 2000);

  /* ClientID из Яндекс.Метрики */
  function grab() {
    try {
      if (window.ym && window.mainMetrikaId) {
        ym(window.mainMetrikaId, 'getClientID', function (cid) {
          CID = cid;
          document.querySelectorAll('form').forEach(fill);
        });
        return true;
      }
    } catch (e) {}
    return false;
  }
  if (!grab()) {
    var n = 0, t = setInterval(function () { if (grab() || ++n > 20) clearInterval(t); }, 300);
  }
})();
