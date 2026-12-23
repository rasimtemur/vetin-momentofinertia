// Açılış ekranı ve hazır modeller — başsız Chrome'da gerçek uygulama ile.
//
// Beklenen değerler uygulamadan DEĞİL, kapalı formdan gelir (parçanın kendi ataleti
// + Steiner terimi; yarım dairede ȳ = 4r/3π, Ix = (π/8 − 8/9π)·r⁴, Iy = πr⁴/8).
// L köşebent ayrıca elle doğrulandı:
//   Ix  = 10·100³/12 + 1000·15² + 50·10³/12 + 500·30² = 1 512 500 mm⁴
//   Ixy = 1000·(−10)·15 + 500·20·(−30)               = −450 000 mm⁴
//   tan 2φ = −2Ixy / (Ix − Iy) = 0.818 → φ = 19.645°
// Uygulama da kapalı formla hesaplar (section.js); tolerans yalnız yuvarlama içindir. 1 mm'lik
// ızgarada sayısal integrale dönülürse (sapma %0.01–0.1) bu testler başarısız olur.
//
// Koordinatlar: uygulama ızgarasında X SOLA, Y AŞAĞI büyür ve kesit dünya merkezine
// (1000, 1000) konur; matematik eksenlerindeki ağırlık merkezi (xc, yc) ızgarada
// (1000 − xc, 1000 − yc) olur. Ixy ve φ iki eksen birden döndüğü için değişmez.
'use strict';
const { test, assert } = require('./lib/harness');
const { runPage } = require('./lib/browser');

const REL = 1e-9;
const ABS_C = 1e-6;        // mm, ağırlık merkezi
const ABS_PHI = 1e-6;      // derece
const PI = Math.PI;
const TEE_Y = (2000 * -10 + 2400 * 50) / 4400;

const EXPECTED = {
    // b = 100, h = 200: Ix = bh³/12, Iy = hb³/12, Ix/Iy = (h/b)² = 4
    rect: { area: 20000, xc: 0, yc: 0, Ix: 100 * 200 ** 3 / 12, Iy: 200 * 100 ** 3 / 12, Ixy: 0,
        counts: { rectangles: 1, circles: 0 } },
    // Gövde 20×100 (merkez y = −10), başlık 120×20 (merkez y = 50):
    // ȳ = (2000·(−10) + 2400·50) / 4400 = 22.727 (tabandan 82.727)
    tee: { area: 4400, xc: 0, yc: TEE_Y, Ixy: 0, Iy: 100 * 20 ** 3 / 12 + 20 * 120 ** 3 / 12,
        Ix: 20 * 100 ** 3 / 12 + 2000 * (TEE_Y + 10) ** 2 + 120 * 20 ** 3 / 12 + 2400 * (50 - TEE_Y) ** 2,
        counts: { rectangles: 2, circles: 0 } },
    // 200×300 dolu dikdörtgenden 190×260 çıkmış gibi: Ix = (200·300³ − 190·260³)/12
    ibeam: { area: 10600, xc: 0, yc: 0, Ix: (200 * 300 ** 3 - 190 * 260 ** 3) / 12, Iy: 2 * 20 * 200 ** 3 / 12 + 260 * 10 ** 3 / 12, Ixy: 0,
        counts: { rectangles: 3, circles: 0 } },
    // Sol alt köşe (−30, −50); köşeden ağırlık merkezi (15, 35)
    angle: { area: 1500, xc: -15, yc: -15, Ix: 1.5125e6, Iy: 0.4125e6, Ixy: -0.45e6,
        I1: 962500 + Math.hypot(550000, 450000), I2: 962500 - Math.hypot(550000, 450000), phi: Math.atan2(9, 11) * 90 / PI, counts: { rectangles: 2, circles: 0 } },
    // r = 60, taban cy = −30: ȳ = −30 + 4·60/(3π) = −4.535; A = πr²/2
    half: { area: PI * 60 ** 2 / 2, xc: 0, yc: -30 + 80 / PI, Ix: (PI / 8 - 8 / (9 * PI)) * 60 ** 4, Iy: PI * 60 ** 4 / 8, Ixy: 0,
        counts: { rectangles: 0, circles: 1 } }
};

let main;
function getMain() {
    if (!main) main = runPage('startup.page.js', 'scenario=main');
    return main;
}

test('açılış: ekran ilk açılışta görünür, sayfa hatası yok', () => {
    const r = getMain();
    assert.ok(!r.fatal, r.fatal);
    assert.deepEqual(r.pageErrors, [], 'sayfa hataları');
    assert.ok(r.opened, 'açılış ekranı açılmadı');
});

test('açılış: her hazır modelin kartı var, görseli modelden üretilmiş SVG', () => {
    const r = getMain();
    assert.deepEqual(r.cardsTr.map(c => c.id), Object.keys(EXPECTED), 'kart sırası');
    r.cardsTr.forEach(c => {
        assert.ok(c.svg && c.svg.startsWith('<svg'), c.id + ': SVG yok');
        assert.ok(!/^preset/.test(c.name) && !/^presetDesc/.test(c.desc), c.id + ': ham anahtar görünüyor');
    });
    // Yalnız Ixy ≠ 0 olan L'de asal eksenler ayrıca çizilir
    const dashed = (svg) => (svg.match(/stroke-dasharray/g) || []).length;
    assert.equal(dashed(r.cardsTr.find(c => c.id === 'angle').svg), 2, 'L: asal eksen');
    assert.equal(dashed(r.cardsTr.find(c => c.id === 'rect').svg), 0, 'dikdörtgen: asal eksen');
});

Object.entries(EXPECTED).forEach(([id, e]) => {
    test(`hazır model ${id}: hatasız yüklenir ve beklenen sonucu verir`, () => {
        const p = getMain().presets[id];
        assert.ok(p && p.found, id + ': kart bulunamadı');
        assert.ok(!p.error, p.error);
        assert.ok(p.closed, 'ekran kapanmadı');
        assert.equal(p.viaLoadProjectData, 1, 'dosya açmayla aynı yol (loadProjectData)');
        assert.deepEqual(p.counts, Object.assign({}, e.counts, { holes: 0, points: 0 }), 'parça sayıları');
        assert.equal(p.intersection, false, 'katı parçalar çakışıyor');

        const c = p.calc;
        assert.close(c.area, e.area, REL, 'A');
        assert.close(c.centroidX, 1000 - e.xc, 0, 'x̄', ABS_C);
        assert.close(c.centroidY, 1000 - e.yc, 0, 'ȳ', ABS_C);
        assert.close(c.Ix, e.Ix, REL, 'Ix');
        assert.close(c.Iy, e.Iy, REL, 'Iy');
        assert.close(c.Ixy, e.Ixy, REL, 'Ixy', 1e-6 * e.Ix);
        if (e.I1) {
            assert.close(c.I1, e.I1, REL, 'I1');
            assert.close(c.I2, e.I2, REL, 'I2');
            assert.close(c.phi, e.phi, 0, 'φ', ABS_PHI);
        }

        // Görünüm modele sığdırılmış: kesit tuvalin içinde ve tuvali anlamlı ölçüde dolduruyor
        assert.ok(p.fit.inside, 'kesit tuvalin dışına taşıyor: ' + JSON.stringify(p.fit));
        assert.ok(p.fit.fill > 0.3, 'sığdırma çalışmamış (kaplama ' + p.fit.fill.toFixed(2) + ')');
    });
});

test('açılış: dil değişince kartlar ve çerçeve metinleri çevrilir', () => {
    const r = getMain();
    assert.equal(r.titleDe, 'Modell wählen', 'başlık');
    assert.equal(r.closeTitleDe, 'Schließen', 'kapat düğmesi');
    assert.deepEqual(r.activeLangDe, ['de'], 'etkin dil düğmesi');
    assert.equal(r.cardsDe.find(c => c.id === 'tee').name, 'T-Querschnitt');
    assert.equal(r.cardsDe.find(c => c.id === 'ibeam').desc, 'Starke und schwache Achse');
});

test('açılış: çevirisi eksik kartta ham anahtar değil modelin adı görünür', () => {
    assert.equal(getMain().fallbackName, 'Dikdörtgen Kesit');
});

test('açılış: tema değişince kart renkleri paletten yeniden gelir', () => {
    const r = getMain();
    r.cardsDark.forEach(c => assert.ok(c.svg.includes(r.darkSectionFill), c.id + ': koyu tema dolgusu yok'));
});

test('açılış: "bir daha gösterme" projeye özel anahtarla saklanır', () => {
    const r = getMain();
    assert.equal(r.hideKey, 'momentofinertiaHideStartup');
    assert.equal(r.hidePref, '1');
    assert.equal(r.shouldShowAfterHide, false);
});

test('açılış: localStorage istisna atsa da uygulama açılır', () => {
    const r = runPage('startup.page.js', 'scenario=nostorage');
    assert.ok(!r.fatal, r.fatal);
    assert.deepEqual(r.pageErrors, [], 'sayfa hataları');
    assert.ok(r.opened, 'açılış ekranı açılmadı');
    assert.equal(r.cards, Object.keys(EXPECTED).length, 'kartlar');
    assert.equal(r.theme, 'light', 'varsayılan tema');
});
