// Dil ve tema tercihi senaryoları (tests/lib/browser.js bunu index.html kopyasına enjekte eder).
// Uygulamanın GERÇEK kodu ve DOM'u çalışır; kayıt <pre id="__test"> içine yazılır,
// değerlendirmeyi tests/prefs.test.js yapar.
//
// Sayfa betiği uygulama betiklerinden ÖNCE çalışır; bu yüzden depoyu tohumlayabilir ve
// matchMedia'yı uygulama açılmadan değiştirebilir. Her senaryo ayrı Chrome açılışıdır
// (taze profil): açılış mantığı bir kez çalıştığından aynı sayfada iki başlangıç durumu sınanamaz.
//
// Sorgu parametreleri:
//   seed=<JSON>   açılıştan önce depoya yazılacak anahtar/değer çiftleri
//   mm=dark|light|throw|none   işletim sistemi teması (none: matchMedia yok, throw: istisna atar)
//   storage=denied   localStorage erişiminin KENDİSİ istisna atar (gizli sekme, site verisi kapalı)
//   act=1         açılıştan sonra düğmelere basılır (dil ve tema seçimi), her adımdan sonra durum kaydedilir
(function () {
    'use strict';
    const q = new URLSearchParams(location.search);
    const seed = JSON.parse(q.get('seed') || '{}');
    const mm = q.get('mm') || 'light';
    const denied = q.get('storage') === 'denied';
    const act = q.get('act') === '1';
    const pageErrors = [];
    window.addEventListener('error', (e) => { pageErrors.push(String(e.message)); });

    if (denied) {
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() { throw new DOMException('denied', 'SecurityError'); }
        });
    } else {
        Object.keys(seed).forEach(k => localStorage.setItem(k, seed[k]));
    }

    // Uygulama doğru sorguyu soruyor mu: yalnız koyu sorguda "koyu" cevabı verilir
    if (mm === 'none') {
        window.matchMedia = undefined;
    } else if (mm === 'throw') {
        window.matchMedia = () => { throw new Error('matchMedia yok'); };
    } else {
        window.matchMedia = (query) => ({
            matches: mm === 'dark' && /prefers-color-scheme:\s*dark/.test(query),
            media: query,
            addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}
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

    function stored(key) {
        try { return localStorage.getItem(key); } catch (e) { return 'DENIED'; }
    }

    const ids = (sel, attr) => [...document.querySelectorAll(sel)].map(b => b.getAttribute(attr));

    // O andaki dil, tema, depo ve işaretli düğmeler
    function snap() {
        return {
            lang: currentLanguage,
            theme: document.documentElement.getAttribute('data-theme'),
            storedLang: stored('selectedLanguage'),
            storedTheme: stored('theme'),
            activeLang: ids('.language-switcher button[data-lang].active, #moreLangsDropdown button[data-lang].active', 'data-lang'),
            activeStartupLang: ids('[data-startup-lang].active', 'data-startup-lang'),
            activeTheme: ['light', 'dark', 'blueprint'].filter(t => document.getElementById('submenu-theme-' + t).classList.contains('active')),
            title: document.title,
            titleOfLang: translations[currentLanguage] && translations[currentLanguage].footerTitle,
            titleTr: translations.tr.footerTitle
        };
    }

    async function click(sel) {
        const el = document.querySelector(sel);
        if (!el) throw new Error('düğme yok: ' + sel);
        el.click();
        await wait(50);   // setTheme'in yeniden çizim zamanlayıcısı da çalışsın (hata olursa yakalanır)
    }

    async function main() {
        const rec = { scenario: q.toString() };
        rec.opened = await until(() => typeof isStartupOpen === 'function' && isStartupOpen(), 5000);
        if (!rec.opened) return finish(rec);
        rec.initial = snap();

        if (act) {
            rec.steps = {};
            await click('.language-switcher button[data-lang="de"]');
            rec.steps.panelDe = snap();
            await click('[data-startup-lang="zh"]');
            rec.steps.startupZh = snap();
            await click('#moreLangsDropdown button[data-lang="ja"]');
            rec.steps.moreJa = snap();
            await click('.language-switcher button[data-lang="tr"]');
            rec.steps.panelTr = snap();
            await click('#submenu-theme-light');
            rec.steps.themeLight = snap();
            await click('#submenu-theme-blueprint');
            rec.steps.themeBlueprint = snap();
            await click('#submenu-theme-dark');
            rec.steps.themeDark = snap();
        }
        finish(rec);
    }

    window.addEventListener('DOMContentLoaded', () => {
        main().catch(e => finish({ scenario: q.toString(), fatal: String(e && e.stack || e) }));
    });
})();
