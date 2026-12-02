/* Longevi · interações leves do site (sem dependências) */
/* Ao atualizar a página (como no site do loteamento): volta direto para onde estava, sem a
   rolagem suave "andando sozinha" e sem pular quando as fotos/avaliações terminam de carregar */
(function () {
  var KEY = 'scrollY:' + location.pathname;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  function save() { try { sessionStorage.setItem(KEY, String(Math.round(window.scrollY))); } catch (e) {} }
  window.addEventListener('pagehide', save);
  window.addEventListener('beforeunload', save);
  /* guarda a posição também enquanto rola (no iPhone o aviso de saída nem sempre chega) */
  var t = null;
  window.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(save, 150); }, { passive: true });
  /* links do menu (#cardiologia etc.): rola até a seção, mas tira o "#..." do endereço,
     senão ao atualizar o navegador voltava para a última seção clicada */
  function clearHash() {
    if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  window.addEventListener('hashchange', function () { setTimeout(clearHash, 50); });
  if (location.hash) window.addEventListener('load', function () { setTimeout(clearHash, 300); });

  var y = 0;
  try { y = parseInt(sessionStorage.getItem(KEY), 10) || 0; } catch (e) {}
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var isReload = nav ? nav.type === 'reload' || nav.type === 'back_forward' : true;
  if (!y || !isReload) return;

  var root = document.documentElement;
  function jump() {
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }
  jump();
  /* se algo mudar de altura enquanto carrega, corrige (só se a pessoa ainda não rolou) */
  var moved = false;
  function onUser() { moved = true; }
  window.addEventListener('wheel', onUser, { passive: true, once: true });
  window.addEventListener('touchstart', onUser, { passive: true, once: true });
  window.addEventListener('keydown', onUser, { once: true });
  function fix() { if (!moved && Math.abs(window.scrollY - y) > 2) jump(); }
  document.addEventListener('DOMContentLoaded', fix);
  window.addEventListener('load', function () { fix(); setTimeout(fix, 600); setTimeout(fix, 1500); });
})();

(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('menu');
  var waFloat = document.querySelector('.wa-float');

  /* Sombra do cabeçalho ao rolar */
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    /* botão do WhatsApp só aparece depois de rolar a página */
    if (waFloat) waFloat.classList.toggle('is-visible', window.scrollY > 80);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile */
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('is-open') && !header.contains(e.target)) setMenu(false);
  });

  /* Animação de entrada dos blocos */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* Carrossel de avaliações: passa sozinho, pausa ao passar o mouse/tocar */
  document.querySelectorAll('.reviews-carousel').forEach(function (carousel) {
    var track = carousel.querySelector('.rv-track');
    var cards = track.querySelectorAll('.rv-card');
    var delay = parseInt(carousel.getAttribute('data-autoplay'), 10) || 5000;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null, hovering = false, focused = false, inView = false;

    function stepSize() {
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return cards[0].getBoundingClientRect().width + gap;
    }
    function go(dir) {
      var max = track.scrollWidth - track.clientWidth;
      if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max, behavior: 'smooth' });
      else track.scrollBy({ left: dir * stepSize(), behavior: 'smooth' });
    }
    function stop() { clearInterval(timer); timer = null; }
    function start() {
      stop();
      if (reduceMotion || hovering || focused || !inView || document.hidden) return;
      timer = setInterval(function () { go(1); }, delay);
    }

    carousel.querySelector('.rv-prev').addEventListener('click', function () { go(-1); });
    carousel.querySelector('.rv-next').addEventListener('click', function () { go(1); });
    carousel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; stop(); } });
    carousel.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; start(); } });
    carousel.addEventListener('focusin', function () { focused = true; stop(); });
    carousel.addEventListener('focusout', function (e) {
      if (!carousel.contains(e.relatedTarget)) { focused = false; start(); }
    });
    track.addEventListener('touchstart', stop, { passive: true });
    track.addEventListener('touchend', start, { passive: true });
    document.addEventListener('visibilitychange', start);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        start();
      }, { threshold: 0.25 }).observe(carousel);
    } else {
      inView = true;
      start();
    }

    /* "Leia mais" só aparece quando o texto foi cortado */
    function updateMore() {
      cards.forEach(function (card) {
        var text = card.querySelector('.rv-text');
        var btn = card.querySelector('.rv-more');
        btn.hidden = !card.classList.contains('is-open') && text.scrollHeight <= text.clientHeight + 2;
      });
    }
    cards.forEach(function (card) {
      var btn = card.querySelector('.rv-more');
      btn.addEventListener('click', function () {
        var open = card.classList.toggle('is-open');
        btn.textContent = open ? 'Leia menos' : 'Leia mais';
        btn.setAttribute('aria-expanded', String(open));
      });
    });
    updateMore();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateMore);
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(updateMore, 150);
    });
  });

  /* Ano no rodapé */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();

/* Avaliações (widget Trustindex): mantém o carrossel passando sozinho.
   No celular o widget pausa de vez quando a pessoa toca nele (e só volta se tocar fora),
   para quando a pessoa arrasta, não passa com "reduzir movimento" ligado e, no fim da
   lista, não volta ao começo. Aqui o próprio site passa as avaliações a cada 4 s:
   pausa enquanto a pessoa mexe (e 8 s depois), com o mouse em cima no computador,
   fora da tela ou com a aba escondida; no fim, volta para a primeira. */
(function () {
  'use strict';
  var box = document.querySelector('.reviews-widget');
  if (!box || !('MutationObserver' in window)) return;
  var canHover = window.matchMedia('(hover: hover)').matches;
  var started = false;

  function start(el, slider) {
    if (started) return;
    started = true;
    var seconds = 4; // tempo entre uma avaliação e outra
    var lastTouch = 0, touching = false;
    function stopOwnAutoplay() {
      if (slider.autoPlayInterval) { clearInterval(slider.autoPlayInterval); delete slider.autoPlayInterval; }
    }
    stopOwnAutoplay();
    el.addEventListener('touchstart', function () { touching = true; lastTouch = Date.now(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (type) {
      el.addEventListener(type, function () { touching = false; lastTouch = Date.now(); }, { passive: true });
    });
    el.addEventListener('click', function () { lastTouch = Date.now(); });

    setInterval(function () {
      try {
        stopOwnAutoplay();
        if (document.hidden || touching || Date.now() - lastTouch < 8000) return;
        if (canHover && slider.isMouseOver) return;
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        slider.isMouseOver = false;
        var max = typeof slider.getMaximumState === 'function' ? slider.getMaximumState() : Infinity;
        slider.move(!slider.isLoop && slider.state >= max ? 0 : 'next', 'auto', 800);
      } catch (e) { /* widget mudou: deixa como está */ }
    }, seconds * 1000);
  }

  function find() {
    var el = box.querySelector('.ti-widget');
    if (el && el.TrustindexSliderWidget && typeof el.TrustindexSliderWidget.move === 'function') {
      start(el, el.TrustindexSliderWidget);
      return true;
    }
    return false;
  }

  if (find()) return;
  var tries = 0, poll = null;
  var mo = new MutationObserver(function () {
    if (find()) { mo.disconnect(); return; }
    if (!poll && box.querySelector('.ti-widget')) {
      poll = setInterval(function () {
        if (find() || ++tries > 40) { clearInterval(poll); mo.disconnect(); }
      }, 250);
    }
  });
  mo.observe(box, { childList: true, subtree: true });
})();

/* Esconde o WhatsApp flutuante quando o rodapé está na tela */
(function () {
  var wa = document.querySelector('.wa-float');
  var footer = document.querySelector('.site-footer');
  if (!wa || !footer || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (entries) {
    wa.classList.toggle('at-footer', entries[0].isIntersecting);
  }).observe(footer);
})();

/* iPhone: marca quando a capa está cobrindo a parte de baixo da tela (o CSS deixa o fundo do
   <html> azul nesse momento, para o Safari pintar atrás da barra inferior). */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  var root = document.documentElement;
  if (!hero) { root.classList.remove('on-capa'); return; }
  function update() {
    root.classList.toggle('on-capa', hero.getBoundingClientRect().bottom >= window.innerHeight - 2);
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();

/* Cartões de especialidade: clicar em qualquer lugar do cartão abre a seção (não só a setinha) */
document.querySelectorAll('.spec-card').forEach(function (card) {
  var link = card.querySelector('.link-arrow');
  if (!link) return;
  card.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    link.click();
  });
});
