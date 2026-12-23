(function () {
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const REVEAL_SELECTOR = [
        '.studio-panel',
        '.dash-split > *',
        '.land-section-head',
        '.landing .story-grid article',
        '.engine-grid article',
        '.land-steps li',
        '.plan-card',
        '.land-facts li',
        '.land-close',
        '.site-foot-grid > *'
    ].join(',');
    const SPOT_SELECTOR = [
        '.dash-stat', '.dash-count', '.dash-tile', '.metric-card', '.item-card', '.board-card',
        '.reply-card', '.plan-card', '.plan-pick', '.engine-grid article', '.story-grid article',
        '.land-steps li', '.check-grid .check-row', '.studio-panel'
    ].join(',');
    const RIPPLE_SELECTOR = '.btn-primary, .btn-secondary, .um-btn, .um-btn-line, .btn-browse, .google-btn';
    const COUNT_SELECTOR = '.dash-stat-value, .dash-count strong, .metric-card strong, .stage-metrics b, .dash-plan-usage strong';

    function whenLoaderGone(callback) {
        const loader = document.getElementById('app-loader');
        const gone = () => !loader || loader.classList.contains('is-leaving') || loader.classList.contains('is-hidden');
        if (gone()) {
            callback();
            return;
        }
        const watcher = new MutationObserver(() => {
            if (!gone()) return;
            watcher.disconnect();
            callback();
        });
        watcher.observe(loader, { attributes: true, attributeFilter: ['class'] });
    }

    function mountAurora() {
        if (document.querySelector('.bloom-aurora')) return;
        const aurora = document.createElement('div');
        aurora.className = 'bloom-aurora';
        aurora.setAttribute('aria-hidden', 'true');
        aurora.innerHTML = '<i></i><i></i><i></i>';
        document.body.prepend(aurora);
    }

    function mountReveal() {
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        const targets = [...document.querySelectorAll(REVEAL_SELECTOR)];
        if (!targets.length) return;
        document.documentElement.classList.add('bloom-motion');
        targets.forEach((el) => {
            const siblings = el.parentElement ? [...el.parentElement.children] : [el];
            const index = Math.max(0, siblings.indexOf(el));
            el.style.setProperty('--bloom-delay', `${Math.min(index, 6) * 0.07}s`);
            el.classList.add('bloom-reveal');
        });
        whenLoaderGone(() => {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const el = entry.target;
                    io.unobserve(el);
                    el.classList.add('is-in');
                    window.setTimeout(() => {
                        el.classList.remove('bloom-reveal', 'is-in');
                        el.style.removeProperty('--bloom-delay');
                    }, 1400);
                });
            }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
            targets.forEach((el) => io.observe(el));
        });
    }

    function mountSpotlight() {
        if (reduceMotion) return;
        document.addEventListener('pointermove', (event) => {
            const card = event.target.closest && event.target.closest(SPOT_SELECTOR);
            if (!card) return;
            card.classList.add('bloom-spot');
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
            card.style.setProperty('--my', `${event.clientY - rect.top}px`);
        }, { passive: true });
    }

    function mountRipple() {
        if (reduceMotion) return;
        document.addEventListener('pointerdown', (event) => {
            const button = event.target.closest && event.target.closest(RIPPLE_SELECTOR);
            if (!button || button.disabled) return;
            const rect = button.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const ripple = document.createElement('span');
            ripple.className = 'bloom-ripple';
            ripple.setAttribute('aria-hidden', 'true');
            ripple.style.width = ripple.style.height = `${size}px`;
            ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
            button.appendChild(ripple);
            ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
            window.setTimeout(() => ripple.remove(), 900);
        });
    }

    const counted = new WeakMap();

    function parseCount(text) {
        const match = String(text || '').trim().match(/^([^\d]*?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([^\d]*)$/);
        if (!match) return null;
        const value = Number(match[2].replace(/,/g, '') + (match[3] || ''));
        if (!Number.isFinite(value) || value < 2) return null;
        return {
            prefix: match[1],
            suffix: match[4],
            value,
            decimals: match[3] ? match[3].length - 1 : 0,
            commas: match[2].includes(',')
        };
    }

    function formatCount(n, spec) {
        const fixed = n.toFixed(spec.decimals);
        if (!spec.commas) return fixed;
        const [whole, frac] = fixed.split('.');
        return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? `.${frac}` : '');
    }

    function countUp(el) {
        const text = el.textContent;
        const state = counted.get(el);
        if (state && (state.written === text || state.final === text)) return;
        const spec = parseCount(text);
        if (!spec) {
            counted.set(el, { final: text, written: text, from: 0 });
            return;
        }
        const from = state ? state.from : 0;
        const record = { final: text, written: text, from: spec.value };
        counted.set(el, record);
        const started = performance.now();
        const duration = 1100;
        const step = (now) => {
            if (el.textContent !== record.written) return;
            const t = Math.min(1, (now - started) / duration);
            const eased = 1 - Math.pow(1 - t, 4);
            const next = t >= 1 ? text : `${spec.prefix}${formatCount(from + (spec.value - from) * eased, spec)}${spec.suffix}`;
            record.written = next;
            el.textContent = next;
            if (t < 1) window.requestAnimationFrame(step);
        };
        record.written = `${spec.prefix}${formatCount(from, spec)}${spec.suffix}`;
        el.textContent = record.written;
        window.requestAnimationFrame(step);
    }

    function mountCounters() {
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        whenLoaderGone(() => {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    io.unobserve(entry.target);
                    countUp(entry.target);
                });
            }, { threshold: 0.4 });
            const watch = (el) => {
                const state = counted.get(el);
                if (state && (state.written === el.textContent || state.final === el.textContent)) return;
                io.unobserve(el);
                io.observe(el);
            };
            document.querySelectorAll(COUNT_SELECTOR).forEach(watch);
            let pending = new Set();
            let scheduled = false;
            const flush = () => {
                scheduled = false;
                const batch = pending;
                pending = new Set();
                batch.forEach((el) => {
                    if (el.isConnected) watch(el);
                });
            };
            new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    const host = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
                    const owner = host && host.closest ? host.closest(COUNT_SELECTOR) : null;
                    if (owner) pending.add(owner);
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType !== 1) return;
                        if (node.matches(COUNT_SELECTOR)) pending.add(node);
                        node.querySelectorAll(COUNT_SELECTOR).forEach((el) => pending.add(el));
                    });
                });
                if (pending.size && !scheduled) {
                    scheduled = true;
                    window.requestAnimationFrame(flush);
                }
            }).observe(document.body, { childList: true, subtree: true, characterData: true });
        });
    }

    function mountNavShadow() {
        const wrap = document.querySelector('.land-nav-wrap');
        if (!wrap) return;
        const update = () => wrap.classList.toggle('is-scrolled', window.scrollY > 8);
        update();
        window.addEventListener('scroll', update, { passive: true });
    }

    document.addEventListener('DOMContentLoaded', () => {
        mountAurora();
        mountReveal();
        mountSpotlight();
        mountRipple();
        mountCounters();
        mountNavShadow();
    });
}());
