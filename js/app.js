/* =====================================================================
   ARGON · Painel de Metas e Vendas (v2)
   Lê window.DADOS (gerado por atualizar-dados.ps1) e renderiza o painel.
   ===================================================================== */
(() => {
'use strict';

const D = window.DADOS || {};
const COR = {
  cyan: '#22d3ee', violet: '#a78bfa', green: '#34d399',
  pink: '#f472b6', amber: '#fbbf24', red: '#fb7185',
  blue: '#60a5fa', teal: '#2dd4bf'
};
const PALETA = [COR.cyan, COR.violet, COR.green, COR.pink, COR.amber, COR.blue, COR.red, COR.teal, '#818cf8', '#f97316', '#4ade80', '#e879f9'];
const MES_NOME = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MES_CURTO = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/* ---------------- utilidades ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const nf = (v, d = 0) => {
  if (v == null || isNaN(v)) return '—';
  const dig = (typeof d === 'number' && isFinite(d)) ? Math.max(0, Math.min(20, Math.trunc(d))) : 0;
  return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: dig, maximumFractionDigits: dig });
};
const brl = v => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = v => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brlC = v => {
  if (v == null || isNaN(v)) return '—';
  const a = Math.abs(v), sig = v < 0 ? '-' : '';
  if (a >= 1e6) return sig + 'R$ ' + nf(a / 1e6, 2) + ' mi';
  if (a >= 1e3) return sig + 'R$ ' + nf(a / 1e3, 1) + ' mil';
  return sig + 'R$ ' + nf(a, 0);
};
const pct = (v, signed = false) => {
  if (v == null || !isFinite(v)) return '—';
  return (signed && v > 0 ? '+' : '') + nf(v * 100, 1) + '%';
};
const varPct = (a, b) => (a == null || !b) ? null : (a - b) / b;
const fmtData = iso => iso && iso.length >= 10 ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : (iso || '—');
const fmtDataFull = iso => iso && iso.length >= 10 ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : (iso || '—');
const fmtPeriodo = pk => {
  if (!pk) return '—';
  const [y, m] = pk.split('-').map(Number);
  return `${MES_NOME[m] || m} / ${y}`;
};
const fmtPeriodoCurto = pk => {
  if (!pk) return '—';
  const [y, m] = pk.split('-').map(Number);
  return `${MES_CURTO[m] || m}/${y}`;
};
const corMeta = p => {
  if (p == null || !isFinite(p)) return COR.violet;
  if (p >= 1) return COR.green;
  if (p >= 0.8) return COR.cyan;
  if (p >= 0.6) return COR.amber;
  return COR.red;
};
const clsMeta = p => {
  if (p == null || !isFinite(p)) return 'muted';
  if (p >= 1) return 'ok';
  if (p >= 0.8) return 'info';
  if (p >= 0.6) return 'warn';
  return 'danger';
};
const progHTML = (p, showPct = true) => {
  if (p == null || !isFinite(p)) return '<span class="muted">—</span>';
  const cor = corMeta(p);
  const w = Math.max(0, Math.min(100, p * 100));
  return `<span class="prog-wrap"><span class="prog-bar"><span style="width:${w.toFixed(1)}%;background:${cor}"></span></span>${showPct ? `<b style="color:${cor}">${nf(p * 100, 1)}%</b>` : ''}</span>`;
};

/* ---------------- índices de metadados ---------------- */
const SUP = D.supervisor || { cod: '342', rcaCod: '133', nome: 'Supervisor Roberto', metaTotal: 0, metasPorDep: {} };
const IND_LISTA = D.industrias || [];
const IND_MAP = Object.fromEntries(IND_LISTA.map(i => [i.cod, i]));
const DEP_MAP = D.departamentos || {};
const VEND_LISTA = D.vendedores || [];
const VEND_MAP = Object.fromEntries(VEND_LISTA.map(v => [v.cod, v]));
const PERIODOS = D.periodosLista || [];

const nomeDep = cod => {
  if (IND_MAP[cod]) return IND_MAP[cod].nome;
  if (DEP_MAP[cod]) return DEP_MAP[cod].nome;
  return `Dep. ${cod}`;
};
const depNaMeta = cod => !!IND_MAP[cod] || !!(DEP_MAP[cod] && DEP_MAP[cod].naMeta);
const nomeRca = cod => VEND_MAP[cod] ? VEND_MAP[cod].nome : `RCA ${cod}`;
const isSupRca = cod => !!(VEND_MAP[cod] && VEND_MAP[cod].ehSupervisorRca) || cod === SUP.rcaCod;
const isExtRca = cod => !!(VEND_MAP[cod] && VEND_MAP[cod].ehExterno);

const LOGO_POR_DEP = {
  '101': { src: 'img/industrias/camil-coqueiro.png', alt: 'Camil Coqueiro' },
  '129': { src: 'img/industrias/camil-uniao.png', alt: 'Camil União' },
  '62':  { src: 'img/industrias/predilecta.png', alt: 'Predilecta' },
  '139': { src: 'img/industrias/melitta.png', alt: 'Melitta' },
  '143': { src: 'img/industrias/magro.png', alt: 'Magro' },
  '109': { src: 'img/industrias/mabel.png', alt: 'Mabel' },
  '117': { src: 'img/industrias/alianca.png', alt: 'Nova Aliança' },
  '148': { src: 'img/industrias/soin-secar.png', alt: 'Soin Secar' },
  '76':  { src: 'img/industrias/nadir.png', alt: 'Nadir' },
  '118': { src: 'img/industrias/dover-roll.png', alt: 'Dover Roll' },
  '40':  { src: 'img/industrias/pepsico.png', alt: 'PepsiCo' },
  '149': { src: 'img/industrias/pepsico.png', alt: 'PepsiCo' },
  '194': { src: 'img/industrias/unilever-hc.png', alt: 'Unilever Home Care' },
  '197': { src: 'img/industrias/unilever-nutrition.png', alt: 'Unilever Alimentos' },
  '172': { src: 'img/industrias/pinati.png', alt: 'Pinati', cls: 'badge-pinati' }
};

/* ---------------- estado global ---------------- */
const state = {
  pagina: 'geral',
  periodo: PERIODOS[PERIODOS.length - 1] || null,
  escopo: 'meta',      // 'meta' | 'todos'
  comSupRca: true,     // incluir RCA 133
  indSel: IND_LISTA[0]?.cod || null,
  rcaSel: (VEND_LISTA.find(v => !v.ehExterno) || VEND_LISTA[0])?.cod || null,
  opTab: 'status'
};

function getPer(pk = state.periodo) {
  return pk && D.periodos ? D.periodos[pk] : null;
}
function getPerAnt(pk = state.periodo) {
  if (!pk) return null;
  const [y, m] = pk.split('-');
  const ant = `${Number(y) - 1}-${m}`;
  return D.periodos && D.periodos[ant] ? D.periodos[ant] : null;
}
function rcaPermitido(rca) {
  if (isExtRca(rca)) return false;
  return state.comSupRca || !isSupRca(rca);
}
function depPermitido(dep) {
  return state.escopo === 'todos' || depNaMeta(dep);
}
function globalSetKey() {
  return `${state.escopo === 'meta' ? 'm1' : 'm0'}_${state.comSupRca ? 's1' : 's0'}`;
}

/* ---------------- ECharts ---------------- */
let bootAnimating = false;
const charts = {};
const BASE = {
  backgroundColor: 'transparent',
  textStyle: { color: '#9fb3c8', fontFamily: 'Segoe UI, system-ui, sans-serif' },
  color: PALETA,
  animationDuration: 650, animationEasing: 'cubicOut',
  tooltip: {
    backgroundColor: 'rgba(10,18,32,.96)', borderColor: 'rgba(34,211,238,.38)', borderWidth: 1,
    textStyle: { color: '#e6eefb', fontSize: 12.2 },
    extraCssText: 'box-shadow:0 8px 30px rgba(0,0,0,.55);border-radius:10px;backdrop-filter:blur(6px)'
  }
};
const eixo = (extra = {}) => ({
  axisLine: { lineStyle: { color: 'rgba(120,190,255,.18)' } },
  axisTick: { show: false },
  splitLine: { lineStyle: { color: 'rgba(120,190,255,.07)', type: 'dashed' } },
  ...extra,
  axisLabel: { color: '#8ca0b8', fontSize: 11, hideOverlap: true, ...(extra.axisLabel || {}) }
});
const legenda = (extra = {}) => ({ textStyle: { color: '#9fb3c8', fontSize: 11.5 }, icon: 'roundRect', itemWidth: 11, itemHeight: 7, top: 0, ...extra });
const grad = (c1, c2, horiz = false) => new echarts.graphic.LinearGradient(0, 0, horiz ? 1 : 0, horiz ? 0 : 1, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]);
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

function chart(id, opt) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (!opt) {
    if (charts[id]) { charts[id].dispose(); delete charts[id]; }
    el.innerHTML = '<div class="empty">Sem dados para este gráfico no filtro atual</div>';
    return null;
  }
  let c = charts[id];
  if (!c) {
    el.innerHTML = '';
    c = echarts.init(el, null, { renderer: 'canvas' });
    charts[id] = c;
  }
  const bootOpt = bootAnimating ? {
    animationDuration: 1120,
    animationEasing: 'cubicOut',
    animationDelay: idx => 220 + Math.min(idx * 35, 420)
  } : {};
  c.setOption({ ...BASE, ...bootOpt, ...opt, tooltip: { ...BASE.tooltip, ...(opt.tooltip || {}) } }, true);
  return c;
}
window.addEventListener('resize', () => Object.values(charts).forEach(c => c.resize()));

/* ---------------- KPIs ---------------- */
function renderKpis(el, lista) {
  if (!el) return;
  el.innerHTML = lista.map(k => {
    const badge = k.badge ? `<span class="delta ${k.badge.cls || 'info'}">${k.badge.txt}</span>` : '';
    const prog = k.prog != null ? `<div class="kpi-prog"><div class="kpi-prog-fill" style="width:${Math.max(0, Math.min(100, k.prog * 100)).toFixed(1)}%;background:${k.progCor || corMeta(k.prog)}"></div></div>` : '';
    return `<div class="kpi" style="--accent:${k.cor || 'var(--grad)'}">
      <div class="kpi-l">${k.label}</div>
      <div class="kpi-v">${k.valor}</div>
      <div class="kpi-s">${badge}<span>${k.sub || ''}</span></div>
      ${prog}
    </div>`;
  }).join('');
}

/* ---------------- Tabela ordenável ---------------- */
function tabela(el, linhas, { fmt = {}, ordem = null, ascInicial = false, esquerda = [], wrap = [], onClick = null, rowAttr = null } = {}) {
  if (!el) return;
  if (!linhas || !linhas.length) { el.innerHTML = '<div class="empty">Sem registros para os filtros selecionados</div>'; return; }
  const cols = Object.keys(linhas[0]).filter(c => !c.startsWith('_'));
  let sortCol = ordem, asc = ascInicial;
  const draw = () => {
    const rows = linhas.slice();
    if (sortCol) {
      rows.sort((a, b) => {
        const x = a[sortCol], y = b[sortCol];
        const nx = typeof x === 'number', ny = typeof y === 'number';
        const r = (nx || ny) ? ((x ?? -Infinity) - (y ?? -Infinity)) : String(x ?? '').localeCompare(String(y ?? ''), 'pt-BR');
        return asc ? r : -r;
      });
    }
    el.innerHTML = `<table><thead><tr>${cols.map(c =>
      `<th data-c="${esc(c)}" class="${esquerda.includes(c) || c === cols[0] ? 'l' : ''} ${c === sortCol ? 'sorted' + (asc ? ' asc' : '') : ''}">${esc(c)}</th>`
    ).join('')}</tr></thead><tbody>${rows.map((r, idx) => {
      const attrs = rowAttr ? rowAttr(r, idx) : '';
      return `<tr class="${onClick ? 'click' : ''} ${r._sel ? 'sel' : ''}" ${attrs}>${cols.map(c => {
        const cls = [esquerda.includes(c) ? 'l' : '', wrap.includes(c) ? 'wrap' : ''].filter(Boolean).join(' ');
        const valHtml = fmt[c] ? (r[c] == null ? '—' : fmt[c](r[c], r)) : esc(r[c] ?? '—');
        return `<td class="${cls}">${valHtml}</td>`;
      }).join('')}</tr>`;
    }).join('')}</tbody></table>`;
    el.querySelectorAll('th').forEach(th => th.addEventListener('click', () => {
      const c = th.dataset.c;
      asc = sortCol === c ? !asc : false;
      sortCol = c;
      draw();
    }));
    if (onClick) {
      el.querySelectorAll('tbody tr').forEach((tr, i) => tr.addEventListener('click', () => onClick(rows[i], tr)));
    }
  };
  draw();
}

/* ---------------- agregadores do período ---------------- */
function agregaPeriodo(per) {
  if (!per) return null;
  const rows = (per.rcaDep || []).filter(r => rcaPermitido(r.rca) && depPermitido(r.dep));
  let fat = 0, bon = 0, ped = 0, dev = 0, pesoFat = 0, qtdFat = 0;
  const porDep = {};
  const porRca = {};

  // Garantir todas as indústrias da meta presentes mesmo com 0
  IND_LISTA.forEach(ind => {
    porDep[ind.cod] = { cod: ind.cod, nome: ind.nome, naMeta: true, meta: ind.metaTotal || 0, metaPosDia: ind.metaPosDiaria || 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0 };
  });
  VEND_LISTA.forEach(v => {
    if (!rcaPermitido(v.cod)) return;
    porRca[v.cod] = { cod: v.cod, nome: v.nome, ehSup: !!v.ehSupervisorRca, meta: v.metaTotal || 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0 };
  });

  rows.forEach(r => {
    fat += r.fat; bon += r.bon; ped += r.ped; dev += r.dev; pesoFat += r.pesoFat; qtdFat += r.qtdFat;
    if (!porDep[r.dep]) {
      porDep[r.dep] = { cod: r.dep, nome: nomeDep(r.dep), naMeta: depNaMeta(r.dep), meta: 0, metaPosDia: 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0 };
    }
    const d = porDep[r.dep];
    d.fat += r.fat; d.bon += r.bon; d.ped += r.ped; d.dev += r.dev; d.pesoFat += r.pesoFat; d.qtdFat += r.qtdFat;

    if (porRca[r.rca]) {
      const rv = porRca[r.rca];
      rv.fat += r.fat; rv.bon += r.bon; rv.ped += r.ped; rv.dev += r.dev; rv.pesoFat += r.pesoFat; rv.qtdFat += r.qtdFat;
    }
  });

  // Anexar positivação e mix exatos por dep e por RCA
  const depSets = state.comSupRca ? (per.depSetsCom || {}) : (per.depSetsSem || {});
  Object.values(porDep).forEach(d => {
    const ds = depSets[d.cod] || {};
    d.posFat = ds.posFat || 0;
    d.posPed = ds.posPed || 0;
    d.mixFat = ds.mixFat || 0;
    d.diasFat = ds.diasFat || 0;
    d.mediaPosDia = ds.mediaPosFatDia || 0;
    d.pctMeta = d.meta > 0 ? d.fat / d.meta : null;
  });

  const rcaSets = state.escopo === 'meta' ? (per.rcaSetsMeta || {}) : (per.rcaSetsAll || {});
  const statusList = (D.statusPedidos || []).filter(s => rcaPermitido(s.rca) && (state.escopo === 'todos' || s.temMetaDep));
  const abertoPorRca = {};
  statusList.forEach(s => { abertoPorRca[s.rca] = (abertoPorRca[s.rca] || 0) + (s.valor || 0); });

  Object.values(porRca).forEach(rv => {
    const rs = rcaSets[rv.cod] || {};
    rv.posFat = rs.posFat || 0;
    rv.posPed = rs.posPed || 0;
    rv.mixFat = rs.mixFat || 0;
    rv.diasFat = rs.diasFat || 0;
    rv.mediaPosDia = rs.mediaPosFatDia || 0;
    rv.ticket = rv.posFat > 0 ? rv.fat / rv.posFat : 0;
    rv.aberto = abertoPorRca[rv.cod] || 0;
    rv.pctMeta = rv.meta > 0 ? rv.fat / rv.meta : null;
  });

  const gSet = (per.globalSets && per.globalSets[globalSetKey()]) || {};
  const metaTotal = SUP.metaTotal || IND_LISTA.reduce((s, i) => s + (i.metaTotal || 0), 0);

  // RCAs externos (ex: Túlio 809) — agregados de forma 100% isolada, SEM somar nos totais da equipe/Roberto
  const porRcaExterno = {};
  VEND_LISTA.filter(v => v.ehExterno).forEach(v => {
    porRcaExterno[v.cod] = { cod: v.cod, nome: v.nome, ehSup: false, ehExt: true, meta: 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0 };
  });
  (per.rcaDep || []).filter(r => isExtRca(r.rca) && depPermitido(r.dep)).forEach(r => {
    const rv = porRcaExterno[r.rca];
    if (rv) {
      rv.fat += r.fat; rv.bon += r.bon; rv.ped += r.ped; rv.dev += r.dev; rv.pesoFat += r.pesoFat; rv.qtdFat += r.qtdFat;
    }
  });
  const abertoExt = {};
  (D.statusPedidos || []).filter(s => isExtRca(s.rca) && (state.escopo === 'todos' || s.temMetaDep)).forEach(s => {
    abertoExt[s.rca] = (abertoExt[s.rca] || 0) + (s.valor || 0);
  });
  Object.values(porRcaExterno).forEach(rv => {
    const rs = rcaSets[rv.cod] || {};
    rv.posFat = rs.posFat || 0;
    rv.posPed = rs.posPed || 0;
    rv.mixFat = rs.mixFat || 0;
    rv.diasFat = rs.diasFat || 0;
    rv.mediaPosDia = rs.mediaPosFatDia || 0;
    rv.ticket = rv.posFat > 0 ? rv.fat / rv.posFat : 0;
    rv.aberto = abertoExt[rv.cod] || 0;
    rv.pctMeta = null;
  });

  return {
    fat, bon, ped, dev, liq: fat - dev, pesoFat, qtdFat, metaTotal,
    pctMeta: metaTotal > 0 ? fat / metaTotal : null,
    pctPedMeta: metaTotal > 0 ? ped / metaTotal : null,
    gSet, porDep, porRca, porRcaExterno, statusList
  };
}

/* =====================================================================
   1. VISÃO GERAL
   ===================================================================== */
function renderGeral() {
  const per = getPer();
  if (!per) { $('#kpiGeral').innerHTML = '<div class="card">Nenhum período carregado.</div>'; return; }
  const agg = agregaPeriodo(per);
  const perAnt = getPerAnt();
  const aggAnt = perAnt ? agregaPeriodo(perAnt) : null;

  const statusTot = agg.statusList.reduce((s, x) => s + x.valor, 0);
  const bloqList = agg.statusList.filter(x => x.situacao === 'BLOQUEADO');
  const bloqVal = bloqList.reduce((s, x) => s + x.valor, 0);
  const saldoMeta = agg.fat - agg.metaTotal;
  const taxaDev = agg.fat > 0 ? agg.dev / agg.fat : 0;

  renderKpis($('#kpiGeral'), [
    {
      label: `Faturamento ${state.escopo === 'meta' ? '(11 Indústrias)' : '(Todos Deptos)'}`,
      valor: brlC(agg.fat),
      badge: { txt: pct(agg.pctMeta), cls: clsMeta(agg.pctMeta) },
      sub: `Meta ${brlC(agg.metaTotal)} · ${saldoMeta >= 0 ? 'Superávit +' + brlC(saldoMeta) : 'Falta ' + brlC(Math.abs(saldoMeta))}` + (aggAnt ? ` · YoY ${pct(varPct(agg.fat, aggAnt.fat), true)}` : ''),
      prog: agg.pctMeta, cor: COR.cyan
    },
    {
      label: 'Pedidos de Venda',
      valor: brlC(agg.ped),
      badge: { txt: pct(agg.pctPedMeta) + ' meta', cls: clsMeta(agg.pctPedMeta) },
      sub: `${nf(agg.gSet.pedidos)} pedidos · ${agg.ped > 0 ? nf(agg.fat / agg.ped * 100, 1) + '% faturado' : ''}`,
      prog: agg.pctPedMeta, cor: COR.violet
    },
    {
      label: 'Faturamento Líquido',
      valor: brlC(agg.liq),
      badge: { txt: `Dev. ${nf(taxaDev * 100, 2)}%`, cls: taxaDev <= 0.015 ? 'up' : 'down' },
      sub: `Devoluções: ${brlC(agg.dev)} (${nf((per.devolucoes || []).filter(d => rcaPermitido(d.rca) && (state.escopo === 'todos' || d.naMeta)).length)} itens)`,
      cor: COR.green
    },
    {
      label: 'Carteira em Aberto',
      valor: brlC(statusTot),
      badge: { txt: `${bloqList.length} bloq.`, cls: bloqList.length ? 'down' : 'up' },
      sub: `${nf(agg.statusList.length)} pedidos · Bloqueados: ${brlC(bloqVal)}`,
      cor: COR.amber
    },
    {
      label: 'Positivação da Equipe',
      valor: `${nf(agg.gSet.posFat)} clientes`,
      badge: { txt: `${nf(agg.gSet.mediaPosFatDia, 1)}/dia`, cls: 'info' },
      sub: `Em pedidos: ${nf(agg.gSet.posPed)} clientes · ${nf(agg.gSet.diasFat)} dias c/ fat.`,
      cor: COR.blue
    },
    {
      label: 'Mix, Bonificação & Peso',
      valor: `${nf(agg.gSet.mixFat)} SKUs`,
      badge: { txt: `${nf(agg.pesoFat / 1000, 1)} ton`, cls: 'info' },
      sub: `Bonificado: ${brlC(agg.bon)} · ${nf(agg.qtdFat)} itens`,
      cor: COR.pink
    }
  ]);

  // Gauge Meta Supervisor
  $('#tagMetaSup').textContent = `${SUP.nome} · Cód. ${SUP.cod}`;
  const pctVal = agg.pctMeta != null ? +(agg.pctMeta * 100).toFixed(1) : 0;
  chart('chGeralGauge', {
    series: [{
      type: 'gauge', startAngle: 215, endAngle: -35, min: 0, max: 120, splitNumber: 6, radius: '92%', center: ['50%', '57%'],
      progress: { show: true, width: 17, roundCap: true, itemStyle: { color: grad('#22d3ee', corMeta(agg.pctMeta), true), shadowColor: alpha(corMeta(agg.pctMeta), .55), shadowBlur: 16 } },
      axisLine: { roundCap: true, lineStyle: { width: 17, color: [[1, 'rgba(120,190,255,.09)']] } },
      pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { color: '#7b8fa8', distance: -34, fontSize: 10, formatter: v => (v === 0 || v === 60 || v === 100 || v === 120) ? v + '%' : '' },
      title: { offsetCenter: [0, '38%'], color: '#9fb3c8', fontSize: 12 },
      detail: {
        valueAnimation: true, offsetCenter: [0, '-2%'], fontSize: 36, fontWeight: 700, color: '#e6eefb',
        formatter: v => {
          const cap = Math.min(120, pctVal);
          const real = cap > 0 ? (v / cap) * pctVal : 0;
          return nf(real, 1) + '%';
        }
      },
      data: [{ value: Math.min(120, pctVal), name: `${brlC(agg.fat)} / ${brlC(agg.metaTotal)}` }]
    }]
  });

  // Realizado x Meta por Indústria
  const depsOrd = Object.values(agg.porDep)
    .filter(d => d.naMeta || d.fat > 0)
    .sort((a, b) => (b.meta || b.fat) - (a.meta || a.fat))
    .slice(0, 14)
    .reverse();
  $('#tagGeralInd').textContent = state.escopo === 'meta' ? '11 Indústrias da Meta' : 'Top 14 Departamentos';
  chart('chGeralInd', {
    legend: legenda(), grid: { left: 10, right: 115, top: 34, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => {
        const d = depsOrd[ps[0].dataIndex];
        return `<b>${d.cod} - ${d.nome}</b><br>` +
          `Faturado: <b>${brl(d.fat)}</b>` + (d.meta ? ` (${nf(d.pctMeta * 100, 1)}% da meta)` : ' (fora da meta)') + `<br>` +
          (d.meta ? `Meta: <b>${brl(d.meta)}</b><br>` : '') +
          `Pedidos: <b>${brl(d.ped)}</b> · Positivação: <b>${nf(d.posFat)}</b> cli`;
      }
    },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: depsOrd.map(d => d.nome), axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
    series: [
      {
        name: 'Meta', type: 'bar', barGap: '-100%', barWidth: 16, z: 1,
        data: depsOrd.map(d => d.meta || 0),
        itemStyle: { color: 'rgba(148,163,184,.22)', borderColor: 'rgba(148,163,184,.5)', borderWidth: 1, borderRadius: [0, 5, 5, 0] }
      },
      {
        name: 'Faturado', type: 'bar', barWidth: 12, z: 2,
        data: depsOrd.map(d => ({
          value: +d.fat.toFixed(2),
          itemStyle: { color: grad(alpha(corMeta(d.pctMeta), .45), corMeta(d.pctMeta), true), borderRadius: [0, 4, 4, 0] }
        })),
        label: {
          show: true, position: 'right', color: '#e2e8f0', fontSize: 10.5, distance: 6,
          formatter: p => {
            const d = depsOrd[p.dataIndex];
            return d.meta > 0 ? `${brlC(d.fat)} (${nf(d.pctMeta * 100, 0)}%)` : brlC(d.fat);
          }
        }
      }
    ]
  });

  // Evolução Diária
  const dayMap = {};
  (per.diarioRca || []).filter(r => rcaPermitido(r.rca)).forEach(r => {
    if (!dayMap[r.data]) dayMap[r.data] = { data: r.data, fat: 0, ped: 0, pos: 0 };
    dayMap[r.data].fat += r.fatM + (state.escopo === 'todos' ? r.fatO : 0);
    dayMap[r.data].ped += r.pedM + (state.escopo === 'todos' ? r.pedO : 0);
    dayMap[r.data].pos += state.escopo === 'meta' ? r.posFatM : r.posFatA;
  });
  const dias = Object.values(dayMap).sort((a, b) => a.data.localeCompare(b.data));
  chart('chGeralDiario', dias.length ? {
    legend: legenda(), grid: { left: 10, right: 10, top: 38, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => `<b>${fmtDataFull(dias[ps[0].dataIndex].data)}</b><br>` +
        ps.map(p => `${p.marker}${p.seriesName}: <b>${p.seriesName.includes('Posit') ? nf(p.value) : brl(p.value)}</b>`).join('<br>')
    },
    xAxis: eixo({ type: 'category', data: dias.map(d => fmtData(d.data)) }),
    yAxis: [eixo({ type: 'value', axisLabel: { formatter: brlC } }), eixo({ type: 'value', splitLine: { show: false } })],
    series: [
      { name: 'Faturado', type: 'bar', data: dias.map(d => +d.fat.toFixed(2)), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [4, 4, 0, 0] } },
      { name: 'Pedidos', type: 'bar', data: dias.map(d => +d.ped.toFixed(2)), itemStyle: { color: 'rgba(167,139,250,.38)', borderRadius: [4, 4, 0, 0] } },
      { name: 'Positivação (soma RCAs)', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 6, data: dias.map(d => d.pos), lineStyle: { width: 2.5, color: COR.amber }, itemStyle: { color: COR.amber } }
    ]
  } : null);

  // Ranking % Meta por Vendedor (apenas vendedores com meta)
  const rcasMeta = Object.values(agg.porRca)
    .filter(r => r.meta > 0)
    .sort((a, b) => (a.pctMeta || 0) - (b.pctMeta || 0));
  chart('chGeralRcaPct', rcasMeta.length ? {
    grid: { left: 10, right: 56, top: 14, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => {
        const r = rcasMeta[ps[0].dataIndex];
        return `<b>${r.nome} (RCA ${r.cod})</b><br>Faturado: <b>${brl(r.fat)}</b><br>Meta: <b>${brl(r.meta)}</b><br>Atingimento: <b>${nf(r.pctMeta * 100, 1)}%</b>`;
      }
    },
    xAxis: eixo({ type: 'value', max: v => Math.max(115, Math.ceil(v.max / 10) * 10), axisLabel: { formatter: v => v + '%' } }),
    yAxis: eixo({ type: 'category', data: rcasMeta.map(r => r.nome), axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
    series: [{
      type: 'bar', barWidth: 14,
      data: rcasMeta.map(r => ({
        value: +(r.pctMeta * 100).toFixed(1),
        itemStyle: { color: grad(alpha(corMeta(r.pctMeta), .35), corMeta(r.pctMeta), true), borderRadius: [0, 5, 5, 0] }
      })),
      label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.8, formatter: p => nf(p.value, 1) + '%' },
      markLine: { silent: true, symbol: 'none', lineStyle: { color: '#fbbf24', type: 'dashed', width: 1.5 }, label: { formatter: '100%', color: '#fbbf24', fontSize: 10 }, data: [{ xAxis: 100 }] }
    }]
  } : null);

  // Tabela consolidada por indústria/departamento
  const tbRows = Object.values(agg.porDep)
    .filter(d => d.naMeta || d.fat > 0 || d.ped > 0)
    .map(d => ({
      _cod: d.cod,
      'Indústria / Depto': `${d.cod} · ${d.nome}` + (d.naMeta ? '' : ' (Extra)'),
      'Meta': d.meta || null,
      'Faturado': d.fat,
      '% Meta': d.pctMeta,
      'Saldo': d.meta > 0 ? d.fat - d.meta : null,
      'Pedidos': d.ped,
      'Devolução': d.dev,
      'Positiv. Mês': d.posFat,
      'Pos./Dia': d.mediaPosDia,
      'Meta Pos./Dia': d.metaPosDia || null,
      'Mix SKUs': d.mixFat
    }));
  tabela($('#tbGeralInd'), tbRows, {
    ordem: 'Faturado',
    esquerda: ['Indústria / Depto'],
    fmt: {
      'Meta': brl, 'Faturado': v => `<b>${brl(v)}</b>`,
      '% Meta': v => progHTML(v),
      'Saldo': v => `<span class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : ''}${brl(v)}</span>`,
      'Pedidos': brl, 'Devolução': v => v > 0 ? `<span class="neg">${brl(v)}</span>` : '—',
      'Positiv. Mês': nf,
      'Pos./Dia': (v, r) => {
        const m = r['Meta Pos./Dia'];
        if (!m) return nf(v, 1);
        return `<span class="${v >= m ? 'pos' : 'warn-txt'}">${nf(v, 1)}</span>`;
      },
      'Meta Pos./Dia': v => nf(v, 0) + '/dia',
      'Mix SKUs': nf
    },
    onClick: r => {
      state.indSel = r._cod;
      location.hash = 'industrias';
      irPara('industrias');
    }
  });
}

/* =====================================================================
   2. METAS & INDÚSTRIAS
   ===================================================================== */
function renderIndustrias() {
  const per = getPer();
  if (!per) return;
  const agg = agregaPeriodo(per);

  // Garantir que departamento selecionado explicitamente (ex: clicado no Hub) exista mesmo com 0 no período
  if (state.escopo === 'todos' && state.indSel && !agg.porDep[state.indSel] && DEP_MAP[state.indSel]) {
    agg.porDep[state.indSel] = { cod: state.indSel, nome: nomeDep(state.indSel), naMeta: depNaMeta(state.indSel), meta: 0, metaPosDia: 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0, posFat: 0, posPed: 0, mixFat: 0, diasFat: 0, mediaPosDia: 0, pctMeta: null };
  }

  // Lista de departamentos disponíveis
  const deps = Object.values(agg.porDep)
    .filter(d => d.naMeta || (state.escopo === 'todos' && (d.fat > 0 || d.ped > 0 || d.cod === state.indSel)))
    .sort((a, b) => (b.naMeta - a.naMeta) || (b.meta - a.meta) || (b.fat - a.fat));

  if (!state.indSel || !deps.some(d => d.cod === state.indSel)) {
    state.indSel = deps[0]?.cod || null;
  }

  // Dropdown + Pills
  const sel = $('#selInd');
  sel.innerHTML = deps.map(d =>
    `<option value="${d.cod}">${d.cod} · ${d.nome} — ${brlC(d.fat)}${d.pctMeta != null ? ` (${nf(d.pctMeta * 100, 1)}%)` : ''}</option>`
  ).join('');
  if (state.indSel) sel.value = state.indSel;

  $('#pillsInd').innerHTML = deps.map(d => {
    const pTxt = d.pctMeta != null
      ? `<span class="pct-pill" style="background:${alpha(corMeta(d.pctMeta), .18)};color:${corMeta(d.pctMeta)}">${nf(d.pctMeta * 100, 0)}%</span>`
      : `<span class="cod">Extra</span>`;
    return `<button class="rca-pill ${d.cod === state.indSel ? 'on' : ''}" data-dep="${d.cod}"><span>${esc(d.nome)}</span>${pTxt}</button>`;
  }).join('');
  $$('#pillsInd button[data-dep]').forEach(b => b.addEventListener('click', () => {
    state.indSel = b.dataset.dep;
    renderIndustrias();
  }));

  renderDetalheIndustria(per, agg);
  renderHeatmapRcaInd(per);
}

function renderDetalheIndustria(per, agg) {
  const cod = state.indSel;
  const d = agg.porDep[cod];
  if (!d) return;
  const indMeta = IND_MAP[cod];
  const depMeta = DEP_MAP[cod] || {};

  const logoBadge = $('#indLogoBadge');
  const logoImg = $('#indLogoImg');
  const logoInfo = LOGO_POR_DEP[cod];
  if (logoBadge && logoImg) {
    if (logoInfo) {
      logoImg.src = logoInfo.src;
      logoImg.alt = logoInfo.alt || d.nome;
      logoBadge.className = 'ind-logo-badge' + (logoInfo.cls ? ' ' + logoInfo.cls : '');
      logoBadge.style.display = 'inline-flex';
    } else {
      logoBadge.style.display = 'none';
    }
  }

  $('#indNome').innerHTML = `${esc(d.nome)} <small>Dep. ${cod} · ${nf(depMeta.totalSecoes || 0)} seções · ${nf(depMeta.produtosComEstoque || 0)} produtos c/ estoque (${nf(depMeta.totalProdutos || 0)} cadastrados)</small>`;
  $('#indSubTag').textContent = d.naMeta ? `Meta Supervisor: ${brl(d.meta)} · Positivação Diária: ${d.metaPosDia}/dia` : 'Departamento extra (fora da planilha de metas)';

  const saldo = d.meta > 0 ? d.fat - d.meta : null;
  const taxaDev = d.fat > 0 ? d.dev / d.fat : 0;

  renderKpis($('#kpiInd'), [
    {
      label: 'Faturamento', valor: brlC(d.fat),
      badge: d.pctMeta != null ? { txt: pct(d.pctMeta), cls: clsMeta(d.pctMeta) } : { txt: 'Sem meta', cls: 'info' },
      sub: d.meta > 0 ? `Meta: ${brlC(d.meta)} · ${saldo >= 0 ? '+' + brlC(saldo) : 'Falta ' + brlC(Math.abs(saldo))}` : 'Departamento fora da meta',
      prog: d.pctMeta, cor: COR.cyan
    },
    {
      label: 'Pedidos de Venda', valor: brlC(d.ped),
      badge: d.meta > 0 ? { txt: pct(d.ped / d.meta), cls: clsMeta(d.ped / d.meta) } : null,
      sub: d.ped > 0 ? `${nf(d.fat / d.ped * 100, 1)}% já faturado` : 'Sem pedidos',
      cor: COR.violet
    },
    {
      label: 'Devoluções', valor: brlC(d.dev),
      badge: { txt: nf(taxaDev * 100, 2) + '%', cls: taxaDev <= 0.015 ? 'up' : 'down' },
      sub: `Líquido: ${brlC(d.fat - d.dev)}`,
      cor: COR.red
    },
    {
      label: 'Positivação Mês & Diária', valor: `${nf(d.posFat)} clientes`,
      badge: d.metaPosDia > 0 ? { txt: `${nf(d.mediaPosDia, 1)} / ${d.metaPosDia} dia`, cls: d.mediaPosDia >= d.metaPosDia ? 'up' : 'warn' } : { txt: `${nf(d.mediaPosDia, 1)}/dia`, cls: 'info' },
      sub: `Em pedidos: ${nf(d.posPed)} cli · ${d.diasFat} dias faturados`,
      cor: COR.green
    },
    {
      label: 'Mix Vendido', valor: `${nf(d.mixFat)} SKUs`,
      sub: indMeta ? `de ${nf(indMeta.produtosComEstoque || 0)} c/ estoque` : `${nf(depMeta.produtosComEstoque || 0)} c/ estoque`,
      cor: COR.amber
    },
    {
      label: 'Volume & Bonificação', valor: `${nf(d.pesoFat / 1000, 2)} ton`,
      sub: `${nf(d.qtdFat)} itens · Bonif: ${brlC(d.bon)}`,
      cor: COR.pink
    }
  ]);

  // Gráfico Realizado x Meta por Vendedor nessa Indústria
  const rcaRows = VEND_LISTA.filter(v => rcaPermitido(v.cod)).map(v => {
    const rec = (per.rcaDep || []).find(x => x.rca === v.cod && x.dep === cod) || {};
    const m = (v.metasPorDep && v.metasPorDep[cod]) || 0;
    const f = rec.fat || 0;
    return { cod: v.cod, nome: v.nome, ehSup: !!v.ehSupervisorRca, meta: m, fat: f, ped: rec.ped || 0, pos: rec.posFat || 0, pct: m > 0 ? f / m : null };
  }).sort((a, b) => a.fat - b.fat);

  chart('chIndRca', {
    legend: legenda(), grid: { left: 10, right: 108, top: 34, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => {
        const r = rcaRows[ps[0].dataIndex];
        return `<b>${r.nome} (RCA ${r.cod})</b><br>` +
          `Faturado: <b>${brl(r.fat)}</b>` + (r.meta ? ` (${nf(r.pct * 100, 1)}% da meta)` : '') + `<br>` +
          (r.meta ? `Meta: <b>${brl(r.meta)}</b><br>` : '') +
          `Pedidos: <b>${brl(r.ped)}</b> · Positivação: <b>${nf(r.pos)}</b> cli`;
      }
    },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: rcaRows.map(r => r.nome), axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
    series: [
      { name: 'Meta', type: 'bar', barGap: '-100%', barWidth: 14, z: 1, data: rcaRows.map(r => r.meta), itemStyle: { color: 'rgba(148,163,184,.16)', borderColor: 'rgba(148,163,184,.4)', borderWidth: 1, borderRadius: [0, 4, 4, 0] } },
      {
        name: 'Faturado', type: 'bar', barWidth: 14, z: 2,
        data: rcaRows.map(r => ({ value: +r.fat.toFixed(2), itemStyle: { color: grad(alpha(corMeta(r.pct), .35), corMeta(r.pct), true), borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => { const r = rcaRows[p.dataIndex]; return r.meta > 0 ? `${brlC(r.fat)} (${nf(r.pct * 100, 0)}%)` : brlC(r.fat); } }
      }
    ]
  });

  // Top Seções da Indústria
  const secs = (per.secoes || [])
    .filter(s => s.dep === cod)
    .map(s => {
      let fat = 0, ped = 0, qtd = 0;
      Object.entries(s.porRca || {}).forEach(([rca, arr]) => {
        if (!rcaPermitido(rca)) return;
        fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[3] || 0;
      });
      return { secao: s.secao, fat, ped, qtd, pos: s.posFat, mix: s.mixFat };
    })
    .filter(s => s.fat > 0 || s.ped > 0)
    .sort((a, b) => b.fat - a.fat);

  const topSecs = secs.slice(0, 12).reverse();
  chart('chIndSecoes', topSecs.length ? {
    grid: { left: 10, right: 70, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => { const s = topSecs[ps[0].dataIndex]; return `<b>${s.secao}</b><br>Faturado: <b>${brl(s.fat)}</b><br>Pedidos: <b>${brl(s.ped)}</b><br>Mix: <b>${s.mix} SKUs</b>`; } },
    xAxis: eixo({ type: 'value', splitNumber: 3, axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: topSecs.map(s => s.secao), axisLabel: { color: '#c7d3e4', fontSize: 10.5, width: 130, overflow: 'truncate' } }),
    series: [{
      type: 'bar', barWidth: 14,
      data: topSecs.map((s, i) => ({ value: +s.fat.toFixed(2), itemStyle: { color: grad(alpha(PALETA[i % PALETA.length], .3), PALETA[i % PALETA.length], true), borderRadius: [0, 5, 5, 0] } })),
      label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => brlC(p.value) }
    }]
  } : null);

  // Evolução Diária da Indústria + Meta de Positivação Diária
  const dias = (per.diarioDep || [])
    .filter(x => x.dep === cod)
    .sort((a, b) => a.data.localeCompare(b.data));
  $('#tagIndPosDia').textContent = d.metaPosDia > 0 ? `Meta positivação diária: ${d.metaPosDia} clientes/dia` : 'Faturamento e positivação por dia';
  chart('chIndDiario', dias.length ? {
    legend: legenda(), grid: { left: 10, right: 16, top: 36, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis',
      formatter: ps => `<b>${fmtDataFull(dias[ps[0].dataIndex].data)}</b><br>` +
        ps.map(p => `${p.marker}${p.seriesName}: <b>${p.seriesName.includes('Posit') ? nf(p.value) + ' cli' : brl(p.value)}</b>`).join('<br>')
    },
    xAxis: eixo({ type: 'category', data: dias.map(x => fmtData(x.data)) }),
    yAxis: [eixo({ type: 'value', axisLabel: { formatter: brlC } }), eixo({ type: 'value', splitLine: { show: false } })],
    series: [
      { name: 'Faturado', type: 'bar', data: dias.map(x => state.comSupRca ? x.fat : x.fatS), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [4, 4, 0, 0] } },
      { name: 'Pedidos', type: 'bar', data: dias.map(x => state.comSupRca ? x.ped : x.pedS), itemStyle: { color: 'rgba(167,139,250,.35)', borderRadius: [4, 4, 0, 0] } },
      {
        name: 'Positivação (clientes/dia)', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 7,
        data: dias.map(x => state.comSupRca ? x.posFat : x.posFatS),
        lineStyle: { width: 2.5, color: COR.green }, itemStyle: { color: COR.green },
        markLine: d.metaPosDia > 0 ? {
          silent: true, symbol: 'none',
          lineStyle: { color: COR.amber, type: 'dashed', width: 1.5 },
          label: { formatter: `Meta ${d.metaPosDia}/dia`, color: COR.amber, fontSize: 10.5 },
          data: [{ yAxis: d.metaPosDia }]
        } : undefined
      }
    ]
  } : null);

  // Filtro de seções para tabela de produtos da indústria
  const selSec = $('#selIndSecao');
  const curSec = selSec.value;
  const secUnicas = [...new Set(secs.map(s => s.secao))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  selSec.innerHTML = `<option value="">Todas as seções (${secUnicas.length})</option>` + secUnicas.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  if (secUnicas.includes(curSec)) selSec.value = curSec;
  renderTabelaProdsIndustria();
}

function renderTabelaProdsIndustria() {
  const per = getPer();
  if (!per || !state.indSel) return;
  const secF = $('#selIndSecao').value || '';
  const busca = ($('#buscaIndProd').value || '').trim().toLowerCase();

  const rows = (per.produtos || [])
    .filter(p => p.dep === state.indSel)
    .filter(p => !secF || p.sec === secF)
    .filter(p => !busca || p.desc.toLowerCase().includes(busca) || p.cod.includes(busca) || (p.marca || '').toLowerCase().includes(busca))
    .map(p => {
      let fat = 0, ped = 0, qtd = 0;
      Object.entries(p.porRca || {}).forEach(([rca, arr]) => {
        if (!rcaPermitido(rca)) return;
        fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[2] || 0;
      });
      return {
        'Cód.': p.cod, 'Produto': p.desc, 'Seção': p.sec, 'Marca': p.marca || '—',
        'Faturado': fat, 'Pedidos': ped, 'Devolução': p.dev || 0,
        'Qtd Itens': qtd, 'Positiv.': p.posFat || 0, 'Estoque Atual': p.estoque
      };
    })
    .filter(r => r['Faturado'] > 0 || r['Pedidos'] > 0 || r['Devolução'] > 0);

  tabela($('#tbIndProds'), rows, {
    ordem: 'Faturado',
    esquerda: ['Cód.', 'Produto', 'Seção', 'Marca'],
    wrap: ['Produto'],
    fmt: {
      'Faturado': v => `<b>${brl2(v)}</b>`,
      'Pedidos': brl2,
      'Devolução': v => v > 0 ? `<span class="neg">${brl2(v)}</span>` : '—',
      'Qtd Itens': nf, 'Positiv.': nf,
      'Estoque Atual': v => v > 0 ? `<span class="pos">${nf(v)}</span>` : `<span class="neg">0</span>`
    }
  });
}

function renderHeatmapRcaInd(per) {
  const vends = VEND_LISTA.filter(v => !v.ehSupervisorRca && !v.ehExterno);
  const inds = IND_LISTA;
  const hd = [];
  vends.forEach((v, yi) => {
    inds.forEach((ind, xi) => {
      const m = (v.metasPorDep && v.metasPorDep[ind.cod]) || 0;
      const rec = (per.rcaDep || []).find(x => x.rca === v.cod && x.dep === ind.cod);
      const f = rec ? rec.fat : 0;
      const p = m > 0 ? +(f / m * 100).toFixed(1) : 0;
      hd.push([xi, yi, p, f, m]);
    });
  });
  chart('chIndHeat', {
    grid: { left: 10, right: 20, top: 10, bottom: 72, containLabel: true },
    tooltip: {
      formatter: p => {
        const d = p.data;
        const v = vends[d[1]], ind = inds[d[0]];
        return `<b>${v.nome} (RCA ${v.cod})</b> · ${ind.nome}<br>Faturado: <b>${brl(d[3])}</b><br>Meta: <b>${brl(d[4])}</b><br>Atingimento: <b>${nf(d[2], 1)}%</b>`;
      }
    },
    xAxis: eixo({ type: 'category', data: inds.map(i => i.nome), axisLabel: { rotate: 24, fontSize: 10.5, color: '#c7d3e4' } }),
    yAxis: eixo({ type: 'category', data: vends.map(v => `${v.nome} (${v.cod})`), inverse: true, axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
    visualMap: {
      min: 0, max: 140, calculable: true, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 280,
      textStyle: { color: '#8ca0b8' },
      inRange: { color: ['#3f1122', '#7f1d1d', '#b45309', '#0e7490', '#059669', '#34d399'] },
      formatter: v => nf(v, 0) + '%'
    },
    series: [{
      type: 'heatmap', data: hd,
      itemStyle: { borderColor: '#0b1220', borderWidth: 2, borderRadius: 4 },
      label: { show: true, color: '#f8fafc', fontSize: 10, fontWeight: 600, formatter: p => nf(p.data[2], 0) + '%' },
      emphasis: { itemStyle: { shadowBlur: 12, shadowColor: 'rgba(34,211,238,.6)' } }
    }]
  });
}

/* =====================================================================
   3. VENDEDORES (RCA)
   ===================================================================== */
function renderVendedores() {
  const per = getPer();
  if (!per) return;
  const agg = agregaPeriodo(per);
  const listaEquipe = Object.values(agg.porRca).sort((a, b) => b.fat - a.fat);
  const listaExt = Object.values(agg.porRcaExterno || {}).sort((a, b) => b.fat - a.fat);
  const lista = [...listaEquipe, ...listaExt];
  const busca = ($('#buscaRca').value || '').trim().toLowerCase();
  const vis = lista.filter(o => o.nome.toLowerCase().includes(busca) || o.cod.includes(busca));

  if (!state.rcaSel || !lista.some(o => o.cod === state.rcaSel)) {
    state.rcaSel = lista[0]?.cod || null;
  }

  // Dropdown
  const sel = $('#selRca');
  sel.innerHTML = lista.map(o => {
    if (o.ehExt) {
      return `<option value="${o.cod}">EXT · ${o.nome} (${o.cod}) — ${brlC(o.fat)} · Não soma p/ Roberto</option>`;
    }
    const rk = listaEquipe.indexOf(o) + 1;
    return `<option value="${o.cod}">#${rk} · ${o.nome} (${o.cod}) — ${brlC(o.fat)}${o.pctMeta != null ? ` · ${nf(o.pctMeta * 100, 1)}%` : ' · Sup.'}</option>`;
  }).join('');
  if (state.rcaSel) sel.value = state.rcaSel;

  // Pills
  $('#pillsRca').innerHTML = lista.map(o => {
    const tag = o.ehExt
      ? `<span class="pct-pill" style="background:rgba(251,191,36,.18);color:#fbbf24">Não soma 342</span>`
      : o.ehSup
        ? `<span class="pct-pill" style="background:rgba(167,139,250,.22);color:#c4b5fd">Sup. ${o.cod}</span>`
        : `<span class="pct-pill" style="background:${alpha(corMeta(o.pctMeta), .18)};color:${corMeta(o.pctMeta)}">${nf(o.pctMeta * 100, 0)}%</span>`;
    return `<button class="rca-pill ${o.cod === state.rcaSel ? 'on' : ''}" data-rca="${o.cod}"><span>${esc(o.nome)}</span><span class="cod">${o.cod}</span>${tag}</button>`;
  }).join('');
  $$('#pillsRca button[data-rca]').forEach(b => b.addEventListener('click', () => selecionarRca(b.dataset.rca)));

  // Ranking table
  const tbRows = vis.map(o => ({
    _cod: o.cod, _sel: o.cod === state.rcaSel, _rank: o.ehExt ? null : (listaEquipe.indexOf(o) + 1), _ehSup: o.ehSup, _ehExt: !!o.ehExt,
    'Vendedor': o.nome,
    'Meta': o.meta || null,
    'Faturado': o.fat,
    '% Meta': o.pctMeta,
    'Pedidos': o.ped,
    'Devolução': o.dev,
    'Positiv.': o.posFat,
    'Ticket': o.ticket,
    'Em Aberto': o.aberto
  }));
  tabela($('#tbRca'), tbRows, {
    ordem: 'Faturado',
    esquerda: ['Vendedor'],
    fmt: {
      'Vendedor': (v, r) => r._ehExt
        ? `<span class="rank ext">EXT</span><b>${esc(v)}</b> <span class="muted">(${r._cod})</span>`
        : r._ehSup
          ? `<span class="rank sup">SUP</span><b>${esc(v)}</b> <span class="muted">(${r._cod})</span>`
          : `<span class="rank ${r._rank <= 3 ? 'r' + r._rank : ''}">${r._rank}</span><b>${esc(v)}</b> <span class="muted">(${r._cod})</span>`,
      'Meta': brl, 'Faturado': v => `<b>${brl(v)}</b>`,
      '% Meta': (v, r) => r._ehExt
        ? '<span class="badge warn">Não soma p/ Roberto</span>'
        : r._ehSup
          ? '<span class="badge violet">Soma na Meta 342</span>'
          : progHTML(v),
      'Pedidos': brl,
      'Devolução': v => v > 0 ? `<span class="neg">${brl(v)}</span>` : '—',
      'Positiv.': nf, 'Ticket': brl,
      'Em Aberto': v => v > 0 ? `<span class="warn-txt">${brl(v)}</span>` : '—'
    },
    onClick: r => { selecionarRca(r._cod); $('#rcaDetail').scrollIntoView({ behavior: 'smooth' }); }
  });

  // Scatter Positivação x Faturamento
  const mxPeso = Math.max(...lista.map(o => o.pesoFat), 1);
  chart('chRcaScatter', lista.length ? {
    grid: { left: 10, right: 26, top: 20, bottom: 32, containLabel: true },
    tooltip: {
      formatter: p => {
        const o = lista[p.dataIndex];
        return `<b>${o.nome} (RCA ${o.cod})</b>` +
          (o.ehExt ? `<br><span style="color:#fbbf24">Externo · não soma para o Roberto</span>` : '') +
          `<br>Faturamento: <b>${brl(o.fat)}</b>` +
          (o.pctMeta != null ? ` (${nf(o.pctMeta * 100, 1)}% da meta)` : '') +
          `<br>Positivação: <b>${nf(o.posFat)} clientes</b><br>Peso Bruto: <b>${nf(o.pesoFat / 1000, 2)} ton</b>`;
      }
    },
    xAxis: eixo({ type: 'value', name: 'Clientes positivados', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: '#8ca0b8' } }),
    yAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    series: [{
      type: 'scatter',
      data: lista.map(o => {
        const corPt = o.ehExt ? COR.amber : (o.ehSup ? COR.violet : corMeta(o.pctMeta));
        return {
          value: [o.posFat, +o.fat.toFixed(2), o.pesoFat, o.cod],
          itemStyle: { color: alpha(corPt, .78), borderColor: corPt, borderWidth: 1.5, shadowBlur: 12, shadowColor: alpha(corPt, .4) }
        };
      }),
      symbolSize: d => 16 + Math.sqrt((d[2] || 0) / mxPeso) * 38,
      label: { show: true, formatter: p => p.data.value[3], color: '#fff', fontSize: 10, fontWeight: 700 }
    }]
  } : null);

  renderDetalheRca(per, agg, listaEquipe);
}

function selecionarRca(cod) {
  state.rcaSel = cod;
  renderVendedores();
}

function renderDetalheRca(per, agg, listaEquipe) {
  const cod = state.rcaSel;
  if (!cod) return;
  const o = agg.porRca[cod] || (agg.porRcaExterno && agg.porRcaExterno[cod]);
  const vMeta = VEND_MAP[cod];
  if (!o || !vMeta) return;
  const posRank = o.ehExt ? null : (listaEquipe.findIndex(x => x.cod === cod) + 1);

  $('#rcaNome').innerHTML = o.ehExt
    ? `${esc(o.nome)} <small>RCA ${cod} · Vendedor Externo${vMeta.nomeErp ? ' · ' + esc(vMeta.nomeErp) : ''}</small>`
    : `${esc(o.nome)} <small>RCA ${cod} · #${posRank} de ${listaEquipe.length}${vMeta.nomeErp ? ' · ' + esc(vMeta.nomeErp) : ''}</small>`;
  $('#rcaSubTag').textContent = o.ehExt
    ? `Fora da equipe ${SUP.cod}${vMeta.supervisorErp ? ` (Sup. ${vMeta.codSupervisor} · ${vMeta.supervisorErp})` : ''} · Números NÃO contam para o Roberto`
    : o.ehSup
      ? `Código RCA do Supervisor Roberto (soma na meta geral 342)`
      : `Meta Individual: ${brl(o.meta)} · Atingimento: ${nf((o.pctMeta || 0) * 100, 1)}%`;

  const saldo = o.meta > 0 ? o.fat - o.meta : null;
  const taxaDev = o.fat > 0 ? o.dev / o.fat : 0;
  const qtdAberto = o.ehExt
    ? (D.statusPedidos || []).filter(s => s.rca === cod && (state.escopo === 'todos' || s.temMetaDep)).length
    : agg.statusList.filter(s => s.rca === cod).length;

  renderKpis($('#kpiRca'), [
    {
      label: 'Faturamento', valor: brlC(o.fat),
      badge: o.ehExt ? { txt: 'Não soma p/ Roberto', cls: 'warn' } : o.ehSup ? { txt: 'RCA Supervisor', cls: 'info' } : { txt: pct(o.pctMeta), cls: clsMeta(o.pctMeta) },
      sub: o.ehExt ? 'Números isolados — fora do consolidado do Roberto' : (o.meta > 0 ? `Meta: ${brlC(o.meta)} · ${saldo >= 0 ? '+' + brlC(saldo) : 'Falta ' + brlC(Math.abs(saldo))}` : 'Contribui para a meta do Supervisor 342'),
      prog: o.pctMeta, cor: COR.cyan
    },
    {
      label: 'Pedidos de Venda', valor: brlC(o.ped),
      badge: o.meta > 0 ? { txt: pct(o.ped / o.meta), cls: clsMeta(o.ped / o.meta) } : null,
      sub: o.ped > 0 ? `${nf(o.fat / o.ped * 100, 1)}% faturado` : 'Sem pedidos',
      cor: COR.violet
    },
    {
      label: 'Devoluções', valor: brlC(o.dev),
      badge: { txt: nf(taxaDev * 100, 2) + '%', cls: taxaDev <= 0.015 ? 'up' : 'down' },
      sub: `Líquido: ${brlC(o.fat - o.dev)}`,
      cor: COR.red
    },
    {
      label: 'Positivação', valor: `${nf(o.posFat)} clientes`,
      badge: { txt: `${nf(o.mediaPosDia, 1)}/dia`, cls: 'info' },
      sub: `Pedidos: ${nf(o.posPed)} cli · ${o.diasFat} dias faturados`,
      cor: COR.green
    },
    {
      label: 'Ticket Médio & Mix', valor: brl(o.ticket),
      sub: `${nf(o.mixFat)} SKUs · ${nf(o.pesoFat / 1000, 2)} ton`,
      cor: COR.blue
    },
    {
      label: 'Pedidos em Aberto', valor: brlC(o.aberto),
      sub: `${nf(qtdAberto)} pedidos pendentes`,
      cor: COR.amber
    }
  ]);

  // Dados por indústria do vendedor
  const indRows = IND_LISTA.map(ind => {
    const rec = (per.rcaDep || []).find(x => x.rca === cod && x.dep === ind.cod) || {};
    const m = (vMeta.metasPorDep && vMeta.metasPorDep[ind.cod]) || 0;
    const f = rec.fat || 0;
    const diasF = rec.diasFat || 0;
    const medDia = diasF > 0 ? (rec.somaPosFatDia || 0) / diasF : 0;
    return {
      cod: ind.cod, nome: ind.nome, meta: m, fat: f, ped: rec.ped || 0, dev: rec.dev || 0,
      pos: rec.posFat || 0, mix: rec.mixFat || 0, medDia, metaPosDia: ind.metaPosDiaria || 0,
      pct: m > 0 ? f / m : null
    };
  });

  // Se escopo = todos, incluir extras vendidos pelo vendedor
  if (state.escopo === 'todos') {
    (per.rcaDep || []).filter(x => x.rca === cod && !depNaMeta(x.dep)).forEach(rec => {
      const diasF = rec.diasFat || 0;
      indRows.push({
        cod: rec.dep, nome: nomeDep(rec.dep) + ' (Extra)', meta: 0, fat: rec.fat || 0,
        ped: rec.ped || 0, dev: rec.dev || 0, pos: rec.posFat || 0, mix: rec.mixFat || 0,
        medDia: diasF > 0 ? (rec.somaPosFatDia || 0) / diasF : 0, metaPosDia: 0, pct: null
      });
    });
  }

  const indChart = indRows.slice().sort((a, b) => (a.fat || 0) - (b.fat || 0));
  chart('chRcaInd', {
    legend: legenda(), grid: { left: 10, right: 108, top: 34, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => {
        const r = indChart[ps[0].dataIndex];
        return `<b>${r.nome}</b><br>Faturado: <b>${brl(r.fat)}</b>` + (r.meta ? ` (${nf(r.pct * 100, 1)}% da meta)` : '') +
          (r.meta ? `<br>Meta: <b>${brl(r.meta)}</b>` : '') + `<br>Pedidos: <b>${brl(r.ped)}</b> · Positiv.: <b>${nf(r.pos)}</b>`;
      }
    },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: indChart.map(r => r.nome), axisLabel: { color: '#c7d3e4', fontSize: 10.8 } }),
    series: [
      { name: 'Meta', type: 'bar', barGap: '-100%', barWidth: 14, z: 1, data: indChart.map(r => r.meta), itemStyle: { color: 'rgba(148,163,184,.16)', borderColor: 'rgba(148,163,184,.4)', borderWidth: 1, borderRadius: [0, 4, 4, 0] } },
      {
        name: 'Faturado', type: 'bar', barWidth: 14, z: 2,
        data: indChart.map(r => ({ value: +r.fat.toFixed(2), itemStyle: { color: grad(alpha(corMeta(r.pct), .35), corMeta(r.pct), true), borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => { const r = indChart[p.dataIndex]; return r.meta > 0 ? `${brlC(r.fat)} (${nf(r.pct * 100, 0)}%)` : brlC(r.fat); } }
      }
    ]
  });

  // Evolução diária do vendedor
  const dias = (per.diarioRca || []).filter(x => x.rca === cod).sort((a, b) => a.data.localeCompare(b.data));
  chart('chRcaDiario', dias.length ? {
    legend: legenda(), grid: { left: 10, right: 10, top: 36, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis',
      formatter: ps => `<b>${fmtDataFull(dias[ps[0].dataIndex].data)}</b><br>` +
        ps.map(p => `${p.marker}${p.seriesName}: <b>${p.seriesName.includes('Posit') ? nf(p.value) + ' cli' : brl(p.value)}</b>`).join('<br>')
    },
    xAxis: eixo({ type: 'category', data: dias.map(x => fmtData(x.data)) }),
    yAxis: [eixo({ type: 'value', axisLabel: { formatter: brlC } }), eixo({ type: 'value', splitLine: { show: false } })],
    series: [
      { name: 'Faturado', type: 'bar', data: dias.map(x => +(x.fatM + (state.escopo === 'todos' ? x.fatO : 0)).toFixed(2)), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [4, 4, 0, 0] } },
      { name: 'Positivação', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 7, data: dias.map(x => state.escopo === 'meta' ? x.posFatM : x.posFatA), lineStyle: { width: 2.5, color: COR.amber }, itemStyle: { color: COR.amber } }
    ]
  } : null);

  // Tabela metas por indústria do vendedor
  tabela($('#tbRcaInd'), indRows.map(r => ({
    'Indústria': `${r.cod} · ${r.nome}`,
    'Meta': r.meta || null,
    'Faturado': r.fat,
    '% Meta': r.pct,
    'Diferença': r.meta > 0 ? r.fat - r.meta : null,
    'Pedidos': r.ped,
    'Devolução': r.dev,
    'Positiv. Mês': r.pos,
    'Média Cli/Dia': r.medDia,
    'Meta Pos./Dia': r.metaPosDia || null,
    'Mix SKUs': r.mix
  })), {
    ordem: 'Faturado', esquerda: ['Indústria'],
    fmt: {
      'Meta': brl, 'Faturado': v => `<b>${brl(v)}</b>`, '% Meta': v => progHTML(v),
      'Diferença': v => `<span class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : ''}${brl(v)}</span>`,
      'Pedidos': brl, 'Devolução': v => v > 0 ? `<span class="neg">${brl(v)}</span>` : '—',
      'Positiv. Mês': nf, 'Média Cli/Dia': v => nf(v, 1), 'Meta Pos./Dia': v => nf(v, 0) + '/dia', 'Mix SKUs': nf
    }
  });

  // Top Seções do vendedor
  const secsRca = (per.secoes || [])
    .filter(s => depPermitido(s.dep) && s.porRca && s.porRca[cod])
    .map(s => ({ name: s.secao, dep: nomeDep(s.dep), value: +(s.porRca[cod][0] || 0).toFixed(2) }))
    .filter(s => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const topS = secsRca.slice(0, 8);
  const resto = secsRca.slice(8).reduce((s, x) => s + x.value, 0);
  if (resto > 0) topS.push({ name: 'Outras seções', dep: '', value: +resto.toFixed(2) });
  chart('chRcaSecoes', topS.length ? {
    tooltip: { trigger: 'item', formatter: p => `${p.marker}<b>${p.name}</b>${p.data.dep ? '<br>' + p.data.dep : ''}<br><b>${brl(p.value)}</b> (${nf(p.percent, 1)}%)` },
    series: [{
      type: 'pie', radius: ['26%', '68%'], roseType: 'radius',
      itemStyle: { borderRadius: 6, borderColor: '#0b1220', borderWidth: 2 },
      label: { color: '#c7d3e4', fontSize: 10, width: 100, overflow: 'break' },
      data: topS
    }]
  } : null);

  // Filtro de departamento para produtos do vendedor
  const selDep = $('#selRcaDep');
  const curDep = selDep.value;
  const depsDoRca = [...new Set((per.produtos || []).filter(p => depPermitido(p.dep) && p.porRca && p.porRca[cod]).map(p => p.dep))];
  selDep.innerHTML = `<option value="">Todos os deptos (${depsDoRca.length})</option>` +
    depsDoRca.map(d => `<option value="${d}">${d} · ${esc(nomeDep(d))}</option>`).join('');
  if (depsDoRca.includes(curDep)) selDep.value = curDep;
  renderTabelaProdsRca();
}

function renderTabelaProdsRca() {
  const per = getPer();
  if (!per || !state.rcaSel) return;
  const cod = state.rcaSel;
  const depF = $('#selRcaDep').value || '';
  const busca = ($('#buscaRcaProd').value || '').trim().toLowerCase();

  const rows = (per.produtos || [])
    .filter(p => depPermitido(p.dep) && p.porRca && p.porRca[cod])
    .filter(p => !depF || p.dep === depF)
    .filter(p => !busca || p.desc.toLowerCase().includes(busca) || p.cod.includes(busca) || p.sec.toLowerCase().includes(busca))
    .map(p => {
      const arr = p.porRca[cod];
      return {
        'Cód.': p.cod, 'Produto': p.desc, 'Departamento': nomeDep(p.dep), 'Seção': p.sec,
        'Faturado': arr[0] || 0, 'Pedidos': arr[1] || 0, 'Qtd': arr[2] || 0, 'Estoque': p.estoque
      };
    });

  tabela($('#tbRcaProds'), rows, {
    ordem: 'Faturado', esquerda: ['Cód.', 'Produto', 'Departamento', 'Seção'], wrap: ['Produto'],
    fmt: {
      'Faturado': v => `<b>${brl2(v)}</b>`, 'Pedidos': brl2, 'Qtd': nf,
      'Estoque': v => v > 0 ? `<span class="pos">${nf(v)}</span>` : `<span class="neg">0</span>`
    }
  });
}

/* =====================================================================
   4. OPERAÇÕES & PRODUTOS
   ===================================================================== */
function renderOperacoes() {
  $$('#segOpTab button').forEach(b => b.classList.toggle('on', b.dataset.v === state.opTab));
  $$('.op-pane').forEach(p => p.classList.toggle('active', p.id === 'op-' + state.opTab));
  if (state.opTab === 'status') renderOpStatus();
  else if (state.opTab === 'devolucoes') renderOpDevolucoes();
  else renderOpProdutos();
  requestAnimationFrame(() => Object.values(charts).forEach(c => c.resize()));
}

function renderOpStatus() {
  const lista = (D.statusPedidos || []).filter(s => rcaPermitido(s.rca) && (state.escopo === 'todos' || s.temMetaDep));
  const porSit = { LIBERADO: { q: 0, v: 0 }, MONTADO: { q: 0, v: 0 }, BLOQUEADO: { q: 0, v: 0 } };
  let totalV = 0, totalPeso = 0;
  lista.forEach(s => {
    totalV += s.valor; totalPeso += s.peso;
    if (!porSit[s.situacao]) porSit[s.situacao] = { q: 0, v: 0 };
    porSit[s.situacao].q++; porSit[s.situacao].v += s.valor;
  });

  renderKpis($('#kpiStatus'), [
    { label: 'Total em Aberto', valor: brlC(totalV), sub: `${nf(lista.length)} pedidos · ${nf(totalPeso / 1000, 2)} ton`, cor: COR.cyan },
    { label: 'Liberados', valor: brlC(porSit.LIBERADO.v), badge: { txt: `${porSit.LIBERADO.q} ped.`, cls: 'up' }, sub: 'Prontos para faturamento', cor: COR.green },
    { label: 'Montados', valor: brlC(porSit.MONTADO.v), badge: { txt: `${porSit.MONTADO.q} ped.`, cls: 'warn' }, sub: 'Em separação / carga', cor: COR.amber },
    { label: 'Bloqueados', valor: brlC(porSit.BLOQUEADO.v), badge: { txt: `${porSit.BLOQUEADO.q} ped.`, cls: porSit.BLOQUEADO.q ? 'down' : 'up' }, sub: 'Atenção comercial / crédito', cor: COR.red }
  ]);

  const sitData = [
    { name: 'LIBERADO', value: +porSit.LIBERADO.v.toFixed(2), itemStyle: { color: COR.green } },
    { name: 'MONTADO', value: +porSit.MONTADO.v.toFixed(2), itemStyle: { color: COR.amber } },
    { name: 'BLOQUEADO', value: +porSit.BLOQUEADO.v.toFixed(2), itemStyle: { color: COR.red } }
  ].filter(x => x.value > 0);
  chart('chStatusDonut', sitData.length ? {
    tooltip: { trigger: 'item', formatter: p => `${p.marker}<b>${p.name}</b><br>${brl2(p.value)} (${nf(p.percent, 1)}%)` },
    legend: legenda({ top: 'bottom' }),
    series: [{ type: 'pie', radius: ['48%', '74%'], center: ['50%', '45%'], itemStyle: { borderRadius: 6, borderColor: '#0b1220', borderWidth: 2 }, label: { color: '#fff', fontSize: 11, formatter: p => nf(p.percent, 1) + '%' }, data: sitData }]
  } : null);

  const byRca = {};
  lista.forEach(s => {
    if (!byRca[s.rca]) byRca[s.rca] = { rca: s.rca, LIBERADO: 0, MONTADO: 0, BLOQUEADO: 0, tot: 0 };
    byRca[s.rca][s.situacao] = (byRca[s.rca][s.situacao] || 0) + s.valor;
    byRca[s.rca].tot += s.valor;
  });
  const rArr = Object.values(byRca).sort((a, b) => a.tot - b.tot);
  chart('chStatusRca', rArr.length ? {
    legend: legenda(), grid: { left: 10, right: 64, top: 34, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl2 },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: rArr.map(r => `${nomeRca(r.rca)} (${r.rca})`) }),
    series: [
      { name: 'LIBERADO', type: 'bar', stack: 's', barWidth: 14, data: rArr.map(r => +r.LIBERADO.toFixed(2)), itemStyle: { color: COR.green } },
      { name: 'MONTADO', type: 'bar', stack: 's', data: rArr.map(r => +r.MONTADO.toFixed(2)), itemStyle: { color: COR.amber } },
      { name: 'BLOQUEADO', type: 'bar', stack: 's', data: rArr.map(r => +r.BLOQUEADO.toFixed(2)), itemStyle: { color: COR.red, borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => brlC(rArr[p.dataIndex].tot) } }
    ]
  } : null);

  const selR = $('#selStatusRca');
  const curR = selR.value;
  const rcasUniq = [...new Set(lista.map(s => s.rca))].sort((a, b) => nomeRca(a).localeCompare(nomeRca(b), 'pt-BR'));
  selR.innerHTML = '<option value="">Todos os RCAs</option>' + rcasUniq.map(c => `<option value="${c}">${esc(nomeRca(c))} (${c})</option>`).join('');
  if (rcasUniq.includes(curR)) selR.value = curR;
  renderTabelaStatus();
}

function renderTabelaStatus() {
  const sitF = $('#selStatusSit').value || '';
  const rcaF = $('#selStatusRca').value || '';
  const rows = (D.statusPedidos || [])
    .filter(s => rcaPermitido(s.rca) && (state.escopo === 'todos' || s.temMetaDep))
    .filter(s => (!sitF || s.situacao === sitF) && (!rcaF || s.rca === rcaF))
    .map(s => ({
      'Data': fmtDataFull(s.data), 'Vendedor': `${nomeRca(s.rca)} (${s.rca})`, 'Nº Pedido': s.pedido,
      'Situação': s.situacao, 'Tipo': s.tipo,
      'Departamentos': (s.deps || []).map(nomeDep).join(', ') || '—',
      'Valor': s.valor, 'Peso (kg)': s.peso
    }));
  tabela($('#tbStatus'), rows, {
    ordem: 'Valor', esquerda: ['Data', 'Vendedor', 'Nº Pedido', 'Situação', 'Tipo', 'Departamentos'], wrap: ['Departamentos'],
    fmt: {
      'Situação': v => `<span class="badge ${v === 'BLOQUEADO' ? 'danger' : v === 'MONTADO' ? 'warn' : 'ok'}">${esc(v)}</span>`,
      'Valor': v => `<b>${brl2(v)}</b>`, 'Peso (kg)': v => nf(v, 1)
    }
  });
}

function renderOpDevolucoes() {
  const per = getPer();
  if (!per) return;
  const agg = agregaPeriodo(per);
  const devs = (per.devolucoes || []).filter(d => rcaPermitido(d.rca) && (state.escopo === 'todos' || d.naMeta));
  const totDev = devs.reduce((s, d) => s + d.valor, 0);
  const totQtd = devs.reduce((s, d) => s + d.qtd, 0);
  const nfs = new Set(devs.map(d => d.nf)).size;
  const taxa = agg.fat > 0 ? totDev / agg.fat : 0;

  renderKpis($('#kpiDev'), [
    { label: 'Total Devolvido', valor: brl2(totDev), badge: { txt: nf(taxa * 100, 2) + '% do fat.', cls: taxa <= 0.015 ? 'up' : 'down' }, sub: `Líquido: ${brlC(agg.fat - totDev)}`, cor: COR.red },
    { label: 'Notas com Devolução', valor: nf(nfs), sub: `${nf(devs.length)} itens devolvidos`, cor: COR.amber },
    { label: 'Quantidade Devolvida', valor: nf(totQtd), sub: 'unidades / caixas', cor: COR.violet },
    { label: 'Ticket Médio Devol.', valor: nfs ? brl2(totDev / nfs) : '—', sub: 'por nota fiscal', cor: COR.cyan }
  ]);

  const byRca = {}, byDep = {};
  devs.forEach(d => {
    byRca[d.rca] = (byRca[d.rca] || 0) + d.valor;
    byDep[d.dep] = (byDep[d.dep] || 0) + d.valor;
  });
  const rOrd = Object.entries(byRca).sort((a, b) => a[1] - b[1]);
  chart('chDevRca', rOrd.length ? {
    grid: { left: 10, right: 66, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl2 },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: rOrd.map(([c]) => `${nomeRca(c)} (${c})`) }),
    series: [{ type: 'bar', barWidth: 14, data: rOrd.map(([, v]) => +v.toFixed(2)), itemStyle: { color: grad('rgba(251,113,133,.35)', '#fb7185', true), borderRadius: [0, 5, 5, 0] }, label: { show: true, position: 'right', color: '#fecdd3', fontSize: 10.5, formatter: p => brlC(p.value) } }]
  } : null);

  const dOrd = Object.entries(byDep).sort((a, b) => a[1] - b[1]);
  chart('chDevDep', dOrd.length ? {
    grid: { left: 10, right: 66, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: brl2 },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: dOrd.map(([c]) => nomeDep(c)) }),
    series: [{ type: 'bar', barWidth: 14, data: dOrd.map(([, v]) => +v.toFixed(2)), itemStyle: { color: grad('rgba(251,191,36,.35)', '#fbbf24', true), borderRadius: [0, 5, 5, 0] }, label: { show: true, position: 'right', color: '#fde68a', fontSize: 10.5, formatter: p => brlC(p.value) } }]
  } : null);

  const selR = $('#selDevRca');
  const curR = selR.value;
  const rcasU = [...new Set(devs.map(d => d.rca))].sort((a, b) => nomeRca(a).localeCompare(nomeRca(b), 'pt-BR'));
  selR.innerHTML = '<option value="">Todos os RCAs</option>' + rcasU.map(c => `<option value="${c}">${esc(nomeRca(c))} (${c})</option>`).join('');
  if (rcasU.includes(curR)) selR.value = curR;
  renderTabelaDev();
}

function renderTabelaDev() {
  const per = getPer();
  if (!per) return;
  const rcaF = $('#selDevRca').value || '';
  const busca = ($('#buscaDev').value || '').trim().toLowerCase();
  const rows = (per.devolucoes || [])
    .filter(d => rcaPermitido(d.rca) && (state.escopo === 'todos' || d.naMeta))
    .filter(d => !rcaF || d.rca === rcaF)
    .filter(d => !busca || d.cliente.toLowerCase().includes(busca) || d.produto.toLowerCase().includes(busca) || d.nf.includes(busca) || d.prodCod.includes(busca))
    .map(d => ({
      'Data': fmtDataFull(d.data), 'NF': d.nf, 'Vendedor': `${nomeRca(d.rca)} (${d.rca})`,
      'Cliente': d.cliente, 'Produto': `${d.prodCod} · ${d.produto}`,
      'Departamento': nomeDep(d.dep), 'Seção': d.secao, 'Qtd': d.qtd, 'Valor': d.valor
    }));
  tabela($('#tbDev'), rows, {
    ordem: 'Valor', esquerda: ['Data', 'NF', 'Vendedor', 'Cliente', 'Produto', 'Departamento', 'Seção'], wrap: ['Cliente', 'Produto'],
    fmt: { 'Qtd': nf, 'Valor': v => `<span class="neg">${brl2(v)}</span>` }
  });
}

function renderOpProdutos() {
  const per = getPer();
  if (!per) return;
  const prods = (per.produtos || []).filter(p => depPermitido(p.dep) && (p.fat > 0 || p.ped > 0 || p.dev > 0));
  const comEst = prods.filter(p => p.estoque > 0).length;
  const semEst = prods.length - comEst;
  const secsU = new Set(prods.map(p => `${p.dep}|${p.sec}`)).size;

  renderKpis($('#kpiProds'), [
    { label: 'Produtos Movimentados', valor: nf(prods.length), sub: `no filtro atual (${state.escopo === 'meta' ? '11 indústrias' : 'todos deptos'})`, cor: COR.cyan },
    { label: 'Seções Ativas', valor: nf(secsU), sub: 'cruzadas via PRODUTOS.xlsx', cor: COR.violet },
    { label: 'Com Estoque Disponível', valor: nf(comEst), badge: { txt: prods.length ? nf(comEst / prods.length * 100, 0) + '%' : '—', cls: 'up' }, sub: 'prontos para reposição', cor: COR.green },
    { label: 'Ruptura / Sem Estoque', valor: nf(semEst), badge: { txt: semEst ? 'Atenção' : 'OK', cls: semEst ? 'warn' : 'up' }, sub: 'vendidos mas estoque atual = 0', cor: COR.red }
  ]);

  const selDep = $('#selCatDep');
  const curDep = selDep.value;
  const depsU = [...new Set(prods.map(p => p.dep))].sort((a, b) => nomeDep(a).localeCompare(nomeDep(b), 'pt-BR'));
  selDep.innerHTML = `<option value="">Todos os departamentos (${depsU.length})</option>` + depsU.map(d => `<option value="${d}">${d} · ${esc(nomeDep(d))}</option>`).join('');
  if (depsU.includes(curDep)) selDep.value = curDep;
  atualizarSelectSecaoCatalogo();
  renderTabelaCatalogo();
}

function atualizarSelectSecaoCatalogo() {
  const per = getPer();
  if (!per) return;
  const depF = $('#selCatDep').value || '';
  const prods = (per.produtos || []).filter(p => depPermitido(p.dep) && (p.fat > 0 || p.ped > 0 || p.dev > 0) && (!depF || p.dep === depF));
  const secs = [...new Set(prods.map(p => p.sec))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const selSec = $('#selCatSec');
  const curSec = selSec.value;
  selSec.innerHTML = `<option value="">Todas as seções (${secs.length})</option>` + secs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  if (secs.includes(curSec)) selSec.value = curSec;
}

function renderTabelaCatalogo() {
  const per = getPer();
  if (!per) return;
  const depF = $('#selCatDep').value || '';
  const secF = $('#selCatSec').value || '';
  const busca = ($('#buscaCatProd').value || '').trim().toLowerCase();

  const rows = (per.produtos || [])
    .filter(p => depPermitido(p.dep) && (!depF || p.dep === depF) && (!secF || p.sec === secF))
    .filter(p => !busca || p.desc.toLowerCase().includes(busca) || p.cod.includes(busca) || (p.marca || '').toLowerCase().includes(busca))
    .map(p => {
      let fat = 0, ped = 0, qtd = 0;
      Object.entries(p.porRca || {}).forEach(([rca, arr]) => {
        if (!rcaPermitido(rca)) return;
        fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[2] || 0;
      });
      return {
        'Cód.': p.cod, 'Produto': p.desc, 'Departamento': nomeDep(p.dep), 'Seção': p.sec,
        'Marca': p.marca || '—', 'Faturado': fat, 'Pedidos': ped, 'Devolução': p.dev || 0,
        'Qtd': qtd, 'Positiv.': p.posFat || 0, 'Estoque': p.estoque
      };
    })
    .filter(r => r['Faturado'] > 0 || r['Pedidos'] > 0 || r['Devolução'] > 0);

  tabela($('#tbCatProds'), rows, {
    ordem: 'Faturado', esquerda: ['Cód.', 'Produto', 'Departamento', 'Seção', 'Marca'], wrap: ['Produto'],
    fmt: {
      'Faturado': v => `<b>${brl2(v)}</b>`, 'Pedidos': brl2,
      'Devolução': v => v > 0 ? `<span class="neg">${brl2(v)}</span>` : '—',
      'Qtd': nf, 'Positiv.': nf,
      'Estoque': v => v > 0 ? `<span class="pos">${nf(v)}</span>` : `<span class="neg">0</span>`
    }
  });
}

/* =====================================================================
   5. FONTES DE DADOS
   ===================================================================== */
function renderFontes() {
  $('#tagOrigem').textContent = D.origem || '';
  tabela($('#tbFontes'), (D.fontes || []).map(f => ({
    'Arquivo': f.arquivo, 'Tipo': f.tipo,
    'Linhas Lidas': f.linhasLidas,
    'Filtradas (Equipe)': f.linhasFiltradas,
    'Modificado em': f.modificado
  })), {
    esquerda: ['Arquivo', 'Tipo', 'Modificado em'],
    fmt: { 'Linhas Lidas': nf, 'Filtradas (Equipe)': v => `<b class="pos">${nf(v)}</b>` }
  });

  const eqCount = VEND_LISTA.filter(v => !v.ehExterno).length;
  const extCount = VEND_LISTA.length - eqCount;
  $('#tagRcasCount').textContent = `${eqCount} RCAs · Sup. ${SUP.cod}${extCount ? ` (+${extCount} externo)` : ''}`;
  tabela($('#tbFontesRcas'), VEND_LISTA.map(v => ({
    'RCA': v.cod, 'Nome': v.nome, 'Cadastro ERP': v.nomeErp || '—',
    'Papel': v.ehExterno ? 'Externo (não soma p/ Roberto)' : v.ehSupervisorRca ? 'RCA do Supervisor' : 'Vendedor',
    'Meta Total': v.metaTotal || null
  })), {
    esquerda: ['RCA', 'Nome', 'Cadastro ERP', 'Papel'],
    fmt: {
      'Papel': v => `<span class="badge ${v.includes('Externo') ? 'warn' : v.includes('Supervisor') ? 'violet' : 'info'}">${esc(v)}</span>`,
      'Meta Total': brl
    }
  });
}

/* ---------------- navegação e renderização ---------------- */
const PAGINAS = {
  geral: ['Visão Geral', 'Acompanhamento de metas do time, faturamento, pedidos e devoluções', renderGeral],
  industrias: ['Metas & Indústrias', 'Desempenho das 11 indústrias, positivação diária, seções e produtos', renderIndustrias],
  vendedores: ['Vendedores (RCA)', 'Ficha individual de metas, ranking e eficiência da equipe', renderVendedores],
  operacoes: ['Operações & Produtos', 'Pedidos em aberto (status), devoluções e catálogo de produtos', renderOperacoes],
  fontes: ['Fontes de Dados', 'Planilhas lidas, filtros aplicados e guia para base 2025', renderFontes]
};

function renderPaginaAtual() {
  atualizarChipYoy();
  const fn = PAGINAS[state.pagina]?.[2];
  if (fn) fn();
  requestAnimationFrame(() => Object.values(charts).forEach(c => c.resize()));
}

function irPara(p) {
  if (!PAGINAS[p]) p = 'geral';
  state.pagina = p;
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.page === p));
  $$('.page').forEach(s => s.classList.toggle('active', s.id === 'pg-' + p));
  $('#pageTitle').textContent = PAGINAS[p][0];
  $('#pageSub').textContent = PAGINAS[p][1];
  $('#sidebar').classList.remove('open');
  const btnTopGeral = $('#btnTopGeral');
  if (btnTopGeral) btnTopGeral.style.display = p === 'geral' ? 'none' : 'inline-flex';
  renderPaginaAtual();
}

function atualizarChipYoy() {
  const chip = $('#chipYoy');
  if (!chip) return;
  const ant = getPerAnt();
  if (ant) {
    chip.classList.add('ok');
    chip.textContent = `Comparativo YoY ativo (vs ${fmtPeriodoCurto(ant.key)})`;
  } else {
    chip.classList.remove('ok');
    chip.textContent = `Base ${fmtPeriodoCurto(state.periodo)} · pronta para 2025`;
  }
}

/* ---------------- inicialização & eventos ---------------- */
function init() {
  // Sidebar info
  const nEquipe = VEND_LISTA.filter(v => !v.ehExterno).length;
  $('#supNomeSide').textContent = SUP.nome || 'Supervisor Roberto';
  $('#supCodSide').textContent = `Sup. ${SUP.cod || '342'} · RCA ${SUP.rcaCod || '133'} · ${nEquipe} RCAs`;
  $('#txtToggleSupRca').textContent = `Incluir RCA ${SUP.rcaCod || '133'} (Roberto)`;

  // Períodos
  const selPer = $('#selPeriodo');
  selPer.innerHTML = PERIODOS.slice().reverse().map(pk => `<option value="${pk}">${fmtPeriodo(pk)}</option>`).join('');
  if (state.periodo) selPer.value = state.periodo;
  selPer.addEventListener('change', e => { state.periodo = e.target.value; renderPaginaAtual(); });

  // Escopo
  $$('#segEscopo button').forEach(b => b.addEventListener('click', () => {
    $$('#segEscopo button').forEach(x => x.classList.toggle('on', x === b));
    state.escopo = b.dataset.v;
    renderPaginaAtual();
  }));

  // Toggle RCA Supervisor
  $('#btnToggleSupRca').addEventListener('click', e => {
    state.comSupRca = !state.comSupRca;
    e.currentTarget.classList.toggle('on', state.comSupRca);
    renderPaginaAtual();
  });

  // Mobile menu
  $('#btnMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  // Indústrias events
  $('#selInd').addEventListener('change', e => { state.indSel = e.target.value; renderIndustrias(); });
  $('#selIndSecao').addEventListener('change', renderTabelaProdsIndustria);
  $('#buscaIndProd').addEventListener('input', renderTabelaProdsIndustria);

  // Vendedores events
  $('#selRca').addEventListener('change', e => selecionarRca(e.target.value));
  $('#buscaRca').addEventListener('input', renderVendedores);
  $('#selRcaDep').addEventListener('change', renderTabelaProdsRca);
  $('#buscaRcaProd').addEventListener('input', renderTabelaProdsRca);

  // Operações events
  $$('#segOpTab button').forEach(b => b.addEventListener('click', () => { state.opTab = b.dataset.v; renderOperacoes(); }));
  $('#selStatusSit').addEventListener('change', renderTabelaStatus);
  $('#selStatusRca').addEventListener('change', renderTabelaStatus);
  $('#selDevRca').addEventListener('change', renderTabelaDev);
  $('#buscaDev').addEventListener('input', renderTabelaDev);
  $('#selCatDep').addEventListener('change', () => { atualizarSelectSecaoCatalogo(); renderTabelaCatalogo(); });
  $('#selCatSec').addEventListener('change', renderTabelaCatalogo);
  $('#buscaCatProd').addEventListener('input', renderTabelaCatalogo);

  // Hash nav
  window.addEventListener('hashchange', () => irPara(location.hash.slice(1)));

  // Relógio e timestamp
  const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); setInterval(tick, 1000);
  if (D.geradoEm) {
    const [d, h] = D.geradoEm.split(' ');
    $('#geradoEm').textContent = d.split('-').reverse().join('/') + ' às ' + (h || '').slice(0, 5);
  }

  // Botão link fixo 24h
  const LINK_NUVEM = 'https://ArgonBlank.github.io/argon-dashboard/';
  const btnShare = $('#btnShare');
  if (btnShare) {
    btnShare.style.display = 'inline-flex';
    btnShare.addEventListener('click', () => {
      navigator.clipboard.writeText(LINK_NUVEM);
      toast(`✔ Link fixo 24h copiado:<br><b>${LINK_NUVEM}</b>`, 5000);
    });
  }

  // Botão Atualizar dados (local vs GitHub Pages)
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
        else toast('Erro ao atualizar:<br><pre style="white-space:pre-wrap;font-size:11px">' + esc(j.log || '') + '</pre>', 9000);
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
        toast(novoGerado && novoGerado !== D.geradoEm ? '✔ Novos dados encontrados na nuvem! Recarregando...' : '✔ Dados sincronizados com a nuvem! Recarregando...');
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

  if (!PERIODOS.length) toast('Nenhum dado carregado. Rode o <b>atualizar-dados.ps1</b>.', 8000);
  iniciarAbertura();
}

/* ---------------- animação de abertura (Splash + Dashboard) ---------------- */
function animarNumeroKpi(el, delayMs, durMs = 920) {
  const txt = (el.textContent || '').trim();
  const m = txt.match(/^(.*?)([-]?\d[\d.]*(?:,\d+)?)(.*)$/);
  if (!m) return;
  const prefix = m[1], numStr = m[2], suffix = m[3];
  const decMatch = numStr.match(/,(\d+)$/);
  const dec = decMatch ? decMatch[1].length : 0;
  const target = parseFloat(numStr.replace(/\./g, '').replace(',', '.'));
  if (!isFinite(target) || target === 0) return;

  el.textContent = prefix + nf(0, dec) + suffix;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (el.isConnected) el.textContent = txt;
  };
  setTimeout(() => {
    if (!el.isConnected || done) return;
    let t0 = null;
    const step = now => {
      if (!el.isConnected || done) return;
      if (t0 === null) t0 = now;
      const p = Math.max(0, Math.min(1, (now - t0) / durMs));
      const ease = 1 - Math.pow(1 - p, 4);
      if (p >= 1) { finish(); return; }
      el.textContent = prefix + nf(target * ease, dec) + suffix;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, delayMs);
  setTimeout(finish, delayMs + durMs + 80);
}

function prepararAnimacaoDashboard() {
  const active = $('.page.active');
  if (!active) return;

  [...active.querySelectorAll('.rca-selector-bar, .rca-pills, .sub-tabs, .detail-h')].forEach((el, i) => {
    el.style.setProperty('--d', `${(0.16 + i * 0.05).toFixed(2)}s`);
  });

  [...active.querySelectorAll('.kpi')].forEach((kpi, i) => {
    const delay = 0.18 + i * 0.065;
    kpi.style.setProperty('--d', `${delay.toFixed(3)}s`);
    const valEl = kpi.querySelector('.kpi-v');
    if (valEl) animarNumeroKpi(valEl, Math.round(delay * 1000), 920);
    const fill = kpi.querySelector('.kpi-prog-fill');
    if (fill) {
      const targetW = fill.style.width;
      fill.style.transition = 'none';
      fill.style.width = '0%';
      setTimeout(() => {
        fill.style.transition = 'width .95s cubic-bezier(.22,1,.36,1)';
        fill.style.width = targetW;
      }, Math.round((delay + 0.14) * 1000));
    }
  });

  [...active.querySelectorAll('.card')].forEach((card, i) => {
    card.style.setProperty('--d', `${(0.36 + i * 0.095).toFixed(3)}s`);
  });

  [...active.querySelectorAll('.table-wrap')].forEach(tw => {
    [...tw.querySelectorAll('tbody tr')].slice(0, 14).forEach((tr, i) => {
      tr.style.setProperty('--rd', `${(0.58 + i * 0.028).toFixed(3)}s`);
    });
  });
}

function setEscopoUI(v) {
  state.escopo = v;
  $$('#segEscopo button').forEach(x => x.classList.toggle('on', x.dataset.v === v));
}

function preencherTooltipsHub() {
  const per = getPer();
  if (!per) return;
  const fatPorDep = {};
  (per.rcaDep || []).forEach(r => {
    if (!rcaPermitido(r.rca)) return;
    fatPorDep[r.dep] = (fatPorDep[r.dep] || 0) + (r.fat || 0);
  });
  $$('#introBrandsGrid .brand-tile').forEach(btn => {
    const dep = btn.dataset.dep;
    const nome = btn.dataset.nome || nomeDep(dep);
    const tip = btn.querySelector('.brand-tip');
    if (!tip) return;
    const fat = fatPorDep[dep] || 0;
    tip.innerHTML = fat > 0 ? `${esc(nome)} · <b>${brlC(fat)}</b>` : esc(nome);
  });
}

let hubJaEntrou = false;
let hubAtivo = true;

function abrirHubIndustrias() {
  const overlay = $('#introOverlay');
  const stage = $('#introStage');
  if (!overlay || !stage) return;
  $('#sidebar').classList.remove('open');
  preencherTooltipsHub();

  const total = $$('#introBrandsGrid .brand-tile').length || 15;
  const countEl = $('#introBrandsCount');
  const lblEl = $('#introBrandsLbl');
  if (lblEl) lblEl.textContent = 'Selecione uma Indústria';
  if (countEl) countEl.textContent = `${total} marcas`;

  stage.classList.add('show-brands', 'brands-ready', 'hub-interactive');
  overlay.classList.add('hub-reopen');
  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';
  // Forçar reflow para animar a reabertura
  void overlay.offsetWidth;
  overlay.classList.remove('out');
  document.body.classList.add('intro-lock');
  hubAtivo = true;
}

function iniciarAbertura() {
  const overlay = $('#introOverlay');
  const stage = $('#introStage');
  const countEl = $('#introBrandsCount');
  const lblEl = $('#introBrandsLbl');
  const statusEl = $('#introStatus');
  const btnGeral = $('#btnHubGeral');
  const paginaInicial = location.hash.slice(1) || 'geral';
  const reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Botões do dashboard para voltar ao Hub ou ir direto para Visão Geral
  const irParaGeral = () => {
    setEscopoUI('meta');
    if (location.hash !== '#geral') { try { history.replaceState(null, '', '#geral'); } catch {} }
    irPara('geral');
  };
  ['#btnTopHub', '#btnSideHub', '#btnBrandHub', '#btnIndHub'].forEach(sel => {
    const b = $(sel);
    if (b) b.addEventListener('click', abrirHubIndustrias);
  });
  ['#btnTopGeral', '#btnIndGeral'].forEach(sel => {
    const b = $(sel);
    if (b) b.addEventListener('click', irParaGeral);
  });

  if (!overlay) {
    document.body.classList.remove('intro-lock', 'intro-reveal');
    irPara(paginaInicial);
    return;
  }

  preencherTooltipsHub();

  const timers = [];
  const agendar = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const limparTimers = () => { while (timers.length) clearTimeout(timers.pop()); };
  let revealTimer = null;

  const finalizarReveal = () => {
    bootAnimating = false;
    document.body.classList.remove('intro-reveal', 'intro-lock');
    $$('.kpi-prog-fill').forEach(f => { f.style.transition = ''; });
    requestAnimationFrame(() => Object.values(charts).forEach(c => c.resize()));
  };

  const ativarHubInterativo = () => {
    limparTimers();
    const total = $$('#introBrandsGrid .brand-tile').length || 15;
    if (stage) stage.classList.add('show-brands', 'brands-ready', 'hub-interactive');
    if (lblEl) lblEl.textContent = 'Selecione uma Indústria';
    if (countEl) countEl.textContent = `${total} marcas`;
    if (statusEl) statusEl.textContent = '✔ Tudo pronto';
  };

  const entrarNoDashboard = ({ pagina = 'geral', dep = null } = {}) => {
    limparTimers();
    clearTimeout(revealTimer);
    hubAtivo = false;
    hubJaEntrou = true;

    if (pagina === 'industrias' && dep) {
      setEscopoUI(depNaMeta(dep) ? 'meta' : 'todos');
      state.indSel = dep;
    } else if (pagina === 'geral') {
      setEscopoUI('meta');
    }

    const alvoHash = '#' + pagina;
    if (location.hash !== alvoHash) { try { history.replaceState(null, '', alvoHash); } catch {} }

    bootAnimating = true;
    try {
      irPara(pagina);
      prepararAnimacaoDashboard();
    } catch (err) {
      console.error('Erro ao renderizar dashboard:', err);
    }

    overlay.classList.add('out');
    document.body.classList.remove('intro-lock');
    document.body.classList.remove('intro-reveal');
    void document.body.offsetWidth;
    document.body.classList.add('intro-reveal');

    setTimeout(() => {
      if (!hubAtivo && overlay) {
        overlay.classList.add('hidden');
        overlay.style.display = 'none';
      }
    }, 520);
    revealTimer = setTimeout(finalizarReveal, 1950);
  };

  // Cliques nas 15 logos das indústrias
  $$('#introBrandsGrid .brand-tile').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const dep = btn.dataset.dep;
      entrarNoDashboard({ pagina: 'industrias', dep });
    });
  });

  // Clique no botão Visão Geral Consolidada
  if (btnGeral) {
    btnGeral.addEventListener('click', e => {
      e.stopPropagation();
      entrarNoDashboard({ pagina: 'geral' });
    });
  }

  // Tecla ESC: durante abertura pula direto pro Hub pronto; se reaberto, volta pro painel
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !hubAtivo) return;
    if (stage && !stage.classList.contains('hub-interactive')) {
      ativarHubInterativo();
    } else if (hubJaEntrou) {
      hubAtivo = false;
      overlay.classList.add('out');
      document.body.classList.remove('intro-lock');
      setTimeout(() => {
        if (!hubAtivo && overlay) {
          overlay.classList.add('hidden');
          overlay.style.display = 'none';
        }
      }, 520);
    }
  });

  if (reduzido) {
    ativarHubInterativo();
    return;
  }

  // Ato 2: ARGON sobe suavemente e as 15 indústrias entram em cascata
  agendar(() => {
    if (!hubAtivo) return;
    if (stage) stage.classList.add('show-brands');
    if (statusEl) statusEl.textContent = 'Conectando indústrias parceiras...';
    const total = $$('#introBrandsGrid .brand-tile').length || 15;
    for (let i = 1; i <= total; i++) {
      agendar(() => {
        if (!hubAtivo) return;
        if (countEl) countEl.textContent = `${String(i).padStart(2, '0')} / ${total}`;
      }, 130 + (i - 1) * 62);
    }
  }, 1150);

  // Onda final de energia pelas 15 logos
  agendar(() => {
    if (!hubAtivo) return;
    if (stage) stage.classList.add('brands-ready');
    if (statusEl) statusEl.textContent = '✔ 15 indústrias prontas para consulta';
  }, 2620);

  // Hub pronto e interativo: revela o botão Visão Geral Consolidada e aguarda escolha
  agendar(() => {
    if (!hubAtivo) return;
    ativarHubInterativo();
  }, 3220);
}

function toast(msg, ms = 4000) {
  const t = $('#toast');
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

try {
  init();
} catch (err) {
  console.error('Erro na inicialização:', err);
  document.body.classList.remove('intro-lock', 'intro-reveal');
  const ov = document.getElementById('introOverlay');
  if (ov) ov.remove();
}
})();
