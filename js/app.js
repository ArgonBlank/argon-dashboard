/* =====================================================================
   ARGON · Painel de Metas e Vendas (v2)
   Lê window.DADOS (gerado por atualizar-dados.ps1) e renderiza o painel.
   ===================================================================== */
(() => {
'use strict';

let D = window.DADOS || {};
let PERFIL = null;
let SESSION = null;
const SB_CFG = window.ARGON_SUPABASE || null;
const SB = (SB_CFG && window.supabase)
  ? window.supabase.createClient(SB_CFG.url, SB_CFG.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    })
  : null;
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

/* ---------------- índices de metadados (atualizados após login) ---------------- */
let SUP = { cod: '342', rcaCod: '133', nome: 'Supervisor Roberto', metaTotal: 0, metasPorDep: {} };
let IND_LISTA = [];
let IND_MAP = {};
let DEP_MAP = {};
let VEND_LISTA = [];
let VEND_MAP = {};
let PERIODOS = [];

const isAdmin = () => PERFIL && PERFIL.papel === 'admin';
const isSup = () => PERFIL && PERFIL.papel === 'supervisor';
const isVend = () => PERFIL && PERFIL.papel === 'vendedor';
const isForn = () => PERFIL && PERFIL.papel === 'fornecedor';
const podeVerVendedoresNaInd = () => !PERFIL || isAdmin() || isSup() || (isForn() && !!PERFIL.mostrar_vendedores);
const podeVerMetasNaInd = () => !PERFIL || isAdmin() || isSup() || isVend() || (isForn() && !!PERFIL.mostrar_metas);
const paginasPermitidas = () => {
  if (!PERFIL || isAdmin()) return ['geral', 'industrias', 'vendedores', 'mapa', 'operacoes', 'fontes', 'admin'];
  if (isSup()) return ['geral', 'industrias', 'vendedores', 'mapa', 'operacoes', 'fontes'];
  if (isVend()) return ['vendedores', 'industrias', 'mapa'];
  if (isForn()) return ['industrias'];
  return ['geral'];
};

function carregarDados(novoDados) {
  D = novoDados || {};
  SUP = D.supervisor || { cod: '342', rcaCod: '133', nome: 'Supervisor Roberto', metaTotal: 0, metasPorDep: {} };
  IND_LISTA = D.industrias || [];
  IND_MAP = Object.fromEntries(IND_LISTA.map(i => [i.cod, i]));
  DEP_MAP = D.departamentos || {};
  VEND_LISTA = D.vendedores || [];
  VEND_MAP = Object.fromEntries(VEND_LISTA.map(v => [v.cod, v]));
  PERIODOS = D.periodosLista || [];

  state.periodo = PERIODOS[PERIODOS.length - 1] || null;
  state.mapaMes = state.periodo;
  state.mapaAno = state.periodo ? state.periodo.slice(0, 4) : null;
  state.mapaDe = PERIODOS[0] || null;
  state.mapaAte = PERIODOS[PERIODOS.length - 1] || null;
  if (isForn()) {
    state.escopo = 'todos';
    const perm = (PERFIL && PERFIL.industrias_permitidas) || [];
    state.indSel = perm[0] || IND_LISTA[0]?.cod || Object.keys(DEP_MAP)[0] || null;
  } else {
    state.indSel = IND_LISTA[0]?.cod || Object.keys(DEP_MAP)[0] || null;
  }
  if (isVend()) {
    state.rcaSel = (PERFIL && PERFIL.rca_cod) || VEND_LISTA[0]?.cod || null;
  } else {
    state.rcaSel = (VEND_LISTA.find(v => !v.ehExterno) || VEND_LISTA[0])?.cod || null;
  }
  state.rcasSel = state.rcaSel ? [state.rcaSel] : [];
}

const nomeDep = cod => {
  if (IND_MAP[cod]) return IND_MAP[cod].nome;
  if (DEP_MAP[cod]) return DEP_MAP[cod].nome;
  return `Dep. ${cod}`;
};
const depNaMeta = cod => !!IND_MAP[cod] || !!(DEP_MAP[cod] && DEP_MAP[cod].naMeta);
const nomeRca = cod => VEND_MAP[cod] ? VEND_MAP[cod].nome : `RCA ${cod}`;
const isSupRca = cod => !!(VEND_MAP[cod] && VEND_MAP[cod].ehSupervisorRca) || (SUP.rcaCod && cod === SUP.rcaCod);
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
  rcasSel: [],
  opTab: 'status',
  mapaPerModo: 'mes',    // 'mes' | 'ano' | 'intervalo' | 'tudo'
  mapaMes: null,
  mapaAno: null,
  mapaDe: null,
  mapaAte: null,
  mapaMetrica: 'fat',    // 'fat' | 'ped'
  mapaCamada: 'clientes',// 'clientes' | 'calor' | 'cidades'
  mapaEstilo: 'dark',    // 'dark' | 'sat' | 'light'
  mapaRotas: true,
  mapaChartModo: 'cidades',
  mapaCidade: '',
  mapaRca: '',
  mapaDep: '',
  mapaCliAtivo: null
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
  if (isVend()) return true;
  if (isForn() && !PERFIL.mostrar_vendedores) return true;
  if (isExtRca(rca)) return false;
  return state.comSupRca || !isSupRca(rca);
}
function depPermitido(dep) {
  if (isForn()) return true;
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
window.addEventListener('resize', () => {
  Object.values(charts).forEach(c => c.resize());
  if (mapaLeaflet) mapaLeaflet.invalidateSize();
});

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
    porRca[v.cod] = { cod: v.cod, nome: v.nome, ehSup: !!v.ehSupervisorRca, ehExt: !!v.ehExterno, meta: v.metaTotal || 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0 };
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
  const depSets = (isForn() && !PERFIL.mostrar_vendedores) ? (per.depSetsCom || {}) : (state.comSupRca ? (per.depSetsCom || {}) : (per.depSetsSem || {}));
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

  // Garantir departamento selecionado (ou todas as indústrias permitidas do fornecedor) presente mesmo com 0
  if (isForn()) {
    ((PERFIL && PERFIL.industrias_permitidas) || []).forEach(c => {
      if (!agg.porDep[c]) {
        agg.porDep[c] = { cod: c, nome: nomeDep(c), naMeta: depNaMeta(c), meta: 0, metaPosDia: 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0, posFat: 0, posPed: 0, mixFat: 0, diasFat: 0, mediaPosDia: 0, pctMeta: null };
      }
    });
  }
  if ((state.escopo === 'todos' || isForn()) && state.indSel && !agg.porDep[state.indSel] && DEP_MAP[state.indSel]) {
    agg.porDep[state.indSel] = { cod: state.indSel, nome: nomeDep(state.indSel), naMeta: depNaMeta(state.indSel), meta: 0, metaPosDia: 0, fat: 0, bon: 0, ped: 0, dev: 0, pesoFat: 0, qtdFat: 0, posFat: 0, posPed: 0, mixFat: 0, diasFat: 0, mediaPosDia: 0, pctMeta: null };
  }

  // Lista de departamentos disponíveis
  const deps = Object.values(agg.porDep)
    .filter(d => isForn() ? true : (d.naMeta || (state.escopo === 'todos' && (d.fat > 0 || d.ped > 0 || d.cod === state.indSel))))
    .sort((a, b) => (b.fat - a.fat) || (b.naMeta - a.naMeta) || (b.meta - a.meta));

  if (!state.indSel || !deps.some(d => d.cod === state.indSel)) {
    state.indSel = deps[0]?.cod || null;
  }

  const verMetas = podeVerMetasNaInd();
  const indBar = $('#indSelectorBar');
  const pillsInd = $('#pillsInd');
  if (indBar) indBar.style.display = (isForn() && deps.length <= 1) ? 'none' : 'flex';
  if (pillsInd) pillsInd.style.display = (isForn() && deps.length <= 1) ? 'none' : 'flex';

  // Dropdown + Pills
  const sel = $('#selInd');
  sel.innerHTML = deps.map(d =>
    `<option value="${d.cod}">${d.cod} · ${d.nome} — ${brlC(d.fat)}${(verMetas && d.pctMeta != null) ? ` (${nf(d.pctMeta * 100, 1)}%)` : ''}</option>`
  ).join('');
  if (state.indSel) sel.value = state.indSel;

  $('#pillsInd').innerHTML = deps.map(d => {
    const pTxt = (verMetas && d.pctMeta != null)
      ? `<span class="pct-pill" style="background:${alpha(corMeta(d.pctMeta), .18)};color:${corMeta(d.pctMeta)}">${nf(d.pctMeta * 100, 0)}%</span>`
      : `<span class="cod">${brlC(d.fat)}</span>`;
    return `<button class="rca-pill ${d.cod === state.indSel ? 'on' : ''}" data-dep="${d.cod}"><span>${esc(d.nome)}</span>${pTxt}</button>`;
  }).join('');
  $$('#pillsInd button[data-dep]').forEach(b => b.addEventListener('click', () => {
    state.indSel = b.dataset.dep;
    renderIndustrias();
  }));

  renderDetalheIndustria(per, agg);
  const cardHeat = $('#cardIndHeat');
  if (isAdmin() || isSup() || !PERFIL) {
    if (cardHeat) cardHeat.style.display = '';
    renderHeatmapRcaInd(per);
  } else {
    if (cardHeat) cardHeat.style.display = 'none';
  }
}

function renderDetalheIndustria(per, agg) {
  const cod = state.indSel;
  const d = agg.porDep[cod];
  if (!d) return;
  const indMeta = IND_MAP[cod];
  const depMeta = DEP_MAP[cod] || {};
  const verVends = podeVerVendedoresNaInd();
  const verMetas = podeVerMetasNaInd();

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
  if (isForn() && !verMetas) {
    $('#indSubTag').textContent = 'Painel exclusivo da marca';
  } else if (isVend()) {
    $('#indSubTag').textContent = d.meta > 0 ? `Sua meta nesta indústria: ${brl(d.meta)}` : 'Seu desempenho nesta indústria';
  } else {
    $('#indSubTag').textContent = d.naMeta && verMetas ? `Meta Supervisor: ${brl(d.meta)} · Positivação Diária: ${d.metaPosDia}/dia` : 'Departamento extra (fora da planilha de metas)';
  }

  const saldo = (verMetas && d.meta > 0) ? d.fat - d.meta : null;
  const taxaDev = d.fat > 0 ? d.dev / d.fat : 0;

  renderKpis($('#kpiInd'), [
    {
      label: 'Faturamento', valor: brlC(d.fat),
      badge: verMetas ? (d.pctMeta != null ? { txt: pct(d.pctMeta), cls: clsMeta(d.pctMeta) } : { txt: 'Sem meta', cls: 'info' }) : null,
      sub: verMetas
        ? (d.meta > 0 ? `Meta: ${brlC(d.meta)} · ${saldo >= 0 ? '+' + brlC(saldo) : 'Falta ' + brlC(Math.abs(saldo))}` : 'Departamento fora da meta')
        : `Período ${fmtPeriodo(state.periodo)}`,
      prog: verMetas ? d.pctMeta : null, cor: COR.cyan
    },
    {
      label: 'Pedidos de Venda', valor: brlC(d.ped),
      badge: (verMetas && d.meta > 0) ? { txt: pct(d.ped / d.meta), cls: clsMeta(d.ped / d.meta) } : null,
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
      badge: (verMetas && d.metaPosDia > 0)
        ? { txt: `${nf(d.mediaPosDia, 1)} / ${d.metaPosDia} dia`, cls: d.mediaPosDia >= d.metaPosDia ? 'up' : 'warn' }
        : { txt: `${nf(d.mediaPosDia, 1)}/dia`, cls: 'info' },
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

  // Gráfico Realizado x Meta por Vendedor nessa Indústria (respeita permissão do perfil)
  const cardIndRca = $('#cardIndRca');
  const cardIndSecoes = $('#cardIndSecoes');
  if (verVends) {
    if (cardIndRca) cardIndRca.style.display = '';
    if (cardIndSecoes) { cardIndSecoes.classList.remove('span-12'); cardIndSecoes.classList.add('span-5'); }
    if ($('#titIndRca')) $('#titIndRca').textContent = verMetas ? 'Realizado × Meta por Vendedor na Indústria' : 'Faturamento por Vendedor na Indústria';
    if ($('#tagIndRca')) $('#tagIndRca').textContent = verMetas ? 'faturamento vs meta individual' : 'desempenho por vendedor';

    const rcaRows = VEND_LISTA.filter(v => rcaPermitido(v.cod)).map(v => {
      const rec = (per.rcaDep || []).find(x => x.rca === v.cod && x.dep === cod) || {};
      const m = verMetas ? ((v.metasPorDep && v.metasPorDep[cod]) || 0) : 0;
      const f = rec.fat || 0;
      return { cod: v.cod, nome: v.nome, ehSup: !!v.ehSupervisorRca, meta: m, fat: f, ped: rec.ped || 0, pos: rec.posFat || 0, pct: m > 0 ? f / m : null };
    }).sort((a, b) => a.fat - b.fat);

    const seriesRca = [];
    if (verMetas) {
      seriesRca.push({ name: 'Meta', type: 'bar', barGap: '-100%', barWidth: 14, z: 1, data: rcaRows.map(r => r.meta), itemStyle: { color: 'rgba(148,163,184,.16)', borderColor: 'rgba(148,163,184,.4)', borderWidth: 1, borderRadius: [0, 4, 4, 0] } });
    }
    seriesRca.push({
      name: 'Faturado', type: 'bar', barWidth: 14, z: 2,
      data: rcaRows.map(r => ({ value: +r.fat.toFixed(2), itemStyle: { color: grad(alpha(verMetas ? corMeta(r.pct) : COR.cyan, .35), verMetas ? corMeta(r.pct) : COR.cyan, true), borderRadius: [0, 4, 4, 0] } })),
      label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => { const r = rcaRows[p.dataIndex]; return (verMetas && r.meta > 0) ? `${brlC(r.fat)} (${nf(r.pct * 100, 0)}%)` : brlC(r.fat); } }
    });

    chart('chIndRca', rcaRows.length ? {
      legend: legenda(), grid: { left: 10, right: 108, top: 34, bottom: 0, containLabel: true },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const r = rcaRows[ps[0].dataIndex];
          return `<b>${r.nome} (RCA ${r.cod})</b><br>` +
            `Faturado: <b>${brl(r.fat)}</b>` + (verMetas && r.meta ? ` (${nf(r.pct * 100, 1)}% da meta)` : '') + `<br>` +
            (verMetas && r.meta ? `Meta: <b>${brl(r.meta)}</b><br>` : '') +
            `Pedidos: <b>${brl(r.ped)}</b> · Positivação: <b>${nf(r.pos)}</b> cli`;
        }
      },
      xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
      yAxis: eixo({ type: 'category', data: rcaRows.map(r => r.nome), axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
      series: seriesRca
    } : null);
  } else {
    if (cardIndRca) cardIndRca.style.display = 'none';
    if (cardIndSecoes) { cardIndSecoes.classList.remove('span-5'); cardIndSecoes.classList.add('span-12'); }
  }

  // Top Seções da Indústria (suporta dados com ou sem porRca)
  const secs = (per.secoes || [])
    .filter(s => s.dep === cod)
    .map(s => {
      let fat = 0, ped = 0, qtd = 0;
      if (s.porRca && Object.keys(s.porRca).length) {
        Object.entries(s.porRca).forEach(([rca, arr]) => {
          if (!rcaPermitido(rca)) return;
          fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[3] || 0;
        });
      } else {
        fat = s.fat || 0; ped = s.ped || 0; qtd = s.qtdFat || 0;
      }
      return { secao: s.secao, fat, ped, qtd, pos: s.posFat, mix: s.mixFat };
    })
    .filter(s => s.fat > 0 || s.ped > 0)
    .sort((a, b) => b.fat - a.fat);

  const topSecs = secs.slice(0, 12).reverse();
  chart('chIndSecoes', topSecs.length ? {
    grid: { left: 10, right: 70, top: 10, bottom: 0, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => { const s = topSecs[ps[0].dataIndex]; return `<b>${s.secao}</b><br>Faturado: <b>${brl(s.fat)}</b><br>Pedidos: <b>${brl(s.ped)}</b>` + (s.mix ? `<br>Mix: <b>${s.mix} SKUs</b>` : ''); } },
    xAxis: eixo({ type: 'value', splitNumber: 3, axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: topSecs.map(s => s.secao), axisLabel: { color: '#c7d3e4', fontSize: 10.5, width: 140, overflow: 'truncate' } }),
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
  const cardIndDiario = $('#cardIndDiario');
  if (isVend() && !dias.length) {
    if (cardIndDiario) cardIndDiario.style.display = 'none';
  } else {
    if (cardIndDiario) cardIndDiario.style.display = '';
    $('#tagIndPosDia').textContent = (verMetas && d.metaPosDia > 0) ? `Meta positivação diária: ${d.metaPosDia} clientes/dia` : 'Faturamento e positivação por dia';
    const usarComSup = isForn() && !verVends ? true : state.comSupRca;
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
        { name: 'Faturado', type: 'bar', data: dias.map(x => usarComSup ? x.fat : x.fatS), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [4, 4, 0, 0] } },
        { name: 'Pedidos', type: 'bar', data: dias.map(x => usarComSup ? x.ped : x.pedS), itemStyle: { color: 'rgba(167,139,250,.35)', borderRadius: [4, 4, 0, 0] } },
        {
          name: 'Positivação (clientes/dia)', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 7,
          data: dias.map(x => usarComSup ? x.posFat : x.posFatS),
          lineStyle: { width: 2.5, color: COR.green }, itemStyle: { color: COR.green },
          markLine: (verMetas && d.metaPosDia > 0) ? {
            silent: true, symbol: 'none',
            lineStyle: { color: COR.amber, type: 'dashed', width: 1.5 },
            label: { formatter: `Meta ${d.metaPosDia}/dia`, color: COR.amber, fontSize: 10.5 },
            data: [{ yAxis: d.metaPosDia }]
          } : undefined
        }
      ]
    } : null);
  }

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
      if (p.porRca && Object.keys(p.porRca).length) {
        Object.entries(p.porRca).forEach(([rca, arr]) => {
          if (!rcaPermitido(rca)) return;
          fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[2] || 0;
        });
      } else {
        fat = p.fat || 0; ped = p.ped || 0; qtd = p.qtdFat || 0;
      }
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
      const p = m > 0 ? +(f / m * 100).toFixed(1) : -1;
      hd.push([xi, yi, p, f, m]);
    });
  });
  chart('chIndHeat', {
    grid: { left: 10, right: 20, top: 10, bottom: 78, containLabel: true },
    tooltip: {
      formatter: p => {
        const d = p.data;
        const v = vends[d[1]], ind = inds[d[0]];
        return `<b>${v.nome} (RCA ${v.cod})</b> · ${ind.nome}<br>Faturado: <b>${brl(d[3])}</b><br>` +
          (d[4] > 0 ? `Meta: <b>${brl(d[4])}</b><br>Atingimento: <b>${nf(d[2], 1)}%</b>` : `<i>Sem meta definida nesta indústria</i>`);
      }
    },
    xAxis: eixo({ type: 'category', data: inds.map(i => i.nome), axisLabel: { rotate: 24, fontSize: 10.5, color: '#c7d3e4' } }),
    yAxis: eixo({ type: 'category', data: vends.map(v => `${v.nome} (${v.cod})`), inverse: true, axisLabel: { color: '#c7d3e4', fontSize: 11 } }),
    visualMap: {
      type: 'piecewise',
      dimension: 2,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemWidth: 14,
      itemHeight: 11,
      itemGap: 12,
      textStyle: { color: '#9fb3c8', fontSize: 11 },
      pieces: [
        { min: 120, label: '≥ 120%', color: '#10b981' },
        { min: 100, lt: 120, label: '100%–119%', color: '#059669' },
        { min: 80, lt: 100, label: '80%–99%', color: '#0284c7' },
        { min: 60, lt: 80, label: '60%–79%', color: '#b45309' },
        { min: 30, lt: 60, label: '30%–59%', color: '#991b1b' },
        { min: 0, lt: 30, label: '< 30%', color: '#4c0519' },
        { lt: 0, label: 'Sem meta', color: '#1e293b' }
      ]
    },
    series: [{
      type: 'heatmap', data: hd,
      itemStyle: { borderColor: '#0b1220', borderWidth: 2, borderRadius: 4 },
      label: { show: true, color: '#f8fafc', fontSize: 10, fontWeight: 600, formatter: p => p.data[2] < 0 ? '—' : nf(p.data[2], 0) + '%' },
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
  const rcaBar = $('#rcaSelectorBar');
  const pillsRca = $('#pillsRca');
  const cardRank = $('#cardRcaRank');
  const cardScatter = $('#cardRcaScatter');
  const tagRank = $('#tagRcaRank');

  // Modo VENDEDOR (RCA): ficha individual do próprio RCA + Ranking Geral da Equipe (somente leitura)
  if (isVend()) {
    state.rcaSel = (PERFIL && PERFIL.rca_cod) || VEND_LISTA[0]?.cod || null;
    state.rcasSel = state.rcaSel ? [state.rcaSel] : [];
    if (rcaBar) rcaBar.style.display = 'none';
    if (pillsRca) pillsRca.style.display = 'none';
    if (cardScatter) cardScatter.style.display = 'none';
    if (cardRank) { cardRank.classList.remove('span-7'); cardRank.classList.add('span-12'); }
    if (tagRank) tagRank.textContent = 'somente visualização · sua posição destacada';

    const rkRaw = (D.rankingEquipe && D.rankingEquipe[state.periodo]) || [];
    const rkEq = rkRaw.filter(x => !x.ehExt).map(x => ({
      ...x,
      fat: state.escopo === 'meta' ? x.fatMeta : x.fatTodos,
      ped: state.escopo === 'meta' ? x.pedMeta : x.pedTodos,
      pos: state.escopo === 'meta' ? x.posMeta : x.posTodos,
      pctMeta: state.escopo === 'meta' ? x.pctMetaMeta : x.pctMetaTodos
    })).sort((a, b) => b.fat - a.fat);
    const rkExt = rkRaw.filter(x => x.ehExt).map(x => ({
      ...x,
      fat: state.escopo === 'meta' ? x.fatMeta : x.fatTodos,
      ped: state.escopo === 'meta' ? x.pedMeta : x.pedTodos,
      pos: state.escopo === 'meta' ? x.posMeta : x.posTodos,
      pctMeta: null
    })).sort((a, b) => b.fat - a.fat);

    const rkAll = [...rkEq, ...rkExt];
    const tbRows = rkAll.map(o => ({
      _cod: o.cod,
      _sel: o.cod === state.rcaSel,
      _isYou: o.cod === state.rcaSel,
      _rank: o.ehExt ? null : (rkEq.indexOf(o) + 1),
      _ehSup: !!o.ehSup,
      _ehExt: !!o.ehExt,
      'Vendedor': o.nome,
      'Meta': o.meta || null,
      'Faturado': o.fat,
      '% Meta': o.pctMeta,
      'Pedidos': o.ped,
      'Positiv.': o.pos
    }));

    tabela($('#tbRca'), tbRows, {
      ordem: 'Faturado',
      esquerda: ['Vendedor'],
      fmt: {
        'Vendedor': (v, r) => {
          const badge = r._ehExt
            ? `<span class="rank ext">EXT</span>`
            : r._ehSup
              ? `<span class="rank sup">SUP</span>`
              : `<span class="rank ${r._rank <= 3 ? 'r' + r._rank : ''}">${r._rank}</span>`;
          const youTag = r._isYou ? ` <span class="badge ok">VOCÊ</span>` : '';
          return `${badge}<b>${esc(v)}</b> <span class="muted">(${r._cod})</span>${youTag}`;
        },
        'Meta': brl,
        'Faturado': v => `<b>${brl(v)}</b>`,
        '% Meta': (v, r) => r._ehExt
          ? '<span class="badge warn">Externo</span>'
          : r._ehSup
            ? '<span class="badge violet">Supervisor</span>'
            : progHTML(v),
        'Pedidos': brl,
        'Positiv.': nf
      }
    });

    renderDetalheRca(per, agg, rkEq);
    return;
  }

  // Modo ADMIN / SUPERVISOR: completo
  if (rcaBar) rcaBar.style.display = '';
  if (pillsRca) pillsRca.style.display = '';
  if (cardScatter) cardScatter.style.display = '';
  if (cardRank) { cardRank.classList.remove('span-12'); cardRank.classList.add('span-7'); }
  if (tagRank) tagRank.textContent = 'clique para abrir ficha';

  const listaEquipe = Object.values(agg.porRca).sort((a, b) => b.fat - a.fat);
  const listaExt = Object.values(agg.porRcaExterno || {}).sort((a, b) => b.fat - a.fat);
  const lista = [...listaEquipe, ...listaExt];
  const busca = ($('#buscaRca').value || '').trim().toLowerCase();
  const vis = lista.filter(o => o.nome.toLowerCase().includes(busca) || o.cod.includes(busca));

  const validosSet = new Set(lista.map(o => o.cod));
  state.rcasSel = (state.rcasSel || []).filter(c => validosSet.has(c));
  if (!state.rcasSel.length) {
    const fallback = (state.rcaSel && validosSet.has(state.rcaSel)) ? state.rcaSel : (lista[0]?.cod || null);
    state.rcasSel = fallback ? [fallback] : [];
  }
  state.rcaSel = state.rcasSel[0] || null;

  const selSet = new Set(state.rcasSel);
  const eqCods = listaEquipe.map(o => o.cod);
  const isTodosEquipe = eqCods.length > 0 && state.rcasSel.length === eqCods.length && eqCods.every(c => selSet.has(c));

  // Dropdown
  const sel = $('#selRca');
  const fatEquipeTot = listaEquipe.reduce((s, x) => s + x.fat, 0);
  const multiOpt = (!isTodosEquipe && state.rcasSel.length > 1)
    ? `<option value="__MULTI__" selected>✓ ${state.rcasSel.length} vendedores selecionados (soma)</option>`
    : '';
  sel.innerHTML =
    multiOpt +
    `<option value="__ALL__">★ Todos da Equipe (${eqCods.length} RCAs) — ${brlC(fatEquipeTot)}</option>` +
    lista.map(o => {
      if (o.ehExt) {
        return `<option value="${o.cod}">EXT · ${o.nome} (${o.cod}) — ${brlC(o.fat)} · Não soma p/ Roberto</option>`;
      }
      const rk = listaEquipe.indexOf(o) + 1;
      return `<option value="${o.cod}">#${rk} · ${o.nome} (${o.cod}) — ${brlC(o.fat)}${o.pctMeta != null ? ` · ${nf(o.pctMeta * 100, 1)}%` : ' · Sup.'}</option>`;
    }).join('');
  if (isTodosEquipe) sel.value = '__ALL__';
  else if (state.rcasSel.length === 1) sel.value = state.rcasSel[0];
  else sel.value = '__MULTI__';

  // Pills (Botão "Todos" + botões multi-seleção de cada vendedor + limpar quando multi)
  const pillAllHtml = `<button class="rca-pill pill-all ${isTodosEquipe ? 'on' : ''}" data-rca="__ALL__" title="Selecionar todos os vendedores da equipe do Roberto"><span class="chk-dot">✓</span><span>Todos (Equipe)</span><span class="cod">${eqCods.length}</span></button>`;
  const pillsHtml = lista.map(o => {
    const marcado = selSet.has(o.cod);
    const tag = o.ehExt
      ? `<span class="pct-pill" style="background:rgba(251,191,36,.18);color:#fbbf24">Não soma 342</span>`
      : o.ehSup
        ? `<span class="pct-pill" style="background:rgba(167,139,250,.22);color:#c4b5fd">Sup. ${o.cod}</span>`
        : `<span class="pct-pill" style="background:${alpha(corMeta(o.pctMeta), .18)};color:${corMeta(o.pctMeta)}">${nf(o.pctMeta * 100, 0)}%</span>`;
    return `<button class="rca-pill ${marcado ? 'on' : ''}" data-rca="${o.cod}" title="Clique para marcar ou desmarcar ${esc(o.nome)}"><span class="chk-dot">✓</span><span>${esc(o.nome)}</span><span class="cod">${o.cod}</span>${tag}</button>`;
  }).join('');
  const pillClearHtml = (!isTodosEquipe && state.rcasSel.length > 1)
    ? `<button class="rca-pill pill-clear" data-rca="__CLEAR__" title="Voltar para apenas 1 vendedor">✕ Limpar (${state.rcasSel.length})</button>`
    : '';
  $('#pillsRca').innerHTML = pillAllHtml + pillsHtml + pillClearHtml;

  $$('#pillsRca button[data-rca]').forEach(b => b.addEventListener('click', () => {
    const cod = b.dataset.rca;
    if (cod === '__ALL__') {
      state.rcasSel = eqCods.slice();
      state.rcaSel = state.rcasSel[0] || null;
      renderVendedores();
      return;
    }
    if (cod === '__CLEAR__') {
      const first = lista[0]?.cod || state.rcasSel[0];
      state.rcasSel = first ? [first] : [];
      state.rcaSel = first || null;
      renderVendedores();
      return;
    }
    // Se estava em "Todos (Equipe)" e clicou em um vendedor específico, foca nele para facilitar!
    if (isTodosEquipe && eqCods.includes(cod)) {
      state.rcasSel = [cod];
      state.rcaSel = cod;
      renderVendedores();
      return;
    }
    // Toggle multi-seleção
    const cur = new Set(state.rcasSel);
    if (cur.has(cod)) {
      if (cur.size > 1) cur.delete(cod);
    } else {
      cur.add(cod);
    }
    state.rcasSel = [...cur];
    state.rcaSel = state.rcasSel[0] || null;
    renderVendedores();
  }));

  // Ranking table
  const tbRows = vis.map(o => ({
    _cod: o.cod, _sel: selSet.has(o.cod), _rank: o.ehExt ? null : (listaEquipe.indexOf(o) + 1), _ehSup: o.ehSup, _ehExt: !!o.ehExt,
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
  if (cod === '__MULTI__') return;
  if (cod === '__ALL__') {
    const per = getPer();
    const agg = per ? agregaPeriodo(per) : null;
    const eqCods = agg ? Object.keys(agg.porRca) : VEND_LISTA.filter(v => rcaPermitido(v.cod)).map(v => v.cod);
    state.rcasSel = eqCods;
    state.rcaSel = eqCods[0] || null;
  } else {
    state.rcasSel = cod ? [cod] : [];
    state.rcaSel = cod || null;
  }
  renderVendedores();
}

function renderDetalheRca(per, agg, listaEquipe) {
  const selCods = (state.rcasSel && state.rcasSel.length) ? state.rcasSel : (state.rcaSel ? [state.rcaSel] : []);
  if (!selCods.length) return;
  const selSet = new Set(selCods);
  const eqCods = listaEquipe.map(x => x.cod);
  const isSingle = selCods.length === 1;
  const isTodosEquipe = eqCods.length > 0 && selCods.length === eqCods.length && eqCods.every(c => selSet.has(c));

  const getObj = c => agg.porRca[c] || (agg.porRcaExterno && agg.porRcaExterno[c]);
  const objs = selCods.map(getObj).filter(Boolean);
  if (!objs.length) return;

  const temExt = objs.some(x => x.ehExt);
  let o;
  let qtdAberto = 0;

  if (isSingle) {
    const cod = selCods[0];
    o = objs[0];
    const vMeta = VEND_MAP[cod] || {};
    const posRank = o.ehExt ? null : (listaEquipe.findIndex(x => x.cod === cod) + 1);

    $('#rcaNome').innerHTML = o.ehExt
      ? `${esc(o.nome)} <small>RCA ${cod} · Vendedor Externo${vMeta.nomeErp ? ' · ' + esc(vMeta.nomeErp) : ''}</small>`
      : `${esc(o.nome)} <small>RCA ${cod} · #${posRank} de ${listaEquipe.length}${vMeta.nomeErp ? ' · ' + esc(vMeta.nomeErp) : ''}</small>`;
    $('#rcaSubTag').textContent = o.ehExt
      ? `Fora da equipe ${SUP.cod}${vMeta.supervisorErp ? ` (Sup. ${vMeta.codSupervisor} · ${vMeta.supervisorErp})` : ''} · Números NÃO contam para o Roberto`
      : o.ehSup
        ? `Código RCA do Supervisor Roberto (soma na meta geral 342)`
        : `Meta Individual: ${brl(o.meta)} · Atingimento: ${nf((o.pctMeta || 0) * 100, 1)}%`;

    qtdAberto = o.ehExt
      ? (D.statusPedidos || []).filter(s => s.rca === cod && (state.escopo === 'todos' || s.temMetaDep)).length
      : agg.statusList.filter(s => s.rca === cod).length;
  } else {
    // Agregação multi-seleção ou Todos da Equipe
    let fat = 0, bon = 0, ped = 0, dev = 0, pesoFat = 0, qtdFat = 0, meta = 0, aberto = 0, posFatSum = 0, posPedSum = 0;
    objs.forEach(x => {
      fat += x.fat || 0; bon += x.bon || 0; ped += x.ped || 0; dev += x.dev || 0;
      pesoFat += x.pesoFat || 0; qtdFat += x.qtdFat || 0;
      meta += x.meta || 0; aberto += x.aberto || 0;
      posFatSum += x.posFat || 0; posPedSum += x.posPed || 0;
    });
    if (isTodosEquipe && !temExt && agg.metaTotal > 0) meta = agg.metaTotal;

    // Mix SKUs deduplicado real nos selecionados
    let mixFat = 0;
    if (isTodosEquipe && !temExt && agg.gSet && agg.gSet.mixFat != null) {
      mixFat = agg.gSet.mixFat;
    } else {
      const skus = new Set();
      (per.produtos || []).forEach(p => {
        if (!depPermitido(p.dep) || !p.porRca) return;
        for (const c of selCods) {
          if (p.porRca[c] && (p.porRca[c][0] || 0) > 0) { skus.add(p.cod); break; }
        }
      });
      mixFat = skus.size;
    }

    const posFat = (isTodosEquipe && !temExt && agg.gSet && agg.gSet.posFat != null) ? agg.gSet.posFat : posFatSum;
    const posPed = (isTodosEquipe && !temExt && agg.gSet && agg.gSet.posPed != null) ? agg.gSet.posPed : posPedSum;
    const diasFat = (isTodosEquipe && !temExt && agg.gSet && agg.gSet.diasFat != null)
      ? agg.gSet.diasFat
      : new Set((per.diarioRca || []).filter(x => selSet.has(x.rca) && ((x.fatM || 0) + (state.escopo === 'todos' ? (x.fatO || 0) : 0)) > 0).map(x => x.data)).size;
    const mediaPosDia = (isTodosEquipe && !temExt && agg.gSet && agg.gSet.mediaPosFatDia != null)
      ? agg.gSet.mediaPosFatDia
      : (diasFat > 0 ? posFat / diasFat : 0);

    o = {
      nome: isTodosEquipe ? 'Toda a Equipe' : `${objs.length} Vendedores`,
      ehSup: false, ehExt: false, ehMulti: true, isTodosEquipe,
      fat, bon, ped, dev, pesoFat, qtdFat, meta, aberto,
      posFat, posPed, mixFat, diasFat, mediaPosDia,
      ticket: posFat > 0 ? fat / posFat : 0,
      pctMeta: meta > 0 ? fat / meta : null
    };

    qtdAberto = (D.statusPedidos || []).filter(s => selSet.has(s.rca) && (state.escopo === 'todos' || s.temMetaDep)).length;

    const nomesRes = objs.map(x => x.nome).slice(0, 5).join(', ') + (objs.length > 5 ? ` +${objs.length - 5}` : '');
    $('#rcaNome').innerHTML = isTodosEquipe
      ? `Todos os Vendedores da Equipe <small>${objs.length} RCAs · Consolidado ${SUP.nome || 'Supervisor Roberto'}</small>`
      : `${objs.length} Vendedores Selecionados <small>${esc(nomesRes)}</small>`;
    $('#rcaSubTag').textContent = (meta > 0
      ? `Meta ${isTodosEquipe ? 'Consolidada' : 'Somada'}: ${brl(meta)} · Atingimento: ${nf((o.pctMeta || 0) * 100, 1)}%`
      : 'Consolidado dos vendedores selecionados') + (temExt ? ' · incl. externo (809)' : '');
  }

  const saldo = o.meta > 0 ? o.fat - o.meta : null;
  const taxaDev = o.fat > 0 ? o.dev / o.fat : 0;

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
      sub: (o.ehMulti && !o.isTodosEquipe)
        ? `Soma dos ${selCods.length} RCAs · ${o.diasFat} dias c/ fat.`
        : `Pedidos: ${nf(o.posPed)} cli · ${o.diasFat} dias faturados`,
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

  // Dados por indústria do(s) vendedor(es) selecionado(s)
  const depSetsExact = (isTodosEquipe && !temExt) ? (state.comSupRca ? (per.depSetsCom || {}) : (per.depSetsSem || {})) : null;
  const indRows = IND_LISTA.map(ind => {
    let m = 0, f = 0, ped = 0, dev = 0, pos = 0, mix = 0, somaDia = 0, diasMax = 0;
    if (isTodosEquipe && !temExt) {
      m = ind.metaTotal || 0;
    } else {
      selCods.forEach(c => {
        const vm = VEND_MAP[c];
        if (vm && vm.metasPorDep && vm.metasPorDep[ind.cod]) m += vm.metasPorDep[ind.cod];
      });
    }
    (per.rcaDep || []).forEach(x => {
      if (x.dep !== ind.cod || !selSet.has(x.rca)) return;
      f += x.fat || 0; ped += x.ped || 0; dev += x.dev || 0;
      pos += x.posFat || 0; mix += x.mixFat || 0;
      somaDia += x.somaPosFatDia || 0;
      if ((x.diasFat || 0) > diasMax) diasMax = x.diasFat || 0;
    });
    const ds = depSetsExact && depSetsExact[ind.cod];
    const posFinal = ds ? (ds.posFat || 0) : pos;
    const mixFinal = ds ? (ds.mixFat || 0) : mix;
    const medDia = ds ? (ds.mediaPosFatDia || 0) : (diasMax > 0 ? somaDia / diasMax : 0);
    return {
      cod: ind.cod, nome: ind.nome, meta: m, fat: f, ped, dev,
      pos: posFinal, mix: mixFinal, medDia, metaPosDia: ind.metaPosDiaria || 0,
      pct: m > 0 ? f / m : null
    };
  });

  // Se escopo = todos, incluir extras vendidos pelo(s) vendedor(es)
  if (state.escopo === 'todos') {
    const extMap = {};
    (per.rcaDep || []).filter(x => selSet.has(x.rca) && !depNaMeta(x.dep)).forEach(rec => {
      if (!extMap[rec.dep]) {
        extMap[rec.dep] = { cod: rec.dep, nome: nomeDep(rec.dep) + ' (Extra)', meta: 0, fat: 0, ped: 0, dev: 0, pos: 0, mix: 0, somaDia: 0, diasMax: 0, metaPosDia: 0, pct: null };
      }
      const e = extMap[rec.dep];
      e.fat += rec.fat || 0; e.ped += rec.ped || 0; e.dev += rec.dev || 0;
      e.pos += rec.posFat || 0; e.mix += rec.mixFat || 0;
      e.somaDia += rec.somaPosFatDia || 0;
      if ((rec.diasFat || 0) > e.diasMax) e.diasMax = rec.diasFat || 0;
    });
    Object.values(extMap).forEach(e => {
      const ds = depSetsExact && depSetsExact[e.cod];
      indRows.push({
        cod: e.cod, nome: e.nome, meta: 0, fat: e.fat, ped: e.ped, dev: e.dev,
        pos: ds ? (ds.posFat || 0) : e.pos,
        mix: ds ? (ds.mixFat || 0) : e.mix,
        medDia: ds ? (ds.mediaPosFatDia || 0) : (e.diasMax > 0 ? e.somaDia / e.diasMax : 0),
        metaPosDia: 0, pct: null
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

  // Evolução diária agrupada por data dos vendedores selecionados
  const diaMap = {};
  (per.diarioRca || []).filter(x => selSet.has(x.rca)).forEach(x => {
    if (!diaMap[x.data]) diaMap[x.data] = { data: x.data, fat: 0, pos: 0 };
    diaMap[x.data].fat += (x.fatM || 0) + (state.escopo === 'todos' ? (x.fatO || 0) : 0);
    diaMap[x.data].pos += state.escopo === 'meta' ? (x.posFatM || 0) : (x.posFatA || 0);
  });
  const dias = Object.values(diaMap).sort((a, b) => a.data.localeCompare(b.data));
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
      { name: 'Faturado', type: 'bar', data: dias.map(x => +x.fat.toFixed(2)), itemStyle: { color: grad('#22d3ee', 'rgba(34,211,238,.2)'), borderRadius: [4, 4, 0, 0] } },
      { name: 'Positivação', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 7, data: dias.map(x => x.pos), lineStyle: { width: 2.5, color: COR.amber }, itemStyle: { color: COR.amber } }
    ]
  } : null);

  // Tabela metas por indústria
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

  // Top Seções do(s) vendedor(es)
  const secsRca = (per.secoes || [])
    .filter(s => depPermitido(s.dep) && s.porRca)
    .map(s => {
      let val = 0;
      selCods.forEach(c => { if (s.porRca[c]) val += s.porRca[c][0] || 0; });
      return { name: s.secao, dep: nomeDep(s.dep), value: +val.toFixed(2) };
    })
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

  // Filtro de departamento para produtos do(s) vendedor(es)
  const selDep = $('#selRcaDep');
  const curDep = selDep.value;
  const depsDoRca = [...new Set((per.produtos || []).filter(p => depPermitido(p.dep) && p.porRca && selCods.some(c => p.porRca[c])).map(p => p.dep))];
  selDep.innerHTML = `<option value="">Todos os deptos (${depsDoRca.length})</option>` +
    depsDoRca.map(d => `<option value="${d}">${d} · ${esc(nomeDep(d))}</option>`).join('');
  if (depsDoRca.includes(curDep)) selDep.value = curDep;
  renderTabelaProdsRca();
}

function renderTabelaProdsRca() {
  const per = getPer();
  const selCods = (state.rcasSel && state.rcasSel.length) ? state.rcasSel : (state.rcaSel ? [state.rcaSel] : []);
  if (!per || !selCods.length) return;
  const depF = $('#selRcaDep').value || '';
  const busca = ($('#buscaRcaProd').value || '').trim().toLowerCase();

  const rows = (per.produtos || [])
    .filter(p => depPermitido(p.dep) && p.porRca && selCods.some(c => p.porRca[c]))
    .filter(p => !depF || p.dep === depF)
    .filter(p => !busca || p.desc.toLowerCase().includes(busca) || p.cod.includes(busca) || p.sec.toLowerCase().includes(busca))
    .map(p => {
      let fat = 0, ped = 0, qtd = 0;
      selCods.forEach(c => {
        const arr = p.porRca[c];
        if (arr) { fat += arr[0] || 0; ped += arr[1] || 0; qtd += arr[2] || 0; }
      });
      return {
        'Cód.': p.cod, 'Produto': p.desc, 'Departamento': nomeDep(p.dep), 'Seção': p.sec,
        'Faturado': fat, 'Pedidos': ped, 'Qtd': qtd, 'Estoque': p.estoque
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
   3B. MAPA TERRITORIAL (PE / FILIAL CARUARU)
   ===================================================================== */
let mapaLeaflet = null;
let mapaTileLayer = null;
let mapaLayerHq = null;
let mapaLayerRotas = null;
let mapaLayerPts = null;
let mapaClientesCache = [];
let mapaClientesByCod = {};
let mapaMarkersByCod = {};
let mapaTourTimer = null;
let mapaTourAtivo = false;
let mapaPrimeiroBoot = true;
let mapaProdCatalogo = null;

const MAPA_TILES = {
  dark: {
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        attr: '&copy; Esri', maxNativeZoom: 16
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attr: '', maxNativeZoom: 16, opacity: 0.92
      }
    ]
  },
  ruas: {
    layers: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '&copy; OpenStreetMap contributors', maxNativeZoom: 19
      }
    ]
  },
  sat: {
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attr: '&copy; Esri World Imagery', maxNativeZoom: 18
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attr: '', maxNativeZoom: 16, opacity: 0.9
      }
    ]
  },
  light: {
    layers: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '&copy; OpenStreetMap contributors', maxNativeZoom: 19
      }
    ]
  }
};

function getProdCatalogoMapa() {
  if (mapaProdCatalogo && mapaProdCatalogo._src === D.geradoEm) return mapaProdCatalogo.map;
  const map = {};
  PERIODOS.forEach(pk => {
    const per = D.periodos && D.periodos[pk];
    if (!per) return;
    (per.produtos || []).forEach(p => {
      if (!map[p.cod]) map[p.cod] = { desc: p.desc, dep: p.dep, sec: p.sec, marca: p.marca };
    });
  });
  mapaProdCatalogo = { _src: D.geradoEm, map };
  return map;
}

function getMapaPeriodosKeys() {
  if (!PERIODOS.length) return [];
  if (state.mapaPerModo === 'mes') {
    const m = (state.mapaMes && PERIODOS.includes(state.mapaMes)) ? state.mapaMes : PERIODOS[PERIODOS.length - 1];
    return [m];
  }
  if (state.mapaPerModo === 'ano') {
    const anos = [...new Set(PERIODOS.map(pk => pk.slice(0, 4)))].sort();
    const a = (state.mapaAno && anos.includes(state.mapaAno)) ? state.mapaAno : anos[anos.length - 1];
    return PERIODOS.filter(pk => pk.startsWith(a + '-'));
  }
  if (state.mapaPerModo === 'intervalo') {
    const de = state.mapaDe || PERIODOS[0];
    const ate = state.mapaAte || PERIODOS[PERIODOS.length - 1];
    const lo = de <= ate ? de : ate;
    const hi = de <= ate ? ate : de;
    return PERIODOS.filter(pk => pk >= lo && pk <= hi);
  }
  return PERIODOS.slice();
}

function getMapaPeriodoLabel(keys) {
  if (!keys.length) return 'Sem período';
  if (keys.length === 1) return fmtPeriodo(keys[0]);
  if (state.mapaPerModo === 'ano') return `Ano ${keys[0].slice(0, 4)} (${keys.length} ${keys.length === 1 ? 'mês' : 'meses'})`;
  return `${fmtPeriodoCurto(keys[0])} a ${fmtPeriodoCurto(keys[keys.length - 1])} (${keys.length} meses)`;
}

function tierCliente(val) {
  if (val >= 20000) return { id: 'diamante', label: 'Diamante', cor: '#34d399', cls: 'ok' };
  if (val >= 5000)  return { id: 'ouro',     label: 'Ouro',     cor: '#22d3ee', cls: 'info' };
  if (val >= 1000)  return { id: 'prata',    label: 'Prata',    cor: '#a78bfa', cls: 'violet' };
  return { id: 'bronze', label: 'Bronze', cor: '#60a5fa', cls: 'muted' };
}

function popularControlesMapa() {
  const selMes = $('#selMapaMes');
  const selAno = $('#selMapaAno');
  const selDe = $('#selMapaDe');
  const selAte = $('#selMapaAte');
  const rangeWrap = $('#mapaRangeWrap');

  if (!state.mapaMes || !PERIODOS.includes(state.mapaMes)) state.mapaMes = state.periodo || PERIODOS[PERIODOS.length - 1] || null;
  const anos = [...new Set(PERIODOS.map(pk => pk.slice(0, 4)))].sort().reverse();
  if (!state.mapaAno || !anos.includes(state.mapaAno)) state.mapaAno = anos[0] || null;
  if (!state.mapaDe || !PERIODOS.includes(state.mapaDe)) state.mapaDe = PERIODOS[0] || null;
  if (!state.mapaAte || !PERIODOS.includes(state.mapaAte)) state.mapaAte = PERIODOS[PERIODOS.length - 1] || null;

  if (selMes) {
    selMes.innerHTML = PERIODOS.slice().reverse().map(pk => `<option value="${pk}">${fmtPeriodo(pk)}</option>`).join('');
    if (state.mapaMes) selMes.value = state.mapaMes;
    selMes.style.display = state.mapaPerModo === 'mes' ? '' : 'none';
  }
  if (selAno) {
    selAno.innerHTML = anos.map(a => {
      const n = PERIODOS.filter(pk => pk.startsWith(a + '-')).length;
      return `<option value="${a}">Ano ${a} (${n} ${n === 1 ? 'mês' : 'meses'})</option>`;
    }).join('');
    if (state.mapaAno) selAno.value = state.mapaAno;
    selAno.style.display = state.mapaPerModo === 'ano' ? '' : 'none';
  }
  if (selDe && selAte && rangeWrap) {
    const opts = PERIODOS.map(pk => `<option value="${pk}">${fmtPeriodoCurto(pk)}</option>`).join('');
    selDe.innerHTML = opts;
    selAte.innerHTML = opts;
    if (state.mapaDe) selDe.value = state.mapaDe;
    if (state.mapaAte) selAte.value = state.mapaAte;
    rangeWrap.style.display = state.mapaPerModo === 'intervalo' ? 'inline-flex' : 'none';
  }

  $$('#segMapaPerModo button').forEach(b => b.classList.toggle('on', b.dataset.v === state.mapaPerModo));
  $$('#segMapaMetrica button').forEach(b => b.classList.toggle('on', b.dataset.v === state.mapaMetrica));
  $$('#segMapaCamada button').forEach(b => b.classList.toggle('on', b.dataset.v === state.mapaCamada));
  $$('#segMapaEstilo button').forEach(b => b.classList.toggle('on', b.dataset.v === state.mapaEstilo));
  $$('#segMapaChartModo button').forEach(b => b.classList.toggle('on', b.dataset.v === state.mapaChartModo));
  if ($('#btnMapaRotas')) $('#btnMapaRotas').classList.toggle('on', state.mapaRotas);

  // Select RCA (escondido para perfil vendedor pois só vê os próprios clientes)
  const selRca = $('#selMapaRca');
  if (selRca) {
    if (isVend()) {
      selRca.style.display = 'none';
      state.mapaRca = '';
    } else {
      selRca.style.display = '';
      const curR = state.mapaRca;
      const vList = VEND_LISTA.slice().sort((a, b) => (!!a.ehExterno - !!b.ehExterno) || a.nome.localeCompare(b.nome, 'pt-BR'));
      selRca.innerHTML = '<option value="">Todos os vendedores (equipe)</option>' +
        vList.map(v => `<option value="${v.cod}">${esc(v.nome)} (${v.cod})${v.ehExterno ? ' · Externo' : v.ehSupervisorRca ? ' · Sup.' : ''}</option>`).join('');
      selRca.value = vList.some(v => v.cod === curR) ? curR : '';
    }
  }

  // Select Indústria / Departamento
  const selDep = $('#selMapaDep');
  if (selDep) {
    const curD = state.mapaDep;
    const allDeps = [];
    const seen = new Set();
    IND_LISTA.forEach(i => { seen.add(i.cod); allDeps.push({ cod: i.cod, nome: i.nome, naMeta: true }); });
    if (state.escopo === 'todos') {
      Object.values(DEP_MAP).forEach(d => {
        if (!seen.has(d.cod)) { seen.add(d.cod); allDeps.push({ cod: d.cod, nome: d.nome, naMeta: false }); }
      });
    }
    selDep.innerHTML = '<option value="">Todas as indústrias</option>' +
      allDeps.map(d => `<option value="${d.cod}">${d.cod} · ${esc(d.nome)}</option>`).join('');
    selDep.value = allDeps.some(d => d.cod === curD) ? curD : '';
    if (!selDep.value) state.mapaDep = '';
  }
}

function agregarClientesMapa() {
  const keys = getMapaPeriodosKeys();
  const cat = D.clientesCatalogo || {};
  const geo = window.ARGON_GEO;
  const rcaF = state.mapaRca;
  const depF = state.mapaDep;
  const acc = {};

  keys.forEach(pk => {
    const per = D.periodos && D.periodos[pk];
    if (!per || !per.clientes) return;
    per.clientes.forEach(c => {
      const rds = c.rd || [];
      let f = 0, p = 0, dv = 0, bn = 0, ps = 0, qt = 0;
      const rcaLocal = {};
      const depLocal = {};

      for (let i = 0; i < rds.length; i++) {
        const t = rds[i];
        const rca = t[0], dep = t[1];
        if (rcaF ? (rca !== rcaF) : !rcaPermitido(rca)) continue;
        if (depF ? (dep !== depF) : !depPermitido(dep)) continue;
        const fv = t[2] || 0, pv = t[3] || 0, dvv = t[4] || 0, bnv = t[5] || 0, psv = t[6] || 0, qtv = t[7] || 0;
        f += fv; p += pv; dv += dvv; bn += bnv; ps += psv; qt += qtv;

        if (!rcaLocal[rca]) rcaLocal[rca] = [0, 0, 0];
        rcaLocal[rca][0] += fv; rcaLocal[rca][1] += pv; rcaLocal[rca][2] += dvv;
        if (!depLocal[dep]) depLocal[dep] = [0, 0, 0];
        depLocal[dep][0] += fv; depLocal[dep][1] += pv; depLocal[dep][2] += dvv;
      }

      if (f <= 0 && p <= 0 && dv <= 0) return;

      let obj = acc[c.cod];
      if (!obj) {
        const info = cat[c.cod] || {};
        const pos = geo ? geo.resolverCoordenadaCliente(c.cod, info.c, info.b) : { lat: -8.2833, lng: -35.9761, cidadeKey: 'CARUARU', cidadeNome: info.c || '—', bairroNome: info.b || '—', precisao: 'fallback' };
        obj = {
          cod: c.cod,
          nomeReal: info.n || '',
          nome: info.n || `Cliente #${c.cod}`,
          cidadeRaw: info.c || '',
          bairroRaw: info.b || '',
          cidadeKey: pos.cidadeKey,
          cidade: pos.cidadeNome,
          bairro: pos.bairroNome,
          lat: pos.lat,
          lng: pos.lng,
          precisao: pos.precisao,
          fat: 0, ped: 0, dev: 0, bon: 0, peso: 0, qtd: 0,
          nfs: 0, peds: 0, mix: 0, ult: '',
          porRca: {}, porDep: {}, topProds: {}, porPer: {}
        };
        acc[c.cod] = obj;
      }

      obj.fat += f; obj.ped += p; obj.dev += dv; obj.bon += bn; obj.peso += ps; obj.qtd += qt;
      obj.nfs += c.nfs || 0;
      obj.peds += c.peds || 0;
      obj.mix = Math.max(obj.mix, c.mix || 0);
      if (c.ult && c.ult > obj.ult) obj.ult = c.ult;

      if (!obj.porPer[pk]) obj.porPer[pk] = { fat: 0, ped: 0 };
      obj.porPer[pk].fat += f;
      obj.porPer[pk].ped += p;

      Object.entries(rcaLocal).forEach(([rk, arr]) => {
        if (!obj.porRca[rk]) obj.porRca[rk] = { fat: 0, ped: 0, dev: 0 };
        obj.porRca[rk].fat += arr[0]; obj.porRca[rk].ped += arr[1]; obj.porRca[rk].dev += arr[2];
      });
      Object.entries(depLocal).forEach(([dk, arr]) => {
        if (!obj.porDep[dk]) obj.porDep[dk] = { fat: 0, ped: 0, dev: 0 };
        obj.porDep[dk].fat += arr[0]; obj.porDep[dk].ped += arr[1]; obj.porDep[dk].dev += arr[2];
      });

      (c.top || []).forEach(tp => {
        const pCod = tp[0], pFat = tp[1] || 0, pQtd = tp[2] || 0, pDep = tp[3], pRca = tp[4];
        if (rcaF ? (pRca !== rcaF) : !rcaPermitido(pRca)) return;
        if (depF ? (pDep !== depF) : !depPermitido(pDep)) return;
        if (!obj.topProds[pCod]) obj.topProds[pCod] = { cod: pCod, dep: pDep, fat: 0, qtd: 0 };
        obj.topProds[pCod].fat += pFat;
        obj.topProds[pCod].qtd += pQtd;
      });
    });
  });

  // Lista base (antes do filtro de cidade) para popular o dropdown de cidades
  const baseLista = Object.values(acc);
  const cidadesCount = {};
  baseLista.forEach(c => {
    if (!cidadesCount[c.cidadeKey]) cidadesCount[c.cidadeKey] = { key: c.cidadeKey, nome: c.cidade, qtd: 0, val: 0 };
    cidadesCount[c.cidadeKey].qtd++;
    cidadesCount[c.cidadeKey].val += state.mapaMetrica === 'ped' ? c.ped : c.fat;
  });
  const cidadesOrd = Object.values(cidadesCount).sort((a, b) => b.val - a.val);

  const selCid = $('#selMapaCidade');
  if (selCid) {
    const curC = state.mapaCidade;
    selCid.innerHTML = `<option value="">Todas as cidades (${cidadesOrd.length})</option>` +
      cidadesOrd.map(ci => `<option value="${esc(ci.key)}">${esc(ci.nome)} (${ci.qtd} cli · ${brlC(ci.val)})</option>`).join('');
    selCid.value = cidadesOrd.some(ci => ci.key === curC) ? curC : '';
    if (!selCid.value) state.mapaCidade = '';
  }

  // Filtrar por cidade selecionada e ordenar pela métrica
  const campo = state.mapaMetrica === 'ped' ? 'ped' : 'fat';
  const filtrados = baseLista
    .filter(c => !state.mapaCidade || c.cidadeKey === state.mapaCidade)
    .filter(c => c[campo] > 0 || c.fat > 0 || c.ped > 0)
    .sort((a, b) => (b[campo] - a[campo]) || (b.fat - a.fat));

  const totVal = filtrados.reduce((s, c) => s + c[campo], 0);
  filtrados.forEach((c, idx) => {
    c.valorMetrica = c[campo];
    c.rank = idx + 1;
    c.share = totVal > 0 ? c[campo] / totVal : 0;
    c.tier = tierCliente(c[campo]);
    const rcaEnts = Object.entries(c.porRca).sort((a, b) => (b[1][campo] || b[1].fat) - (a[1][campo] || a[1].fat));
    c.rcaPrincipal = rcaEnts.length ? rcaEnts[0][0] : '';
  });

  return { keys, lista: filtrados, baseLista, totVal };
}

function garantirMapaLeaflet() {
  if (mapaLeaflet || !window.L) return mapaLeaflet;
  const el = document.getElementById('argonMap');
  if (!el) return null;

  mapaLeaflet = L.map(el, {
    center: [-8.34, -36.18],
    zoom: 9,
    minZoom: 4,
    maxZoom: 18,
    zoomControl: true,
    preferCanvas: false
  });

  aplicarEstiloBaseMapa(state.mapaEstilo);
  mapaLayerRotas = L.layerGroup().addTo(mapaLeaflet);
  mapaLayerPts = L.layerGroup().addTo(mapaLeaflet);
  mapaLayerHq = L.layerGroup().addTo(mapaLeaflet);

  // Marcador permanente da Filial Caruaru (pulsante)
  const hq = window.ARGON_GEO ? window.ARGON_GEO.FILIAL_CARUARU : { lat: -8.2833, lng: -35.9761, nome: 'Filial Caruaru' };
  const hqIcon = L.divIcon({
    className: '',
    html: '<div class="hq-beacon-wrap"><span class="hq-ring"></span><span class="hq-ring r2"></span><span class="hq-core"></span></div>',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
  L.marker([hq.lat, hq.lng], { icon: hqIcon, zIndexOffset: 900 })
    .bindTooltip(`<div class="mtip-card" style="--tip-c:#fbbf24"><div class="mtip-top"><span class="mtip-cod" style="color:#fbbf24;background:rgba(251,191,36,.16)">★ BASE OPERACIONAL</span></div><div class="mtip-name">${hq.nome}</div><div class="mtip-loc">Polo Agreste · Pernambuco</div></div>`, {
      className: 'argon-map-tip', direction: 'top', offset: [0, -14]
    })
    .on('click', () => voarParaLocal('CARUARU'))
    .addTo(mapaLayerHq);

  return mapaLeaflet;
}

function aplicarEstiloBaseMapa(estilo) {
  state.mapaEstilo = estilo;
  if (!mapaLeaflet || !window.L) return;
  const cfg = MAPA_TILES[estilo] || MAPA_TILES.dark;
  if (mapaTileLayer) mapaLeaflet.removeLayer(mapaTileLayer);
  const grp = L.layerGroup();
  (cfg.layers || []).forEach(ly => {
    L.tileLayer(ly.url, {
      attribution: ly.attr || '',
      maxZoom: 19,
      maxNativeZoom: ly.maxNativeZoom || 18,
      opacity: ly.opacity != null ? ly.opacity : 1
    }).addTo(grp);
  });
  mapaTileLayer = grp.addTo(mapaLeaflet);
  const el = document.getElementById('argonMap');
  if (el) {
    el.classList.remove('style-dark', 'style-ruas', 'style-sat', 'style-light');
    el.classList.add('style-' + estilo);
  }
}

function dispararRadarSweep() {
  const sw = $('#mapaRadarSweep');
  if (!sw) return;
  sw.classList.remove('active');
  void sw.offsetWidth;
  sw.classList.add('active');
}

function gerarArcoBezier(lat1, lng1, lat2, lng2, steps = 22) {
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.hypot(dLat, dLng);
  const midLat = (lat1 + lat2) / 2 + dist * 0.16;
  const midLng = (lng1 + lng2) / 2 - dLat * 0.08;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push([
      u * u * lat1 + 2 * u * t * midLat + t * t * lat2,
      u * u * lng1 + 2 * u * t * midLng + t * t * lng2
    ]);
  }
  return pts;
}

function tooltipClienteHTML(c) {
  const lblMet = state.mapaMetrica === 'ped' ? 'Pedidos no período' : 'Comprado no período';
  const rcaTxt = c.rcaPrincipal ? `RCA ${c.rcaPrincipal} · ${esc(nomeRca(c.rcaPrincipal))}` : '—';
  return `<div class="mtip-card" style="--tip-c:${c.tier.cor}">
    <div class="mtip-top">
      <span class="mtip-cod">Cód. ${esc(c.cod)}</span>
      <span class="mtip-tier">#${c.rank} · ${c.tier.label}</span>
    </div>
    <div class="mtip-name">${esc(c.nome)}</div>
    <div class="mtip-loc">📍 ${esc(c.cidade)}${c.bairro && c.bairro !== 'Não informado' ? ' · ' + esc(c.bairro) : ''}</div>
    <div class="mtip-val-box">
      <span class="mtip-val-lbl">${lblMet}</span>
      <span class="mtip-val">${brl2(c.valorMetrica)}</span>
    </div>
    <div class="mtip-foot">
      <span style="color:#9fb3c8">${rcaTxt}</span>
      <span>Clique p/ detalhar →</span>
    </div>
  </div>`;
}

function voarParaLocal(alvo) {
  if (!mapaLeaflet) return;
  $$('#mapaQuickJumps .jump-chip').forEach(b => b.classList.toggle('on', b.dataset.jump === alvo));
  if (alvo === 'PE') {
    mapaLeaflet.flyTo([-8.35, -36.22], 8, { duration: 1.05, easeLinearity: 0.25 });
    return;
  }
  const geo = window.ARGON_GEO;
  const cInfo = geo && geo.resolverCidade(alvo);
  if (cInfo) {
    const zoom = cInfo.key === 'CARUARU' ? 13 : 12;
    mapaLeaflet.flyTo([cInfo.lat, cInfo.lng], zoom, { duration: 1.05, easeLinearity: 0.25 });
  }
}

function pararTourMapa() {
  mapaTourAtivo = false;
  clearTimeout(mapaTourTimer);
  const btn = $('#btnMapaTour');
  const ban = $('#mapaTourBanner');
  if (btn) { btn.classList.remove('playing'); btn.textContent = '▶ Tour Top 10'; }
  if (ban) ban.style.display = 'none';
}

function iniciarTourMapa() {
  if (mapaTourAtivo) { pararTourMapa(); return; }
  const top10 = mapaClientesCache.slice(0, 10);
  if (!top10.length || !mapaLeaflet) { toast('Nenhum cliente visível para iniciar o tour.'); return; }
  if (state.mapaCamada !== 'clientes') {
    state.mapaCamada = 'clientes';
    $$('#segMapaCamada button').forEach(b => b.classList.toggle('on', b.dataset.v === 'clientes'));
    desenharCamadasMapa();
  }
  fecharDetalheCliente();
  mapaTourAtivo = true;
  const btn = $('#btnMapaTour');
  const ban = $('#mapaTourBanner');
  if (btn) { btn.classList.add('playing'); btn.textContent = '■ Parar Tour'; }
  if (ban) ban.style.display = 'inline-flex';

  let idx = 0;
  const passo = () => {
    if (!mapaTourAtivo) return;
    if (idx >= top10.length) {
      pararTourMapa();
      voarParaLocal('PE');
      toast('✔ Tour Top 10 concluído!');
      return;
    }
    const c = top10[idx];
    const txt = $('#mapaTourTxt');
    if (txt) txt.innerHTML = `<b>#${c.rank}</b> · Cód. ${esc(c.cod)} · ${esc(c.cidade)} · <b style="color:#22d3ee">${brl(c.valorMetrica)}</b>`;
    mapaLeaflet.flyTo([c.lat, c.lng], c.cidadeKey === 'CARUARU' ? 14 : 12, { duration: 1.15, easeLinearity: 0.25 });
    const mk = mapaMarkersByCod[c.cod];
    if (mk) {
      setTimeout(() => { if (mapaTourAtivo && mk) mk.openTooltip(); }, 650);
    }
    idx++;
    mapaTourTimer = setTimeout(passo, 3800);
  };
  passo();
}

function desenharCamadasMapa() {
  if (!mapaLeaflet || !mapaLayerPts || !mapaLayerRotas) return;
  mapaLayerPts.clearLayers();
  mapaLayerRotas.clearLayers();
  mapaMarkersByCod = {};

  const lista = mapaClientesCache;
  const geo = window.ARGON_GEO;
  const hq = geo ? geo.FILIAL_CARUARU : { lat: -8.2833, lng: -35.9761 };

  // Agrupar por cidade para rotas e modo Cidades
  const porCid = {};
  lista.forEach(c => {
    if (!porCid[c.cidadeKey]) {
      const ci = geo && geo.resolverCidade(c.cidadeKey);
      porCid[c.cidadeKey] = {
        key: c.cidadeKey, nome: c.cidade,
        lat: ci ? ci.lat : c.lat, lng: ci ? ci.lng : c.lng,
        qtd: 0, fat: 0, ped: 0, dev: 0, val: 0
      };
    }
    const g = porCid[c.cidadeKey];
    g.qtd++; g.fat += c.fat; g.ped += c.ped; g.dev += c.dev; g.val += c.valorMetrica;
  });
  const cidadesArr = Object.values(porCid).sort((a, b) => b.val - a.val);

  // Linhas animadas de fluxo a partir da Filial Caruaru
  if (state.mapaRotas && cidadesArr.length) {
    const topFluxo = cidadesArr.filter(ci => ci.key !== 'CARUARU' && ci.key !== 'SEM_CIDADE' && ci.lat > -12).slice(0, 18);
    const maxC = Math.max(...topFluxo.map(x => x.val), 1);
    topFluxo.forEach(ci => {
      const peso = 1.2 + Math.sqrt(ci.val / maxC) * 2.6;
      const pts = gerarArcoBezier(hq.lat, hq.lng, ci.lat, ci.lng, 20);
      L.polyline(pts, {
        color: '#22d3ee', weight: peso, opacity: 0.42,
        className: 'argon-flow-line', interactive: false
      }).addTo(mapaLayerRotas);
    });
  }

  if (!lista.length) return;
  const maxV = Math.max(...lista.map(c => c.valorMetrica), 1);

  if (state.mapaCamada === 'clientes') {
    // Renderizar do menor para o maior para que os maiores fiquem por cima!
    const rev = lista.slice().reverse();
    rev.forEach((c, idx) => {
      const ratio = Math.sqrt(Math.max(0, c.valorMetrica) / maxV);
      const sz = Math.round(9 + ratio * 13); // 9px a 22px
      const isVip = c.rank <= 12;
      const delayMs = Math.min(480, Math.round((idx / Math.max(1, rev.length)) * 380));
      const html = `<div class="cli-pin-wrap${state.mapaCliAtivo === c.cod ? ' active' : ''}" style="width:${sz}px;height:${sz}px;--pin-c:${c.tier.cor};--pd:${delayMs}ms">` +
        (isVip ? '<span class="cli-pin-vip-ring"></span>' : '') +
        `<span class="cli-pin-dot"></span></div>`;
      const icon = L.divIcon({ className: '', html, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] });
      const mk = L.marker([c.lat, c.lng], { icon, zIndexOffset: isVip ? 500 + (20 - c.rank) * 10 : Math.round(ratio * 300) });
      mk.bindTooltip(tooltipClienteHTML(c), {
        className: 'argon-map-tip', direction: 'top', offset: [0, -sz / 2 - 4], sticky: false
      });
      mk.on('click', () => {
        pararTourMapa();
        abrirDetalheCliente(c.cod, false);
      });
      mk.addTo(mapaLayerPts);
      mapaMarkersByCod[c.cod] = mk;
    });
  } else if (state.mapaCamada === 'calor') {
    lista.slice().reverse().forEach(c => {
      const ratio = Math.sqrt(Math.max(0, c.valorMetrica) / maxV);
      const rOuter = 14 + ratio * 28;
      const rInner = 6 + ratio * 12;
      L.circleMarker([c.lat, c.lng], {
        radius: rOuter, stroke: false, fillColor: c.tier.cor, fillOpacity: 0.16, interactive: false
      }).addTo(mapaLayerPts);
      const cm = L.circleMarker([c.lat, c.lng], {
        radius: rInner, stroke: true, color: '#fff', weight: 0.8, opacity: 0.45,
        fillColor: c.tier.cor, fillOpacity: 0.62
      });
      cm.bindTooltip(tooltipClienteHTML(c), { className: 'argon-map-tip', direction: 'top', offset: [0, -8] });
      cm.on('click', () => { pararTourMapa(); abrirDetalheCliente(c.cod, false); });
      cm.addTo(mapaLayerPts);
      mapaMarkersByCod[c.cod] = cm;
    });
  } else if (state.mapaCamada === 'cidades') {
    const maxCid = Math.max(...cidadesArr.map(x => x.val), 1);
    cidadesArr.slice().reverse().forEach(ci => {
      const ratio = Math.sqrt(Math.max(0, ci.val) / maxCid);
      const sz = Math.round(36 + ratio * 40);
      const html = `<div class="city-bubble" style="width:${sz}px;height:${sz}px">
        <span class="city-bubble-v">${brlC(ci.val).replace('R$ ', '')}</span>
        <span class="city-bubble-n">${esc(ci.nome)}</span>
      </div>`;
      const icon = L.divIcon({ className: '', html, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] });
      const mk = L.marker([ci.lat, ci.lng], { icon, zIndexOffset: Math.round(ratio * 400) });
      mk.bindTooltip(`<div class="mtip-card" style="--tip-c:#22d3ee">
        <div class="mtip-top"><span class="mtip-cod">${ci.qtd} clientes</span><span class="mtip-tier">Polo Municipal</span></div>
        <div class="mtip-name">${esc(ci.nome)}</div>
        <div class="mtip-val-box"><span class="mtip-val-lbl">Total no período</span><span class="mtip-val">${brl2(ci.val)}</span></div>
        <div class="mtip-foot"><span>Ticket médio: ${brl(ci.qtd ? ci.val / ci.qtd : 0)}</span><span>Clique p/ dar zoom →</span></div>
      </div>`, { className: 'argon-map-tip', direction: 'top', offset: [0, -sz / 2 - 4] });
      mk.on('click', () => {
        state.mapaCamada = 'clientes';
        $$('#segMapaCamada button').forEach(b => b.classList.toggle('on', b.dataset.v === 'clientes'));
        desenharCamadasMapa();
        voarParaLocal(ci.key);
      });
      mk.addTo(mapaLayerPts);
    });
  }
}

function renderMapa() {
  popularControlesMapa();
  const res = agregarClientesMapa();
  mapaClientesCache = res.lista;
  mapaClientesByCod = Object.fromEntries(res.lista.map(c => [c.cod, c]));

  const perLabel = getMapaPeriodoLabel(res.keys);
  if ($('#mapaPerResumo')) $('#mapaPerResumo').textContent = perLabel;

  // Estatísticas de cidades e bairros
  const cidMap = {}, baiMap = {};
  let totFat = 0, totPed = 0, totDev = 0;
  res.lista.forEach(c => {
    totFat += c.fat; totPed += c.ped; totDev += c.dev;
    if (!cidMap[c.cidadeKey]) cidMap[c.cidadeKey] = { key: c.cidadeKey, nome: c.cidade, clis: 0, fat: 0, ped: 0, dev: 0, val: 0 };
    const cm = cidMap[c.cidadeKey];
    cm.clis++; cm.fat += c.fat; cm.ped += c.ped; cm.dev += c.dev; cm.val += c.valorMetrica;

    const bk = `${c.cidade} · ${c.bairro}`;
    if (!baiMap[bk]) baiMap[bk] = { nome: bk, cidade: c.cidade, cidadeKey: c.cidadeKey, bairro: c.bairro, clis: 0, fat: 0, ped: 0, val: 0 };
    const bm = baiMap[bk];
    bm.clis++; bm.fat += c.fat; bm.ped += c.ped; bm.val += c.valorMetrica;
  });

  const cidadesList = Object.values(cidMap).sort((a, b) => b.val - a.val);
  const bairrosList = Object.values(baiMap).sort((a, b) => b.val - a.val);
  const topCid = cidadesList[0];
  const ticketMedio = res.lista.length ? res.totVal / res.lista.length : 0;
  const caruaruObj = cidMap['CARUARU'];
  const pctCaruaru = (caruaruObj && res.totVal > 0) ? caruaruObj.val / res.totVal : null;

  renderKpis($('#kpiMapa'), [
    {
      label: state.mapaMetrica === 'ped' ? 'Pedidos no Mapa' : 'Faturamento no Mapa',
      valor: brlC(res.totVal),
      badge: { txt: perLabel, cls: 'info' },
      sub: state.mapaMetrica === 'ped' ? `Faturado: ${brlC(totFat)} · Devol.: ${brlC(totDev)}` : `Pedidos: ${brlC(totPed)} · Líquido: ${brlC(totFat - totDev)}`,
      cor: COR.cyan
    },
    {
      label: 'Clientes Plotados',
      valor: `${nf(res.lista.length)} clientes`,
      badge: { txt: `${nf(res.lista.filter(c => c.tier.id === 'diamante').length)} Diamante`, cls: 'ok' },
      sub: `Ticket médio: ${brl(ticketMedio)} / cliente`,
      cor: COR.green
    },
    {
      label: 'Cidades Atendidas',
      valor: `${nf(cidadesList.length)} cidades`,
      badge: topCid ? { txt: topCid.nome, cls: 'info' } : null,
      sub: topCid ? `Líder: ${brlC(topCid.val)} (${nf(topCid.clis)} clientes)` : 'Sem movimentação no filtro',
      cor: COR.violet
    },
    {
      label: 'Bairros Alcançados',
      valor: `${nf(bairrosList.length)} bairros`,
      badge: pctCaruaru != null ? { txt: `Caruaru ${nf(pctCaruaru * 100, 1)}%`, cls: 'ok' } : null,
      sub: caruaruObj ? `Caruaru: ${brlC(caruaruObj.val)} em ${nf(caruaruObj.clis)} clientes` : 'Distribuição por bairro ativa',
      cor: COR.amber
    }
  ]);

  if ($('#mapaFloatTxt')) {
    $('#mapaFloatTxt').innerHTML = `<b>${nf(res.lista.length)}</b> clientes · <b>${nf(cidadesList.length)}</b> cidades · <b>${brlC(res.totVal)}</b>`;
  }

  // Inicializar e desenhar mapa
  garantirMapaLeaflet();
  desenharCamadasMapa();
  dispararRadarSweep();

  if (mapaLeaflet) {
    requestAnimationFrame(() => {
      mapaLeaflet.invalidateSize();
      if (state.mapaCidade) {
        voarParaLocal(state.mapaCidade);
      } else if (mapaPrimeiroBoot) {
        mapaPrimeiroBoot = false;
        mapaLeaflet.setView([-8.35, -36.22], 8);
      }
    });
    setTimeout(() => { if (mapaLeaflet) mapaLeaflet.invalidateSize(); }, 280);
  }

  // Tabela Ranking de Cidades
  tabela($('#tbMapaCidades'), cidadesList.map((ci, i) => ({
    _key: ci.key,
    '#': i + 1,
    'Cidade': ci.nome,
    'Clientes': ci.clis,
    [state.mapaMetrica === 'ped' ? 'Pedidos' : 'Faturado']: ci.val,
    'Share': res.totVal > 0 ? ci.val / res.totVal : 0,
    'Ticket': ci.clis ? ci.val / ci.clis : 0
  })), {
    ordem: state.mapaMetrica === 'ped' ? 'Pedidos' : 'Faturado',
    esquerda: ['Cidade'],
    fmt: {
      '#': v => `<span class="rank ${v <= 3 ? 'r' + v : ''}">${v}</span>`,
      'Cidade': v => `<b>${esc(v)}</b>`,
      'Clientes': nf,
      'Faturado': v => `<b>${brl(v)}</b>`,
      'Pedidos': v => `<b>${brl(v)}</b>`,
      'Share': v => pct(v),
      'Ticket': brl
    },
    onClick: r => {
      voarParaLocal(r._key);
      $('#argonMap').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // Gráfico Top Cidades ou Top Bairros
  const modoCh = state.mapaChartModo;
  const chData = (modoCh === 'bairros' ? bairrosList : cidadesList).slice(0, 14).reverse();
  if ($('#titMapaChart')) {
    $('#titMapaChart').textContent = (modoCh === 'bairros' ? 'Top Bairros' : 'Top Cidades') +
      (state.mapaMetrica === 'ped' ? ' por Pedidos' : ' por Faturamento');
  }
  chart('chMapaGeo', chData.length ? {
    grid: { left: 10, right: 86, top: 10, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: ps => {
        const x = chData[ps[0].dataIndex];
        return `<b>${esc(x.nome)}</b><br>Total: <b>${brl2(x.val)}</b><br>Clientes: <b>${nf(x.clis)}</b> · Ticket: <b>${brl(x.clis ? x.val / x.clis : 0)}</b>`;
      }
    },
    xAxis: eixo({ type: 'value', axisLabel: { formatter: brlC } }),
    yAxis: eixo({ type: 'category', data: chData.map(x => x.nome), axisLabel: { color: '#c7d3e4', fontSize: 10.8, width: 175, overflow: 'truncate' } }),
    series: [{
      type: 'bar', barWidth: 15,
      data: chData.map((x, i) => ({
        value: +x.val.toFixed(2),
        itemStyle: { color: grad(alpha(PALETA[i % PALETA.length], .32), PALETA[i % PALETA.length], true), borderRadius: [0, 5, 5, 0] }
      })),
      label: { show: true, position: 'right', color: '#dbeafe', fontSize: 10.5, formatter: p => `${brlC(p.value)} (${chData[p.dataIndex].clis})` }
    }]
  } : null);

  // Tabela Carteira de Clientes no Período
  if ($('#tagMapaCliCount')) {
    $('#tagMapaCliCount').textContent = `${nf(res.lista.length)} clientes · clique na linha para voar ao ponto e abrir o detalhado`;
  }
  tabela($('#tbMapaClientes'), res.lista.map(c => ({
    _cod: c.cod,
    _tier: c.tier,
    '#': c.rank,
    'Cód.': c.cod,
    'Cliente': c.nome,
    'Cidade': c.cidade,
    'Bairro': c.bairro,
    'RCA Principal': c.rcaPrincipal ? `${nomeRca(c.rcaPrincipal)} (${c.rcaPrincipal})` : '—',
    'Faturado': c.fat,
    'Pedidos': c.ped,
    'Devolução': c.dev,
    'NFs': c.nfs,
    'Mix SKUs': c.mix,
    'Últ. Compra': fmtDataFull(c.ult)
  })), {
    ordem: state.mapaMetrica === 'ped' ? 'Pedidos' : 'Faturado',
    esquerda: ['Cód.', 'Cliente', 'Cidade', 'Bairro', 'RCA Principal'],
    wrap: ['Cliente', 'Bairro'],
    fmt: {
      '#': v => `<span class="rank ${v <= 3 ? 'r' + v : ''}">${v}</span>`,
      'Cód.': v => `<code>${esc(v)}</code>`,
      'Cliente': (v, r) => `<b>${esc(v)}</b> <span class="badge ${r._tier.cls}" style="margin-left:5px">${r._tier.label}</span>`,
      'Faturado': v => `<b>${brl2(v)}</b>`,
      'Pedidos': brl2,
      'Devolução': v => v > 0 ? `<span class="neg">${brl2(v)}</span>` : '—',
      'NFs': nf, 'Mix SKUs': nf
    },
    onClick: r => abrirDetalheCliente(r._cod, true)
  });
}

function abrirDetalheCliente(cod, voar = true) {
  const c = mapaClientesByCod[cod];
  if (!c) return;
  state.mapaCliAtivo = cod;

  if (voar && mapaLeaflet) {
    mapaLeaflet.flyTo([c.lat, c.lng], c.cidadeKey === 'CARUARU' ? 14 : 12, { duration: 0.95, easeLinearity: 0.25 });
    const mk = mapaMarkersByCod[cod];
    if (mk && mk.openTooltip) setTimeout(() => mk.openTooltip(), 520);
  }

  const perLabel = getMapaPeriodoLabel(getMapaPeriodosKeys());
  $('#cliDrawerPills').innerHTML =
    `<span class="badge info">Cód. ${esc(c.cod)}</span>` +
    `<span class="badge ${c.tier.cls}">★ ${c.tier.label}</span>` +
    `<span class="badge violet">#${c.rank} de ${nf(mapaClientesCache.length)}</span>` +
    `<span class="badge muted">${pct(c.share)} do território</span>`;
  $('#cliDrawerTitle').textContent = c.nome;
  $('#cliDrawerLoc').innerHTML = `<span>📍 <b>${esc(c.cidade)}</b> · Bairro: ${esc(c.bairro)}</span> · <span style="color:var(--cyan)">${esc(perLabel)}</span>`;

  const liq = c.fat - c.dev;
  const taxaDev = c.fat > 0 ? c.dev / c.fat : 0;
  const ticketNf = c.nfs > 0 ? c.fat / c.nfs : c.fat;

  // Vendedores
  const rcaArr = Object.entries(c.porRca)
    .map(([rk, o]) => ({ rca: rk, nome: nomeRca(rk), ...o }))
    .sort((a, b) => (b.fat - a.fat) || (b.ped - a.ped));

  // Departamentos / Indústrias
  const depArr = Object.entries(c.porDep)
    .map(([dk, o]) => ({ dep: dk, nome: nomeDep(dk), ...o }))
    .sort((a, b) => (b.fat - a.fat) || (b.ped - a.ped));
  const depTot = depArr.reduce((s, d) => s + (state.mapaMetrica === 'ped' ? d.ped : d.fat), 0) || 1;

  // Top Produtos
  const pCat = getProdCatalogoMapa();
  const prodsArr = Object.values(c.topProds)
    .sort((a, b) => b.fat - a.fat)
    .slice(0, 8);

  // Devoluções deste cliente nos períodos selecionados
  const keys = getMapaPeriodosKeys();
  const devsCli = [];
  keys.forEach(pk => {
    const per = D.periodos && D.periodos[pk];
    if (!per) return;
    (per.devolucoes || []).forEach(dv => {
      if (dv.cliCod === c.cod) devsCli.push(dv);
    });
  });

  // Histórico em todos os períodos carregados (2025 + 2026)
  const histLabels = [];
  const histVals = [];
  PERIODOS.forEach(pk => {
    const per = D.periodos && D.periodos[pk];
    if (!per || !per.clientes) return;
    const found = per.clientes.find(x => x.cod === c.cod);
    let v = 0;
    if (found) {
      (found.rd || []).forEach(t => {
        if (state.mapaRca ? (t[0] !== state.mapaRca) : !rcaPermitido(t[0])) return;
        if (state.mapaDep ? (t[1] !== state.mapaDep) : !depPermitido(t[1])) return;
        v += state.mapaMetrica === 'ped' ? (t[3] || 0) : (t[2] || 0);
      });
    }
    histLabels.push(fmtPeriodoCurto(pk));
    histVals.push(+v.toFixed(2));
  });

  if (charts.chCliHist) { try { charts.chCliHist.dispose(); } catch {} delete charts.chCliHist; }
  const body = $('#cliDrawerBody');
  body.innerHTML = `
    <div class="drw-kpis">
      <div class="drw-kpi" style="--c:#22d3ee">
        <div class="drw-kpi-l">Faturamento no Período</div>
        <div class="drw-kpi-v">${brl2(c.fat)}</div>
        <div class="drw-kpi-s">Líquido: ${brl2(liq)}</div>
      </div>
      <div class="drw-kpi" style="--c:#a78bfa">
        <div class="drw-kpi-l">Pedidos de Venda</div>
        <div class="drw-kpi-v">${brl2(c.ped)}</div>
        <div class="drw-kpi-s">${nf(c.peds)} pedidos · ${c.ped > 0 ? nf(c.fat / c.ped * 100, 1) + '% faturado' : '—'}</div>
      </div>
      <div class="drw-kpi" style="--c:#34d399">
        <div class="drw-kpi-l">Ticket Médio &amp; Notas</div>
        <div class="drw-kpi-v">${brl2(ticketNf)}</div>
        <div class="drw-kpi-s">${nf(c.nfs)} NFs · Últ. compra: ${fmtDataFull(c.ult)}</div>
      </div>
      <div class="drw-kpi" style="--c:#fb7185">
        <div class="drw-kpi-l">Devoluções</div>
        <div class="drw-kpi-v">${brl2(c.dev)}</div>
        <div class="drw-kpi-s">Taxa: ${nf(taxaDev * 100, 2)}% · Bonif.: ${brl2(c.bon)}</div>
      </div>
      <div class="drw-kpi" style="--c:#fbbf24">
        <div class="drw-kpi-l">Mix de Produtos</div>
        <div class="drw-kpi-v">${nf(c.mix)} SKUs</div>
        <div class="drw-kpi-s">${nf(depArr.length)} ${depArr.length === 1 ? 'indústria' : 'indústrias'} compradas</div>
      </div>
      <div class="drw-kpi" style="--c:#60a5fa">
        <div class="drw-kpi-l">Volume &amp; Peso</div>
        <div class="drw-kpi-v">${nf(c.peso, 1)} kg</div>
        <div class="drw-kpi-s">${nf(c.qtd)} itens faturados</div>
      </div>
    </div>

    ${!c.nomeReal ? `<div class="drw-hint">ℹ O arquivo <code>INPUT - ARGON - CIDADES-BAIRROS.xlsx</code> possui código, cidade e bairro. Assim que incluir a coluna <b>Cliente</b> (ou <b>Razão Social</b>) na planilha e atualizar, o nome completo aparece automaticamente aqui e no mapa!</div>` : ''}

    <div class="drw-sec">
      <div class="drw-sec-h"><h4>Vendedor(es) Responsáveis</h4><span class="tag">${rcaArr.length} RCA</span></div>
      <div class="drw-rca-list">
        ${rcaArr.map(r => `<div class="drw-rca-chip"><b>${esc(r.nome)}</b> <small class="muted">(${r.rca})</small> <span>${brl2(state.mapaMetrica === 'ped' ? r.ped : r.fat)}</span></div>`).join('')}
      </div>
    </div>

    <div class="drw-sec">
      <div class="drw-sec-h"><h4>Indústrias / Departamentos Comprados</h4><span class="tag">${depArr.length} deptos</span></div>
      <div class="drw-bar-list">
        ${depArr.map((d, i) => {
          const valD = state.mapaMetrica === 'ped' ? d.ped : d.fat;
          const p = Math.min(100, (valD / depTot) * 100);
          const col = PALETA[i % PALETA.length];
          return `<div class="drw-bar-item">
            <div class="drw-bar-top">
              <span class="drw-bar-name">${esc(d.dep)} · ${esc(d.nome)}</span>
              <span class="drw-bar-val">${brl2(valD)} <small class="muted">(${nf(p, 1)}%)</small></span>
            </div>
            <div class="drw-bar-track"><div class="drw-bar-fill" style="width:${p.toFixed(1)}%;background:${col}"></div></div>
          </div>`;
        }).join('')}
      </div>
    </div>

    ${prodsArr.length ? `<div class="drw-sec">
      <div class="drw-sec-h"><h4>Top Produtos Comprados</h4><span class="tag">por faturamento</span></div>
      <div>
        ${prodsArr.map(p => {
          const info = pCat[p.cod];
          return `<div class="drw-prod-row">
            <div class="drw-prod-l">
              <div class="drw-prod-t">${esc(info ? info.desc : 'Produto ' + p.cod)}</div>
              <div class="drw-prod-s">Cód. ${esc(p.cod)} · ${esc(nomeDep(p.dep))}${info && info.sec ? ' · ' + esc(info.sec) : ''}</div>
            </div>
            <div class="drw-prod-r">
              <b>${brl2(p.fat)}</b>
              <small>${nf(p.qtd)} un.</small>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}

    <div class="drw-sec">
      <div class="drw-sec-h"><h4>Histórico por Período</h4><span class="tag">${histLabels.length} ${histLabels.length === 1 ? 'mês carregado' : 'meses carregados'}</span></div>
      <div class="chart" id="chCliHist" style="height:175px"></div>
    </div>

    ${devsCli.length ? `<div class="drw-sec">
      <div class="drw-sec-h"><h4>Devoluções no Período</h4><span class="badge danger">${devsCli.length} ${devsCli.length === 1 ? 'item' : 'itens'}</span></div>
      <div>
        ${devsCli.slice(0, 10).map(dv => `<div class="drw-prod-row">
          <div class="drw-prod-l">
            <div class="drw-prod-t">${esc(dv.produto)}</div>
            <div class="drw-prod-s">${fmtDataFull(dv.data)} · NF ${esc(dv.nf)} · ${nf(dv.qtd)} un.</div>
          </div>
          <div class="drw-prod-r"><b style="color:var(--red)">-${brl2(dv.valor)}</b></div>
        </div>`).join('')}
      </div>
    </div>` : ''}
  `;

  $('#cliDrawerBackdrop').classList.add('open');
  $('#cliDrawer').classList.add('open');
  $('#cliDrawer').setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    chart('chCliHist', histLabels.length ? {
      grid: { left: 8, right: 10, top: 18, bottom: 4, containLabel: true },
      tooltip: { trigger: 'axis', valueFormatter: brl2 },
      xAxis: eixo({ type: 'category', data: histLabels }),
      yAxis: eixo({ type: 'value', splitNumber: 3, axisLabel: { formatter: brlC } }),
      series: [{
        type: 'bar', barMaxWidth: 34,
        data: histVals,
        itemStyle: { color: grad('#22d3ee', 'rgba(167,139,250,.45)'), borderRadius: [5, 5, 0, 0] },
        label: { show: histLabels.length <= 6, position: 'top', color: '#dbeafe', fontSize: 10.5, formatter: p => brlC(p.value) }
      }]
    } : null);
  }, 80);
}

function fecharDetalheCliente() {
  state.mapaCliAtivo = null;
  if (charts.chCliHist) { try { charts.chCliHist.dispose(); } catch {} delete charts.chCliHist; }
  if ($('#cliDrawerBackdrop')) $('#cliDrawerBackdrop').classList.remove('open');
  if ($('#cliDrawer')) {
    $('#cliDrawer').classList.remove('open');
    $('#cliDrawer').setAttribute('aria-hidden', 'true');
  }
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

/* =====================================================================
   6. ADMINISTRAÇÃO DE USUÁRIOS & ACESSOS (ADMIN GERAL)
   ===================================================================== */
let adminUsersCache = [];
let admRoleSel = 'fornecedor';
let admDepsSel = new Set();

const PAPEL_LABEL = {
  admin: 'Admin Geral',
  supervisor: 'Supervisor',
  vendedor: 'Vendedor',
  fornecedor: 'Fornecedor'
};

async function callAdminFn(payload) {
  if (!SB || !SB_CFG) throw new Error('Supabase não configurado.');
  const { data } = await SB.auth.getSession();
  const tok = data?.session?.access_token;
  if (!tok) throw new Error('Sessão expirada. Faça login novamente.');
  const resp = await fetch(`${SB_CFG.url}/functions/v1/admin-users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SB_CFG.anonKey,
      'Authorization': `Bearer ${tok}`
    },
    body: JSON.stringify(payload)
  });
  const j = await resp.json().catch(() => ({}));
  if (!resp.ok || j.error) throw new Error(j.error || `Erro HTTP ${resp.status}`);
  return j;
}

function popularCatalogoAdminForm() {
  const selRca = $('#admRcaCod');
  if (selRca) {
    selRca.innerHTML = '<option value="">Selecione o vendedor (RCA)...</option>' +
      VEND_LISTA.map(v => `<option value="${esc(v.cod)}">${esc(v.cod)} · ${esc(v.nome)}${v.ehExterno ? ' (Externo)' : v.ehSupervisorRca ? ' (Supervisor)' : ''}</option>`).join('');
  }
  const grid = $('#admDepsGrid');
  if (grid) {
    const allDeps = [];
    const seen = new Set();
    IND_LISTA.forEach(i => { seen.add(i.cod); allDeps.push({ cod: i.cod, nome: i.nome, naMeta: true }); });
    Object.values(DEP_MAP).forEach(d => {
      if (!seen.has(d.cod)) { seen.add(d.cod); allDeps.push({ cod: d.cod, nome: d.nome, naMeta: !!d.naMeta }); }
    });
    allDeps.sort((a, b) => (!!LOGO_POR_DEP[b.cod] - !!LOGO_POR_DEP[a.cod]) || (b.naMeta - a.naMeta) || a.nome.localeCompare(b.nome, 'pt-BR'));
    grid.innerHTML = allDeps.map(d => {
      const lg = LOGO_POR_DEP[d.cod];
      const imgHtml = lg ? `<img src="${lg.src}" alt="">` : '';
      const clsExtra = d.cod === '172' ? ' pinati' : '';
      return `<button type="button" class="adm-dep-chip${clsExtra}" data-dep="${esc(d.cod)}">${imgHtml}<span class="dep-txt">${esc(d.cod)} · ${esc(d.nome)}</span></button>`;
    }).join('');
    $$('#admDepsGrid .adm-dep-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.dep;
        if (admDepsSel.has(c)) admDepsSel.delete(c); else admDepsSel.add(c);
        btn.classList.toggle('on', admDepsSel.has(c));
      });
    });
  }
}

function setAdmRole(role) {
  admRoleSel = role;
  $$('#admRoleBtns .adm-role-btn').forEach(b => b.classList.toggle('on', b.dataset.role === role));
  if ($('#admSecRca')) $('#admSecRca').style.display = role === 'vendedor' ? 'flex' : 'none';
  if ($('#admSecForn')) $('#admSecForn').style.display = role === 'fornecedor' ? 'flex' : 'none';
}

function limparFormAdmin() {
  if ($('#admId')) $('#admId').value = '';
  if ($('#admNome')) $('#admNome').value = '';
  if ($('#admEmail')) $('#admEmail').value = '';
  if ($('#admPass')) { $('#admPass').value = ''; $('#admPass').required = true; }
  if ($('#admPassHint')) $('#admPassHint').textContent = '(mínimo 6 caracteres)';
  if ($('#admFormTitle')) $('#admFormTitle').textContent = 'Novo Usuário';
  if ($('#admFormTag')) $('#admFormTag').textContent = 'Cadastro direto na nuvem';
  if ($('#admRcaCod')) $('#admRcaCod').value = '';
  if ($('#admMostrarVends')) $('#admMostrarVends').checked = false;
  if ($('#admMostrarMetas')) $('#admMostrarMetas').checked = false;
  if ($('#admAtivo')) $('#admAtivo').checked = true;
  if ($('#admFormErr')) { $('#admFormErr').style.display = 'none'; $('#admFormErr').textContent = ''; }
  admDepsSel = new Set();
  $$('#admDepsGrid .adm-dep-chip').forEach(b => b.classList.remove('on'));
  setAdmRole('fornecedor');
}

function preencherFormAdmin(u) {
  if ($('#admId')) $('#admId').value = u.id;
  if ($('#admNome')) $('#admNome').value = u.nome || '';
  if ($('#admEmail')) $('#admEmail').value = u.email || '';
  if ($('#admPass')) { $('#admPass').value = ''; $('#admPass').required = false; }
  if ($('#admPassHint')) $('#admPassHint').textContent = '(deixe vazio para manter a senha atual)';
  if ($('#admFormTitle')) $('#admFormTitle').textContent = 'Editar Usuário';
  if ($('#admFormTag')) $('#admFormTag').textContent = u.email;
  if ($('#admRcaCod')) $('#admRcaCod').value = u.rca_cod || '';
  if ($('#admMostrarVends')) $('#admMostrarVends').checked = !!u.mostrar_vendedores;
  if ($('#admMostrarMetas')) $('#admMostrarMetas').checked = !!u.mostrar_metas;
  if ($('#admAtivo')) $('#admAtivo').checked = u.ativo !== false;
  if ($('#admFormErr')) { $('#admFormErr').style.display = 'none'; $('#admFormErr').textContent = ''; }
  admDepsSel = new Set(u.industrias_permitidas || []);
  $$('#admDepsGrid .adm-dep-chip').forEach(b => b.classList.toggle('on', admDepsSel.has(b.dataset.dep)));
  setAdmRole(u.papel || 'fornecedor');
}

function desenharTabelaAdmin() {
  const filtro = ($('#filtroAdminPapel') && $('#filtroAdminPapel').value) || '';
  const lista = adminUsersCache.filter(u => !filtro || u.papel === filtro);

  const cnt = { admin: 0, supervisor: 0, vendedor: 0, fornecedor: 0 };
  adminUsersCache.forEach(u => { if (cnt[u.papel] != null) cnt[u.papel]++; });

  renderKpis($('#kpiAdmin'), [
    { label: 'Total de Usuários', valor: nf(adminUsersCache.length), sub: `${nf(adminUsersCache.filter(u => u.ativo).length)} ativos`, cor: COR.cyan },
    { label: 'Admins & Supervisores', valor: nf(cnt.admin + cnt.supervisor), sub: `${cnt.admin} admin · ${cnt.supervisor} sup.`, cor: COR.violet },
    { label: 'Vendedores (RCA)', valor: nf(cnt.vendedor), sub: 'acesso à ficha individual + ranking', cor: COR.green },
    { label: 'Fornecedores', valor: nf(cnt.fornecedor), sub: 'acesso restrito às próprias marcas', cor: COR.amber }
  ]);

  const rows = lista.map(u => {
    let escopoTxt = 'Acesso total';
    if (u.papel === 'vendedor') {
      escopoTxt = u.rca_cod ? `RCA ${u.rca_cod} · ${nomeRca(u.rca_cod)}` : 'Sem RCA';
    } else if (u.papel === 'fornecedor') {
      const ds = (u.industrias_permitidas || []).map(c => nomeDep(c));
      const extras = [u.mostrar_vendedores ? 'c/ Vendedores' : 's/ Vendedores', u.mostrar_metas ? 'c/ Metas' : 's/ Metas'].join(' · ');
      escopoTxt = `${ds.length ? ds.join(', ') : 'Nenhuma'} (${extras})`;
    }
    return {
      _u: u,
      'Usuário': u.nome,
      'E-mail': u.email,
      'Perfil': u.papel,
      'Escopo / Permissões': escopoTxt,
      'Status': u.ativo ? 'Ativo' : 'Bloqueado',
      'Ações': u.id
    };
  });

  tabela($('#tbAdminUsers'), rows, {
    esquerda: ['Usuário', 'E-mail', 'Perfil', 'Escopo / Permissões'],
    wrap: ['Escopo / Permissões'],
    fmt: {
      'Usuário': v => `<b>${esc(v)}</b>`,
      'Perfil': v => {
        const cls = v === 'admin' ? 'violet' : v === 'supervisor' ? 'info' : v === 'vendedor' ? 'ok' : 'warn';
        return `<span class="badge ${cls}">${esc(PAPEL_LABEL[v] || v)}</span>`;
      },
      'Status': v => `<span class="badge ${v === 'Ativo' ? 'ok' : 'danger'}">${v}</span>`,
      'Ações': (id, r) => {
        const isSelf = PERFIL && id === PERFIL.id;
        return `<button type="button" class="btn-row-act btn-row-edit" data-edit="${esc(id)}">Editar</button>` +
          (isSelf ? '' : `<button type="button" class="btn-row-act btn-row-del" data-del="${esc(id)}">Excluir</button>`);
      }
    }
  });

  $$('#tbAdminUsers button[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const u = adminUsersCache.find(x => x.id === btn.dataset.edit);
      if (u) preencherFormAdmin(u);
    });
  });
  $$('#tbAdminUsers button[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const u = adminUsersCache.find(x => x.id === btn.dataset.del);
      if (!u) return;
      if (!confirm(`Excluir permanentemente o acesso de "${u.nome}" (${u.email})?`)) return;
      try {
        await callAdminFn({ action: 'delete', id: u.id });
        toast(`✔ Usuário <b>${esc(u.nome)}</b> excluído.`);
        if ($('#admId').value === u.id) limparFormAdmin();
        await renderAdmin();
      } catch (err) {
        toast(`Erro ao excluir: ${esc(err.message)}`, 6000);
      }
    });
  });
}

async function renderAdmin() {
  if (!isAdmin()) return;
  popularCatalogoAdminForm();
  const tb = $('#tbAdminUsers');
  if (tb && !adminUsersCache.length) tb.innerHTML = '<div class="empty">Carregando usuários cadastrados...</div>';
  try {
    const res = await callAdminFn({ action: 'list' });
    adminUsersCache = res.users || [];
    desenharTabelaAdmin();
  } catch (err) {
    if (tb) tb.innerHTML = `<div class="empty">Erro ao carregar usuários: ${esc(err.message)}</div>`;
  }
}

/* ---------------- navegação e renderização ---------------- */
const PAGINAS = {
  geral: ['Visão Geral', 'Acompanhamento de metas do time, faturamento, pedidos e devoluções', renderGeral],
  industrias: ['Metas & Indústrias', 'Desempenho das indústrias, positivação diária, seções e produtos', renderIndustrias],
  vendedores: ['Vendedores (RCA)', 'Ficha individual de metas, ranking e eficiência da equipe', renderVendedores],
  mapa: ['Mapa Territorial', 'Radar geográfico de clientes e vendas · Filial Caruaru / Pernambuco', renderMapa],
  operacoes: ['Operações & Produtos', 'Pedidos em aberto (status), devoluções e catálogo de produtos', renderOperacoes],
  fontes: ['Fontes de Dados', 'Planilhas lidas, filtros aplicados e guia para base 2025', renderFontes],
  admin: ['Usuários & Acessos', 'Gerencie logins de Administradores, Supervisores, Vendedores e Fornecedores', renderAdmin]
};

function renderPaginaAtual() {
  atualizarChipYoy();
  const fn = PAGINAS[state.pagina]?.[2];
  if (fn) fn();
  requestAnimationFrame(() => Object.values(charts).forEach(c => c.resize()));
}

function irPara(p) {
  const perm = paginasPermitidas();
  if (!PAGINAS[p] || !perm.includes(p)) p = perm[0] || 'geral';
  state.pagina = p;
  if (p !== 'mapa') { pararTourMapa(); fecharDetalheCliente(); }
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.page === p));
  $$('.page').forEach(s => s.classList.toggle('active', s.id === 'pg-' + p));
  if (p === 'vendedores' && isVend()) {
    $('#pageTitle').textContent = 'Minha Ficha & Ranking';
    $('#pageSub').textContent = 'Seu desempenho individual, metas por indústria e ranking geral da equipe';
  } else if (p === 'mapa' && isVend()) {
    $('#pageTitle').textContent = 'Meu Mapa Territorial';
    $('#pageSub').textContent = 'Localização dos seus clientes atendidos e volume de compras por período';
  } else if (p === 'industrias' && isForn()) {
    $('#pageTitle').textContent = 'Painel da Indústria';
    $('#pageSub').textContent = 'Acompanhamento exclusivo das marcas vinculadas ao seu acesso';
  } else {
    $('#pageTitle').textContent = PAGINAS[p][0];
    $('#pageSub').textContent = PAGINAS[p][1];
  }
  $('#sidebar').classList.remove('open');
  const btnTopGeral = $('#btnTopGeral');
  const podeGeral = perm.includes('geral');
  if (btnTopGeral) btnTopGeral.style.display = (podeGeral && p !== 'geral') ? 'inline-flex' : 'none';
  const gb = $('.global-bar');
  if (gb) gb.style.display = p === 'admin' ? 'none' : 'flex';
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

function aplicarPermissoesUI() {
  const perm = paginasPermitidas();
  $$('.nav-item').forEach(a => {
    const ok = perm.includes(a.dataset.page);
    a.style.display = ok ? 'flex' : 'none';
  });

  // Ajustar textos do menu para vendedor / fornecedor
  const navInd = $('.nav-item[data-page="industrias"]');
  const navVend = $('.nav-item[data-page="vendedores"]');
  const navMapa = $('.nav-item[data-page="mapa"]');
  if (navInd) navInd.innerHTML = isForn() ? '<span class="ico">▲</span> Painel da Indústria' : (isVend() ? '<span class="ico">▲</span> Minhas Indústrias' : '<span class="ico">▲</span> Metas &amp; Indústrias');
  if (navVend) navVend.innerHTML = isVend() ? '<span class="ico">◉</span> Minha Ficha &amp; Ranking' : '<span class="ico">◉</span> Vendedores (RCA)';
  if (navMapa) navMapa.innerHTML = isVend() ? '<span class="ico">◎</span> Meu Mapa <span class="nav-badge-pe">PE</span>' : '<span class="ico">◎</span> Mapa Territorial <span class="nav-badge-pe">PE</span>';

  // Crachá do usuário logado
  if (PERFIL) {
    if ($('#userCard')) $('#userCard').style.display = 'block';
    if ($('#btnTopLogout')) $('#btnTopLogout').style.display = 'inline-flex';
    const rb = $('#userRoleBadge');
    if (rb) {
      rb.className = 'user-role-badge role-' + PERFIL.papel;
      rb.textContent = PAPEL_LABEL[PERFIL.papel] || PERFIL.papel;
    }
    if ($('#userCardName')) $('#userCardName').textContent = PERFIL.nome || PERFIL.email;
    if ($('#userCardEmail')) $('#userCardEmail').textContent = PERFIL.email || '';
  }

  // Crachá da equipe na sidebar
  const supBadge = $('#supBadge');
  if (isAdmin() || isSup() || !PERFIL) {
    if (supBadge) supBadge.style.display = 'block';
    const nEquipe = VEND_LISTA.filter(v => !v.ehExterno).length;
    $('#supBadgeT').textContent = 'Equipe Monitorada';
    $('#supNomeSide').textContent = SUP.nome || 'Supervisor Roberto';
    $('#supCodSide').textContent = `Sup. ${SUP.cod || '342'} · RCA ${SUP.rcaCod || '133'} · ${nEquipe} RCAs`;
  } else if (isVend()) {
    if (supBadge) supBadge.style.display = 'block';
    $('#supBadgeT').textContent = 'Seu Código RCA';
    $('#supNomeSide').textContent = nomeRca(PERFIL.rca_cod);
    $('#supCodSide').textContent = `RCA ${PERFIL.rca_cod || '—'}`;
  } else if (isForn()) {
    if (supBadge) supBadge.style.display = 'block';
    const nM = (PERFIL.industrias_permitidas || []).length;
    $('#supBadgeT').textContent = 'Portal do Fornecedor';
    $('#supNomeSide').textContent = PERFIL.nome || 'Fornecedor';
    $('#supCodSide').textContent = `${nM} ${nM === 1 ? 'marca liberada' : 'marcas liberadas'}`;
  }

  // Barra de filtros globais
  const segEscopo = $('#segEscopo');
  const btnSupRca = $('#btnToggleSupRca');
  if (segEscopo) segEscopo.style.display = isForn() ? 'none' : 'inline-flex';
  if (btnSupRca) btnSupRca.style.display = (isAdmin() || isSup() || (isForn() && PERFIL.mostrar_vendedores)) ? 'inline-flex' : 'none';
  if (SUP.rcaCod) $('#txtToggleSupRca').textContent = `Incluir RCA ${SUP.rcaCod} (Roberto)`;

  // Botões de "Ver Geral" (só Admin e Supervisor)
  const podeGeral = perm.includes('geral');
  if ($('#btnIndGeral')) $('#btnIndGeral').style.display = podeGeral ? 'inline-flex' : 'none';
  if ($('#btnShare')) $('#btnShare').style.display = (isAdmin() || isSup()) ? 'inline-flex' : 'none';

  // Atualizar períodos no select e timestamp
  const selPer = $('#selPeriodo');
  if (selPer) {
    selPer.innerHTML = PERIODOS.slice().reverse().map(pk => `<option value="${pk}">${fmtPeriodo(pk)}</option>`).join('');
    if (state.periodo) selPer.value = state.periodo;
  }
  if (D.geradoEm) {
    const [d, h] = D.geradoEm.split(' ');
    $('#geradoEm').textContent = d.split('-').reverse().join('/') + ' às ' + (h || '').slice(0, 5);
  }
  setEscopoUI(state.escopo);
}

/* ---------------- inicialização & eventos ---------------- */
let HUB_TILES_BASE = [];

function init() {
  // Salvar catálogo base dos 15 tiles do Hub (do HTML inicial)
  HUB_TILES_BASE = $$('#introBrandsGrid .brand-tile').map(el => ({
    dep: el.dataset.dep,
    nome: el.dataset.nome,
    cls: el.className,
    html: el.innerHTML
  }));

  // Períodos
  $('#selPeriodo').addEventListener('change', e => {
    state.periodo = e.target.value;
    state.mapaPerModo = 'mes';
    state.mapaMes = state.periodo;
    renderPaginaAtual();
  });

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

  // Mapa Territorial events
  $$('#segMapaPerModo button').forEach(b => b.addEventListener('click', () => {
    state.mapaPerModo = b.dataset.v;
    pararTourMapa();
    renderMapa();
  }));
  if ($('#selMapaMes')) $('#selMapaMes').addEventListener('change', e => {
    state.mapaMes = e.target.value;
    state.periodo = e.target.value;
    if ($('#selPeriodo')) $('#selPeriodo').value = e.target.value;
    pararTourMapa();
    renderMapa();
  });
  if ($('#selMapaAno')) $('#selMapaAno').addEventListener('change', e => { state.mapaAno = e.target.value; pararTourMapa(); renderMapa(); });
  if ($('#selMapaDe')) $('#selMapaDe').addEventListener('change', e => { state.mapaDe = e.target.value; pararTourMapa(); renderMapa(); });
  if ($('#selMapaAte')) $('#selMapaAte').addEventListener('change', e => { state.mapaAte = e.target.value; pararTourMapa(); renderMapa(); });
  $$('#segMapaMetrica button').forEach(b => b.addEventListener('click', () => { state.mapaMetrica = b.dataset.v; pararTourMapa(); renderMapa(); }));
  $$('#segMapaCamada button').forEach(b => b.addEventListener('click', () => {
    state.mapaCamada = b.dataset.v;
    $$('#segMapaCamada button').forEach(x => x.classList.toggle('on', x === b));
    pararTourMapa();
    desenharCamadasMapa();
  }));
  $$('#segMapaEstilo button').forEach(b => b.addEventListener('click', () => {
    $$('#segMapaEstilo button').forEach(x => x.classList.toggle('on', x === b));
    aplicarEstiloBaseMapa(b.dataset.v);
  }));
  $$('#segMapaChartModo button').forEach(b => b.addEventListener('click', () => { state.mapaChartModo = b.dataset.v; renderMapa(); }));
  if ($('#btnMapaRotas')) $('#btnMapaRotas').addEventListener('click', e => {
    state.mapaRotas = !state.mapaRotas;
    e.currentTarget.classList.toggle('on', state.mapaRotas);
    desenharCamadasMapa();
  });
  $$('#mapaQuickJumps .jump-chip').forEach(b => b.addEventListener('click', () => {
    pararTourMapa();
    voarParaLocal(b.dataset.jump);
  }));
  if ($('#selMapaCidade')) $('#selMapaCidade').addEventListener('change', e => {
    state.mapaCidade = e.target.value;
    pararTourMapa();
    renderMapa();
    if (!state.mapaCidade) voarParaLocal('PE');
  });
  if ($('#selMapaRca')) $('#selMapaRca').addEventListener('change', e => { state.mapaRca = e.target.value; pararTourMapa(); renderMapa(); });
  if ($('#selMapaDep')) $('#selMapaDep').addEventListener('change', e => { state.mapaDep = e.target.value; pararTourMapa(); renderMapa(); });
  if ($('#btnMapaLimpar')) $('#btnMapaLimpar').addEventListener('click', () => {
    state.mapaCidade = ''; state.mapaRca = ''; state.mapaDep = '';
    if ($('#buscaMapaCli')) $('#buscaMapaCli').value = '';
    if ($('#mapaSearchDrop')) $('#mapaSearchDrop').classList.remove('open');
    pararTourMapa();
    renderMapa();
    voarParaLocal('PE');
  });
  if ($('#btnMapaTour')) $('#btnMapaTour').addEventListener('click', iniciarTourMapa);
  if ($('#btnMapaTourStop')) $('#btnMapaTourStop').addEventListener('click', pararTourMapa);

  // Busca rápida com dropdown interativo no Mapa
  const inpBuscaMapa = $('#buscaMapaCli');
  const dropMapa = $('#mapaSearchDrop');
  if (inpBuscaMapa && dropMapa) {
    const atualizarDropMapa = () => {
      const q = inpBuscaMapa.value.trim().toLowerCase();
      if (!q) { dropMapa.classList.remove('open'); dropMapa.innerHTML = ''; return; }
      const hits = mapaClientesCache.filter(c =>
        c.cod.includes(q) || c.nome.toLowerCase().includes(q) ||
        c.cidade.toLowerCase().includes(q) || c.bairro.toLowerCase().includes(q)
      ).slice(0, 12);
      if (!hits.length) {
        dropMapa.innerHTML = '<div class="mapa-drop-item"><div class="mapa-drop-s">Nenhum cliente encontrado no período atual</div></div>';
      } else {
        dropMapa.innerHTML = hits.map(c => `<div class="mapa-drop-item" data-cod="${esc(c.cod)}">
          <div class="mapa-drop-l">
            <div class="mapa-drop-t">Cód. ${esc(c.cod)} · ${esc(c.nome)}</div>
            <div class="mapa-drop-s">📍 ${esc(c.cidade)} · ${esc(c.bairro)}</div>
          </div>
          <div class="mapa-drop-v">${brlC(c.valorMetrica)}</div>
        </div>`).join('');
        dropMapa.querySelectorAll('.mapa-drop-item[data-cod]').forEach(it => {
          it.addEventListener('click', () => {
            dropMapa.classList.remove('open');
            abrirDetalheCliente(it.dataset.cod, true);
          });
        });
      }
      dropMapa.classList.add('open');
    };
    inpBuscaMapa.addEventListener('input', atualizarDropMapa);
    inpBuscaMapa.addEventListener('focus', atualizarDropMapa);
    document.addEventListener('click', e => {
      if (!e.target.closest('.mapa-search-box')) dropMapa.classList.remove('open');
    });
  }

  // Gaveta Ficha Detalhada do Cliente
  if ($('#btnDrawerClose')) $('#btnDrawerClose').addEventListener('click', fecharDetalheCliente);
  if ($('#cliDrawerBackdrop')) $('#cliDrawerBackdrop').addEventListener('click', fecharDetalheCliente);
  if ($('#btnDrawerFly')) $('#btnDrawerFly').addEventListener('click', () => {
    const cod = state.mapaCliAtivo;
    const c = cod && mapaClientesByCod[cod];
    if (!c || !mapaLeaflet) return;
    fecharDetalheCliente();
    mapaLeaflet.flyTo([c.lat, c.lng], 15, { duration: 1.0, easeLinearity: 0.25 });
    const mk = mapaMarkersByCod[cod];
    if (mk && mk.openTooltip) setTimeout(() => mk.openTooltip(), 650);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#cliDrawer') && $('#cliDrawer').classList.contains('open')) {
      fecharDetalheCliente();
    }
  });

  // Operações events
  $$('#segOpTab button').forEach(b => b.addEventListener('click', () => { state.opTab = b.dataset.v; renderOperacoes(); }));
  $('#selStatusSit').addEventListener('change', renderTabelaStatus);
  $('#selStatusRca').addEventListener('change', renderTabelaStatus);
  $('#selDevRca').addEventListener('change', renderTabelaDev);
  $('#buscaDev').addEventListener('input', renderTabelaDev);
  $('#selCatDep').addEventListener('change', () => { atualizarSelectSecaoCatalogo(); renderTabelaCatalogo(); });
  $('#selCatSec').addEventListener('change', renderTabelaCatalogo);
  $('#buscaCatProd').addEventListener('input', renderTabelaCatalogo);

  // Admin events
  if ($('#filtroAdminPapel')) $('#filtroAdminPapel').addEventListener('change', desenharTabelaAdmin);
  if ($('#btnNovoUsuario')) $('#btnNovoUsuario').addEventListener('click', limparFormAdmin);
  if ($('#btnAdmLimpar')) $('#btnAdmLimpar').addEventListener('click', limparFormAdmin);
  $$('#admRoleBtns .adm-role-btn').forEach(b => b.addEventListener('click', () => setAdmRole(b.dataset.role)));
  if ($('#admUserForm')) {
    $('#admUserForm').addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('#admFormErr');
      const btn = $('#btnAdmSalvar');
      errEl.style.display = 'none';
      const id = $('#admId').value.trim();
      const payload = {
        action: id ? 'update' : 'create',
        id: id || undefined,
        nome: $('#admNome').value.trim(),
        email: $('#admEmail').value.trim(),
        password: $('#admPass').value,
        papel: admRoleSel,
        rca_cod: admRoleSel === 'vendedor' ? $('#admRcaCod').value : null,
        sup_cod: admRoleSel === 'supervisor' ? (SUP.cod || '342') : null,
        industrias_permitidas: admRoleSel === 'fornecedor' ? [...admDepsSel] : [],
        mostrar_vendedores: admRoleSel === 'fornecedor' ? $('#admMostrarVends').checked : true,
        mostrar_metas: admRoleSel === 'fornecedor' ? $('#admMostrarMetas').checked : true,
        ativo: $('#admAtivo').checked
      };
      btn.disabled = true;
      btn.textContent = 'Salvando...';
      try {
        await callAdminFn(payload);
        toast(id ? '✔ Usuário atualizado com sucesso!' : '✔ Novo usuário criado e liberado!');
        limparFormAdmin();
        await renderAdmin();
      } catch (err) {
        errEl.textContent = err.message || 'Erro ao salvar usuário.';
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Salvar Usuário';
      }
    });
  }

  // Login form & logout events
  if ($('#btnTogglePass')) {
    $('#btnTogglePass').addEventListener('click', () => {
      const inp = $('#loginPass');
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  }
  ['#btnLogout', '#btnTopLogout', '#btnHubLogout'].forEach(sel => {
    const b = $(sel);
    if (b) b.addEventListener('click', fazerLogout);
  });

  // Hash nav
  window.addEventListener('hashchange', () => {
    if (PERFIL || !SB) irPara(location.hash.slice(1));
  });

  // Relógio
  const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); setInterval(tick, 1000);

  // Botão link fixo 24h
  const LINK_NUVEM = 'https://ArgonBlank.github.io/argon-dashboard/';
  const btnShare = $('#btnShare');
  if (btnShare) {
    btnShare.addEventListener('click', () => {
      navigator.clipboard.writeText(LINK_NUVEM);
      toast(`✔ Link fixo 24h copiado:<br><b>${LINK_NUVEM}</b>`, 5000);
    });
  }

  // Botão Atualizar dados (local vs Supabase na nuvem)
  $('#btnAtualizar').addEventListener('click', async () => {
    const b = $('#btnAtualizar');
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    b.classList.add('loading'); b.disabled = true;
    try {
      if (isLocal && (isAdmin() || isSup())) {
        const r = await fetch('/api/atualizar', { method: 'POST' });
        const j = await r.json();
        if (!j.ok) {
          toast('Erro ao atualizar:<br><pre style="white-space:pre-wrap;font-size:11px">' + esc(j.log || '') + '</pre>', 9000);
          return;
        }
      }
      if (SB) {
        const { data: dadosNovos, error } = await SB.rpc('get_dashboard_data');
        if (error) throw error;
        const antes = D.geradoEm;
        carregarDados(dadosNovos);
        aplicarPermissoesUI();
        configurarHubParaPerfil();
        renderPaginaAtual();
        toast(D.geradoEm && D.geradoEm !== antes ? '✔ Novos dados carregados da nuvem!' : '✔ Dados sincronizados com a nuvem!');
      }
    } catch (e) {
      toast('Não foi possível atualizar os dados agora: ' + esc(e.message || ''));
    } finally {
      b.classList.remove('loading'); b.disabled = false;
    }
  });

  iniciarAbertura();
}

/* ---------------- animação de abertura (Splash + Login + Hub + Dashboard) ---------------- */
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
let entrarNoDashboardRef = null;

function configurarHubParaPerfil() {
  const grid = $('#introBrandsGrid');
  const btnGeral = $('#btnHubGeral');
  const icoEl = $('#btnHubGeralIco');
  const titEl = $('#btnHubGeralTitle');
  const subEl = $('#btnHubGeralSub');
  const hintEl = $('#introHint');
  if (!grid) return;

  let tilesToShow = [];

  if (isAdmin() || isSup() || !PERFIL) {
    tilesToShow = HUB_TILES_BASE.slice();
    if (btnGeral) btnGeral.style.display = 'inline-flex';
    if (icoEl) icoEl.textContent = '◈';
    if (titEl) titEl.textContent = 'Visão Geral Consolidada';
    if (subEl) subEl.textContent = 'Ver total da equipe, metas e todas as indústrias';
    if (hintEl) hintEl.textContent = 'Ou clique em qualquer indústria acima para abrir o painel exclusivo dela';
  } else if (isVend()) {
    const per = getPer();
    const depsVendidos = new Set();
    ((per && per.rcaDep) || []).forEach(r => {
      if ((r.fat || 0) > 0 || (r.ped || 0) > 0) depsVendidos.add(r.dep);
    });
    const matchedDeps = new Set();
    HUB_TILES_BASE.forEach(t => {
      if (depsVendidos.has(t.dep)) {
        tilesToShow.push(t);
        matchedDeps.add(t.dep);
      }
    });
    depsVendidos.forEach(dep => {
      if (!matchedDeps.has(dep)) {
        const nm = nomeDep(dep);
        tilesToShow.push({
          dep, nome: nm, cls: 'brand-tile brand-text-only',
          html: `<div class="brand-plate"><span>${esc(nm)}</span></div><span class="brand-tip">${esc(nm)}</span>`
        });
      }
    });
    if (btnGeral) btnGeral.style.display = 'inline-flex';
    if (icoEl) icoEl.textContent = '◉';
    if (titEl) titEl.textContent = 'Minha Ficha & Ranking';
    if (subEl) subEl.textContent = 'Ver suas metas, desempenho individual e ranking da equipe';
    if (hintEl) hintEl.textContent = tilesToShow.length
      ? 'Ou clique em uma das indústrias que você vendeu acima'
      : 'Clique no botão acima para abrir sua ficha individual e o ranking';
  } else if (isForn()) {
    const permDeps = (PERFIL && PERFIL.industrias_permitidas) || [];
    const seen = new Set();
    permDeps.forEach(dep => {
      const matching = HUB_TILES_BASE.filter(t => t.dep === dep);
      if (matching.length) {
        // Evitar duplicar "Camil" e "Camil Coqueiro" se preferir, ou mostrar todas as marcas do dep
        matching.forEach(t => {
          const k = t.dep + '|' + t.nome;
          if (!seen.has(k)) { seen.add(k); tilesToShow.push(t); }
        });
      } else {
        const nm = nomeDep(dep);
        tilesToShow.push({
          dep, nome: nm, cls: 'brand-tile brand-text-only',
          html: `<div class="brand-plate"><span>${esc(nm)}</span></div><span class="brand-tip">${esc(nm)}</span>`
        });
      }
    });
    if (permDeps.length === 1) {
      if (btnGeral) btnGeral.style.display = 'inline-flex';
      if (icoEl) icoEl.textContent = '▲';
      if (titEl) titEl.textContent = `Abrir Painel · ${nomeDep(permDeps[0])}`;
      if (subEl) subEl.textContent = 'Acessar indicadores, seções e produtos da sua marca';
      if (hintEl) hintEl.textContent = 'Ou clique diretamente na logo acima';
    } else {
      if (btnGeral) btnGeral.style.display = 'none';
      if (hintEl) hintEl.textContent = 'Clique em uma das suas indústrias acima para abrir o painel exclusivo';
    }
  }

  grid.classList.toggle('hub-compact', tilesToShow.length <= 6);
  grid.innerHTML = tilesToShow.map((t, idx) =>
    `<button type="button" class="${t.cls}" style="--i:${idx}" data-dep="${esc(t.dep)}" data-nome="${esc(t.nome)}">${t.html}</button>`
  ).join('');

  $$('#introBrandsGrid .brand-tile').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (entrarNoDashboardRef) entrarNoDashboardRef({ pagina: 'industrias', dep: btn.dataset.dep });
    });
  });

  preencherTooltipsHub();
}

function abrirHubIndustrias() {
  const overlay = $('#introOverlay');
  const stage = $('#introStage');
  const loginPanel = $('#loginPanel');
  if (!overlay || !stage) return;
  $('#sidebar').classList.remove('open');
  if (loginPanel) loginPanel.style.display = 'none';
  stage.classList.remove('show-login');
  configurarHubParaPerfil();

  const total = $$('#introBrandsGrid .brand-tile').length;
  const countEl = $('#introBrandsCount');
  const lblEl = $('#introBrandsLbl');
  if (lblEl) lblEl.textContent = isForn() ? 'Suas Indústrias' : isVend() ? 'Indústrias que Você Vendeu' : 'Selecione uma Indústria';
  if (countEl) countEl.textContent = `${total} ${total === 1 ? 'marca' : 'marcas'}`;

  stage.classList.add('show-brands', 'brands-ready', 'hub-interactive');
  overlay.classList.add('hub-reopen');
  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';
  void overlay.offsetWidth;
  overlay.classList.remove('out');
  document.body.classList.add('intro-lock');
  hubAtivo = true;
}

async function fazerLogout() {
  try { if (SB) await SB.auth.signOut(); } catch {}
  pararTourMapa();
  fecharDetalheCliente();
  mapaClientesCache = [];
  mapaClientesByCod = {};
  if (mapaLayerPts) mapaLayerPts.clearLayers();
  if (mapaLayerRotas) mapaLayerRotas.clearLayers();
  PERFIL = null;
  SESSION = null;
  D = {};
  adminUsersCache = [];
  Object.keys(charts).forEach(k => { try { charts[k].dispose(); } catch {} delete charts[k]; });
  hubJaEntrou = false;
  hubAtivo = true;

  const overlay = $('#introOverlay');
  const stage = $('#introStage');
  const loginPanel = $('#loginPanel');
  if ($('#userCard')) $('#userCard').style.display = 'none';
  if ($('#btnTopLogout')) $('#btnTopLogout').style.display = 'none';
  if ($('#loginPass')) $('#loginPass').value = '';
  if ($('#loginErr')) { $('#loginErr').style.display = 'none'; $('#loginErr').textContent = ''; }
  if (stage) stage.classList.remove('show-brands', 'brands-ready', 'hub-interactive');
  if (stage) stage.classList.add('show-login');
  if (loginPanel) loginPanel.style.display = 'block';
  if (overlay) {
    overlay.classList.add('hub-reopen');
    overlay.classList.remove('hidden', 'out');
    overlay.style.display = 'flex';
  }
  document.body.classList.add('intro-lock');
  if ($('#loginEmail')) setTimeout(() => $('#loginEmail').focus(), 100);
}

function iniciarAbertura() {
  const overlay = $('#introOverlay');
  const stage = $('#introStage');
  const loginPanel = $('#loginPanel');
  const countEl = $('#introBrandsCount');
  const lblEl = $('#introBrandsLbl');
  const statusEl = $('#introStatus');
  const btnGeral = $('#btnHubGeral');
  const reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const irParaGeral = () => {
    if (!paginasPermitidas().includes('geral')) return;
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
    const total = $$('#introBrandsGrid .brand-tile').length;
    if (stage) {
      stage.classList.remove('show-login');
      stage.classList.add('show-brands', 'brands-ready', 'hub-interactive');
    }
    if (lblEl) lblEl.textContent = isForn() ? 'Suas Indústrias' : isVend() ? 'Indústrias que Você Vendeu' : 'Selecione uma Indústria';
    if (countEl) countEl.textContent = `${total} ${total === 1 ? 'marca' : 'marcas'}`;
    if (statusEl) statusEl.textContent = '✔ Tudo pronto';
  };

  const entrarNoDashboard = ({ pagina = 'geral', dep = null } = {}) => {
    limparTimers();
    clearTimeout(revealTimer);
    hubAtivo = false;
    hubJaEntrou = true;

    const perm = paginasPermitidas();
    if (!perm.includes(pagina)) pagina = perm[0] || 'industrias';

    if (pagina === 'industrias' && dep) {
      setEscopoUI(isForn() ? 'todos' : (depNaMeta(dep) ? 'meta' : 'todos'));
      state.indSel = dep;
    } else if (pagina === 'geral') {
      setEscopoUI('meta');
    } else if (pagina === 'vendedores' && isVend()) {
      state.rcaSel = PERFIL.rca_cod;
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
  entrarNoDashboardRef = entrarNoDashboard;

  // Botão principal do Hub (muda conforme o perfil!)
  if (btnGeral) {
    btnGeral.addEventListener('click', e => {
      e.stopPropagation();
      if (isVend()) {
        entrarNoDashboard({ pagina: 'vendedores' });
      } else if (isForn()) {
        const permDeps = (PERFIL && PERFIL.industrias_permitidas) || [];
        entrarNoDashboard({ pagina: 'industrias', dep: permDeps[0] || state.indSel });
      } else {
        entrarNoDashboard({ pagina: 'geral' });
      }
    });
  }

  // Tecla ESC no Hub (quando já autenticado)
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !hubAtivo || !PERFIL) return;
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

  const rodarAnimacaoHub = (rapido = false) => {
    limparTimers();
    if (loginPanel) loginPanel.style.display = 'none';
    if (stage) stage.classList.remove('show-login', 'show-brands', 'brands-ready', 'hub-interactive');
    configurarHubParaPerfil();
    const total = $$('#introBrandsGrid .brand-tile').length;
    if (reduzido || total === 0) {
      ativarHubInterativo();
      return;
    }
    const atraso = rapido ? 120 : 1050;
    agendar(() => {
      if (!hubAtivo) return;
      if (stage) stage.classList.add('show-brands');
      if (statusEl) statusEl.textContent = isForn() ? 'Carregando suas indústrias...' : isVend() ? 'Carregando suas indústrias vendidas...' : 'Conectando indústrias parceiras...';
      for (let i = 1; i <= total; i++) {
        agendar(() => {
          if (!hubAtivo) return;
          if (countEl) countEl.textContent = `${String(i).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        }, 120 + (i - 1) * 58);
      }
    }, atraso);

    const durCascata = atraso + 220 + total * 58 + 380;
    agendar(() => {
      if (!hubAtivo) return;
      if (stage) stage.classList.add('brands-ready');
      if (statusEl) statusEl.textContent = `✔ ${total} ${total === 1 ? 'indústria pronta' : 'indústrias prontas'} para consulta`;
    }, durCascata);

    agendar(() => {
      if (!hubAtivo) return;
      ativarHubInterativo();
    }, durCascata + 520);
  };

  const carregarSessaoAutenticada = async (rapido = false) => {
    const { data: prof, error: pErr } = await SB.rpc('meu_perfil');
    if (pErr || !prof) throw new Error(pErr?.message || 'Perfil não encontrado ou desativado.');
    PERFIL = prof;
    const { data: dados, error: dErr } = await SB.rpc('get_dashboard_data');
    if (dErr) throw new Error(dErr.message || 'Erro ao carregar dados do painel.');
    carregarDados(dados);
    aplicarPermissoesUI();
    rodarAnimacaoHub(rapido);
  };

  const mostrarTelaLogin = (imediato = false) => {
    const abrir = () => {
      if (stage) stage.classList.add('show-login');
      if (loginPanel) loginPanel.style.display = 'block';
      if ($('#loginEmail')) setTimeout(() => $('#loginEmail').focus(), 120);
    };
    if (imediato || reduzido) abrir();
    else agendar(abrir, 980);
  };

  // Submit do formulário de login
  const form = $('#loginForm');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const email = ($('#loginEmail').value || '').trim().toLowerCase();
      const password = $('#loginPass').value || '';
      const errEl = $('#loginErr');
      const btn = $('#btnLoginSubmit');
      const btnTxt = btn.querySelector('.btn-login-txt');
      errEl.style.display = 'none';
      btn.disabled = true;
      if (btnTxt) btnTxt.textContent = 'Autenticando...';
      try {
        const { data, error } = await SB.auth.signInWithPassword({ email, password });
        if (error) {
          const msg = (error.message || '').toLowerCase();
          if (msg.includes('invalid login')) throw new Error('E-mail ou senha incorretos.');
          throw error;
        }
        SESSION = data.session;
        if (btnTxt) btnTxt.textContent = 'Carregando seu painel...';
        await carregarSessaoAutenticada(true);
      } catch (err) {
        try { await SB.auth.signOut(); } catch {}
        PERFIL = null; SESSION = null;
        errEl.textContent = err.message || 'Não foi possível entrar. Verifique seus dados.';
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false;
        if (btnTxt) btnTxt.textContent = 'Entrar no Painel';
      }
    });
  }

  // Verificar sessão inicial no Supabase
  if (SB) {
    SB.auth.getSession().then(async ({ data }) => {
      if (data && data.session) {
        SESSION = data.session;
        try {
          await carregarSessaoAutenticada(false);
        } catch (err) {
          console.warn('Sessão anterior inválida:', err);
          try { await SB.auth.signOut(); } catch {}
          mostrarTelaLogin(false);
        }
      } else {
        mostrarTelaLogin(false);
      }
    }).catch(() => mostrarTelaLogin(false));
  } else {
    // Fallback caso abra sem Supabase configurado
    carregarDados(window.DADOS || {});
    aplicarPermissoesUI();
    rodarAnimacaoHub(false);
  }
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
