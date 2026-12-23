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
