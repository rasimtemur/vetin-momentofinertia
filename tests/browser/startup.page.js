// Açılış ekranı senaryoları (tests/lib/browser.js bunu index.html kopyasına enjekte eder).
// Uygulamanın GERÇEK kodu ve DOM'u çalışır; kayıt <pre id="__test"> içine yazılır,
// değerlendirmeyi tests/startup.test.js yapar.
//
//   ?scenario=main       → ekran açılışta görünür mü, her kart tıklanınca model yüklenir
//                          mi, hesap ne verir, dil/tema değişince kartlar yenilenir mi
//   ?scenario=nostorage  → localStorage erişimi istisna atarken uygulama açılır mı
(function () {
    'use strict';
    const scenario = new URLSearchParams(location.search).get('scenario') || 'main';
    const pageErrors = [];
    window.addEventListener('error', (e) => { pageErrors.push(String(e.message)); });

    if (scenario === 'nostorage') {
        // Gizli sekme / site verisi kapalı: erişimin KENDİSİ istisna atar
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() { throw new DOMException('denied', 'SecurityError'); }
        });
    }

    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    async function until(cond, ms) {
        for (let i = 0; i < ms / 20; i++) {
            try { if (cond()) return true; } catch (e) { /* henüz yüklenmedi */ }
            await wait(20);
        }
        return false;
    }

    function finish(rec) {
        rec.pageErrors = pageErrors;
        const pre = document.createElement('pre');
        pre.id = '__test';
        pre.style.display = 'none';
        pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(rec))));
        document.body.appendChild(pre);
    }

    function cardInfo() {
        return [...document.querySelectorAll('#startupGrid .startup-card')].map(c => ({
            id: c.dataset.preset,
            name: c.querySelector('.startup-card-name').textContent,
            desc: c.querySelector('.startup-card-desc').textContent,
            svg: c.querySelector('.startup-thumb svg') ? c.querySelector('.startup-thumb svg').outerHTML : null
        }));
    }

    // Kesitin ekrandaki sınırlayıcı kutusu tuvalin içinde mi (sığdırma doğru boyutla mı çalıştı)
    function fitInfo() {
        const a = gridToScreen(calc.xMin, calc.yMin), b = gridToScreen(calc.xMax, calc.yMax);
        const left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
        const top = Math.min(a.y, b.y), bottom = Math.max(a.y, b.y);
        return {
            inside: left >= 0 && top >= 0 && right <= canvas.width && bottom <= canvas.height,
            // Kesit tuvalin ne kadarını kaplıyor: sığdırma çalışmasaydı varsayılan zoom'da kalırdı
            fill: Math.max((right - left) / canvas.width, (bottom - top) / canvas.height),
            canvas: [canvas.width, canvas.height]
        };
    }

    async function main() {
        const rec = { scenario };
        rec.opened = await until(() => typeof isStartupOpen === 'function' && isStartupOpen(), 5000);
        if (!rec.opened) return finish(rec);

        if (scenario === 'nostorage') {
            rec.cards = cardInfo().length;
            rec.theme = document.documentElement.getAttribute('data-theme');
            return finish(rec);
        }

        rec.cardsTr = cardInfo();

        // Dosya açmayla aynı yükleme yolu: loadProjectData sayılır
        let loads = 0;
        const origLoad = loadProjectData;
        loadProjectData = function (data) { loads++; return origLoad(data); };

        rec.presets = {};
        for (const p of STARTUP_PRESETS) {
            if (!isStartupOpen()) openStartupModal();
            const before = loads;
            const card = document.querySelector(`#startupGrid .startup-card[data-preset="${p.id}"]`);
            const r = { found: !!card };
            if (card) {
                try {
                    card.click();
                    await wait(50);
                    r.closed = !isStartupOpen();
                    r.viaLoadProjectData = loads - before;
                    r.counts = { rectangles: rectangles.length, circles: circles.length, holes: holes.length, points: points.length };
                    r.intersection = checkIntersectionExists();
                    r.calc = { area: calc.area, centroidX: calc.centroidX, centroidY: calc.centroidY,
                        Ix: calc.Ix, Iy: calc.Iy, Ixy: calc.Ixy, I1: calc.I1, I2: calc.I2, phi: calc.phi };
                    r.fit = fitInfo();
                } catch (e) {
                    r.error = String(e && e.stack || e);
                }
            }
            rec.presets[p.id] = r;
        }

        // Dil değişince kartlar JS ile yeniden kurulur; çerçeve metinleri data-i18n ile
        openStartupModal();
        setLanguage('de');
        rec.cardsDe = cardInfo();
        rec.titleDe = document.querySelector('#startupModal h2').textContent;
        rec.closeTitleDe = document.getElementById('startupClose').title;
        rec.activeLangDe = [...document.querySelectorAll('[data-startup-lang].active')].map(b => b.dataset.startupLang);

        // Anahtar eksikse ham anahtar değil modelin kendi adı görünmeli
        const saved = translations.de.preset_rect;
        delete translations.de.preset_rect;
        renderStartupPresets();
        rec.fallbackName = cardInfo().find(c => c.id === 'rect').name;
        translations.de.preset_rect = saved;
        setLanguage('tr');

        // Tema değişince kart renkleri paletten yeniden gelir
        setTheme('dark');
        await wait(50);
        rec.darkSectionFill = getCanvasColors().sectionFill;
        rec.cardsDark = cardInfo();
        setTheme('light');
        await wait(50);

        // "Bir daha gösterme"
        const cb = document.getElementById('startupHide');
        cb.checked = true;
        cb.dispatchEvent(new Event('change'));
        rec.hidePref = localStorage.getItem(STARTUP_HIDE_KEY);
        rec.shouldShowAfterHide = shouldShowStartup();
        rec.hideKey = STARTUP_HIDE_KEY;

        finish(rec);
    }

    window.addEventListener('DOMContentLoaded', () => {
        main().catch(e => finish({ scenario, fatal: String(e && e.stack || e) }));
    });
})();
