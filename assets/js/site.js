// меню + фильтр кейсов + тема + reveal
document.addEventListener('DOMContentLoaded', function () {
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger) burger.addEventListener('click', function () { nav.classList.toggle('open'); });

  // переключатель темы (сохраняем выбор)
  var root = document.documentElement;
  var tt = document.getElementById('theme-toggle');
  if (tt) tt.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  // при смене системной темы заново применяем правило из <head> (applyTheme): пока выбора нет — тема системы.
  // На время печати Chrome сообщает о «светлой системе» — тему не трогаем, печать и так светлая (@media screen в CSS)
  // На время печати гасим и переходы цвета: иначе Safari после печати анимирует возврат светлой палитры в тёмную
  var printing = false;
  window.addEventListener('beforeprint', function () { printing = true; root.classList.add('no-tr'); });
  window.addEventListener('afterprint', function () {
    printing = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('no-tr'); }); });
  });
  var followSystem = function () { if (!printing && window.applyTheme) window.applyTheme(); };
  var mq = matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', followSystem); else if (mq.addListener) mq.addListener(followSystem);
  followSystem();  // система могла сменить тему, пока грузились стили и этот скрипт — события об этом уже не будет

  // reveal on scroll (без JS контент виден — класс добавляем скриптом)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll('.probs,.products-grid,.cases-grid,.book-grid,.verify-grid,.about-grid,.deliver-grid,.result-numbers,.steps');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); return; }
      el.classList.add('rv'); io.observe(el);
    });
  }

  // фильтр кейсов: состояние живёт в адресе (#strat / #ai / #edu) — на него ведут метки кейсов
  var bar = document.querySelector('.filter-bar');
  if (bar) {
    var apply = function (f) {
      if (!bar.querySelector('[data-filter="' + f + '"]')) f = 'all';
      bar.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === f); });
      document.querySelectorAll('#cases-cards .case-card').forEach(function (card) {
        var tags = (card.dataset.tag || '').split(' ');
        card.style.display = (f === 'all' || tags.indexOf(f) !== -1) ? '' : 'none';
      });
    };
    var fromHash = function () { apply(location.hash.slice(1) || 'all'); };
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter-btn');
      if (!btn) return;
      history.replaceState(null, '', btn.dataset.filter === 'all' ? location.pathname : '#' + btn.dataset.filter);
      apply(btn.dataset.filter);
    });
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  // цели Метрики на страницах статей: переход на страницу услуги и дочитывание
  var postEl = document.querySelector('article[data-post]');
  if (postEl) {
    var slug = postEl.getAttribute('data-post');
    var goal = function (name, params) { if (typeof ym === 'function') ym(114128142, 'reachGoal', name, params); };
    // blog_to_service: клик по любой ссылке на страницу услуги; place — кнопка в конце, ссылка в тексте или плитка
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="/products/"]') : null;
      if (!a) return;
      var place = a.closest('.post-cta') ? 'cta' : a.closest('article') ? 'text' : a.closest('.related') ? 'tile' : 'other';
      goal('blog_to_service', { post: slug, place: place });
    });
    // blog_read: читатель дошел до блока об авторе и провел на странице не меньше минуты
    var endMark = postEl.querySelector('.post-author') || postEl.lastElementChild;
    if (endMark && 'IntersectionObserver' in window) {
      var t0 = Date.now(), minRead = 60000;
      var rd = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        rd.disconnect();
        var wait = minRead - (Date.now() - t0);
        setTimeout(function () { goal('blog_read', { post: slug }); }, wait > 0 ? wait : 0);
      });
      rd.observe(endMark);
    }
  }
});
