// === KESİT ÖZELLİKLERİ (DOM'suz çekirdek) ===
// Kesin sonuç verir: parçaların kendi ataletleri kapalı formdan, toplam paralel eksen (Steiner)
// teoreminden gelir. Önceki sürüm 1 mm'lik ızgarada sayısal integral alıyordu; b × h dikdörtgende
// hata 1/h² mertebesindeydi (100 × 1 mm'de Ix = 0) ve elle doğru çözen öğrenci kendini hatalı sanıyordu.
//
// Koordinatlar uygulamanın ızgarasıdır: X SOLA, Y AŞAĞI büyür. Yarım/çeyrek daire adları EKRANDAKİ
// yöne göredir; aşağıdaki işaretler ızgara yönündedir (ekranda sağ = −x, yukarı = −y).
const HALF_DIR = { 'half-top': [0, -1], 'half-bottom': [0, 1], 'half-left': [1, 0], 'half-right': [-1, 0] };
const QUARTER_DIR = { 'quarter-tr': [-1, -1], 'quarter-tl': [1, -1], 'quarter-bl': [1, 1], 'quarter-br': [-1, 1] };

// Parçanın düzgün tanımı: dikdörtgen { x1, x2, y1, y2 } ya da daire { cx, cy, r, sx, sy }.
// sx, sy ≠ 0: parça merkezin yalnız o yanındadır.
function normalizePart(s) {
    if (s.x1 !== undefined) {
        return {
            x1: Math.min(s.x1, s.x2), x2: Math.max(s.x1, s.x2),
            y1: Math.min(s.y1, s.y2), y2: Math.max(s.y1, s.y2)
        };
    }
    const [sx, sy] = HALF_DIR[s.subtype] || QUARTER_DIR[s.subtype] || [0, 0];
    return { cx: s.cx, cy: s.cy, r: s.r, sx, sy };
}

function partBounds(s) {
    const p = normalizePart(s);
    if (p.r === undefined) return p;
    return {
        x1: p.sx > 0 ? p.cx : p.cx - p.r, x2: p.sx < 0 ? p.cx : p.cx + p.r,
        y1: p.sy > 0 ? p.cy : p.cy - p.r, y2: p.sy < 0 ? p.cy : p.cy + p.r
    };
}

// Alan, ağırlık merkezi ve KENDİ ağırlık merkezinden geçen eksenlere göre atalet momentleri
function partProps(s) {
    const p = normalizePart(s);
    if (p.r === undefined) {
        const b = p.x2 - p.x1, h = p.y2 - p.y1;
        return { A: b * h, x: (p.x1 + p.x2) / 2, y: (p.y1 + p.y2) / 2, Ix: b * h ** 3 / 12, Iy: h * b ** 3 / 12, Ixy: 0 };
    }
    const { r, sx, sy } = p, r4 = r ** 4;
    // Kesik yöndeki merkez kayması: yarım ve çeyrek dairede aynı, 4r/3π
    const e = 4 * r / (3 * Math.PI);
    const cut = (sx ? 1 : 0) + (sy ? 1 : 0);            // 0 tam, 1 yarım, 2 çeyrek
    const A = Math.PI * r * r / 2 ** cut;
    const I0 = Math.PI * r4 / 4 / 2 ** cut;             // dairenin merkezinden geçen eksene göre
    return {
        A, x: p.cx + sx * e, y: p.cy + sy * e,
        Ix: I0 - (sy ? A * e * e : 0), Iy: I0 - (sx ? A * e * e : 0),
        // Çeyrek dairenin kendi çarpım ataleti sıfır DEĞİLDİR: r⁴/8 − A·e²
        Ixy: cut === 2 ? sx * sy * (r4 / 8 - A * e * e) : 0
    };
}

// --- Şerit integrali ---
// Birleşim (çakışan parçalar) ve boşluk içeren kesitlerde parçaları toplamak yetmez: boşluk katının
// dışına taşabilir ya da başka bir boşlukla örtüşebilir. Her yatay şeritte malzeme aralıkları kesin
// bulunur; y boyunca, şeklin değiştiği yüksekliklerin ARASINDA Gauss–Legendre uygulanır. y = m + h·sin t
// dönüşümü dairenin tepesindeki √ tekilliğini giderdiğinden sonuç makine duyarlığındadır.
const GAUSS = (() => {
    const n = 24, out = [];
    for (let i = 1; i <= n; i++) {
        let x = Math.cos(Math.PI * (i - 0.25) / (n + 0.5)), dp = 1;
        for (let k = 0; k < 50; k++) {
            let p0 = 1, p1 = x;
            for (let j = 2; j <= n; j++) [p0, p1] = [p1, ((2 * j - 1) * x * p1 - (j - 1) * p0) / j];
            dp = n * (x * p1 - p0) / (x * x - 1);
            const dx = p1 / dp;
            x -= dx;
            if (Math.abs(dx) < 1e-15) break;
        }
        out.push([x, 2 / ((1 - x * x) * dp * dp)]);
    }
    return out;
})();

// Parçanın y yüksekliğindeki [x1, x2] aralığı; kesmiyorsa null (bütün parçalar dışbükeydir)
function chordAt(p, y) {
    if (p.r === undefined) return y > p.y1 && y < p.y2 ? [p.x1, p.x2] : null;
    const d = y - p.cy, w2 = p.r * p.r - d * d;
    if (w2 <= 0 || d * p.sy < 0) return null;
    const w = Math.sqrt(w2);
    return [p.sx > 0 ? p.cx : p.cx - w, p.sx < 0 ? p.cx : p.cx + w];
}

function mergeIntervals(list) {
    const out = [];
    list.filter(Boolean).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => {
        const last = out[out.length - 1];
        if (last && a <= last[1]) last[1] = Math.max(last[1], b); else out.push([a, b]);
    });
    return out;
}

function subtractIntervals(base, cuts) {
    let out = base;
    cuts.forEach(([c, d]) => {
        out = out.flatMap(([a, b]) => (d <= a || c >= b ? [[a, b]] : [[a, c], [d, b]].filter(([p, q]) => q > p)));
    });
    return out;
}

// Malzeme aralıklarının biçim değiştirebileceği y'ler: parça uçları ve sınırların kesişimleri
function stripBreaks(parts) {
    const ys = [], verticals = [], discs = parts.filter(p => p.r !== undefined);
    parts.forEach(p => {
        if (p.r === undefined) { ys.push(p.y1, p.y2); verticals.push(p.x1, p.x2); }
        else { ys.push(p.cy - p.r, p.cy, p.cy + p.r); if (p.sx) verticals.push(p.cx); }
    });
    discs.forEach((c, i) => {
        verticals.forEach(x => {
            const h2 = c.r * c.r - (x - c.cx) ** 2;
            if (h2 > 0) ys.push(c.cy - Math.sqrt(h2), c.cy + Math.sqrt(h2));
        });
        discs.slice(i + 1).forEach(q => {
            const dx = q.cx - c.cx, dy = q.cy - c.cy, d2 = dx * dx + dy * dy;
            if (!d2) return;
            const a = (c.r * c.r - q.r * q.r + d2) / (2 * d2), h2 = c.r * c.r / d2 - a * a;
            if (h2 > 0) ys.push(c.cy + a * dy + Math.sqrt(h2) * dx, c.cy + a * dy - Math.sqrt(h2) * dx);
        });
    });
    ys.sort((a, b) => a - b);
    return ys.filter((y, i) => !i || y - ys[i - 1] > 1e-12 * Math.max(1, Math.abs(y)));
}

// Katıların birleşimi eksi boşluklar: (x0, y0)'a göre momentler ve malzemenin y sınırları
function stripMoments(solids, voids, x0, y0) {
    const S = solids.map(normalizePart), V = voids.map(normalizePart), ys = stripBreaks([...S, ...V]);
    const m = { A: 0, Sx: 0, Sy: 0, Ix: 0, Iy: 0, Ixy: 0, yMin: Infinity, yMax: -Infinity };
    for (let k = 0; k + 1 < ys.length; k++) {
        const mid = (ys[k] + ys[k + 1]) / 2, half = (ys[k + 1] - ys[k]) / 2;
        let band = 0;
        GAUSS.forEach(([u, w]) => {
            const t = u * Math.PI / 2, y = mid + half * Math.sin(t), dy = w * Math.PI / 2 * half * Math.cos(t);
            const rows = subtractIntervals(mergeIntervals(S.map(p => chordAt(p, y))), mergeIntervals(V.map(p => chordAt(p, y))));
            const v = y - y0;
            rows.forEach(([a, b]) => {
                const p = a - x0, q = b - x0, L = q - p, L2 = (q * q - p * p) / 2, L3 = (q ** 3 - p ** 3) / 3;
                band += L * dy;
                m.Sx += L * v * dy; m.Sy += L2 * dy;
                m.Ix += L * v * v * dy; m.Iy += L3 * dy; m.Ixy += L2 * v * dy;
            });
        });
        if (band > 0) { m.yMin = Math.min(m.yMin, ys[k]); m.yMax = Math.max(m.yMax, ys[k + 1]); }
        m.A += band;
    }
    return m;
}

// x ile y yer değiştirir: x sınırları da aynı şerit integraliyle bulunur
function transposePart(s) {
    const p = normalizePart(s);
    if (p.r === undefined) return { x1: p.y1, x2: p.y2, y1: p.x1, y2: p.x2 };
    const dirs = { ...HALF_DIR, ...QUARTER_DIR };
    return { cx: p.cy, cy: p.cx, r: p.r, subtype: Object.keys(dirs).find(k => dirs[k][0] === p.sy && dirs[k][1] === p.sx) };
}

// İki parçanın ortak alanı var mı. Örnekleme değil alan farkı: dar bir örtüşme de yakalanır,
// yalnız değen (bitişik, teğet) kenarlar örtüşme sayılmaz.
function partsOverlap(a, b) {
    const p = partBounds(a), q = partBounds(b);
    if (p.x2 <= q.x1 || q.x2 <= p.x1 || p.y2 <= q.y1 || q.y2 <= p.y1) return false;
    const Aa = partProps(a).A, Ab = partProps(b).A;
    return Aa + Ab - stripMoments([a, b], [], p.x1, p.y1).A > 1e-7 * Math.min(Aa, Ab);
}

// Kesitin alanı, ağırlık merkezi, merkezî atalet momentleri ve sınırları; malzeme yoksa null.
// Katılar birbiriyle örtüşmemelidir (partsOverlap ile önceden denetlenir).
function sectionProps(solids, voids = []) {
    if (!solids.length) return null;
    let A, x, y, Ix, Iy, Ixy, bounds;
    if (!voids.length) {
        const parts = solids.map(partProps);
        const sum = f => parts.reduce((s, p) => s + f(p), 0);
        A = sum(p => p.A);
        if (!(A > 0)) return null;
        x = sum(p => p.A * p.x) / A;
        y = sum(p => p.A * p.y) / A;
        Ix = sum(p => p.Ix + p.A * (p.y - y) ** 2);
        Iy = sum(p => p.Iy + p.A * (p.x - x) ** 2);
        Ixy = sum(p => p.Ixy + p.A * (p.x - x) * (p.y - y));
        const b = solids.map(partBounds);
        bounds = {
            xMin: Math.min(...b.map(q => q.x1)), xMax: Math.max(...b.map(q => q.x2)),
            yMin: Math.min(...b.map(q => q.y1)), yMax: Math.max(...b.map(q => q.y2))
        };
    } else {
        // Başlangıç kesitin yanında seçilir: dünya kökenine (0, 0) göre momentler büyük sayıların farkı olurdu
        const { x1: x0, y1: y0 } = partBounds(solids[0]);
        const m = stripMoments(solids, voids, x0, y0);
        const sizes = solids.reduce((s, p) => s + partProps(p).A, 0);
        A = m.A;
        if (!(A > 1e-12 * sizes)) return null;
        const ex = m.Sy / A, ey = m.Sx / A;
        x = x0 + ex; y = y0 + ey;
        Ix = m.Ix - A * ey * ey; Iy = m.Iy - A * ex * ex; Ixy = m.Ixy - A * ex * ey;
        const h = stripMoments(solids.map(transposePart), voids.map(transposePart), y0, x0);
        bounds = { xMin: h.yMin, xMax: h.yMax, yMin: m.yMin, yMax: m.yMax };
    }
    return { area: A, centroidX: x, centroidY: y, Ix, Iy, Ixy, ...bounds };
}

// Hesap tablosu: her parçanın toplama katkısı. x, y sınır kutusunun (xMin, yMin) köşesinden, dx, dy ağırlık
// merkezinden, hepsi eksen yönünde İŞARETLİ ölçülür; boşluğun alanı ve ataletleri eksidir. additive: parça
// katkılarının toplamı kesitin kendisi mi. Boşluk katının dışına taşıyor ya da başka bir boşlukla örtüşüyorsa
// ΣA gerçek alandan küçük kalır (iki durum da aynı yönde saptırır) ve parça tablosu yanlış olurdu.
function calcTable(solids, voids = []) {
    const s = sectionProps(solids, voids);
    if (!s) return null;
    const size = Math.max(s.xMax - s.xMin, s.yMax - s.yMin);
    const clean = v => (Math.abs(v) < 1e-9 * size ? 0 : v);     // simetride kalan yuvarlama artığı
    const row = (part, sign) => {
        const p = partProps(part), A = sign * p.A;
        const x = p.x - s.xMin, y = p.y - s.yMin, dx = clean(p.x - s.centroidX), dy = clean(p.y - s.centroidY);
        return {
            A, x, y, dx, dy, Ax: A * x, Ay: A * y,
            Ix0: sign * p.Ix, Iy0: sign * p.Iy, Ixy0: sign * p.Ixy,
            Ady2: A * dy * dy, Adx2: A * dx * dx, Adxdy: A * dx * dy
        };
    };
    const rows = [...solids.map(p => row(p, 1)), ...voids.map(p => row(p, -1))];
    const sums = {};
    ['A', 'Ax', 'Ay', 'Ix0', 'Iy0', 'Ixy0', 'Ady2', 'Adx2', 'Adxdy'].forEach(k => {
        sums[k] = rows.reduce((t, r) => t + r[k], 0);
    });
    return {
        rows, sums, xG: s.centroidX - s.xMin, yG: s.centroidY - s.yMin,
        additive: Math.abs(sums.A - s.area) <= 1e-8 * s.area
    };
}

// Asal atalet momentleri. phi: I1 (en büyük) ekseninin x ekseninden y'ye doğru açısı, (−90°, 90°].
// Simetrik kesitte Ixy ve Ix − Iy yuvarlama artığı kalabilir; sıfırlanmazsa φ rastgele bir açı gösterirdi.
function principalInertia(Ix, Iy, Ixy) {
    const tol = 1e-9 * (Ix + Iy);
    const D = Math.abs(Ix - Iy) < tol ? 0 : (Ix - Iy) / 2, P = Math.abs(Ixy) < tol ? 0 : Ixy;
    const C = (Ix + Iy) / 2, R = Math.hypot(D, P);
    // 0 − P: Ixy = 0 iken −0 yerine +0 verir, φ = −90° yerine 90° çıkar
    return { I1: C + R, I2: C - R, phi: R === 0 ? 0 : Math.atan2(0 - P, D) * 90 / Math.PI };
}

if (typeof module !== 'undefined') {
    module.exports = { partProps, partBounds, partsOverlap, sectionProps, calcTable, principalInertia };
}
