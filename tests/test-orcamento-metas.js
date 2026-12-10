// Orçamento: abas separadas "Metas de Receitas" e "Metas de Despesas" (categoria e subcategoria); o resto só analisa (hoje = 2026-10-15)
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};Chart.defaults={};`;
const base = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
let n = 0;
const L = (data, tipo, cat, subcat, valor, pago) => ({ id:'l' + (++n), data, tipo, cat, subcat, desc:subcat || cat, valor, caixaId:'bk', caixaNome:'Itaú', pago:pago || 'Pago', obs:'', ts:n, status:'ativo' });
base.contas = [{ id:'luz', venc:'2026-10-20', valor:200, desc:'Luz', cat:'Moradia', subcat:'Luz', rec:'Única', dataPg:'', status:'Pendente', parcela:1, totalParcelas:1, grupoId:'', ccId:'', ts:20 }]; base.ccs = []; base.divs = [];
base.lancs = [
  L('2026-07-05', 'Receita', 'Receitas', 'Pro-Labore', 6000), L('2026-08-05', 'Receita', 'Receitas', 'Pro-Labore', 6000),
  L('2026-09-05', 'Receita', 'Receitas', 'Pro-Labore', 6300), L('2026-09-20', 'Receita', 'Receitas', 'Vendas', 900),
  L('2026-10-05', 'Receita', 'Receitas', 'Pro-Labore', 6000),
  L('2026-10-25', 'Receita', 'Receitas', 'Vendas', 500, 'Pendente'),
  L('2026-10-02', 'Despesa', 'Moradia', 'Aluguel', 1500),
  L('2026-10-20', 'Despesa', 'Alimentação', 'Supermercado', 400, 'Pendente'),
  L('2026-10-03', 'Despesa', 'Lazer', '', 120),
];
base.orcs = [
  { id:'o1', tipo:'Receita', mes:9, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:6000 },
  { id:'o2', tipo:'Despesa', mes:9, ano:2026, cat:'Moradia', subcat:'', val:2000 },
  { id:'o3', tipo:'Despesa', mes:9, cat:'Alimentação', subcat:'', val:800 },      // meta antiga, sem ano: tem que continuar valendo
  { id:'o4', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:5800 },
  { id:'o5', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Vendas', val:300 },
  { id:'o6', tipo:'Despesa', mes:8, ano:2026, cat:'Moradia', subcat:'', val:1500 },
];
delete base._orcAnoMigrado;
const T = []; const eq = (n, g, e) => T.push({ n, g:String(g), e:String(e), ok:String(g) === String(e) });

(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{ width:1440, height:1000 } });
  await ctx.route('**/chart.umd.js', r => r.fulfill({ status:200, contentType:'application/javascript', body:CHART_STUB }));
  await ctx.route('**fonts.googleapis.com**', r => r.fulfill({ status:200, contentType:'text/css', body:'' }));
  await ctx.addInitScript(({ data }) => { if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado', '1');
    localStorage.setItem('financaspro_auth', '1'); localStorage.setItem('fpro_logged_user', JSON.stringify({ nome:'A', perfil:'admin', email:'a@b.c' }));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); }, { data:base });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', dl => dl.accept());
  await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await p.goto(srv.url, { waitUntil:'load' }); await p.waitForTimeout(400);

  const r = await p.evaluate(() => {
    const o = {}; const $ = i => document.getElementById(i);
    go('orc', document.querySelector('.nav-btn[onclick*="\'orc\'"]'));
    o.abas = [...document.querySelectorAll('#orc-views .tgl')].map(t => t.textContent.replace(/^\W+/u, '').trim()).join(',');
    // Visão Geral: só análise (nenhum campo de meta), com o gráfico de receitas
    o.geralInputs = document.querySelectorAll('#orc-view-geral input').length;
    o.geralRec = !!document.querySelector('#orc-view-geral #ch-orc-rec') + '|' + !!CH['ch-orc-rec'];
    // Acompanhamento: sem botões de criar meta
    setOrcView('acomp');
    o.acompBotoes = document.querySelectorAll('#orc-acomp-tbody button').length;

    // Metas de Despesas
    setOrcView('despesas');
    o.vis = getComputedStyle($('orc-view-despesas')).display + '|' + getComputedStyle($('orc-view-receitas')).display + '|' + getComputedStyle($('orc-view-geral')).display;
    const linhaDe = (cat, sub) => document.querySelector(`#orc-des-tbody tr[data-cat="${cat}"][data-sub="${sub}"]`);
    const cel = tr => [...tr.querySelectorAll('td')].map(td => td.textContent.replace(/\s+/g, ' ').trim());
    o.semReceita = !document.querySelector('#orc-des-tbody tr[data-cat="Receitas"]');
    o.moradia = linhaDe('Moradia', '').querySelector('input').value + '|' + cel(linhaDe('Moradia', '')).slice(2, 7).join(' ; ');
    o.aluguel = !!linhaDe('Moradia', 'Aluguel') + '|' + cel(linhaDe('Moradia', 'Aluguel')).slice(2, 4).join(' ; ');
    o.luz = cel(linhaDe('Moradia', 'Luz')).slice(2, 4).join(' ; ');
    // meta por SUBCATEGORIA direto na linha
    let inp = linhaDe('Alimentação', 'Supermercado').querySelector('input'); inp.value = '300'; inp.dispatchEvent(new Event('change'));
    o.criouSub = gs().orcs.filter(x => x.tipo === 'Despesa' && x.mes === 9 && x.subcat === 'Supermercado').map(x => x.cat + '/' + x.val + '/' + x.ano).join(',');
    o.superCel = cel(linhaDe('Alimentação', 'Supermercado')).slice(2, 7).join(' ; ');
    // meta de categoria nova (Lazer não tinha meta)
    inp = linhaDe('Lazer', '').querySelector('input'); inp.value = '100'; inp.dispatchEvent(new Event('change'));
    o.criouCat = gs().orcs.filter(x => x.mes === 9 && x.cat === 'Lazer').map(x => x.tipo + '/' + (x.subcat || '-') + '/' + x.val).join(',');
    o.lazerCel = cel(linhaDe('Lazer', '')).slice(4, 7).join(' ; ');
    // categoria só com meta de subcategoria: mostra a soma e aceita teto próprio
    const tr = document.querySelector('#orc-des-tbody tr[data-cat="Transporte"][data-sub]:not([data-sub=""])');
    const subT = tr.dataset.sub; inp = tr.querySelector('input'); inp.value = '250'; inp.dispatchEvent(new Event('change'));
    o.somaCat = linhaDe('Transporte', '').querySelector('input').placeholder;
    o.totDes = $('orc-des-tot-prev').textContent;
    o.kpiDes = $('orc-k-prev-des').textContent.startsWith(o.totDes);
    // zerar remove a meta de subcategoria
    inp = linhaDe('Transporte', subT).querySelector('input'); inp.value = '0'; inp.dispatchEvent(new Event('change'));
    o.removeu = gs().orcs.filter(x => x.mes === 9 && x.cat === 'Transporte').length;
    // subcategoria sem meta nem movimento fica recolhida até abrir a categoria
    const vis = (c, sb) => linhaDe(c, sb).style.display !== 'none';
    o.recolhe = vis('Moradia', 'Aluguel') + '|' + vis('Moradia', 'Condomínio');
    orcAbrirSubs('des', 'Moradia');
    o.abre = vis('Moradia', 'Condomínio') + '|' + document.querySelector('#orc-des-tbody tr[data-mais="Moradia"] button').textContent;
    orcAbrirSubs('des', 'Moradia');
    // busca
    $('orc-des-busca').value = 'supermerc'; orcFiltrarMetas('des');
    o.busca = [...document.querySelectorAll('#orc-des-tbody tr')].filter(t => t.style.display !== 'none').map(t => t.dataset.cat + '›' + t.dataset.sub).join(',');
    $('orc-des-busca').value = ''; orcFiltrarMetas('des');
    // investimentos ficam na aba de despesas, numa seção própria
    o.inv = !!$('orc-inv-tbody') && $('orc-inv-tbody').querySelectorAll('tr').length > 0;
    // Metas de Receitas não mostra despesas
    setOrcView('receitas');
    o.recSoReceita = [...document.querySelectorAll('#orc-rec-tbody tr')].every(t => t.dataset.cat === 'Receitas' || !t.dataset.cat);
    // limpar despesas do mês não apaga receitas
    orcLimparMes('Despesa');
    const m9 = gs().orcs.filter(x => x.mes === 9 && (x.ano === 2026 || x.ano == null));
    o.limpou = m9.filter(x => x.tipo === 'Despesa').length + '|' + m9.filter(x => x.tipo === 'Receita').length;
    return o;
  });
  eq('abas: análise primeiro, depois as duas abas de metas', r.abas, 'Visão Geral,Acompanhamento,Anual,Matriz,Metas de Receitas,Metas de Despesas');
  eq('Visão Geral sem campos de meta', r.geralInputs, 0);
  eq('gráfico de receitas foi para a Visão Geral', r.geralRec, 'true|true');
  eq('Acompanhamento sem botões de criar meta', r.acompBotoes, 0);
  eq('aba Metas de Despesas abre sozinha', r.vis, 'block|none|none');
  eq('Metas de Despesas não lista receitas', r.semReceita, true);
  eq('Moradia: meta, pago, pendente, saldo, %', r.moradia, '2000|R$ 1.500,00 ; R$ 200,00 ; R$ 300,00 ; 75.0% ; ✓ No limite');
  eq('subcategoria Aluguel aparece com o que foi pago', r.aluguel, 'true|R$ 1.500,00 ; —');
  eq('conta a pagar da subcategoria entra como pendente', r.luz, '— ; R$ 200,00');
  eq('meta por subcategoria criada na linha', r.criouSub, 'Alimentação/300/2026');
  eq('subcategoria: pendente passa do teto', r.superCel, '— ; R$ 400,00 ; −R$ 100,00 ; 0.0% ; ⏳ Vai estourar');
  eq('meta de categoria criada na linha', r.criouCat, 'Despesa/-/100');
  eq('categoria estourada', r.lazerCel, '−R$ 20,00 ; 120.0% ; ⚠ Estourou');
  eq('categoria só com subcategorias mostra a soma', r.somaCat, '= R$ 250,00');
  eq('resumo de despesas acompanha o total da aba', r.kpiDes, true);
  eq('valor 0 remove a meta de subcategoria', r.removeu, 0);
  eq('subcategorias sem meta nem movimento ficam recolhidas', r.recolhe, 'true|false');
  eq('abrir a categoria mostra todas as subcategorias', r.abre, 'true|▴ Ocultar subcategorias sem meta');
  eq('busca mostra a categoria e a subcategoria', r.busca, 'Alimentação›,Alimentação›Supermercado');
  eq('seção de investimentos na aba de despesas', r.inv, true);
  eq('Metas de Receitas só lista receitas', r.recSoReceita, true);
  eq('limpar despesas do mês mantém as receitas', r.limpou, '0|1');
  eq('sem erros de JavaScript', errs.join(' | '), '');
  await ctx.close(); await b.close(); srv.fechar();
  const f = T.filter(t => !t.ok);
  T.forEach(t => console.log((t.ok ? '✓ ' : '✗ ') + t.n + (t.ok ? '' : `\n    obtido:   ${t.g}\n    esperado: ${t.e}`)));
  console.log(`\n${T.length - f.length}/${T.length} ok`);
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
