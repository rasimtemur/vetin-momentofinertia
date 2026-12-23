// Hesap, örtüşme, giriş ve düzen senaryoları (tests/lib/browser.js bunu index.html kopyasına enjekte eder).
// Uygulamanın GERÇEK kodu ve DOM'u çalışır; kayıt <pre id="__test"> içine yazılır,
// değerlendirmeyi tests/app.test.js yapar.
//
//   ?scenario=calc   → ekrandaki değerler, örtüşme uyarısı, temizleme, asal eksen adları
//   ?scenario=input  → fare ve parmakla çizim, iki parmak hareketi
//   ?scenario=table  → canlı hesap tablosu: adımlar, vurgu, uyarılar, aç/kapa ve kayıt
//   ?scenario=layout → pencere genişliğine göre tuval ve panellerin yeri (boyutu çağıran verir)
(function () {
    'use strict';
    const scenario = new URLSearchParams(location.search).get('scenario');
    const pageErrors = [];
    window.addEventListener('error', (e) => { pageErrors.push(String(e.message)); });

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
    const $ = (id) => document.getElementById(id);
    const text = (id) => $(id).textContent;
    // Matematik eksenlerinde (x sağa, y yukarı) verilen dikdörtgen → ızgara
    const rect = (x1, y1, x2, y2) => ({ x1: 1000 - x2, y1: 1000 - y2, x2: 1000 - x1, y2: 1000 - y1 });
    const load = (d) => loadProjectData({ rectangles: [], circles: [], holes: [], points: [], ...d });
    const shown = () => Object.fromEntries(['valArea', 'valIx', 'valIy', 'valIxy', 'valI1', 'valI2', 'valPhi', 'valIxRot'].map(k => [k, text(k)]));

    function calcScenario() {
        const rec = {};
        load({ rectangles: [rect(0, 0, 100, 1)] });
        rec.thin = shown();
        load({ rectangles: [rect(0, 0, 100, 200)], holes: [{ type: 'rect', ...rect(10, 20, 90, 180) }] });
        rec.box = { ...calc };

        // Π kesit: Ix < Iy, en büyük atalet y ekseninde
        const names = {};
        const orig = drawSubscriptText;
        drawSubscriptText = (label, sub, x, y, color) => {
            if (color === PRINCIPAL_AXIS_COLOR) names[label] = { x, y };
            orig(label, sub, x, y, color);
        };
        controls.cbPrincipalAxes.checked = true;
        load({ rectangles: [rect(0, 80, 130, 100), rect(20, 0, 40, 80), rect(90, 0, 110, 80)] });
        rec.pi = { shown: shown(), I1: calc.I1, Iy: calc.Iy, g: gridToScreen(calc.centroidX, calc.centroidY), names };
        controls.cbPrincipalAxes.checked = false;

        // Örtüşme: dönüştürülmüş değerler de eski kesitten kalmamalı
        const ang = $('tbRotationAngle');
        ang.value = '30';
        ang.dispatchEvent(new Event('input', { bubbles: true }));
        load({ rectangles: [rect(0, 0, 100, 20), rect(40, 19, 60, 100)] });
        rec.overlap = { shown: shown(), status: text('statusLabel'), warn: $('statusLabel').classList.contains('warning') };
        setLanguage('en');
        rec.overlapEn = text('statusLabel');
        setLanguage('tr');
        rectangles[1].y2 = rectangles[0].y1;      // parça yukarı kısaltıldı: yalnız değiyor
        hesapla();
        rec.fixed = { shown: shown(), status: text('statusLabel'), warn: $('statusLabel').classList.contains('warning') };

        clearAll();
        rec.cleared = shown();
        return rec;
    }

    async function inputScenario() {
        const rec = {}, cv = $('mainCanvas');
        const fire = (type, pointerId, pointerType, x, y) => {
            const r = cv.getBoundingClientRect();
            cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, pointerType, button: 0, buttons: 1, clientX: r.left + x, clientY: r.top + y }));
        };
        const drag = (type, x1, y1, x2, y2) => {
            fire('pointerdown', 1, type, x1, y1);
            fire('pointermove', 1, type, (x1 + x2) / 2, (y1 + y2) / 2);
            fire('pointermove', 1, type, x2, y2);
            fire('pointerup', 1, type, x2, y2);
        };
        const size = (r) => r && [Math.abs(r.x2 - r.x1), Math.abs(r.y2 - r.y1)];
        load({});
        setTool('rectangle');
        const cx = canvas.width / 2, cy = canvas.height / 2, k = viewState.zoom;

        drag('mouse', cx, cy, cx + 40 * k, cy + 60 * k);
        rec.mouse = { n: rectangles.length, size: size(rectangles[0]) };
        drag('touch', cx - 100 * k, cy, cx - 50 * k, cy + 30 * k);
        rec.touch = { n: rectangles.length, size: size(rectangles[1]) };

        // İki parmak: ilk parmağın başlattığı çizim iptal, görünüm yakınlaşır, orta nokta yerinde kalır
        const before = { zoom: viewState.zoom, mid: screenToGrid(cx, cy) };
        fire('pointerdown', 1, 'touch', cx - 50, cy);
        fire('pointermove', 1, 'touch', cx - 60, cy);
        fire('pointerdown', 2, 'touch', cx + 60, cy);
        fire('pointermove', 1, 'touch', cx - 120, cy);
        fire('pointermove', 2, 'touch', cx + 120, cy);
        const after = screenToGrid(cx, cy);
        rec.pinch = { ratio: viewState.zoom / before.zoom, shift: Math.hypot(after.x - before.mid.x, after.y - before.mid.y) };
        fire('pointerup', 1, 'touch', cx - 120, cy);
        fire('pointermove', 2, 'touch', cx + 200, cy + 90);
        fire('pointerup', 2, 'touch', cx + 200, cy + 90);
        rec.pinch.n = rectangles.length;
        rec.pinch.drawing = isDrawing;
        drag('touch', cx, cy - 60, cx + 90, cy - 150);
        rec.afterPinch = rectangles.length;

        // Sistem hareketi keser (bildirim, kenardan kaydırma): yarım çizim eklenmez
        fire('pointerdown', 3, 'touch', cx, cy + 100);
        fire('pointermove', 3, 'touch', cx + 80, cy + 160);
        fire('pointercancel', 3, 'touch', cx + 80, cy + 160);
        rec.cancelled = { n: rectangles.length, drawing: isDrawing };
        return rec;
    }

    async function tableScenario() {
        const rec = {}, body = $('calcTableBody');
        const cells = () => [...body.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent.replace(/\u202f/g, '')));
        const step = (s) => { document.querySelector(`[data-calc-step="${s}"]`).click(); return { cells: cells(), result: (body.querySelector('.calc-result')?.textContent || '').replace(/\u202f/g, '') }; };
        rec.openByDefault = [isCalcTableOpen(), $('calcTablePanel').offsetHeight > 0];
        load({});
        rec.empty = body.textContent.trim();
        load(presetProjectData(STARTUP_PRESETS.find(p => p.id === 'angle')));
        rec.steps = Object.fromEntries(['G', 'x', 'y', 'xy'].map(s => [s, step(s)]));
        rec.pressed = [...document.querySelectorAll('[data-calc-step]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.calcStep);

        // Tablodan tuvale: satıra gelince o parçanın pikseli değişir
        const px = () => { const r = rectangles[1], p = gridToScreen(r.x1 + 5, r.y1 + 2); return [...ctx.getImageData(p.x, p.y, 1, 1).data].join(); };
        const before = px();
        body.querySelectorAll('tbody tr')[1].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        rec.highlight = { changed: px() !== before, row: [...body.querySelectorAll('tbody tr')].map(t => t.classList.contains('active')) };
        body.dispatchEvent(new MouseEvent('mouseleave'));
        rec.highlight.cleared = px() === before;
        // Tuvalden tabloya
        const r = rectangles[0], q = gridToScreen((r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2 + 30), box = $('mainCanvas').getBoundingClientRect();
        $('mainCanvas').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: box.left + q.x, clientY: box.top + q.y }));
        rec.fromCanvas = [...body.querySelectorAll('tbody tr')].map(t => t.classList.contains('active'));

        // Yarım daire: ad listede ve tabloda aynı; başka dil
        load({ circles: [{ type: 'circle', cx: 1000, cy: 1000, r: 60, subtype: 'half-top' }] });
        rec.names = [document.querySelector('.shape-name').textContent, body.querySelector('tbody th').textContent];
        rec.halfX = step('x').cells[1];
        setLanguage('en');
        rec.en = [text('calcTableTitle'), body.querySelector('.calc-part').textContent];
        setLanguage('tr');

        // Çeyrek daire boşlukta işaret tek yazılır
        load({ rectangles: [rect(-50, -50, 50, 50)], holes: [{ type: 'circle', cx: 1000, cy: 1000, r: 20, subtype: 'quarter-tl' }] });
        rec.voidXY = step('xy').cells[2];
        load({ rectangles: [rect(0, 0, 100, 20)], holes: [{ type: 'circle', cx: 1000, cy: 990, r: 5 }] });
        rec.notAdditive = body.textContent.trim();
        load({ rectangles: [rect(0, 0, 100, 20), rect(40, 10, 60, 100)] });
        rec.overlap = body.textContent.trim();

        load({ rectangles: [rect(0, 0, 100, 200)] });
        const h = canvas.height;
        $('calcTableClose').click();
        rec.closed = { open: isCalcTableOpen(), pref: localStorage.getItem(CALC_TABLE_KEY), grew: canvas.height > h + 100, visible: $('calcTablePanel').offsetHeight };
        $('cbCalcTable').click();
        rec.reopened = { pref: localStorage.getItem(CALC_TABLE_KEY), same: canvas.height === h };
        return rec;
    }

    async function layoutScenario() {
        load({ rectangles: [rect(0, 0, 100, 200)] });
        const box = (id) => { const r = $(id).getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom }; };
        const tools = $('btnExportSVG').getBoundingClientRect(), cv = $('mainCanvas').getBoundingClientRect();
        const rec = { toolsInside: tools.bottom <= cv.bottom, table: box('calcTablePanel'), canvasBox: { bottom: cv.bottom }, width: innerWidth, canvas: [canvas.width, canvas.height], scrollW: document.documentElement.scrollWidth, center: box('center-panel'), right: box('right-panel') };
        rec.outside = [...document.querySelectorAll('button, input, .result-box')].filter(e => e.offsetParent)
            .filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(e => e.id || e.className);
        // Panel gizliyken tuval 0 px ölçülür; çizim istisna atmamalı
        load({ rectangles: [rect(0, 0, 100, 20), rect(40, 10, 60, 100)] });
        $('center-panel').style.display = 'none';
        try { resizeCanvas(); rec.zero = [canvas.width, canvas.height]; } catch (e) { rec.zeroError = String(e); }
        rec.libs = { three: typeof THREE, polybool: typeof PolyBool, remote: [...document.scripts].map(s => s.src).filter(s => /^https?:/.test(s) && !/googletagmanager/.test(s)) };
        return rec;
    }

    async function main() {
        const opened = await until(() => typeof isStartupOpen === 'function' && isStartupOpen(), 5000);
        if (!opened) return finish({ fatal: 'uygulama açılmadı' });
        closeStartupModal();
        await wait(50);
        finish(await { calc: calcScenario, input: inputScenario, table: tableScenario, layout: layoutScenario }[scenario]());
    }
    window.addEventListener('DOMContentLoaded', () => {
        main().catch(e => finish({ fatal: String(e && e.stack || e) }));
    });
})();
