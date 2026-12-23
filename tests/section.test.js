// Kesit özellikleri çekirdeği (section.js) — Node, tarayıcısız.
//
// Beklenen değerler uygulamadan alınmadı: ders kitabı formülleri (bh³/12, πr⁴/4, ȳ = 4r/3π …) ve
// parçalı kesitler için burada ayrıca yazılmış toplamlar. Boşluklu ve örtüşen durumlarda (kapalı
// formu olmayan) referans, aynı tanımı kaba kuvvetle uygulayan ince ızgaralı bir sayımdır; ızgara
// kendi hatasını taşıdığından orada tolerans daha gevşektir.
//
// Koordinatlar uygulamanın ızgarası: X SOLA, Y AŞAĞI (yarım/çeyrek adları ekrandaki yöne göre).
'use strict';
const { test, assert } = require('./lib/harness');
const { partProps, partBounds, partsOverlap, sectionProps, calcTable, principalInertia } = require('../section.js');

const EXACT = 1e-10;
const PI = Math.PI;
const rect = (x1, y1, x2, y2) => ({ x1, y1, x2, y2 });
const disc = (cx, cy, r, subtype = 'full') => ({ type: 'circle', cx, cy, r, subtype });
const SUBTYPES = ['full', 'half-top', 'half-bottom', 'half-left', 'half-right', 'quarter-tr', 'quarter-tl', 'quarter-bl', 'quarter-br'];

function inside(s, x, y) {
    if (s.x1 !== undefined) return x > s.x1 && x < s.x2 && y > s.y1 && y < s.y2;
    if ((x - s.cx) ** 2 + (y - s.cy) ** 2 >= s.r ** 2) return false;
    const st = s.subtype;
    // Ekranda sağ = küçük x, yukarı = küçük y
    if (st === 'half-top' || /quarter-t/.test(st)) { if (y > s.cy) return false; }
    if (st === 'half-bottom' || /quarter-b/.test(st)) { if (y < s.cy) return false; }
    if (st === 'half-right' || /quarter-.r/.test(st)) { if (x > s.cx) return false; }
    if (st === 'half-left' || /quarter-.l/.test(st)) { if (x < s.cx) return false; }
    return true;
}

// Kaba kuvvet referans: N × N hücreli sayım
function brute(solids, voids, box, N = 1600) {
    const hx = (box[2] - box[0]) / N, hy = (box[3] - box[1]) / N, dA = hx * hy;
    let A = 0, Sx = 0, Sy = 0, Ix = 0, Iy = 0, Ixy = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = box[0] + (i + 0.5) * hx, y = box[1] + (j + 0.5) * hy;
        if (!solids.some(s => inside(s, x, y)) || voids.some(s => inside(s, x, y))) continue;
        A += dA; Sx += y * dA; Sy += x * dA; Ix += y * y * dA; Iy += x * x * dA; Ixy += x * y * dA;
    }
    const xc = Sy / A, yc = Sx / A;
    return { area: A, centroidX: xc, centroidY: yc, Ix: Ix - A * yc * yc, Iy: Iy - A * xc * xc, Ixy: Ixy - A * xc * yc };
}

function closeAll(got, want, rel, name) {
    const I = Math.max(want.Ix, want.Iy);
    assert.close(got.area, want.area, rel, name + ' A');
    ['Ix', 'Iy', 'Ixy'].forEach(k => assert.close(got[k], want[k], rel, `${name} ${k}`, rel * I));
    ['centroidX', 'centroidY'].forEach(k => assert.close(got[k], want[k], 0, `${name} ${k}`, rel * 100));
}

test('kesit: ince ve küçük dikdörtgenler tam bh³/12 (eski ızgara 100×1 için 0 veriyordu)', () => {
    [[100, 1], [100, 2], [10, 10], [10.4, 20.6], [0.5, 0.2], [1800, 1800]].forEach(([b, h]) => {
        const s = sectionProps([rect(1000 - b, 1000 - h, 1000, 1000)]);
        assert.close(s.Ix, b * h ** 3 / 12, EXACT, `${b}×${h} Ix`);
        assert.close(s.Iy, h * b ** 3 / 12, EXACT, `${b}×${h} Iy`);
        assert.close(s.area, b * h, EXACT, `${b}×${h} A`);
    });
});

test('kesit: ters sürüklenmiş dikdörtgen (x1 > x2) aynı sonucu verir', () => {
    const a = sectionProps([rect(10, 20, 40, 90)]), b = sectionProps([rect(40, 90, 10, 20)]);
    assert.deepEqual(b, a);
});

test('kesit: daire, yarım ve çeyrek daire ders kitabı formülleri', () => {
    const r = 5, r4 = r ** 4, e = 4 * r / (3 * PI);
    const full = partProps(disc(0, 0, r));
    assert.close(full.Ix, PI * r4 / 4, EXACT, 'tam Ix');
    const top = partProps(disc(0, 0, r, 'half-top'));
    assert.close(top.y, -e, EXACT, 'yarım: merkez ekranda yukarıda (−y)');
    assert.close(top.Ix, (PI / 8 - 8 / (9 * PI)) * r4, EXACT, 'yarım Ix');
    assert.close(top.Iy, PI * r4 / 8, EXACT, 'yarım Iy');
    const tr = partProps(disc(0, 0, r, 'quarter-tr'));
    assert.close(tr.Ix, (PI / 16 - 4 / (9 * PI)) * r4, EXACT, 'çeyrek Ix');
    assert.close(tr.Ixy, (1 / 8 - 4 / (9 * PI)) * r4, EXACT, 'çeyrek Ixy (sıfır değil)');
    assert.close(partProps(disc(0, 0, r, 'quarter-tl')).Ixy, -(1 / 8 - 4 / (9 * PI)) * r4, EXACT, 'çeyrek tl Ixy ters işaretli');
});

test('kesit: dokuz daire türünün hepsi kaba kuvvet sayımıyla örtüşür (yön dahil)', () => {
    SUBTYPES.forEach(st => {
        const s = [disc(30, 40, 20, st)];
        closeAll(sectionProps(s), brute(s, [], [10, 20, 50, 60], 800), 2e-3, st);
        const b = partBounds(s[0]), p = partProps(s[0]);
        assert.ok(p.x > b.x1 && p.x < b.x2 && p.y > b.y1 && p.y < b.y2, st + ': merkez sınır kutusunun içinde');
    });
});

test('kesit: Steiner toplamı (T kesit) elle hesapla aynı', () => {
    // Gövde 20×100 (y 0…100), başlık 120×20 (y 100…120): ȳ = (2000·50 + 2400·110)/4400
    const s = sectionProps([rect(-10, 0, 10, 100), rect(-60, 100, 60, 120)]);
    const y = (2000 * 50 + 2400 * 110) / 4400;
    assert.close(s.centroidY, y, EXACT, 'ȳ');
    assert.close(s.Ix, 20 * 100 ** 3 / 12 + 2000 * (50 - y) ** 2 + 120 * 20 ** 3 / 12 + 2400 * (110 - y) ** 2, EXACT, 'Ix');
    assert.deepEqual([s.xMin, s.xMax, s.yMin, s.yMax], [-60, 60, 0, 120], 'sınırlar');
});

test('kesit: içteki boşluk = katı − boşluk (kapalı formla)', () => {
    // Kutu kesit ve boru; boşluklu yol şerit integralidir, kapalı formla aynı çıkmalı
    const box = sectionProps([rect(900, 900, 1000, 1100)], [{ type: 'rect', ...rect(910, 920, 990, 1080) }]);
    assert.close(box.Ix, (100 * 200 ** 3 - 80 * 160 ** 3) / 12, EXACT, 'kutu Ix');
    assert.close(box.Iy, (200 * 100 ** 3 - 160 * 80 ** 3) / 12, EXACT, 'kutu Iy');
    const tube = sectionProps([disc(1000, 1000, 50)], [disc(1000, 1000, 45)]);
    assert.close(tube.area, PI * (50 ** 2 - 45 ** 2), EXACT, 'boru A');
    assert.close(tube.Ix, PI * (50 ** 4 - 45 ** 4) / 4, EXACT, 'boru Ix');
    assert.close(tube.Iy, tube.Ix, EXACT, 'boru Iy = Ix');
    assert.deepEqual([box.xMin, box.xMax, box.yMin, box.yMax], [900, 1000, 900, 1100], 'sınırlar');
});

test('kesit: katının dışına taşan ve birbiriyle örtüşen boşluklar', () => {
    const solids = [rect(0, 0, 60, 40), disc(60, 20, 20, 'half-left')];
    const voids = [disc(20, 0, 12), { type: 'rect', ...rect(25, 5, 45, 15) }, disc(45, 15, 8), disc(60, 40, 10, 'quarter-tr')];
    closeAll(sectionProps(solids, voids), brute(solids, voids, [0, 0, 80, 40]), 2e-3, 'karışık');
    // Ucu tamamen kesilen kesitin sınırı malzemeden gelir
    const cut = sectionProps([rect(0, 0, 100, 40)], [{ type: 'rect', ...rect(-5, -5, 30, 45) }]);
    assert.deepEqual([cut.xMin, cut.xMax, cut.yMin, cut.yMax], [30, 100, 0, 40], 'kesik uç');
    assert.equal(sectionProps([rect(0, 0, 10, 10)], [{ type: 'rect', ...rect(-1, -1, 11, 11) }]), null, 'malzeme kalmadı');
    assert.equal(sectionProps([]), null, 'boş kesit');
    assert.equal(sectionProps([rect(0, 0, 0, 10)]), null, 'sıfır genişlik');
});

test('hesap tablosu: satırların toplamı kesitin kendisidir (boşluk ve çeyrek daire dahil)', () => {
    const solids = [rect(1000, 1000, 1120, 1020), rect(1000, 1020, 1020, 1100), disc(1020, 1020, 40, 'quarter-bl')];
    const voids = [disc(1010, 1080, 5)];
    const s = sectionProps(solids, voids), t = calcTable(solids, voids), k = t.sums;
    assert.ok(t.additive, 'toplanabilir');
    assert.close(k.A, s.area, EXACT, 'ΣA');
    assert.close(k.Ax / k.A, t.xG, EXACT, 'x̄ = ΣA·x̄ᵢ/ΣA');
    assert.close(k.Ay / k.A, t.yG, EXACT, 'ȳ = ΣA·ȳᵢ/ΣA');
    assert.close(k.Ix0 + k.Ady2, s.Ix, EXACT, 'Ix');
    assert.close(k.Iy0 + k.Adx2, s.Iy, EXACT, 'Iy');
    assert.close(k.Ixy0 + k.Adxdy, s.Ixy, EXACT, 'Ixy');
    assert.ok(t.rows[3].A < 0 && t.rows[3].Ix0 < 0, 'boşluğun katkısı eksi');
    assert.ok(t.rows.every(r => r.x >= 0 && r.y >= 0), 'başlangıç köşede: koordinatlar artı');
});

test('hesap tablosu: uzaklıklar işaretli, L köşebent elle hesapla aynı', () => {
    // Hazır model (ızgarada): dikey kol 10×100, yatay kol 50×10; G köşeden 45 ve 65 mm
    const t = calcTable([rect(1020, 950, 1030, 1050), rect(970, 1040, 1020, 1050)]);
    assert.deepEqual([t.xG, t.yG], [45, 65], 'G');
    assert.deepEqual(t.rows.map(r => [r.A, r.x, r.y, r.dx, r.dy]), [[1000, 55, 50, 10, -15], [500, 25, 95, -20, 30]], 'satırlar');
    assert.deepEqual(t.rows.map(r => r.Adxdy), [-150000, -300000], 'A·dx·dy');
});

test('hesap tablosu: parça toplamı geçersizse additive = false; simetride artık yok', () => {
    const base = [rect(0, 0, 100, 40)];
    assert.ok(!calcTable(base, [disc(0, 20, 10)]).additive, 'dışarı taşan boşluk');
    assert.ok(!calcTable(base, [disc(40, 20, 10), disc(45, 20, 10)]).additive, 'örtüşen boşluklar');
    assert.ok(calcTable(base, [disc(40, 20, 10), disc(60, 20, 10)]).additive, 'teğet boşluklar');
    assert.equal(calcTable([]), null, 'boş');
    const t = calcTable([rect(1000.1, 999.7, 1010.4, 1033), rect(1000.1, 1033, 1010.4, 1066.3)]);
    t.rows.forEach(r => assert.equal(r.dx, 0, 'simetri ekseninde dx'));
});

test('örtüşme: değen kenar ve teğet örtüşme değildir, dar şerit örtüşmedir', () => {
    assert.ok(!partsOverlap(rect(0, 0, 10, 10), rect(10, 0, 20, 10)), 'bitişik dikdörtgenler');
    assert.ok(!partsOverlap(rect(0.1, 0, 0.3, 1), rect(0.1 + 0.2, 0, 1, 1)), 'kayan nokta artığı (0.1 + 0.2)');
    assert.ok(!partsOverlap(disc(0, 0, 5), disc(10, 0, 5)), 'teğet daireler');
    assert.ok(!partsOverlap(rect(-20, 0, 20, 10), disc(0, 0, 8, 'half-top')), 'yarım dairenin düz kenarı');
    // Sınır kutuları örtüşür, şekiller örtüşmez
    assert.ok(!partsOverlap(disc(0, 0, 10, 'quarter-tr'), rect(-10, -10, -7.5, -7.5)), 'yayın dışındaki köşe');
    assert.ok(partsOverlap(rect(0, 0, 100, 20), rect(40, 19.9, 60, 100)), '0.1 mm’lik şerit');
    assert.ok(partsOverlap(rect(0, 0, 100, 100), disc(50, 50, 10)), 'içteki daire');
    assert.ok(partsOverlap(disc(0, 0, 40), rect(39.5, -40, 80, 40)), 'yayın ince dilimi');
});

test('asal eksen: φ her zaman I1 doğrultusudur, simetrik kesitte artık açı göstermez', () => {
    assert.deepEqual(principalInertia(4, 1, 0), { I1: 4, I2: 1, phi: 0 });
    assert.equal(principalInertia(1, 4, 0).phi, 90, 'Ix < Iy (−90 değil)');
    assert.equal(principalInertia(1, 4, -0).phi, 90, '−0');
    assert.equal(principalInertia(5, 5, 1e-13).phi, 0, 'kare: yuvarlama artığı');
    assert.close(principalInertia(3, 3, -1).phi, 45, EXACT, 'eşit kollu köşebent');
    [[7, 3, 2], [3, 7, 2], [3, 7, -2], [7, 3, -2]].forEach(([Ix, Iy, Ixy]) => {
        const { I1, I2, phi } = principalInertia(Ix, Iy, Ixy), a = 2 * phi * PI / 180;
        const at = (Ix + Iy) / 2 + (Ix - Iy) / 2 * Math.cos(a) - Ixy * Math.sin(a);
        assert.close(at, I1, EXACT, `φ doğrultusunda I1 (${Ix}, ${Iy}, ${Ixy})`);
        assert.close(I1 + I2, Ix + Iy, EXACT, 'I1 + I2 = Ix + Iy');
    });
});
