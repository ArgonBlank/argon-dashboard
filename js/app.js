/* =====================================================================
   ARGON · Dashboard Comercial
   Lê window.DADOS (gerado por atualizar-dados.ps1) e monta os gráficos.
   ===================================================================== */
(() => {
'use strict';

const D = window.DADOS || { relatorios: [], vendedores: {} };
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MES_NOME = { jan:'Jan', fev:'Fev', mar:'Mar', abr:'Abr', mai:'Mai', jun:'Jun', jul:'Jul', ago:'Ago', set:'Set', out:'Out', nov:'Nov', dez:'Dez' };
const COR = { cyan:'#22d3ee', violet:'#a78bfa', green:'#34d399', pink:'#f472b6', amber:'#fbbf24', red:'#fb7185', blue:'#60a5fa', teal:'#2dd4bf' };
const PALETA = [COR.cyan, COR.violet, COR.green, COR.pink, COR.amber, COR.blue, COR.red, COR.teal, '#818cf8', '#f97316', '#4ade80', '#e879f9'];
const MARCA_COR = { Predilecta: COR.green, Camil: COR.cyan };

/* ---------------- utilidades ---------------- */
const $ = s => document.querySelector(s);
const uniq = a => [...new Set(a)];
const ordMes = a => a.slice().sort((x, y) => MESES.indexOf(x) - MESES.indexOf(y));
const nf = (v, d = 0) => v == null || isNaN(v) ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const brl = v => v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brlC = v => {
  if (v == null || isNaN(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1e6) return 'R$ ' + nf(v / 1e6, 2) + ' mi';
  if (a >= 1e3) return 'R$ ' + nf(v / 1e3, 1) + ' mil';
  return 'R$ ' + nf(v, 0);
};
const pct = v => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + nf(v * 100, 1) + '%';
const varPct = (a, b) => (a == null || !b) ? null : (a - b) / b;
const curto = s => String(s || '').replace(/^\d+\s*-\s*/, '').replace(/^(PREDILECTA|CAMIL)\s*-\s*/i, '').replace(/\s+/g, ' ').trim();
const nomeRca = c => D.vendedores && D.vendedores[c] ? D.vendedores[c] : `RCA ${c}`;
const nomeRcaCod = c => D.vendedores && D.vendedores[c] ? `${D.vendedores[c]} (${c})` : `RCA ${c}`;
const mesesTxt = ms => ms.length ? `${MES_NOME[ms[0]]}–${MES_NOME[ms[ms.length - 1]]}` : '';

/* ---------------- preparação dos relatórios ---------------- */
D.relatorios.forEach(r => {
  r.colIdx = {};
  r.colunas.forEach((c, i) => { r.colIdx[`${c.ano}|${c.mes}|${c.m}`] = i; });
  r.rowIdx = {};
  r.linhas.forEach(l => { r.rowIdx[l.d.join('|')] = l; });
  r.anos = uniq(r.colunas.map(c => c.ano).filter(a => a !== 'Total')).sort();
  r.ano = r.anos[r.anos.length - 1] || 'Total';
  r.anoAnt = r.anos.length > 1 ? r.anos[r.anos.length - 2] : null;
  r.meses = ordMes(uniq(r.colunas.filter(c => c.ano === r.ano).map(c => c.mes).filter(m => m !== 'Total')));
});
const R = {
  predHist: D.relatorios.find(r => r.marca === 'Predilecta' && !r.dims.includes('rca')),
  predRca:  D.relatorios.find(r => r.marca === 'Predilecta' && r.dims.includes('rca')),
  camil:    D.relatorios.find(r => r.marca === 'Camil' && r.dims.includes('rca')),
};

function val(rep, sel, ano, mes, m) {
  if (!rep) return null;
  const row = rep.rowIdx[rep.dims.map(k => sel[k] ?? 'Total').join('|')];
  if (!row) return null;
  const i = rep.colIdx[`${ano}|${mes}|${m}`];
  return i == null ? null : row.v[i];
}
function membros(rep, dim, sel = {}) {
  if (!rep) return [];
  const di = rep.dims.indexOf(dim);
  if (di < 0) return [];
  const out = new Set();
  rep.linhas.forEach(l => {
    if (l.d[di] === 'Total') return;
    for (const k in sel) { const ki = rep.dims.indexOf(k); if (ki >= 0 && l.d[ki] !== sel[k]) return; }
    out.add(l.d[di]);
  });
  return [...out];
}
const somaPor = (rep, sobre, fixo, ano, mes, m) =>
  membros(rep, sobre, fixo).reduce((s, x) => s + (val(rep, { ...fixo, [sobre]: x }, ano, mes, m) || 0), 0);

/* ---------------- ECharts: tema e registro ---------------- */
const charts = {};
const BASE = {
  backgroundColor: 'transparent',
  textStyle: { color: '#9fb3c8', fontFamily: 'Segoe UI, system-ui, sans-serif' },
  color: PALETA,
  animationDuration: 900, animationEasing: 'cubicOut',
  tooltip: {
    backgroundColor: 'rgba(10,18,32,.95)', borderColor: 'rgba(34,211,238,.35)', borderWidth: 1,
    textStyle: { color: '#e6eefb', fontSize: 12.5 }, extraCssText: 'box-shadow:0 8px 30px rgba(0,0,0,.5);border-radius:10px;backdrop-filter:blur(6px)'
  },
};
const eixo = (extra = {}) => ({
  axisLine: { lineStyle: { color: 'rgba(120,190,255,.18)' } }, axisTick: { show: false },
  splitLine: { lineStyle: { color: 'rgba(120,190,255,.07)', type: 'dashed' } }, ...extra,
  axisLabel: { color: '#7f93ad', fontSize: 11.5, hideOverlap: true, ...(extra.axisLabel || {}) },
  ...(extra.type === 'value' && extra.splitNumber == null ? { splitNumber: 4 } : {})
});
const legenda = (extra = {}) => ({ textStyle: { color: '#9fb3c8' }, icon: 'roundRect', itemWidth: 12, itemHeight: 8, top: 0, ...extra });
const grad = (c1, c2, horiz = false) => new echarts.graphic.LinearGradient(0, 0, horiz ? 1 : 0, horiz ? 0 : 1, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]);
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

function chart(id, opt) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (!opt) { el.innerHTML = '<div class="empty">Sem dados para este gráfico</div>'; return null; }
  let c = charts[id];
  if (!c) { c = echarts.init(el, null, { renderer: 'canvas' }); charts[id] = c; }
  c.setOption({ ...BASE, ...opt, tooltip: { ...BASE.tooltip, ...(opt.tooltip || {}) } }, true);
  return c;
}
window.addEventListener('resize', () => Object.values(charts).forEach(c => c.resize()));

/* ---------------- KPIs ---------------- */
function kpiHTML(k) {
  const d = k.delta == null ? '' : `<span class="delta ${k.delta >= 0 ? 'up' : 'down'}">${k.delta >= 0 ? '▲' : '▼'} ${pct(k.delta).replace('+', '')}</span>`;
  return `<div class="kpi" style="--accent:${k.cor || 'var(--grad)'}">
    <div class="kpi-l">${k.label}</div>
    <div class="kpi-v">${k.valor}</div>
    <div class="kpi-s">${d}<span>${k.sub || ''}</span></div>
    ${k.spark ? `<div class="kpi-spark" id="${k.spark.id}"></div>` : ''}
  </div>`;
}
function renderKpis(el, lista) {
  el.innerHTML = lista.map(kpiHTML).join('');
  lista.filter(k => k.spark).forEach(k => {
    const cor = k.spark.cor || COR.cyan;
    chart(k.spark.id, {
      animation: false, grid: { left: 0, right: 0, top: 2, bottom: 2 },
      xAxis: { type: 'category', show: false, data: k.spark.data.map((_, i) => i) }, yAxis: { type: 'value', show: false, min: 'dataMin' },
      tooltip: { show: false },
      series: [{ type: 'line', data: k.spark.data, smooth: true, symbol: 'none', lineStyle: { width: 2, color: cor }, areaStyle: { color: grad(alpha(cor, .35), alpha(cor, 0)) } }]
    });
  });
}

/* =====================================================================
   VISÃO GERAL
   ===================================================================== */
function renderGeral() {
  const ph = R.predHist, pr = R.predRca, cm = R.camil;
  const anoP = ph ? ph.ano : pr?.ano, antP = ph?.anoAnt;
  const fatP = ph ? val(ph, {}, anoP, 'Total', 'fat') : val(pr, {}, pr?.ano, 'Total', 'fat');
  const fatPAnt = ph && antP ? val(ph, {}, antP, 'Total', 'fat') : null;
  const fatC = cm ? val(cm, {}, cm.ano, 'Total', 'fat') : null;
  const posP = ph ? val(ph, {}, anoP, 'Total', 'pos') : null, posPAnt = ph && antP ? val(ph, {}, antP, 'Total', 'pos') : null;
  const cxP = ph ? val(ph, {}, anoP, 'Total', 'cx') : null, cxPAnt = ph && antP ? val(ph, {}, antP, 'Total', 'cx') : null;
  const posC = cm ? val(cm, {}, cm.ano, 'Total', 'pos') : null;
  const mesesP = ph ? ph.meses : pr ? pr.meses : [];
  const rcas = uniq([...membros(pr, 'rca'), ...membros(cm, 'rca')]);


  renderKpis($('#kpiGeral'), [
    { label: 'Faturamento total', valor: brlC((fatP || 0) + (fatC || 0)), sub: 'Predilecta + Camil', cor: 'var(--grad)' },
    { label: `Predilecta ${anoP || ''}`, valor: brlC(fatP), delta: varPct(fatP, fatPAnt), sub: antP ? `vs ${antP} (${mesesTxt(mesesP)})` : '', cor: COR.green,
      spark: ph ? { id: 'spG1', cor: COR.green, data: mesesP.map(m => val(ph, {}, anoP, m, 'fat') || 0) } : null },
    { label: `Camil ${cm?.ano || ''}`, valor: brlC(fatC), sub: cm ? mesesTxt(cm.meses) : 'sem dados', cor: COR.cyan,
      spark: cm ? { id: 'spG2', cor: COR.cyan, data: cm.meses.map(m => val(cm, {}, cm.ano, m, 'fat') || 0) } : null },
    { label: 'Clientes positivados', valor: nf(posP), delta: varPct(posP, posPAnt), sub: `Predilecta · Camil: ${nf(posC)}`, cor: COR.violet },
    { label: 'Caixas Predilecta', valor: nf(cxP), delta: varPct(cxP, cxPAnt), sub: antP ? `vs ${nf(cxPAnt)} em ${antP}` : '', cor: COR.amber },
    { label: 'Vendedores ativos', valor: nf(rcas.length), sub: 'RCAs com venda no período', cor: COR.pink },
  ]);

  // evolução mensal
  const meses = ordMes(uniq([...(mesesP || []), ...(cm ? cm.meses : [])]));
  const series = [];
  if (ph && antP) series.push({ name: `Predilecta ${antP}`, type: 'bar', barGap: '15%', data: meses.map(m => val(ph, {}, antP, m, 'fat')),
    itemStyle: { color: 'rgba(52,211,153,.22)', borderColor: 'rgba(52,211,153,.5)', borderWidth: 1, borderRadius: [5, 5, 0, 0] } });
  if (ph) series.push({ name: `Predilecta ${anoP}`, type: 'bar', data: meses.map(m => val(ph, {}, anoP, m, 'fat')), itemStyle: { color: grad('#34d399', 'rgba(52,211,153,.25)'), borderRadius: [5, 5, 0, 0] } });
  if (cm) series.push({ name: `Camil ${cm.ano}`, type: 'bar', data: meses.map(m => val(cm, {}, cm.ano, m, 'fat')), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [5, 5, 0, 0] } });
  series.push({ name: 'Total', type: 'line', smooth: true, symbolSize: 8, data: meses.map(m => (ph ? val(ph, {}, anoP, m, 'fat') || 0 : 0) + (cm ? val(cm, {}, cm.ano, m, 'fat') || 0 : 0)),
    lineStyle: { width: 3, color: COR.violet, shadowColor: COR.violet, shadowBlur: 12 }, itemStyle: { color: COR.violet, borderColor: '#0b1220', borderWidth: 2 } });
  chart('chGeralMensal', meses.length ? {
    legend: legenda(), grid: { left: 10, right: 10, top: 40, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl },
    xAxis: eixo({ type: 'category', data: meses.map(m => MES_NOME[m]) }), yAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    series
  } : null);

  // gauge crescimento
  const cresc = varPct(fatP, fatPAnt);
  $('#tagCresc').textContent = antP ? `${anoP} × ${antP}` : '—';
  chart('chGeralGauge', cresc == null ? null : {
    series: [{
      type: 'gauge', startAngle: 215, endAngle: -35, min: -50, max: 100, radius: '92%', center: ['50%', '56%'],
      progress: { show: true, width: 16, roundCap: true, itemStyle: { color: grad('#22d3ee', '#a78bfa', true), shadowColor: 'rgba(34,211,238,.6)', shadowBlur: 16 } },
      axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, 'rgba(120,190,255,.08)']] } },
      pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { color: '#5b6b82', distance: -38, fontSize: 10, formatter: v => v % 50 === 0 ? v + '%' : '' },
      anchor: { show: false }, title: { offsetCenter: [0, '38%'], color: '#8193ab', fontSize: 12 },
      detail: { valueAnimation: true, offsetCenter: [0, '0%'], fontSize: 38, fontWeight: 700, color: '#e6eefb', formatter: v => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + '%' },
      data: [{ value: +(cresc * 100).toFixed(1), name: `${brlC(fatPAnt)} → ${brlC(fatP)}` }]
    }]
  });

  // participação
  const share = [];
  if (fatP) share.push({ name: 'Predilecta', value: fatP, itemStyle: { color: grad('#34d399', '#059669') } });
  if (fatC) share.push({ name: 'Camil', value: fatC, itemStyle: { color: grad('#22d3ee', '#0284c7') } });
  chart('chGeralShare', share.length ? {
    tooltip: { trigger: 'item', formatter: p => `${p.marker}${p.name}<br><b>${brl(p.value)}</b> (${nf(p.percent, 1)}%)` },
    legend: legenda({ top: 'bottom', formatter: n => { const s = share.find(x => x.name === n); const t = share.reduce((a, x) => a + x.value, 0); return `${n}  ${nf(s.value / t * 100, 1)}%`; } }),
    series: [{ type: 'pie', radius: ['50%', '72%'], center: ['50%', '45%'], padAngle: 3, itemStyle: { borderRadius: 8 },
      label: { show: true, position: 'inside', color: '#fff', fontWeight: 700, fontSize: 12, formatter: p => nf(p.percent, 1) + '%' },
      data: share }],
    graphic: [{ type: 'text', left: 'center', top: '41%', style: { text: brlC((fatP || 0) + (fatC || 0)), fill: '#e6eefb', fontSize: 16, fontWeight: 700, textAlign: 'center' } }]
  } : null);

  // top 10
  const top = rcas.map(c => ({ c, p: val(pr, { rca: c }, pr?.ano, 'Total', 'fat') || 0, k: val(cm, { rca: c }, cm?.ano, 'Total', 'fat') || 0 }))
    .map(o => ({ ...o, t: o.p + o.k })).sort((a, b) => b.t - a.t).slice(0, 10).reverse();
  chart('chGeralTop', top.length ? {
    legend: legenda(), grid: { left: 10, right: 60, top: 34, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl },
    xAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }), yAxis: eixo({ type: 'category', data: top.map(o => nomeRca(o.c)) }),
    series: [
      { name: 'Predilecta', type: 'bar', stack: 't', data: top.map(o => o.p), itemStyle: { color: grad('rgba(52,211,153,.5)', '#34d399', true) }, barWidth: 14 },
      { name: 'Camil', type: 'bar', stack: 't', data: top.map(o => o.k), itemStyle: { color: grad('rgba(34,211,238,.5)', '#22d3ee', true), borderRadius: [0, 5, 5, 0] },
        label: { show: true, position: 'right', color: '#c7d3e4', fontSize: 11, formatter: p => brlC(top[p.dataIndex].t) } }
    ]
  } : null);

  // ticket médio
  if (ph) {
    const anos = ph.anos;
    chart('chGeralTicket', {
      legend: legenda(), grid: { left: 10, right: 20, top: 36, bottom: 0, containLabel: true },
      tooltip: { trigger: 'axis', valueFormatter: brl },
      xAxis: eixo({ type: 'category', data: ph.meses.map(m => MES_NOME[m]), boundaryGap: false }),
      yAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
      series: anos.map((a, i) => {
        const cor = i === anos.length - 1 ? COR.cyan : COR.violet;
        return { name: `Ticket ${a}`, type: 'line', smooth: true, symbolSize: 9, data: ph.meses.map(m => { const f = val(ph, {}, a, m, 'fat'), p = val(ph, {}, a, m, 'pos'); return f && p ? +(f / p).toFixed(2) : null; }),
          lineStyle: { width: 3, color: cor, shadowColor: cor, shadowBlur: 10 }, itemStyle: { color: cor }, areaStyle: { color: grad(alpha(cor, .25), alpha(cor, 0)) } };
      })
    });
  } else chart('chGeralTicket', null);
}

/* =====================================================================
   PREDILECTA
   ===================================================================== */
function renderPredilecta() {
  const ph = R.predHist;
  if (!ph) { $('#kpiPred').innerHTML = '<div class="card">Relatório histórico da Predilecta não encontrado.</div>'; return; }
  const a = ph.ano, b = ph.anoAnt;
  const g = (m, ano, mes = 'Total', sel = {}) => val(ph, sel, ano, mes, m);
  const fat = g('fat', a), fatB = b ? g('fat', b) : null, pos = g('pos', a), posB = b ? g('pos', b) : null;
  const cx = g('cx', a), cxB = b ? g('cx', b) : null, mix = g('mix', a), mixB = b ? g('mix', b) : null;
  const tk = fat && pos ? fat / pos : null, tkB = fatB && posB ? fatB / posB : null;
  const per = mesesTxt(ph.meses);

  renderKpis($('#kpiPred'), [
    { label: `Faturamento ${a}`, valor: brlC(fat), delta: varPct(fat, fatB), sub: b ? `vs ${brlC(fatB)}` : per, cor: COR.green, spark: { id: 'spP1', cor: COR.green, data: ph.meses.map(m => g('fat', a, m) || 0) } },
    { label: 'Positivação', valor: nf(pos), delta: varPct(pos, posB), sub: b ? `vs ${nf(posB)} clientes` : '', cor: COR.cyan, spark: { id: 'spP2', cor: COR.cyan, data: ph.meses.map(m => g('pos', a, m) || 0) } },
    { label: 'Caixas vendidas', valor: nf(cx), delta: varPct(cx, cxB), sub: b ? `vs ${nf(cxB)}` : '', cor: COR.amber },
    { label: 'Mix de produtos', valor: nf(mix), delta: varPct(mix, mixB), sub: b ? `vs ${nf(mixB)} SKUs` : '', cor: COR.violet },
    { label: 'Ticket médio', valor: brl(tk), delta: varPct(tk, tkB), sub: 'por cliente positivado', cor: COR.pink },
  ]);

  const secoes = membros(ph, 'secao').map(s => ({ s, n: curto(s), a: g('fat', a, 'Total', { secao: s }) || 0, b: b ? g('fat', b, 'Total', { secao: s }) || 0 : 0 }))
    .sort((x, y) => x.a - y.a);
  $('#tagPredAnos').textContent = b ? `${b} × ${a} (${per})` : a;
  chart('chPredSecoes', {
    legend: legenda(), grid: { left: 10, right: 60, top: 34, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl },
    xAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: secoes.map(o => o.n), axisLabel: { color: '#9fb3c8', fontSize: 11 } }),
    series: [
      ...(b ? [{ name: b, type: 'bar', data: secoes.map(o => o.b), barGap: '10%', itemStyle: { color: 'rgba(167,139,250,.35)', borderRadius: [0, 4, 4, 0] } }] : []),
      { name: a, type: 'bar', data: secoes.map(o => o.a), itemStyle: { color: grad('rgba(52,211,153,.35)', '#34d399', true), borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', color: '#c7d3e4', fontSize: 10.5, formatter: p => brlC(p.value) } }
    ]
  });

  const vars = secoes.filter(o => o.b > 0).map(o => ({ n: o.n, v: (o.a - o.b) / o.b })).sort((x, y) => x.v - y.v);
  chart('chPredVar', vars.length ? {
    grid: { left: 10, right: 50, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: v => pct(v / 100) },
    xAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: v => v + '%' } }),
    yAxis: eixo({ type: 'category', data: vars.map(o => o.n), axisLabel: { color: '#9fb3c8', fontSize: 11 } }),
    series: [{ type: 'bar', name: 'Variação', barWidth: 12, data: vars.map(o => ({ value: +(o.v * 100).toFixed(1),
      itemStyle: { color: o.v >= 0 ? grad('rgba(52,211,153,.3)', '#34d399', true) : grad('#fb7185', 'rgba(251,113,133,.3)', true), borderRadius: o.v >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })),
      label: { show: true, position: 'right', color: '#c7d3e4', fontSize: 10.5, formatter: p => pct(p.value / 100) } }]
  } : null);

  // mensal fat x positivação
  const ser = [];
  ph.anos.forEach((ano, i) => {
    const atual = i === ph.anos.length - 1, cor = atual ? COR.green : COR.violet;
    ser.push({ name: `Faturamento ${ano}`, type: 'bar', data: ph.meses.map(m => g('fat', ano, m)), itemStyle: { color: atual ? grad('#34d399', 'rgba(52,211,153,.2)') : 'rgba(167,139,250,.3)', borderRadius: [5, 5, 0, 0] } });
    ser.push({ name: `Positivação ${ano}`, type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 8, data: ph.meses.map(m => g('pos', ano, m)), lineStyle: { width: 2.5, color: atual ? COR.cyan : COR.pink, type: atual ? 'solid' : 'dashed' }, itemStyle: { color: atual ? COR.cyan : COR.pink } });
  });
  chart('chPredMensal', {
    legend: legenda({ type: 'scroll' }), grid: { left: 10, right: 10, top: 40, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', formatter: ps => ps[0].axisValue + '<br>' + ps.map(p => `${p.marker}${p.seriesName}: <b>${p.seriesName.startsWith('Fat') ? brl(p.value) : nf(p.value)}</b>`).join('<br>') },
    xAxis: eixo({ type: 'category', data: ph.meses.map(m => MES_NOME[m]) }),
    yAxis: [eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }), eixo({ type: 'value', splitLine: { show: false }, axisLabel: { color: '#7f93ad' } })],
    series: ser
  });

  // treemap
  $('#tagPredTree').textContent = a;
  chart('chPredTree', {
    tooltip: { formatter: p => `${p.name}<br><b>${brl(p.value)}</b> (${nf(p.value / fat * 100, 1)}%)` },
    series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, width: '100%', height: '100%', top: 0, left: 0,
      itemStyle: { borderColor: '#0b1220', borderWidth: 3, gapWidth: 3, borderRadius: 6 },
      label: { show: true, formatter: p => `{n|${p.name}}\n{v|${brlC(p.value)}}`, rich: { n: { fontSize: 11, color: '#fff', fontWeight: 600 }, v: { fontSize: 11, color: 'rgba(255,255,255,.75)', padding: [4, 0, 0, 0] } } },
      data: secoes.filter(o => o.a > 0).sort((x, y) => y.a - x.a).map((o, i) => ({ name: o.n, value: o.a, itemStyle: { color: grad(alpha(PALETA[i % PALETA.length], .85), alpha(PALETA[i % PALETA.length], .45)) } }))
    }]
  });

  // heatmap
  const sh = secoes.slice().reverse();
  const hd = []; let mx = 0;
  sh.forEach((o, yi) => ph.meses.forEach((m, xi) => { const v = g('fat', a, m, { secao: o.s }); if (v != null) { hd.push([xi, yi, v]); mx = Math.max(mx, v); } }));
  chart('chPredHeat', {
    grid: { left: 10, right: 20, top: 10, bottom: 60, containLabel: true },
    tooltip: { formatter: p => `${sh[p.value[1]].n} · ${MES_NOME[ph.meses[p.value[0]]]}<br><b>${brl(p.value[2])}</b>` },
    xAxis: eixo({ type: 'category', data: ph.meses.map(m => `${MES_NOME[m]}/${a}`), splitArea: { show: false } }),
    yAxis: eixo({ type: 'category', data: sh.map(o => o.n), inverse: true, axisLabel: { color: '#9fb3c8', fontSize: 11 } }),
    visualMap: { min: 0, max: mx || 1, calculable: true, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 260, textStyle: { color: '#8193ab' },
      inRange: { color: ['#0b1a2e', '#0e4d6e', '#0891b2', '#22d3ee', '#a78bfa', '#f0abfc'] }, formatter: v => brlC(v) },
    series: [{ type: 'heatmap', data: hd, itemStyle: { borderColor: '#0b1220', borderWidth: 2, borderRadius: 4 },
      label: { show: true, color: '#e6eefb', fontSize: 10, formatter: p => p.value[2] >= 1000 ? nf(p.value[2] / 1000, 1) + 'k' : nf(p.value[2]) },
      emphasis: { itemStyle: { shadowBlur: 12, shadowColor: 'rgba(34,211,238,.6)' } } }]
  });

  // tabela
  const linhas = membros(ph, 'secao').map(s => {
    const fa = g('fat', a, 'Total', { secao: s }), fb = b ? g('fat', b, 'Total', { secao: s }) : null;
    return { 'Seção': curto(s), [`Fat. ${b || ''}`]: fb, [`Fat. ${a}`]: fa, 'Variação': varPct(fa, fb), 'Positivação': g('pos', a, 'Total', { secao: s }),
      'Caixas': g('cx', a, 'Total', { secao: s }), 'Mix': g('mix', a, 'Total', { secao: s }), 'Part. %': fa && fat ? fa / fat : null };
  });
  tabela($('#tbPred'), linhas, {
    fmt: { [`Fat. ${b || ''}`]: brl, [`Fat. ${a}`]: brl, 'Variação': v => `<span class="${v >= 0 ? 'pos' : 'neg'}">${pct(v)}</span>`, 'Positivação': nf, 'Caixas': v => nf(v, 1), 'Mix': nf, 'Part. %': v => nf(v * 100, 1) + '%' },
    ordem: `Fat. ${a}`
  });
}

/* =====================================================================
   CAMIL
   ===================================================================== */
function renderCamil() {
  const cm = R.camil;
  if (!cm) { $('#kpiCamil').innerHTML = '<div class="card">Relatório da Camil não encontrado.</div>'; return; }
  const a = cm.ano, ms = cm.meses;
  const fat = val(cm, {}, a, 'Total', 'fat'), pos = val(cm, {}, a, 'Total', 'pos'), cx = val(cm, {}, a, 'Total', 'cx'), mix = val(cm, {}, a, 'Total', 'mix');
  const deptos = membros(cm, 'depto');
  const ultimo = ms[ms.length - 1], penult = ms[ms.length - 2];
  const fU = val(cm, {}, a, ultimo, 'fat'), fP = penult ? val(cm, {}, a, penult, 'fat') : null;

  renderKpis($('#kpiCamil'), [
    { label: `Faturamento ${a}`, valor: brlC(fat), sub: mesesTxt(ms), cor: COR.cyan, spark: { id: 'spC1', cor: COR.cyan, data: ms.map(m => val(cm, {}, a, m, 'fat') || 0) } },
    { label: `Faturamento ${MES_NOME[ultimo] || ''}`, valor: brlC(fU), delta: varPct(fU, fP), sub: penult ? `vs ${MES_NOME[penult]}` : '', cor: COR.blue },
    { label: 'Positivação', valor: nf(pos), sub: 'clientes no período', cor: COR.violet, spark: { id: 'spC2', cor: COR.violet, data: ms.map(m => val(cm, {}, a, m, 'pos') || 0) } },
    { label: 'Caixas vendidas', valor: nf(cx), sub: `${nf(cx / ms.length)} / mês`, cor: COR.amber },
    { label: 'Mix de produtos', valor: nf(mix), sub: 'SKUs diferentes', cor: COR.pink },
    { label: 'Ticket médio', valor: brl(fat && pos ? fat / pos : null), sub: 'por cliente positivado', cor: COR.green },
  ]);

  // sunburst
  const sun = deptos.map((d, i) => ({
    name: curto(d), itemStyle: { color: PALETA[i % PALETA.length] },
    children: membros(cm, 'secao', { depto: d }).map(s => ({ name: curto(s), value: +somaPor(cm, 'rca', { depto: d, secao: s }, a, 'Total', 'fat').toFixed(2) })).filter(o => o.value > 0)
  }));
  chart('chCamilSun', {
    tooltip: { formatter: p => `${p.name}<br><b>${brl(p.value)}</b>` },
    series: [{ type: 'sunburst', data: sun, radius: ['14%', '95%'], sort: 'desc', itemStyle: { borderColor: '#0b1220', borderWidth: 2, borderRadius: 4 },
      label: { color: '#fff', fontSize: 10, minAngle: 8 },
      levels: [{}, { r0: '14%', r: '45%', label: { rotate: 'tangential', fontSize: 11, fontWeight: 600 } }, { r0: '45%', r: '95%', label: { align: 'right', fontSize: 9.5 }, itemStyle: { opacity: .8 } }] }]
  });

  // mensal por depto
  chart('chCamilMensal', {
    legend: legenda({ type: 'scroll' }), grid: { left: 10, right: 10, top: 40, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => ps[0].axisValue + '<br>' + ps.map(p => `${p.marker}${p.seriesName}: <b>${p.seriesName === 'Positivação' ? nf(p.value) : brl(p.value)}</b>`).join('<br>') },
    xAxis: eixo({ type: 'category', data: ms.map(m => `${MES_NOME[m]}/${a}`) }),
    yAxis: [eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }), eixo({ type: 'value', splitLine: { show: false } })],
    series: [
      ...deptos.map((d, i) => ({ name: curto(d), type: 'bar', stack: 'd', barWidth: '42%', data: ms.map(m => +somaPor(cm, 'rca', { depto: d }, a, m, 'fat').toFixed(2)),
        itemStyle: { color: grad(PALETA[i % PALETA.length], alpha(PALETA[i % PALETA.length], .35)), borderRadius: i === deptos.length - 1 ? [5, 5, 0, 0] : 0 } })),
      { name: 'Positivação', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 9, data: ms.map(m => val(cm, {}, a, m, 'pos')), lineStyle: { width: 3, color: COR.amber, shadowColor: COR.amber, shadowBlur: 10 }, itemStyle: { color: COR.amber } }
    ]
  });

  // top seções
  const secs = [];
  deptos.forEach(d => membros(cm, 'secao', { depto: d }).forEach(s => secs.push({ n: curto(s), d: curto(d), v: somaPor(cm, 'rca', { depto: d, secao: s }, a, 'Total', 'fat') })));
  secs.sort((x, y) => y.v - x.v);
  const topS = secs.slice(0, 12).reverse();
  const corDep = Object.fromEntries(deptos.map((d, i) => [curto(d), PALETA[i % PALETA.length]]));
  chart('chCamilSecoes', {
    grid: { left: 10, right: 70, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => `${ps[0].name}<br>${topS[ps[0].dataIndex].d}<br><b>${brl(ps[0].value)}</b>` },
    xAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: topS.map(o => o.n), axisLabel: { color: '#9fb3c8', fontSize: 11 } }),
    series: [{ type: 'bar', barWidth: 14, data: topS.map(o => ({ value: +o.v.toFixed(2), itemStyle: { color: grad(alpha(corDep[o.d], .3), corDep[o.d], true), borderRadius: [0, 5, 5, 0] } })),
      label: { show: true, position: 'right', color: '#c7d3e4', fontSize: 10.5, formatter: p => brlC(p.value) } }]
  });

  // rca x depto
  const rcas = membros(cm, 'rca').map(c => ({ c, t: val(cm, { rca: c }, a, 'Total', 'fat') || 0 })).sort((x, y) => x.t - y.t);
  chart('chCamilRca', {
    legend: legenda({ type: 'scroll' }), grid: { left: 10, right: 20, top: 36, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl },
    xAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: rcas.map(o => nomeRca(o.c)) }),
    series: deptos.map((d, i) => ({ name: curto(d), type: 'bar', stack: 'r', barWidth: 13, data: rcas.map(o => val(cm, { rca: o.c, depto: d }, a, 'Total', 'fat') || 0),
      itemStyle: { color: PALETA[i % PALETA.length], borderRadius: i === deptos.length - 1 ? [0, 4, 4, 0] : 0 } }))
  });
}

/* =====================================================================
   VENDEDORES
   ===================================================================== */
let filtroMarca = 'todas', rcaSel = null;
function dadosRca() {
  const pr = R.predRca, cm = R.camil;
  const usaP = filtroMarca !== 'Camil' && pr, usaC = filtroMarca !== 'Predilecta' && cm;
  const rcas = uniq([...(usaP ? membros(pr, 'rca') : []), ...(usaC ? membros(cm, 'rca') : [])]);
  return rcas.map(c => {
    const fp = usaP ? val(pr, { rca: c }, pr.ano, 'Total', 'fat') || 0 : 0, fc = usaC ? val(cm, { rca: c }, cm.ano, 'Total', 'fat') || 0 : 0;
    const pp = usaP ? val(pr, { rca: c }, pr.ano, 'Total', 'pos') || 0 : 0, pc = usaC ? val(cm, { rca: c }, cm.ano, 'Total', 'pos') || 0 : 0;
    const xp = usaP ? val(pr, { rca: c }, pr.ano, 'Total', 'cx') || 0 : 0, xc = usaC ? val(cm, { rca: c }, cm.ano, 'Total', 'cx') || 0 : 0;
    const mp = usaP ? val(pr, { rca: c }, pr.ano, 'Total', 'mix') || 0 : 0, mc = usaC ? val(cm, { rca: c }, cm.ano, 'Total', 'mix') || 0 : 0;
    return { c, fp, fc, t: fp + fc, pp, pc, pos: Math.max(pp, pc), cx: xp + xc, mix: mp + mc, tk: (fp + fc) / Math.max(pp, pc, 1) };
  }).sort((x, y) => y.t - x.t);
}

function renderVendedores() {
  const lista = dadosRca();
  const busca = ($('#buscaRca').value || '').toLowerCase();
  const max = Math.max(...lista.map(o => o.t), 1);
  const vis = lista.filter(o => nomeRca(o.c).toLowerCase().includes(busca));
  const colP = filtroMarca !== 'Camil', colC = filtroMarca !== 'Predilecta';

  $('#tbRca').innerHTML = `<table><thead><tr><th class="l">Vendedor</th>${colP ? '<th>Predilecta</th>' : ''}${colC ? '<th>Camil</th>' : ''}<th>Total</th><th class="l">Participação</th><th>Positiv.</th><th>Ticket</th></tr></thead><tbody>${
    vis.map(o => { const r = lista.indexOf(o) + 1; return `<tr class="click ${o.c === rcaSel ? 'sel' : ''}" data-rca="${o.c}">
      <td><span class="rank ${r <= 3 ? 'r' + r : ''}">${r}</span>${nomeRcaCod(o.c)}</td>
      ${colP ? `<td>${brl(o.fp)}</td>` : ''}${colC ? `<td>${brl(o.fc)}</td>` : ''}<td><b>${brl(o.t)}</b></td>
      <td class="bar-cell"><div class="b" style="width:${(o.t / max * 100 * .8).toFixed(1)}%"></div></td>
      <td>${nf(o.pos)}</td><td>${brl(o.tk)}</td></tr>`; }).join('')
  }</tbody></table>`;
  $('#tbRca').querySelectorAll('tr[data-rca]').forEach(tr => tr.addEventListener('click', () => { selecionarRca(tr.dataset.rca); $('#rcaDetail').scrollIntoView({ behavior: 'smooth' }); }));

  // Botões rápidos de seleção de vendedor (pills)
  const pillsEl = $('#pillsRca');
  if (pillsEl) {
    pillsEl.innerHTML = lista.map((o, idx) => `<button class="rca-pill ${o.c === rcaSel ? 'on' : ''}" data-rca="${o.c}"><span>#${idx + 1} ${nomeRca(o.c)}</span><span class="cod">RCA ${o.c}</span></button>`).join('');
    pillsEl.querySelectorAll('button[data-rca]').forEach(b => b.addEventListener('click', () => selecionarRca(b.dataset.rca)));
  }

  // scatter
  const mxCx = Math.max(...lista.map(o => o.cx), 1);
  chart('chRcaScatter', lista.length ? {
    grid: { left: 10, right: 30, top: 20, bottom: 30, containLabel: true },
    tooltip: { formatter: p => `<b>${nomeRca(p.data[3])}</b><br>Faturamento: ${brl(p.data[1])}<br>Positivação: ${nf(p.data[0])}<br>Caixas: ${nf(p.data[2], 1)}` },
    xAxis: eixo({ type: 'value', name: 'Clientes positivados', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#7f93ad' } }),
    yAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    series: [{ type: 'scatter', data: lista.map(o => [o.pos, o.t, o.cx, o.c]), symbolSize: d => 12 + Math.sqrt(d[2] / mxCx) * 42,
      itemStyle: { color: new echarts.graphic.RadialGradient(.4, .3, 1, [{ offset: 0, color: 'rgba(34,211,238,.95)' }, { offset: 1, color: 'rgba(167,139,250,.35)' }]), borderColor: 'rgba(34,211,238,.8)', borderWidth: 1, shadowBlur: 14, shadowColor: 'rgba(34,211,238,.4)' },
      label: { show: true, formatter: p => p.data[3], color: '#fff', fontSize: 10, fontWeight: 600 },
      emphasis: { focus: 'self', itemStyle: { shadowBlur: 25 } } }]
  } : null);

  // heatmap rca x mês (consolidado)
  const pr = R.predRca, cm = R.camil;
  const usaP = colP && pr, usaC = colC && cm;
  const meses = ordMes(uniq([...(usaP ? pr.meses : []), ...(usaC ? cm.meses : [])]));
  const ord = lista.slice(0, 25);
  const hd = []; let mx = 0;
  ord.forEach((o, yi) => meses.forEach((m, xi) => {
    const v = (usaP ? val(pr, { rca: o.c }, pr.ano, m, 'fat') || 0 : 0) + (usaC ? val(cm, { rca: o.c }, cm.ano, m, 'fat') || 0 : 0);
    if (v) { hd.push([xi, yi, +v.toFixed(2)]); mx = Math.max(mx, v); }
  }));
  chart('chRcaHeat', hd.length ? {
    grid: { left: 10, right: 20, top: 10, bottom: 60, containLabel: true },
    tooltip: { formatter: p => `${nomeRca(ord[p.value[1]].c)} · ${MES_NOME[meses[p.value[0]]]}<br><b>${brl(p.value[2])}</b>` },
    xAxis: eixo({ type: 'category', data: meses.map(m => MES_NOME[m]) }),
    yAxis: eixo({ type: 'category', data: ord.map(o => nomeRca(o.c)), inverse: true }),
    visualMap: { min: 0, max: mx, calculable: true, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 260, textStyle: { color: '#8193ab' },
      inRange: { color: ['#0b1a2e', '#0e4d6e', '#0891b2', '#22d3ee', '#a78bfa', '#f0abfc'] }, formatter: v => brlC(v) },
    series: [{ type: 'heatmap', data: hd, itemStyle: { borderColor: '#0b1220', borderWidth: 2, borderRadius: 4 },
      label: { show: true, color: '#e6eefb', fontSize: 10, formatter: p => nf(p.value[2] / 1000, 1) + 'k' } }]
  } : null);

  // seletor
  const sel = $('#selRca');
  const todos = dadosRca.call(null);
  sel.innerHTML = todos.map((o, i) => `<option value="${o.c}">#${i + 1} · ${nomeRcaCod(o.c)} — ${brlC(o.t)}</option>`).join('');
  if (!rcaSel || !todos.some(o => o.c === rcaSel)) rcaSel = todos[0]?.c || null;
  if (rcaSel) { sel.value = rcaSel; renderDetalheRca(); }
}

function selecionarRca(c) {
  rcaSel = c;
  $('#selRca').value = c;
  document.querySelectorAll('#tbRca tr[data-rca]').forEach(tr => tr.classList.toggle('sel', tr.dataset.rca === c));
  document.querySelectorAll('#pillsRca button[data-rca]').forEach(b => b.classList.toggle('on', b.dataset.rca === c));
  renderDetalheRca();
}

function renderDetalheRca() {
  const c = rcaSel, pr = R.predRca, cm = R.camil;
  if (!c) return;
  const lista = dadosRca(), o = lista.find(x => x.c === c);
  if (!o) return;
  const pos = lista.indexOf(o) + 1;
  $('#rcaNome').innerHTML = `${nomeRca(c)} <small>Código RCA ${c} · #${pos} de ${lista.length} no ranking</small>`;
  const media = k => lista.reduce((s, x) => s + x[k], 0) / lista.length;

  renderKpis($('#kpiRca'), [
    { label: 'Faturamento total', valor: brlC(o.t), delta: varPct(o.t, media('t')), sub: 'vs média da equipe', cor: 'var(--grad)' },
    { label: 'Predilecta', valor: brlC(o.fp), sub: `${nf(o.pp)} clientes`, cor: COR.green },
    { label: 'Camil', valor: brlC(o.fc), sub: `${nf(o.pc)} clientes`, cor: COR.cyan },
    { label: 'Caixas', valor: nf(o.cx, 1), delta: varPct(o.cx, media('cx')), sub: 'vs média', cor: COR.amber },
    { label: 'Ticket médio', valor: brl(o.tk), delta: varPct(o.tk, media('tk')), sub: 'vs média', cor: COR.pink },
  ]);

  const usaP = filtroMarca !== 'Camil' && pr, usaC = filtroMarca !== 'Predilecta' && cm;
  const meses = ordMes(uniq([...(usaP ? pr.meses : []), ...(usaC ? cm.meses : [])]));
  chart('chRcaMensal', {
    legend: legenda(), grid: { left: 10, right: 10, top: 36, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl },
    xAxis: eixo({ type: 'category', data: meses.map(m => MES_NOME[m]) }), yAxis: eixo({ type: 'value', axisLabel: { color: '#7f93ad', formatter: brlC } }),
    series: [
      ...(usaP ? [{ name: 'Predilecta', type: 'bar', stack: 'm', barWidth: '45%', data: meses.map(m => val(pr, { rca: c }, pr.ano, m, 'fat')), itemStyle: { color: grad('#34d399', 'rgba(52,211,153,.3)') } }] : []),
      ...(usaC ? [{ name: 'Camil', type: 'bar', stack: 'm', data: meses.map(m => val(cm, { rca: c }, cm.ano, m, 'fat')), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.3)'), borderRadius: [5, 5, 0, 0] } }] : [])
    ]
  });

  const secs = [];
  if (usaP) membros(pr, 'secao', { rca: c }).forEach(s => secs.push({ name: curto(s), value: val(pr, { rca: c, secao: s }, pr.ano, 'Total', 'fat') || 0 }));
  if (usaC) membros(cm, 'secao', { rca: c }).forEach(s => {
    const d = membros(cm, 'depto', { rca: c, secao: s })[0];
    secs.push({ name: curto(s), value: val(cm, { rca: c, depto: d, secao: s }, cm.ano, 'Total', 'fat') || 0 });
  });
  secs.sort((x, y) => y.value - x.value);
  const topS = secs.slice(0, 9); const resto = secs.slice(9).reduce((s, x) => s + x.value, 0);
  if (resto > 0) topS.push({ name: 'Outras', value: resto });
  chart('chRcaSecoes', topS.length ? {
    tooltip: { trigger: 'item', formatter: p => `${p.marker}${p.name}<br><b>${brl(p.value)}</b> (${nf(p.percent, 1)}%)` },
    series: [{ type: 'pie', radius: ['22%', '62%'], roseType: 'radius', itemStyle: { borderRadius: 6, borderColor: '#0b1220', borderWidth: 2 },
      label: { color: '#c7d3e4', fontSize: 10, width: 95, overflow: 'break' }, labelLine: { length: 6, length2: 8, lineStyle: { color: 'rgba(120,190,255,.3)' } }, data: topS.map(x => ({ ...x, value: +x.value.toFixed(2) })) }]
  } : null);

  const ind = [['Faturamento', 't'], ['Positivação', 'pos'], ['Caixas', 'cx'], ['Mix', 'mix'], ['Ticket', 'tk']];
  const maxes = ind.map(([, k]) => Math.max(...lista.map(x => x[k]), 1));
  chart('chRcaRadar', {
    legend: legenda({ top: 'bottom' }),
    tooltip: {},
    radar: { indicator: ind.map(([n], i) => ({ name: n, max: 100 })), radius: '52%', center: ['50%', '46%'], axisName: { color: '#8193ab', fontSize: 10.5 },
      splitLine: { lineStyle: { color: 'rgba(120,190,255,.12)' } }, splitArea: { areaStyle: { color: ['rgba(34,211,238,.02)', 'rgba(34,211,238,.05)'] } }, axisLine: { lineStyle: { color: 'rgba(120,190,255,.12)' } } },
    series: [{ type: 'radar', symbolSize: 5, data: [
      { name: 'Média', value: ind.map(([, k], i) => +(media(k) / maxes[i] * 100).toFixed(1)), lineStyle: { color: COR.violet, type: 'dashed' }, itemStyle: { color: COR.violet }, areaStyle: { color: 'rgba(167,139,250,.12)' } },
      { name: 'Vendedor', value: ind.map(([, k], i) => +(o[k] / maxes[i] * 100).toFixed(1)), lineStyle: { color: COR.cyan, width: 2.5 }, itemStyle: { color: COR.cyan }, areaStyle: { color: 'rgba(34,211,238,.28)' } }
    ] }]
  });

  // Tabela detalhada de todas as seções/departamentos vendidos pelo RCA selecionado
  const rowsSec = [];
  if (usaP) {
    membros(pr, 'secao', { rca: c }).forEach(s => {
      const f = val(pr, { rca: c, secao: s }, pr.ano, 'Total', 'fat') || 0;
      if (!f) return;
      const obj = { 'Marca': 'Predilecta', 'Departamento': 'PREDILECTA', 'Seção': curto(s) };
      meses.forEach(m => { obj[MES_NOME[m]] = val(pr, { rca: c, secao: s }, pr.ano, m, 'fat'); });
      obj['Total'] = f;
      obj['Part. %'] = o.t ? f / o.t : 0;
      obj['Positivação'] = val(pr, { rca: c, secao: s }, pr.ano, 'Total', 'pos');
      obj['Caixas'] = val(pr, { rca: c, secao: s }, pr.ano, 'Total', 'cx');
      obj['Mix'] = val(pr, { rca: c, secao: s }, pr.ano, 'Total', 'mix');
      rowsSec.push(obj);
    });
  }
  if (usaC) {
    membros(cm, 'depto', { rca: c }).forEach(d => {
      membros(cm, 'secao', { rca: c, depto: d }).forEach(s => {
        const f = val(cm, { rca: c, depto: d, secao: s }, cm.ano, 'Total', 'fat') || 0;
        if (!f) return;
        const obj = { 'Marca': 'Camil', 'Departamento': curto(d), 'Seção': curto(s) };
        meses.forEach(m => { obj[MES_NOME[m]] = val(cm, { rca: c, depto: d, secao: s }, cm.ano, m, 'fat'); });
        obj['Total'] = f;
        obj['Part. %'] = o.t ? f / o.t : 0;
        obj['Positivação'] = val(cm, { rca: c, depto: d, secao: s }, cm.ano, 'Total', 'pos');
        obj['Caixas'] = val(cm, { rca: c, depto: d, secao: s }, cm.ano, 'Total', 'cx');
        obj['Mix'] = val(cm, { rca: c, depto: d, secao: s }, cm.ano, 'Total', 'mix');
        rowsSec.push(obj);
      });
    });
  }
  const fmtSec = { 'Total': brl, 'Part. %': v => nf(v * 100, 1) + '%', 'Positivação': nf, 'Caixas': v => nf(v, 1), 'Mix': nf };
  meses.forEach(m => { fmtSec[MES_NOME[m]] = brl; });
  tabela($('#tbRcaSecoes'), rowsSec, { fmt: fmtSec, ordem: 'Total', esquerda: ['Marca', 'Departamento', 'Seção'] });
}

/* =====================================================================
   FONTES
   ===================================================================== */
function renderFontes() {
  $('#tagOrigem').textContent = D.origem || '';
  tabela($('#tbFontes'), D.relatorios.map(r => ({
    'Arquivo': r.arquivo, 'Marca': r.marca, 'Dimensões': r.dimLabels.join(' › '), 'Anos': r.anos.join(', '),
    'Meses': mesesTxt(r.meses), 'Linhas': r.linhas.length, 'Modificado em': r.modificado
  })), { fmt: { 'Linhas': nf }, esquerda: ['Arquivo', 'Marca', 'Dimensões', 'Anos', 'Meses', 'Modificado em'] });
}

/* ---------------- tabela ordenável ---------------- */
function tabela(el, linhas, { fmt = {}, ordem = null, esquerda = [] } = {}) {
  if (!linhas.length) { el.innerHTML = '<div class="empty">Sem dados</div>'; return; }
  const cols = Object.keys(linhas[0]);
  let sortCol = ordem, asc = false;
  const draw = () => {
    const rows = linhas.slice();
    if (sortCol) rows.sort((a, b) => { const x = a[sortCol], y = b[sortCol]; const r = typeof x === 'number' || typeof y === 'number' ? (x ?? -Infinity) - (y ?? -Infinity) : String(x).localeCompare(String(y), 'pt-BR'); return asc ? r : -r; });
    el.innerHTML = `<table><thead><tr>${cols.map(c => `<th data-c="${c}" class="${esquerda.includes(c) || c === cols[0] ? 'l' : ''} ${c === sortCol ? 'sorted' + (asc ? ' asc' : '') : ''}">${c}</th>`).join('')}</tr></thead><tbody>${
      rows.map(r => `<tr>${cols.map(c => `<td class="${esquerda.includes(c) ? 'l' : ''}">${fmt[c] ? (r[c] == null ? '—' : fmt[c](r[c])) : (r[c] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    el.querySelectorAll('th').forEach(th => th.addEventListener('click', () => { const c = th.dataset.c; asc = sortCol === c ? !asc : false; sortCol = c; draw(); }));
  };
  draw();
}

/* ---------------- navegação ---------------- */
const PAGINAS = {
  geral: ['Visão Geral', 'Resumo consolidado de vendas por marca e equipe', renderGeral],
  predilecta: ['Predilecta', 'Desempenho por seção e comparativo ano a ano', renderPredilecta],
  camil: ['Camil', 'Departamentos, seções e vendedores', renderCamil],
  vendedores: ['Vendedores (RCA)', 'Ranking, eficiência e perfil individual da equipe', renderVendedores],
  fontes: ['Fontes de Dados', 'Planilhas do WinThor que alimentam o dashboard', renderFontes],
};
const renderizadas = new Set();
function irPara(p) {
  if (!PAGINAS[p]) p = 'geral';
  document.querySelectorAll('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.page === p));
  document.querySelectorAll('.page').forEach(s => s.classList.toggle('active', s.id === 'pg-' + p));
  $('#pageTitle').textContent = PAGINAS[p][0];
  $('#pageSub').textContent = PAGINAS[p][1];
  if (!renderizadas.has(p)) { PAGINAS[p][2](); renderizadas.add(p); }
  requestAnimationFrame(() => Object.values(charts).forEach(c => c.resize()));
}
window.addEventListener('hashchange', () => irPara(location.hash.slice(1)));

/* ---------------- eventos ---------------- */
document.querySelectorAll('#segMarca button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#segMarca button').forEach(x => x.classList.toggle('on', x === b));
  filtroMarca = b.dataset.v; renderVendedores();
}));
$('#buscaRca').addEventListener('input', renderVendedores);
$('#selRca').addEventListener('change', e => selecionarRca(e.target.value));

function toast(msg, ms = 4000) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms); }
$('#btnAtualizar').addEventListener('click', async () => {
  const b = $('#btnAtualizar');
  if (location.protocol === 'file:') { toast('Para atualizar pelo botão, abra o dashboard pelo <b>iniciar-dashboard.bat</b> (servidor local).'); return; }
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  b.classList.add('loading'); b.disabled = true;
  if (isLocal) {
    try {
      const r = await fetch('/api/atualizar', { method: 'POST' });
      const j = await r.json();
      if (j.ok) { toast('✔ Planilhas lidas e nuvem atualizada! Recarregando...'); setTimeout(() => location.reload(), 900); }
      else toast('Erro ao atualizar:<br><pre style="white-space:pre-wrap;font-size:11px">' + (j.log || '') + '</pre>', 9000);
    } catch (e) {
      toast('Servidor local desligado. Abra o <b>iniciar-dashboard.bat</b> para ler novas planilhas.');
    } finally { b.classList.remove('loading'); b.disabled = false; }
  } else {
    try {
      const r = await fetch(`data/dados.js?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('Falha ao buscar dados');
      const txt = await r.text();
      const m = txt.match(/"geradoEm"\s*:\s*"([^"]+)"/);
      const novoGerado = m ? m[1] : null;
      if (novoGerado && novoGerado !== D.geradoEm) {
        toast('✔ Novos dados encontrados na nuvem! Recarregando...');
      } else {
        toast('✔ Dados sincronizados com a nuvem! Recarregando...');
      }
      setTimeout(() => {
        const url = new URL(location.href);
        url.searchParams.set('v', Date.now());
        location.replace(url.toString());
      }, 800);
    } catch (e) {
      toast('Não foi possível verificar atualizações na nuvem agora.');
      b.classList.remove('loading'); b.disabled = false;
    }
  }
});

setInterval(() => { $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }, 1000);
if (D.geradoEm) { const [d, h] = D.geradoEm.split(' '); $('#geradoEm').textContent = d.split('-').reverse().join('/') + ' às ' + h.slice(0, 5); }

// Verifica link público da internet (GitHub Pages 24h)
const LINK_NUVEM = 'https://ArgonBlank.github.io/argon-dashboard/';
{
  const btn = $('#btnShare');
  if (btn) {
    btn.style.display = 'inline-flex';
    btn.dataset.url = LINK_NUVEM;
    $('#txtOnline').textContent = 'Online 24h · Copiar link do supervisor';
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.url);
      toast(`✔ Link fixo 24h copiado:<br><b>${btn.dataset.url}</b>`, 6000);
    });
  }
}

{
  const p = R.predHist || R.predRca, c = R.camil;
  $('#chipPeriodo').textContent = [p ? `Predilecta ${mesesTxt(p.meses)}/${p.ano}` : null, c ? `Camil ${mesesTxt(c.meses)}/${c.ano}` : null].filter(Boolean).join(' · ') || 'Sem dados';
}
if (!D.relatorios.length) toast('Nenhum dado carregado. Rode o <b>atualizar-dados.ps1</b>.', 8000);
irPara(location.hash.slice(1) || 'geral');
})();
