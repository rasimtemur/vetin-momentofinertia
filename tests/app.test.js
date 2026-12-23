// Hesabın ekrana yansıması, örtüşme uyarısı, dokunarak çizim ve dar ekran düzeni — başsız Chrome'da
// gerçek uygulama ile. Formüllerin kendisi tests/section.test.js'te (tarayıcısız) sınanır.
'use strict';
const { test, assert } = require('./lib/harness');
const { runPage } = require('./lib/browser');

const cache = {};
function page(scenario, size) {
    const key = scenario + (size || '');
    if (!cache[key]) cache[key] = runPage('section.page.js', 'scenario=' + scenario, size);
    const r = cache[key];
    assert.ok(!r.fatal, r.fatal);
    assert.deepEqual(r.pageErrors, [], 'sayfa hataları');
    return r;
}

test('uygulama: ince kesitte ekrandaki değer elle hesapla aynı', () => {
    const { thin, box } = page('calc');
    assert.equal(thin.valIx, '8.33', '100 × 1 Ix = 100·1³/12');
    assert.equal(thin.valIy, '83333.33', '100 × 1 Iy = 1·100³/12');
    assert.close(box.Ix, (100 * 200 ** 3 - 80 * 160 ** 3) / 12, 1e-10, 'dosyadan gelen boşluk düşülür');
});

test('uygulama: asal eksen adları I₁ ve I₂ ile eşleşir', () => {
    const { pi } = page('calc');
    assert.close(pi.I1, pi.Iy, 1e-12, 'Π kesitte I1 = Iy');
    assert.equal(pi.shown.valPhi, '90.0', 'φ');
    const { 1: one, 2: two } = pi.names;
    assert.ok(Math.abs(one.x - pi.g.x) < 1 && Math.abs(one.y - pi.g.y) > 20, '1 ekseni düşey (y) olmalı');
    assert.ok(Math.abs(two.y - pi.g.y) < 1 && Math.abs(two.x - pi.g.x) > 20, '2 ekseni yatay (x) olmalı');
});

test('uygulama: örtüşen parçalarda sıfır yerine uyarı; giderilince sonuç döner', () => {
    const { overlap, overlapEn, fixed } = page('calc');
    Object.entries(overlap.shown).forEach(([k, v]) => assert.equal(v, '—', k));
    assert.ok(overlap.warn && overlap.status.includes('örtüşüyor'), 'durum satırı: ' + overlap.status);
    assert.ok(overlapEn.includes('overlap'), 'dil değişince uyarı çevrilir: ' + overlapEn);
    assert.ok(!fixed.warn && !fixed.status.includes('örtüşüyor'), 'uyarı kalktı');
    assert.equal(fixed.shown.valArea, '3600.00', 'A = 100·20 + 20·80');
});

test('uygulama: Temizle bütün sonuçları sıfırlar (I₁, I₂, φ ve dönüştürülmüşler dahil)', () => {
    const { cleared } = page('calc');
    Object.entries(cleared).forEach(([k, v]) => assert.close(parseFloat(v), 0, 0, k));
});

test('uygulama: parmakla çizim fareyle çizim gibi eleman ekler', () => {
    const r = page('input');
    assert.deepEqual(r.mouse, { n: 1, size: [40, 60] }, 'fare');
    assert.deepEqual(r.touch, { n: 2, size: [50, 30] }, 'dokunma');
});

test('uygulama: iki parmak yakınlaştırır, eleman eklemez; sonraki çizim çalışır', () => {
    const r = page('input');
    assert.close(r.pinch.ratio, 2, 1e-9, 'yakınlaşma = parmak aralığı oranı (120 → 240 px)');
    assert.close(r.pinch.shift, 0, 0, 'parmakların ortası yerinde', 1e-6);
    assert.equal(r.pinch.n, 2, 'yarım çizim eklenmedi');
    assert.ok(!r.pinch.drawing, 'çizim sürmüyor');
    assert.equal(r.afterPinch, 3, 'sonraki tek parmak çizimi');
    assert.deepEqual(r.cancelled, { n: 3, drawing: false }, 'kesilen hareket eleman eklemez');
});

test('tablo: dört adım L köşebentte elle hesapla aynı ve sonuç paneliyle tutarlı', () => {
    const r = page('table');
    assert.deepEqual(r.openByDefault, [true, true], 'açık gelir');
    const { G, x, y, xy } = r.steps;
    assert.deepEqual(G.cells.slice(1), [['D1', '1000', '55', '50', '55000', '50000'], ['D2', '500', '25', '95', '12500', '47500'],
        ['Σ', '1500', '', '', '67500', '97500']], 'ağırlık merkezi');
    assert.ok(G.result.includes('67500 / 1500 = 45 mm') && G.result.includes('97500 / 1500 = 65 mm'), G.result);
    // Ix = 10·100³/12 + 1000·15² + 50·10³/12 + 500·30² = 1 512 500
    assert.deepEqual(x.cells.slice(1), [['D1', '1000', '−15', '10·100³/12 = 833333.33', '225000', '1058333.33'],
        ['D2', '500', '30', '50·10³/12 = 4166.67', '450000', '454166.67'], ['Σ', '1500', '', '837500', '675000', '1512500']], 'Ix');
    assert.ok(x.result.endsWith('837500 + 675000 = 1512500 mm⁴'), x.result);
    assert.ok(y.result.endsWith('= 412500 mm⁴'), y.result);
    assert.deepEqual(xy.cells[1], ['D1', '1000', '10', '−15', '0', '−150000', '−150000'], 'Ixy işareti dx·dy’den');
    assert.ok(xy.result.endsWith('0 + (−450000) = −450000 mm⁴'), xy.result);
    assert.deepEqual(r.pressed, ['xy'], 'seçili adım');
});

test('tablo: satır ile çizim birbirini vurgular; parça adı listede ve tabloda aynı', () => {
    const r = page('table');
    assert.deepEqual(r.highlight, { changed: true, row: [false, true], cleared: true }, 'tablodan tuvale');
    assert.deepEqual(r.fromCanvas, [true, false], 'tuvalden tabloya');
    assert.deepEqual(r.names, ['Ya1', 'Ya1'], 'yarım daire adı');
    assert.ok(r.halfX[3].startsWith('(π/8 − 8/9π)·60⁴ = 1422450'), 'yarım daire formülü: ' + r.halfX[3]);
    assert.ok(r.voidXY[4].startsWith('(1/8 − 4/9π)·20⁴ = −'), 'boşlukta çift eksi yok: ' + r.voidXY[4]);
    assert.deepEqual(r.en, ['Calculation Table', 'Part'], 'dil');
});

test('tablo: sonuç verilemeyince sayı değil neden yazılır', () => {
    const r = page('table');
    assert.ok(r.empty.includes('kesit çizin'), 'boş: ' + r.empty);
    assert.ok(r.overlap.includes('örtüşüyor'), 'örtüşme: ' + r.overlap);
    assert.ok(r.notAdditive.startsWith('Boşluklar'), 'taşan boşluk: ' + r.notAdditive);
});

test('tablo: kapatma kaydedilir, tuval yeri geri alır', () => {
    const r = page('table');
    assert.deepEqual(r.closed, { open: false, pref: 'off', grew: true, visible: 0 });
    assert.deepEqual(r.reopened, { pref: 'on', same: true });
});

test('düzen: alçak ekranda çizim araçları tablonun altında kalmaz', () => {
    ['1366,768', '1440,900', '1920,1080'].forEach(size => {
        const r = page('layout', size);
        assert.ok(r.toolsInside, size + ': araç çubuğu tuvale sığmıyor');
        assert.ok(r.table.top >= r.canvasBox.bottom - 1, size + ': tablo tuvalin altında');
    });
});

test('düzen: dar ekranda tuval tam genişlikte, sonuçlar altında, taşan öğe yok', () => {
    [['500,900', 500], ['768,1024', 740]].forEach(([size, min]) => {
        const r = page('layout', size);
        assert.ok(r.canvas[0] >= min - 40 && r.canvas[1] >= 370, `${size}: tuval ${r.canvas}`);
        assert.ok(r.right.top >= r.center.bottom, size + ': sonuçlar tuvalin altında');
        assert.ok(r.scrollW <= r.width, size + ': yatay kaydırma yok');
        assert.deepEqual(r.outside, [], size + ': ekran dışı öğeler');
    });
});

test('düzen: geniş ekranda üç sütun korunur; tuval 0 px iken çizim çökmez', () => {
    const r = page('layout');
    assert.ok(r.right.left >= r.center.right, 'sonuçlar tuvalin sağında');
    assert.ok(!r.zeroError, r.zeroError);
    assert.deepEqual(r.zero, [0, 0], 'gizli panelde tuval');
});

test('kitaplıklar: three.js ve PolyBool yerelden yüklenir', () => {
    const { libs } = page('layout');
    assert.deepEqual(libs, { three: 'object', polybool: 'object', remote: [] });
});
