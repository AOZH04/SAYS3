/* SAYS v2 — интерактив главной */
(function () {
    'use strict';

    /* ---------- Шапка: состояние при скролле ---------- */
    var header = document.querySelector('.site_header');
    function onScroll() {
        if (header) header.classList.toggle('is_scrolled', window.scrollY > 10);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Hero: слайдер со стрелками + автопереключение ----------
       Первый экран — обычный экран на 100dvh. Фон (.hero_slide) и заголовок
       (.hero_frame) переключаются вместе по кругу: сами каждые INTERVAL мс и по
       клику на стрелки справа. Вокруг правой стрелки растёт кольцо-прогресс
       (--ring) — визуальный таймер до следующего слайда; клик сбрасывает его.
       Предыдущий фон держится непрозрачным под активным — при кроссфейде нет
       просвета синего фона. При prefers-reduced-motion автопереключение выключено. */
    (function () {
        var hero = document.querySelector('[data-hero]');
        if (!hero) return;
        var slides = Array.prototype.slice.call(hero.querySelectorAll('.hero_slide'));
        var frames = Array.prototype.slice.call(hero.querySelectorAll('.hero_frame'));
        var n = Math.max(slides.length, frames.length);
        if (n < 2) return;

        var sActive = 0, sPrev = 0, fActive = 0, cur = 0;

        function setSlide(i) {
            if (i === sActive) return;
            sPrev = sActive;
            sActive = i;
            slides.forEach(function (s, k) {
                if (k === sActive) { s.classList.add('is_active'); s.style.opacity = '1'; s.style.zIndex = '2'; }
                else if (k === sPrev) { s.classList.remove('is_active'); s.style.opacity = '1'; s.style.zIndex = '1'; }
                else { s.classList.remove('is_active'); s.style.opacity = '0'; s.style.zIndex = '0'; }
            });
        }

        function setFrame(i) {
            if (i === fActive) return;
            fActive = i;
            frames.forEach(function (f, k) {
                f.classList.toggle('is_active', k === fActive);
                f.setAttribute('aria-hidden', k === fActive ? 'false' : 'true');
            });
        }

        var INTERVAL = 6000;   // мс на слайд
        var prev = hero.querySelector('.hero_arrow_prev');
        var next = hero.querySelector('.hero_arrow_next');
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var elapsed = 0, last = 0;

        function setRing(p) {
            if (next) next.style.setProperty('--ring', (p * 360) + 'deg');
        }

        function go(i) {
            cur = (i % n + n) % n;
            if (slides.length) setSlide(Math.min(slides.length - 1, cur));
            if (frames.length) setFrame(Math.min(frames.length - 1, cur));
            elapsed = 0;       // сброс таймера на любую смену слайда
            setRing(0);
        }

        function tick(now) {
            var dt = last ? now - last : 0;
            last = now;
            if (dt > 250) dt = 0;          // вкладка была скрыта / долгая пауза — не прыгаем
            elapsed += dt;
            if (elapsed >= INTERVAL) go(cur + 1);
            else setRing(elapsed / INTERVAL);
            requestAnimationFrame(tick);
        }

        if (prev) prev.addEventListener('click', function () { go(cur - 1); });
        if (next) next.addEventListener('click', function () { go(cur + 1); });

        go(0);
        if (!reduce) requestAnimationFrame(tick);
    })();

    /* ---------- Счётчики в hero (рост чисел после загрузки) ---------- */
    (function () {
        var nums = document.querySelectorAll('.stat_num[data-count]');
        if (!nums.length) return;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function run(el) {
            var target = parseInt(el.getAttribute('data-count'), 10) || 0;
            var suffix = el.getAttribute('data-suffix') || '';
            if (reduce) { el.textContent = target + suffix; return; }
            var dur = 1600, start = null;
            function step(ts) {
                if (start === null) start = ts;
                var p = Math.min((ts - start) / dur, 1);
                var eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
                el.textContent = Math.round(target * eased) + suffix;
                if (p < 1) requestAnimationFrame(step);
            }
            el.textContent = '0' + suffix;
            requestAnimationFrame(step);
        }

        function startAll() {
            nums.forEach(function (el) {
                if (el.dataset.done) return;
                el.dataset.done = '1';
                run(el);
            });
        }
        window.addEventListener('load', function () { setTimeout(startAll, 300); });
    })();

    /* ---------- Мобильное меню ---------- */
    var burger = document.getElementById('burger');
    var nav = document.getElementById('main_nav');
    if (burger && nav) {
        function closeNav() {
            nav.classList.remove('is_open');
            burger.classList.remove('is_open');
            burger.setAttribute('aria-expanded', 'false');
            // вернуть шапке состояние по скроллу
            if (header) header.classList.toggle('is_scrolled', window.scrollY > 10);
        }
        burger.addEventListener('click', function () {
            var open = nav.classList.toggle('is_open');
            burger.classList.toggle('is_open', open);
            burger.setAttribute('aria-expanded', open ? 'true' : 'false');
            // открытое меню: шапка в сплошном виде — заполняет пустоту над первым экраном
            if (header) {
                if (open) header.classList.add('is_scrolled');
                else header.classList.toggle('is_scrolled', window.scrollY > 10);
            }
        });
        nav.addEventListener('click', function (e) {
            if (e.target.classList.contains('main_nav_link')) closeNav();
        });
        // скролл при открытом меню — закрываем его
        window.addEventListener('scroll', function () {
            if (nav.classList.contains('is_open')) closeNav();
        }, { passive: true });
    }

    /* ---------- Переключатель языка (выпадающий список) ---------- */
    (function () {
        var box = document.getElementById('lang_switch');
        if (!box) return;
        var trigger = box.querySelector('.lang_current');
        var opts = box.querySelectorAll('.lang_opt');
        var curFlag = trigger.querySelector('.lang_flag');
        var curCode = trigger.querySelector('.lang_code');
        var canHover = window.matchMedia('(hover: hover)').matches;

        function open() { box.classList.add('is_open'); trigger.setAttribute('aria-expanded', 'true'); }
        function close() { box.classList.remove('is_open'); trigger.setAttribute('aria-expanded', 'false'); }

        if (canHover) {
            box.addEventListener('mouseenter', open);
            box.addEventListener('mouseleave', close);
        } else {
            trigger.addEventListener('click', function (e) {
                e.stopPropagation();
                box.classList.contains('is_open') ? close() : open();
            });
        }
        opts.forEach(function (b) {
            b.addEventListener('click', function () {
                opts.forEach(function (x) {
                    x.classList.remove('is_active');
                    x.closest('[role=option]').setAttribute('aria-selected', 'false');
                });
                b.classList.add('is_active');
                b.closest('[role=option]').setAttribute('aria-selected', 'true');
                curFlag.innerHTML = b.querySelector('.lang_flag').innerHTML;
                curCode.textContent = b.querySelector('.lang_code').textContent;
                close();
            });
        });
        document.addEventListener('click', function (e) {
            if (!box.contains(e.target)) close();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') close();
        });
    })();

    /* ---------- Рулетка проектов ---------- */
    (function () {
        var track = document.getElementById('roulette_track');
        var viewport = document.querySelector('.roulette_viewport');
        if (!track || !viewport) return;
        var items = Array.prototype.slice.call(track.children);
        var active = 3;

        var descBox = document.getElementById('roulette_desc');
        var descTimer;
        function updateDesc(it) {
            if (!descBox) return;
            descBox.classList.remove('is_show'); // прячем сразу при переключении
            clearTimeout(descTimer);
            descTimer = setTimeout(function () {
                var name = it.querySelector('.roulette_item_name').textContent;
                descBox.querySelector('.roulette_desc_name').textContent = name;
                descBox.querySelector('.roulette_desc_meta').textContent = it.querySelector('.roulette_item_meta').textContent;
                descBox.classList.add('is_show'); // чуть позже — плавно появляется
            }, 380);
        }

        function dims() {
            var mobile = window.matchMedia('(max-width: 850px)').matches;
            return {
                m: 10,
                iw: mobile ? 160 : 330,
                aw: mobile ? Math.round(window.innerWidth * 0.78) : 490
            };
        }
        function centerOf(idx) {
            var d = dims(), x = 0;
            for (var i = 0; i < items.length; i++) {
                var w = (i === idx) ? d.aw : d.iw;
                var full = w + d.m * 2;
                if (i < idx) { x += full; }
                else { x += d.m + w / 2; break; }
            }
            return x;
        }
        function render() {
            items.forEach(function (it, i) { it.classList.toggle('is_active', i === active); });
            var tx = viewport.clientWidth / 2 - centerOf(active);
            track.style.transform = 'translateX(' + tx + 'px)';
            updateDesc(items[active]);
        }
        items.forEach(function (it, i) {
            it.addEventListener('click', function () { active = i; render(); });
        });
        document.querySelectorAll('[data-roll]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                active = btn.getAttribute('data-roll') === 'next'
                    ? (active + 1) % items.length
                    : (active - 1 + items.length) % items.length;
                render();
            });
        });
        // свайп по слайдам на тач-устройствах
        var swx = null, swy = null;
        viewport.addEventListener('touchstart', function (e) {
            swx = e.touches[0].clientX; swy = e.touches[0].clientY;
        }, { passive: true });
        viewport.addEventListener('touchend', function (e) {
            if (swx === null) return;
            var dx = e.changedTouches[0].clientX - swx;
            var dy = e.changedTouches[0].clientY - swy;
            swx = swy = null;
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return; // только горизонтальный свайп
            active = dx < 0
                ? (active + 1) % items.length
                : (active - 1 + items.length) % items.length;
            render();
        }, { passive: true });
        var rt;
        window.addEventListener('resize', function () {
            clearTimeout(rt); rt = setTimeout(render, 120);
        });
        render();
    })();

    /* ---------- «Смотреть все»: на мобильном — под стрелками рулетки ---------- */
    (function () {
        var link = document.querySelector('.projects_top_right .circle_link');
        var home = document.querySelector('.projects_top_right');
        var arrows = document.querySelector('.roulette_arrows');
        if (!link || !home || !arrows) return;
        var mq = window.matchMedia('(max-width: 850px)');
        function place() {
            if (mq.matches) {
                if (link.previousElementSibling !== arrows) arrows.insertAdjacentElement('afterend', link);
            } else if (link.parentElement !== home) {
                home.appendChild(link);
            }
        }
        place();
        if (mq.addEventListener) mq.addEventListener('change', place);
        else mq.addListener(place);
    })();

    /* ---------- Галерея фото внутри слайда проекта ---------- */
    (function () {
        document.querySelectorAll('.rgal').forEach(function (gal) {
            var track = gal.querySelector('.rgal_track');
            var dotsBox = gal.querySelector('.rgal_dots');
            if (!track || !dotsBox) return;
            var slides = Array.prototype.slice.call(track.children);
            if (slides.length < 2) return;
            var active = 0;
            function go(i, e) {
                if (e) e.stopPropagation();
                active = i;
                render();
            }
            slides.forEach(function (_, i) {
                var d = document.createElement('button');
                d.type = 'button';
                d.className = 'rgal_dot' + (i === 0 ? ' is_active' : '');
                d.setAttribute('aria-label', 'Фото ' + (i + 1));
                d.addEventListener('click', function (e) { go(i, e); });
                d.addEventListener('mouseenter', function () { go(i); });
                dotsBox.appendChild(d);
            });
            var dots = Array.prototype.slice.call(dotsBox.children);
            function render() {
                track.style.transform = 'translateX(-' + (active * 100) + '%)';
                dots.forEach(function (d, i) { d.classList.toggle('is_active', i === active); });
            }
            render();
        });
    })();

    /* ---------- Слайдер писем ---------- */
    (function () {
        var thumbsBox = document.getElementById('letters_thumbs');
        var detail = document.getElementById('letters_detail');
        var dotsBox = document.getElementById('letters_dots');
        if (!thumbsBox) return;
        var thumbs = Array.prototype.slice.call(thumbsBox.children);
        var contents = Array.prototype.slice.call(detail.children);
        var active = 0;

        thumbs.forEach(function (_, i) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'letters_dot' + (i === 0 ? ' is_active' : '');
            d.setAttribute('aria-label', 'Письмо ' + (i + 1));
            d.addEventListener('click', function () { active = i; render(); });
            dotsBox.appendChild(d);
        });
        var dots = Array.prototype.slice.call(dotsBox.children);

        function render() {
            // активная миниатюра всегда в среднем слоте стопки; остальные
            // заполняют оставшиеся слоты, сохраняя свой относительный порядок
            var mid = Math.floor((thumbs.length - 1) / 2);
            var slot = 0;
            thumbs.forEach(function (t, i) {
                if (i === active) { t.style.order = mid; return; }
                if (slot === mid) slot++;
                t.style.order = slot++;
            });
            thumbs.forEach(function (t, i) { t.classList.toggle('is_active', i === active); });
            contents.forEach(function (c, i) { c.classList.toggle('is_active', i === active); });
            dots.forEach(function (d, i) { d.classList.toggle('is_active', i === active); });
        }
        thumbs.forEach(function (t, i) {
            t.addEventListener('click', function (e) {
                if (active !== i) { e.preventDefault(); active = i; render(); }
            });
        });
        document.querySelectorAll('[data-letter]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                active = btn.getAttribute('data-letter') === 'next'
                    ? (active + 1) % thumbs.length
                    : (active - 1 + thumbs.length) % thumbs.length;
                render();
            });
        });

        // листание свайпами (мобильный): горизонтальный жест переключает отзыв,
        // вертикальный не трогаем — прокрутка страницы работает как обычно
        var slider = document.querySelector('.letters_slider');
        if (slider) {
            var sx = 0, sy = 0, tracking = false;
            slider.addEventListener('touchstart', function (e) {
                if (e.touches.length !== 1) { tracking = false; return; }
                sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
            }, { passive: true });
            slider.addEventListener('touchend', function (e) {
                if (!tracking) return;
                tracking = false;
                var t = e.changedTouches[0];
                var dx = t.clientX - sx, dy = t.clientY - sy;
                if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
                active = dx < 0
                    ? (active + 1) % thumbs.length
                    : (active - 1 + thumbs.length) % thumbs.length;
                render();
            }, { passive: true });
        }

        render();
    })();

    /* ---------- Имя загруженного файла ---------- */
    var fileInput = document.querySelector('.form_file input[type=file]');
    var fileName = document.getElementById('form_file_name');
    if (fileInput && fileName) {
        fileInput.addEventListener('change', function () {
            fileName.textContent = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : '';
        });
    }

    /* ---------- Печатание крупных заголовков (.xhead) ---------- */
    (function () {
        var heads = document.querySelectorAll('.xhead');
        if (!heads.length) return;
        var root = document.documentElement;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduce || !('IntersectionObserver' in window)) {
            heads.forEach(function (h) { h.classList.add('is_split'); });
            root.classList.remove('typing_on');
            return;
        }

        // разбиваем текст на символы, сохраняя структуру строк и пробелы-переносы
        function split(head) {
            var chars = [];
            var nodes = [];
            var w = document.createTreeWalker(head, NodeFilter.SHOW_TEXT, null);
            var n;
            while ((n = w.nextNode())) nodes.push(n);
            nodes.forEach(function (tn) {
                if (!/\S/.test(tn.nodeValue)) return; // пропускаем пробелы между блоками
                var txt = tn.nodeValue;
                var frag = document.createDocumentFragment();
                for (var i = 0; i < txt.length; i++) {
                    var s = document.createElement('span');
                    s.className = 'type_ch';
                    s.textContent = txt.charAt(i);
                    frag.appendChild(s);
                    chars.push(s);
                }
                tn.parentNode.replaceChild(frag, tn);
            });
            head.classList.add('is_split');
            return chars;
        }

        function type(chars, head) {
            var gen = (head._gen || 0) + 1;   // отменяем незавершённую печать при повторном запуске
            head._gen = gen;
            var i = 0;
            (function step() {
                if (head._gen !== gen) return;   // печать перебита новым запуском
                if (i >= chars.length) return;
                chars[i].classList.add('is_on');
                i++;
                setTimeout(step, 26);
            })();
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                var h = e.target;
                io.unobserve(h);
                if (h.dataset.typed) return;
                h.dataset.typed = '1';
                type(h._chars, h);
            });
        }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' });

        heads.forEach(function (h) {
            h._chars = split(h); // сразу разбиваем → место занято скрытыми символами

            // Заголовки hero-слайдера все сразу во вьюпорте, поэтому печатаем их
            // не по появлению, а каждый раз при активации слайда (класс is_active).
            if (h.classList.contains('hero_frame')) {
                var retype = function () {
                    h._chars.forEach(function (c) { c.classList.remove('is_on'); });
                    type(h._chars, h);
                };
                if (h.classList.contains('is_active')) retype();
                new MutationObserver(function () {
                    if (h.classList.contains('is_active')) retype();
                }).observe(h, { attributes: true, attributeFilter: ['class'] });
                return;
            }

            io.observe(h);
        });
        root.classList.remove('typing_on');
    })();

    /* ---------- Reveal на скролле ---------- */
    var ornSel = '.production_orn, .geo_orn';
    var reveals = document.querySelectorAll('.reveal:not(.production_orn):not(.geo_orn)');
    var orns = document.querySelectorAll(ornSel);
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('is_in'); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el) { io.observe(el); });

        /* Декоры перерисовываются каждый раз при входе во вьюпорт */
        var ornIo = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                e.target.classList.toggle('is_in', e.isIntersecting);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        orns.forEach(function (el) { ornIo.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('is_in'); });
        orns.forEach(function (el) { el.classList.add('is_in'); });
    }

    /* ---------- Вертикальные табы «Как работаем» ---------- */
    (function () {
        var tabs = [].slice.call(document.querySelectorAll('.steps_tab'));
        var panels = [].slice.call(document.querySelectorAll('.steps_panel'));
        if (!tabs.length) return;
        function activate(step) {
            tabs.forEach(function (t) {
                var on = t.getAttribute('data-step') === step;
                t.classList.toggle('is_active', on);
                t.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            panels.forEach(function (p) {
                p.classList.toggle('is_active', p.getAttribute('data-step') === step);
            });
        }
        tabs.forEach(function (t, i) {
            t.addEventListener('click', function () { activate(t.getAttribute('data-step')); });
            t.addEventListener('keydown', function (e) {
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                e.preventDefault();
                var next = e.key === 'ArrowDown' ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
                tabs[next].focus();
                activate(tabs[next].getAttribute('data-step'));
            });
        });
    })();

    /* ---------- Плавающие контакты: скрыты на первом экране и у подвала ---------- */
    (function () {
        var fc = document.querySelector('.float_contacts');
        if (!fc) return;
        var hero = document.querySelector('.hero_sec');
        var footer = document.querySelector('.site_footer');
        if (!('IntersectionObserver' in window)) { fc.classList.add('is_visible'); return; }
        var heroVisible = true, footerVisible = false;
        function update() { fc.classList.toggle('is_visible', !heroVisible && !footerVisible); }
        if (hero) new IntersectionObserver(function (e) {
            heroVisible = e[0].isIntersecting; update();
        }, { threshold: 0 }).observe(hero);
        if (footer) new IntersectionObserver(function (e) {
            footerVisible = e[0].isIntersecting; update();
        }, { threshold: 0 }).observe(footer);
        update();
    })();
})();
