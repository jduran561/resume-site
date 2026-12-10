// juanduran.me: status bar clock, visitor counter, copy-email button, and the anime.js motion pass.
//
// The page is complete without this file. Motion only hides an element right before animating it in, and only
// when anime.js loaded and the visitor hasn't asked for reduced motion. If anime.js fails to load, or this file
// throws, everything stays visible.
(function () {
    'use strict';

    // ---------- live clock (Pacific time) ----------
    var clock = document.getElementById('clock');
    var timeFormat = null;
    try {
        timeFormat = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles', hour12: false,
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    } catch (e) { /* very old browsers: fall back to local time below */ }
    function tick() {
        if (!clock) return;
        clock.textContent = timeFormat ? timeFormat.format(new Date()) : new Date().toLocaleTimeString();
    }
    tick();
    setInterval(tick, 1000);

    // ---------- visitor counter (Azure Function + Cosmos DB) ----------
    var FUNCTION_URL = 'https://resume-visitor-counter2-btdyc8dxhncnd2cz.westus2-01.azurewebsites.net/api/GetVisitorCount';
    var visitorCount = document.getElementById('visitorCount');
    function updateVisitorCount() {
        if (!visitorCount || !window.fetch) return;
        fetch(FUNCTION_URL)
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(function (data) {
                var n = Number(data && data.count);
                visitorCount.textContent = isFinite(n) ? n.toLocaleString('en-US') : 'offline';
            })
            .catch(function (err) {
                console.warn('Visitor count unavailable:', err && err.message ? err.message : err);
                visitorCount.textContent = 'offline';
            });
    }
    updateVisitorCount();

    // ---------- copy email ----------
    var EMAIL = 'juanduran56145@gmail.com';
    var toast = document.getElementById('toast');
    var toastTimer = null;
    function showToast(msg, ms) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('show'); }, ms || 2200);
    }
    var copyBtn = document.getElementById('copyEmail');
    if (copyBtn) {
        copyBtn.addEventListener('click', function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(EMAIL).then(
                    function () { showToast('Email copied to clipboard'); },
                    function () { showToast(EMAIL, 3200); }
                );
            } else {
                showToast(EMAIL, 3200);
            }
        });
    }

    // ---------- anime.js motion ----------
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof window.anime !== 'function') return;
    var anime = window.anime;

    // Everything hidden below for an animation; shown at once, and no more motion, if something interrupts
    // (printing, or an error). The observers stop too, so a print layout can't restart an animation.
    var observers = [];
    function showEverything() {
        observers.forEach(function (o) { o.disconnect(); });
        anime.remove('.hero .prompt, .hero h1, .hero .role, .hero .summary, .hero .cta-row, .readout, .reveal, .tstep, #trackFill');
        document.querySelectorAll('.hero .prompt, .hero h1, .hero .role, .hero .summary, .hero .cta-row, .readout, .reveal, .tstep, #trackFill')
            .forEach(function (el) { el.style.opacity = ''; el.style.transform = ''; });
    }
    window.addEventListener('beforeprint', showEverything);

    try {
        // Hero entrance: prompt, name, role, summary and buttons stagger in, then the readouts with count-ups.
        var heroBits = ['.hero .prompt', '.hero h1', '.hero .role', '.hero .summary', '.hero .cta-row'];
        anime.set(heroBits, { opacity: 0, translateY: 26 });
        anime.set('.readout', { opacity: 0, translateY: 18 });
        anime.timeline({ easing: 'easeOutExpo', duration: 800 })
            .add({ targets: '.hero .prompt', opacity: [0, 1], translateY: [26, 0], duration: 450 })
            .add({ targets: '.hero h1', opacity: [0, 1], translateY: [26, 0] }, '-=250')
            .add({ targets: '.hero .role', opacity: [0, 1], translateY: [26, 0] }, '-=550')
            .add({ targets: '.hero .summary', opacity: [0, 1], translateY: [26, 0] }, '-=600')
            .add({ targets: '.hero .cta-row', opacity: [0, 1], translateY: [26, 0] }, '-=620')
            .add({
                targets: '.readout',
                opacity: [0, 1],
                translateY: [18, 0],
                duration: 650,
                delay: anime.stagger(100),
                begin: countUp
            }, '-=450');

        // Readout count-ups. The HTML holds the final numbers, so they're right without JavaScript.
        var counted = false;
        function countUp() {
            if (counted) return;
            counted = true;
            document.querySelectorAll('.count').forEach(function (el) {
                var target = parseInt(el.getAttribute('data-target'), 10);
                if (isNaN(target)) return;
                var comma = el.getAttribute('data-comma') === '1';
                var proxy = { v: 0 };
                anime({
                    targets: proxy,
                    v: target,
                    duration: 1300,
                    easing: 'easeOutQuart',
                    update: function () {
                        var v = Math.round(proxy.v);
                        el.textContent = comma ? v.toLocaleString('en-US') : String(v);
                    }
                });
            });
        }

        // Scroll reveals for panels and cards.
        var revealEls = document.querySelectorAll('.reveal');
        function reveal(el) {
            anime({ targets: el, opacity: [0, 1], translateY: [28, 0], duration: 750, easing: 'easeOutExpo' });
        }
        if ('IntersectionObserver' in window) {
            anime.set(revealEls, { opacity: 0, translateY: 28 });
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        reveal(entry.target);
                        io.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });
            observers.push(io);
            revealEls.forEach(function (el) { io.observe(el); });
        }

        // Case file: the Detect → Contain → Investigate → Report track draws in and the steps follow.
        var caseEl = document.querySelector('.casefile');
        if (caseEl && 'IntersectionObserver' in window) {
            anime.set('#trackFill', { scaleX: 0 });
            anime.set('.tstep', { opacity: 0, translateY: 14 });
            var cio = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    cio.disconnect();
                    anime({ targets: '#trackFill', scaleX: [0, 1], duration: 1400, easing: 'easeInOutQuart', delay: 250 });
                    anime({
                        targets: '.tstep',
                        opacity: [0, 1],
                        translateY: [14, 0],
                        duration: 600,
                        easing: 'easeOutExpo',
                        delay: anime.stagger(320, { start: 350 })
                    });
                });
            }, { threshold: 0.25 });
            observers.push(cio);
            cio.observe(caseEl);
        }
    } catch (e) {
        // A motion bug must never leave the resume hidden.
        console.warn('Motion disabled:', e && e.message ? e.message : e);
        showEverything();
    }
})();
