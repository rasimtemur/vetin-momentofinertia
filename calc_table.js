// === CANLI HESAP TABLOSU ===
// Sonucun nasıl elde edildiğini gösterir: parça parça A, x̄ᵢ, ȳᵢ → ağırlık merkezi → I₀ + A·d². Sayılar
// section.js'teki calcTable'dan gelir, burada yalnız gösterim vardır. Satırın üstüne gelinen parça tuvalde,
// tuvalde üstüne gelinen parça tabloda vurgulanır.
const CALC_TABLE_KEY = 'momentofinertiaCalcTable';   // 'on' | 'off'; kayıt yoksa açık
const CALC_HIGHLIGHT_COLOR = '#E67E22';
const CALC_ORIGIN_COLOR = '#B8500F';

let calcStep = 'G';         // 'G' ağırlık merkezi | 'x' | 'y' | 'xy'
let calcHover = null;       // { type, index }: tabloda üstünde durulan parça

const isCalcTableOpen = () => !!controls.cbCalcTable && controls.cbCalcTable.checked;

// Tablo sayısı: sonuç panelindeki 1.67×10⁷ gösterimi elle hesabı denetlemeye yetmediğinden bütün basamaklar yazılır
function calcNum(v) {
    const a = Math.abs(v);
    if (!(a >= 1e-6)) return '0';
    const s = a < 1 ? String(+a.toPrecision(3)) : a.toFixed(2).replace(/\.?0+$/, '');
    const [int, dec] = s.split('.');
    return (v < 0 ? '−' : '') + int.replace(/\B(?=(\d{3})+$)/g, '\u202F') + (dec ? '.' + dec : '');
}
const calcPar = (v) => (calcNum(v).startsWith('−') ? `(${calcNum(v)})` : calcNum(v));

// Parçanın kendi ağırlık merkezi eksenine göre ataletinin formülü (sayılar yerine konmuş)
function ownFormula(shape, axis) {
    const p = normalizePart(shape);
    if (p.r === undefined) {
        if (axis === 'xy') return '0';
        const b = calcNum(p.x2 - p.x1), h = calcNum(p.y2 - p.y1);
        return axis === 'x' ? `${b}·${h}³/12` : `${h}·${b}³/12`;
    }
    const r4 = calcNum(p.r) + '⁴', quarter = p.sx && p.sy;
    if (axis === 'xy') return quarter ? `${p.sx * p.sy < 0 ? '−' : ''}(1/8 − 4/9π)·${r4}` : '0';
    if (quarter) return `(π/16 − 4/9π)·${r4}`;
    if (!p.sx && !p.sy) return `π·${r4}/4`;
    // Düz kenara paralel eksende ağırlık merkezi kayması düşülür, dik eksende düşülmez
    return (axis === 'x' ? p.sy : p.sx) ? `(π/8 − 8/9π)·${r4}` : `π·${r4}/8`;
}

// Tablonun satırları listedeki sıradadır: dikdörtgenler, daireler, boşluklar
const calcElements = () => [
    ...rectangles.map((shape, index) => ({ type: 'rectangle', index, shape })),
    ...circles.map((shape, index) => ({ type: 'circle', index, shape })),
    ...holes.map((shape, index) => ({ type: 'hole', index, shape }))
];

const SUBX = '<sub>x</sub>', SUBY = '<sub>y</sub>', SUBI = '<sub>i</sub>';
const U1 = '<small>mm</small>', U2 = '<small>mm²</small>', U3 = '<small>mm³</small>', U4 = '<small>mm⁴</small>';

// Boşluğun katkısı eksidir; kendi ataleti sıfır olan parçada (Ixy) formül yazılmaz
function ownCell(row, formula, value) {
    if (formula === '0') return '0';
    const signed = row.A > 0 ? formula : formula.startsWith('−') ? formula.slice(1) : '−' + formula;
    return `<span class="calc-formula">${signed} =</span> ${value}`;
}

// Adımın sütunları: [başlık, satır → hücre, toplam hücresi]; formül sütunu metindir
function calcColumns(step, t0) {
    const s = t0.sums, n = calcNum;
    const area = [`A ${U2}`, r => n(r.A), n(s.A)];
    if (step === 'G') {
        return [area, [`x̄${SUBI} ${U1}`, r => n(r.x), ''], [`ȳ${SUBI} ${U1}`, r => n(r.y), ''],
            [`A·x̄${SUBI} ${U3}`, r => n(r.Ax), n(s.Ax)], [`A·ȳ${SUBI} ${U3}`, r => n(r.Ay), n(s.Ay)]];
    }
    const dx = [`d${SUBX} = x̄${SUBI} − x̄ ${U1}`, r => n(r.dx), ''], dy = [`d${SUBY} = ȳ${SUBI} − ȳ ${U1}`, r => n(r.dy), ''];
    const spec = {
        x: { d: [dy], sub: SUBX, own: 'Ix0', term: 'Ady2', name: `A·d${SUBY}²` },
        y: { d: [dx], sub: SUBY, own: 'Iy0', term: 'Adx2', name: `A·d${SUBX}²` },
        xy: { d: [dx, dy], sub: '<sub>xy</sub>', own: 'Ixy0', term: 'Adxdy', name: `A·d${SUBX}·d${SUBY}` }
    }[step];
    return [area, ...spec.d,
        [`I₀${spec.sub} ${U4}`, (r, e) => ownCell(r, ownFormula(e.shape, step), n(r[spec.own])), n(s[spec.own])],
        [`${spec.name} ${U4}`, r => n(r[spec.term]), n(s[spec.term])],
        [`I₀${spec.sub} + ${spec.name} ${U4}`, r => n(r[spec.own] + r[spec.term]), n(s[spec.own] + s[spec.term])]];
}

function calcResult(step, t0) {
    const s = t0.sums, n = calcNum;
    if (step === 'G') {
        return [['x̄', 'x̄', s.Ax, t0.xG], ['ȳ', 'ȳ', s.Ay, t0.yG]].map(([name, c, S, v]) =>
            `<span>${name} = ΣA·${c}${SUBI} / ΣA = ${n(S)} / ${n(s.A)} = <b>${n(v)} mm</b></span>`).join('');
    }
    const [sub, own, term, steiner] = {
        x: [SUBX, s.Ix0, s.Ady2, `A·d${SUBY}²`], y: [SUBY, s.Iy0, s.Adx2, `A·d${SUBX}²`],
        xy: ['<sub>xy</sub>', s.Ixy0, s.Adxdy, `A·d${SUBX}·d${SUBY}`]
    }[step];
    return `<span>I${sub} = ΣI₀${sub} + Σ${steiner} = ${n(own)} + ${calcPar(term)} = <b>${n(own + term)} mm⁴</b></span>`;
}

function renderCalcTable() {
    const panel = document.getElementById('calcTablePanel');
    if (!panel || !isCalcTableOpen()) return;
    panel.querySelectorAll('[data-calc-step]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.calcStep === calcStep)));

    const body = document.getElementById('calcTableBody');
    const message = (key) => { body.innerHTML = '<p class="calc-message"></p>'; body.firstChild.textContent = t(key); };
    const elements = calcElements();
    if (calcHover && !elements.some(e => e.type === calcHover.type && e.index === calcHover.index)) calcHover = null;
    if (sectionOverlaps) return message('statusOverlap');
    const table = calcTable([...rectangles, ...circles], holes);
    if (!table) return message('errorNoSection');
    if (!table.additive) return message('calcNoParts');

    const cols = calcColumns(calcStep, table);
    const rows = table.rows.map((r, i) => {
        const e = elements[i];
        return `<tr tabindex="0" data-type="${e.type}" data-index="${e.index}"><th scope="row">${partLabel(e.type, e.shape, e.index)}</th>${cols.map(c => `<td>${c[1](r, e)}</td>`).join('')}</tr>`;
    });
    body.innerHTML = `<table><thead><tr><th scope="col" class="calc-part"></th>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody><tfoot><tr><th scope="row">Σ</th>${cols.map(c => `<td>${c[2]}</td>`).join('')}</tr></tfoot></table>
        <div class="calc-result">${calcResult(calcStep, table)}</div><p class="calc-note"></p>`;
    body.querySelector('.calc-part').textContent = t('calcPart');
    body.querySelector('.calc-note').textContent = t(calcStep === 'G' ? 'calcOriginNote' : 'calcSteinerNote');
    markCalcRow(calcHover);
}

// Parçanın satırını işaretler; part: { type, index } ya da null
function markCalcRow(part) {
    document.querySelectorAll('#calcTableBody tbody tr').forEach(tr => {
        tr.classList.toggle('active', !!part && tr.dataset.type === part.type && +tr.dataset.index === part.index);
    });
}

function setCalcHover(part) {
    if (calcHover?.type === part?.type && calcHover?.index === part?.index) return;
    calcHover = part;
    markCalcRow(part);
    draw();
}

// Tabloda üstünde durulan parça (tuval)
function drawCalcHighlight() {
    if (!calcHover || !isCalcTableOpen()) return;
    const e = calcElements().find(q => q.type === calcHover.type && q.index === calcHover.index);
    if (!e) return;
    ctx.save();
    defineShapePath(ctx, e.shape);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = CALC_HIGHLIGHT_COLOR;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = CALC_HIGHLIGHT_COLOR;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
}

// x̄ᵢ ve ȳᵢ'nin ölçüldüğü başlangıç: sınır kutusunun ızgarada küçük x, küçük y köşesi. x SOLA, y AŞAĞI
// büyüdüğünden bu, ekranda SAĞ ÜST köşedir; eksenlerle aynı yönde ölçülünce bütün koordinatlar artı çıkar.
function drawCalcOrigin() {
    if (!isCalcTableOpen() || calcStep !== 'G' || !(calc.area > 0)) return;
    const o = gridToScreen(calc.xMin, calc.yMin), LEN = 34;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = CALC_ORIGIN_COLOR;
    ctx.lineWidth = 2;
    [[-1, 0], [0, 1]].forEach(([ux, uy]) => {
        const x = o.x + LEN * ux, y = o.y + LEN * uy;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        drawArrowHeadSimple(x, y, Math.atan2(uy, ux));
    });
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'italic bold 14px "Times New Roman"';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('O', o.x + 5, o.y - 5);
    ctx.restore();
}

function applyCalcTable() {
    const open = isCalcTableOpen();
    document.getElementById('calcTablePanel').style.display = open ? '' : 'none';
    document.getElementById('center-panel').classList.toggle('calc-open', open);
    if (!open) calcHover = null;
    renderCalcTable();
}

function initCalcTable() {
    const panel = document.getElementById('calcTablePanel'), body = document.getElementById('calcTableBody');
    controls.cbCalcTable.checked = prefGet(CALC_TABLE_KEY) !== 'off';
    applyCalcTable();

    controls.cbCalcTable.addEventListener('change', () => {
        prefSet(CALC_TABLE_KEY, isCalcTableOpen() ? 'on' : 'off');
        applyCalcTable();
        // Tuvalin yüksekliği değişti: kesit kırpılmasın
        resizeCanvas();
        fitToScreen();
    });
    document.getElementById('calcTableClose').addEventListener('click', () => controls.cbCalcTable.click());
    panel.querySelectorAll('[data-calc-step]').forEach(b => b.addEventListener('click', () => {
        calcStep = b.dataset.calcStep;
        renderCalcTable();
        draw();
    }));

    const partOf = (e) => {
        const tr = e.target.closest && e.target.closest('tbody tr');
        return tr ? { type: tr.dataset.type, index: +tr.dataset.index } : null;
    };
    body.addEventListener('mouseover', (e) => setCalcHover(partOf(e)));
    body.addEventListener('mouseleave', () => setCalcHover(null));
    body.addEventListener('focusin', (e) => setCalcHover(partOf(e)));
    body.addEventListener('focusout', () => setCalcHover(null));
    window.addEventListener('languageChanged', renderCalcTable);
}
