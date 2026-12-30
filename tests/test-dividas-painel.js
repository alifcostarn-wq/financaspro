// Dívidas: Painel (indicadores e gráficos) e Relatórios — hoje = 2026-10-15
// Empréstimo Itaú (6x de 400: 1 paga em dia, a 2ª paga com 10 de juros, a 3ª (15/09) vencida), Renner (sem parcelas,
// R$ 64,22 por mês, deve R$ 522,09), Tio João (só registro: deve 900 de 1.500) e Loja (3x de 100, quitada sem data)
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
const itau = DATA.divs[0];
['2026-07-15','2026-08-15','2026-09-15','2026-10-15','2026-11-15','2026-12-15'].forEach((v, i) => Object.assign(itau.parcelas[i], { venc:v, dataPg:i < 2 ? v : '', valorPago:i === 1 ? 410 : i ? null : 400 }));
DATA.divs.push(
  { id:'tio', nome:'Tio João <b>', registro:true, total:1500, saldo:900, mensal:0, juros:0, cor:'#4dabf7', parcelas:[], pags:[], obs:'Sem prazo', atualizadoEm:'2026-10-01', ts:3 },
  { id:'loj', nome:'Loja', total:300, saldo:0, nparc:3, pagas:3, mensal:100, juros:0, cor:'#a9e34b', pags:[], ts:4,
    parcelas:['2026-06-10','2026-07-10','2026-08-10'].map((v, i) => ({ id:'lj' + i, num:i + 1, total:3, venc:v, valor:100, status:'Pago', dataPg:'' })) });
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport:{ width:1400, height:900 }, acceptDownloads:true });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  const txt = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const vis = () => p.evaluate(() => ['dv-painel', 'dv-lista-box', 'dv-rel'].filter(id => document.getElementById(id).offsetParent).join(','));
  const graf = id => p.evaluate(id => { const c = CH[id].config.data; return c.datasets.map(s => `${s.label}: ${s.data.join(' ')}`).join(' | '); }, id);
  const eixo = id => p.evaluate(id => { const l = CH[id].config.data.labels; return `${l[0]} a ${l[l.length - 1]} (${l.length})`; }, id);
  const pgAberto = () => p.evaluate(() => getComputedStyle(document.getElementById('m-pg-div')).display !== 'none');

  // ── 1. Painel ──
  const antes = await p.evaluate(() => localStorage.getItem('fpro_v2'));
  await p.evaluate(() => irPagina('dividas'));
  eq('a aba abre no Painel', await vis(), 'dv-painel');
  eq('indicadores de sempre continuam no topo', `${await txt('#dv-total')}|${await txt('#dv-saldo')}|${await txt('#dv-pago')}`, 'R$ 4.786,31|R$ 3.022,09|R$ 1.764,22');
  // Itaú 400 + Renner 64,22; a Loja (100 por mês) já está quitada e não conta. Salário: 8.000
  eq('pagamento mensal e % do salário só contam dívidas em aberto', `${await txt('#dv-mensal')}|${await txt('#dv-pct')}`, 'R$ 464,22|5.8%');
  eq('a Dashboard usa a mesma conta em "Dívidas / salário"', await p.evaluate(() => { renderDash(); const t = document.getElementById('page-dash').textContent.replace(/\s+/g, ' '); return (t.match(/Dívidas \/ salário\s*([\d.,]+%)/) || [])[1]; }), '5.8%');
  const k = await txt('#dv-pn-kpis .kpi');
  eq('indicadores novos: vencidas, próxima, 30 dias, só registro e fim das parcelas', k,
    'VencidasR$ 400,00⚠ 1 parcela em atraso | Próxima parcelaR$ 400,00Empréstimo Itaú · vence hoje | Próximos 30 diasR$ 464,222 parcelas a vencer | Só registroR$ 900,001 dívida sem parcelas | Fim das parcelasjun/27em 8 meses · fora as só registro'.replace('Fim das parcelasjun', 'Fim das parcelasJun'));
  eq('credores da maior para a menor; quitada por último', await txt('.dvp-lin .dvp-l1'),
    'Empréstimo Itaú 1 vencidaR$ 1.600,00 | Tio João <b> Só registroR$ 900,00 | Renner R$ 522,09 | Loja QuitadaR$ 0,00');
  eq('peso e progresso de cada uma', (await txt('.dvp-lin small')).split(' | ').slice(0, 2).join(' | '), '52,9% do que você deve · 33,3% quitado | 29,8% do que você deve · 40,0% quitado');
  eq('próximas parcelas: a vencida vem primeiro', (await txt('.dvp-prox')).split(' | ')[0], 'Empréstimo Itaú 3/6 · 15/09/2026 · vencida há 30 dias R$ 400,00 ✓ Pagar');
  eq('gráfico do saldo: as parcelas caem até zero e o registro fica igual', await graf('ch-dvp-saldo'),
    'Só registro: 900 900 900 900 900 900 900 900 900 | Com parcelas: 1257.87 793.65 329.43 265.21 200.99 136.77 72.55 8.33 0');
  eq('gráfico por mês: pago, vencido e a pagar', await graf('ch-dvp-pag'),
    'Pago: 100 500 510 0 0 0 0 0 0 0 0 0 | Vencido: 0 0 0 400 0 0 0 0 0 0 0 0 | A pagar: 0 0 0 0 464.22 464.22 464.22 64.22 64.22 64.22 64.22 64.22');
  eq('o gráfico por mês tem 12 meses, do primeiro pagamento em diante', await eixo('ch-dvp-pag'), 'Jun/26 a Mai/27 (12)');
  eq('abrir o painel não grava nada', await p.evaluate(() => localStorage.getItem('fpro_v2')) === antes, true);

  // ── 2. Do painel para a dívida e para o pagamento ──
  await p.click('.dvp-lin[data-div="emp"]');
  eq('tocar no credor abre a dívida em "Minhas dívidas", com as parcelas', `${await vis()}|${await p.evaluate(() => document.getElementById('parcelas-emp').style.display)}`, 'dv-lista-box|block');
  await p.click('#dv-vistas [data-v="painel"]'); await p.click('.dvp-lin[data-div="tio"]');
  eq('tocar numa só registro também', `${await vis()}|${await p.locator('[data-registro="tio"]').isVisible()}`, 'dv-lista-box|true');
  await p.click('#dv-vistas [data-v="painel"]'); await p.click('.dvp-prox .btn-green');
  eq('"Pagar" abre a janela já na parcela vencida', `${await pgAberto()}|${await p.inputValue('#pgd-parc')}`, 'true|ep2');
  await p.click('#m-pg-div .modal-ft .btn-green');
  eq('depois de pagar, o painel se atualiza', `${await pgAberto()}|${await vis()}|${(await txt('#dv-pn-kpis .kpi')).split(' | ')[0]}|${await txt('#dv-saldo')}`, 'false|dv-painel|VencidasR$ 0,00✓ tudo em dia|R$ 2.622,09');
  await p.evaluate(a => { ss(JSON.parse(a)); renderDividas(); }, antes);

  // ── 3. Relatórios ──
  await p.click('#dv-vistas [data-v="rel"]');
  eq('Relatórios: quatro, sem os cartões do topo', `${await vis()}|${await txt('#dv-cr-menu .cr-menu-it span:last-child')}|${await p.locator('#dv-kpis').isVisible()}`,
    'dv-rel|Posição por credor | Parcelas a pagar | Pagamentos feitos | Quitação projetada|false');
  eq('posição: o total bate com o topo', await txt('#dv-cr-rel tfoot td'), 'Total |  | R$ 4.786,31 | R$ 1.764,22 | R$ 3.022,09 | 36,9% | 100,0% |  | ');
  eq('posição: tipo e situação de cada dívida', await p.evaluate(() => [...document.querySelectorAll('#dv-cr-rel tbody tr')].map(tr => [0, 7, 1].map(i => tr.children[i].textContent).join('/')).join(' | ')),
    'Empréstimo Itaú/Com parcelas/1 vencida | Tio João <b>/Só registro/Sem prazo | Renner/Parcela estimada/Em dia | Loja/Com parcelas/Quitada');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dv-cr-rel button[onclick^="crCSV"]')]);
  eq('CSV baixa o relatório da aba', dl.suggestedFilename().startsWith('financaspro-divposicao-'), true);
  await p.click('#dv-cr-menu [data-rel="divparcelas"]');
  eq('parcelas: vencida + 12 meses, sem os registros', `${await txt('#dv-cr-rel tfoot td')}|${await txt('#dv-cr-rel .cr-kpi-v')}`, 'Total |  |  | R$ 2.122,09 | |R$ 400,00 | R$ 464,22 | R$ 2.122,09 | R$ 0,00');
  eq('parcelas: no gráfico a vencida pesa no mês atual', (await graf('ch-dvr-main')).split(' | ')[0], 'Empréstimo Itaú: 800 400 400 0 0 0 0 0 0 0 0 0');
  await p.click('#dv-cr-menu [data-rel="divpagamentos"]'); await p.selectOption('#dv-cr-periodo', 'u12');
  eq('pagamentos: total, quantidade e o que foi pago a mais', await txt('#dv-cr-rel .cr-kpi-v'), 'R$ 1.110,00 | 5 | R$ 92,50 | R$ 10,00');
  const notas = await txt('#dv-cr-rel .cr-notas');
  eq('pagamentos: explica as datas que faltam e o que ficou de fora', `${notas.includes('vale a data de vencimento')}|${notas.includes('R$ 664,22 já pagos não aparecem')}`, 'true|true');
  await p.selectOption('#dv-cr-periodo', 'mes');
  eq('pagamentos: sem nada no mês, avisa', await txt('#dv-cr-rel .cr-vazio'), 'Nenhum pagamento de dívida com data neste período.');
  await p.click('#dv-cr-menu [data-rel="dividas"]');
  eq('quitação projetada também está aqui', (await txt('#dv-cr-rel .cr-kpi-v')).split(' | ')[0], 'R$ 3.022,09');

  // ── 4. Celular, muitas dívidas e nenhuma dívida ──
  await p.setViewportSize({ width:390, height:844 });
  const largura = [];
  for(const v of ['painel', 'lista', 'rel']){ await p.evaluate(v => setDivView(v), v); if(await p.evaluate(() => document.documentElement.scrollWidth) > 390) largura.push(v); }
  for(const r of ['divposicao', 'divparcelas', 'divpagamentos', 'dividas']){ await p.selectOption('#dv-cr-sel', r); if(await p.evaluate(() => document.documentElement.scrollWidth) > 390) largura.push(r); }
  eq('no celular nada passa da largura', largura.join(',') || 'nada', 'nada');
  await p.evaluate(() => { const d = gs(); for(let i = 0; i < 5; i++) d.divs.push({ id:'x' + i, nome:'X' + i, total:500, saldo:500 - i, mensal:50, juros:0, cor:'#fff', pags:[], ts:9 }); ss(d); dvRelAbrir('divparcelas'); });
  eq('com mais de 5 dívidas, as menores se juntam em "Outras"', await p.evaluate(() => CH['ch-dvr-main'].config.data.datasets.map(s => s.label).slice(-1)[0] + '|' + CH['ch-dvr-main'].config.data.datasets.length), 'Outras (2)|6');
  await p.evaluate(() => { const d = gs(); d.divs = d.divs.filter(x => x.registro); ss(d); setDivView('painel'); });
  eq('só com registros: sem previsão', (await txt('#dv-pn-kpis .kpi')).split(' | ').pop(), 'Fim das parcelas—sem previsão: só registro');
  await p.evaluate(() => { const d = gs(); d.divs = []; ss(d); setDivView('painel'); });
  eq('sem dívidas: mensagem no lugar dos gráficos', `${(await txt('#dv-pn-corpo')).startsWith('Nenhuma dívida cadastrada')}|${await txt('#dv-pn-kpis')}`, 'true|');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
