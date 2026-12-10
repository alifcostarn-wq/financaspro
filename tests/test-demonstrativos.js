// Demonstrativos (ideias da planilha J-Fin): "Apuração do ano" na Visão Anual e a matriz
// "Mês a mês por categoria" com subcategorias abertas, só pendente, ordenação e filtro
// por conta — hoje = 2026-10-15
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = require('./dados-rel.js');
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport:{ width:1440, height:900 } });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'Alif Costa',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-10-15T15:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  await p.evaluate(() => { irPagina('rel'); tglRel('anual', document.querySelector('#page-rel .tgl')); });
  const linha = (tab, rot) => p.evaluate(([tab, rot]) => { const tr = [...document.querySelectorAll(tab + ' tbody tr')].find(t => t.children[0].textContent.trim() === rot);
    return tr ? [...tr.children].slice(1).map(c => c.textContent.trim()).join(' ') : 'sem linha'; }, [tab, rot]);

  // ── Apuração do ano ──
  eq('apuração: blocos realizado / a realizar / previsto, separados', await p.evaluate(() => [...document.querySelectorAll('#rel-apur tbody tr')].map(t => t.children[0].textContent.trim()).join(' | ')),
    'Receitas realizadas | Despesas realizadas | └ Investido | Resultado realizado |  | Contas a receber | Contas a pagar | └ A investir | Resultado a realizar |  | Resultado previsto');
  eq('apuração: meses nas colunas e o total', await p.evaluate(() => [...document.querySelectorAll('#rel-apur thead th')].map(t => t.textContent).join(',')), ',Jan,Fev,Mar,Abr,Mai,Jun,Jul,Ago,Set,Out,Nov,Dez,Total');
  eq('apuração: receitas realizadas', await linha('#rel-apur', 'Receitas realizadas'), '9.744 8.064 8.064 9.744 8.064 8.064 9.744 8.064 8.064 8.064 — — 85.680');
  eq('apuração: despesas realizadas (outubro = cartão do Dashboard)', await linha('#rel-apur', 'Despesas realizadas'), '5.997 6.113 5.646 5.877 5.576 6.012 6.461 5.981 5.492 4.566 — — 57.723');
  eq('apuração: resultado realizado de outubro = saldo realizado', (await linha('#rel-apur', 'Resultado realizado')).split(' ')[9], '3.498');
  eq('apuração: o realizado bate com o Resumo Anual (Realizado)', await p.evaluate(() => {
    const o = dadosApuracaoAno(gs(), 2026), tr = [...document.querySelectorAll('#rel-ano-tbody tr')];
    return o.rec.every((v, i) => fmtR(v) === tr[i].children[1].textContent) && o.des.every((v, i) => fmtR(v) === tr[i].children[2].textContent); }), true);
  eq('apuração: a receber', await linha('#rel-apur', 'Contas a receber'), '— — — — — — — — — 1.680 — — 1.680');
  eq('apuração: a pagar com contas, faturas e dívidas em aberto', await linha('#rel-apur', 'Contas a pagar'), '— — — — — — 300 300 — 4.645 2.706 2.650 10.601');
  eq('apuração: resultado previsto', await linha('#rel-apur', 'Resultado previsto'), '3.075 1.279 1.746 3.195 1.816 1.380 2.311 1.111 1.900 −139 −2.706 −2.650 12.317');
  eq('apuração: realizado + a realizar = previsto (todos os meses)', await p.evaluate(() => { const o = dadosApuracaoAno(gs(), 2026);
    return o.resPrev.every((v, i) => Math.abs(v - (o.rec[i] - o.des[i] - o.inv[i] + o.aRec[i] - o.aPag[i] - o.comp[i] - o.aInv[i])) < 0.01); }), true);
  eq('apuração: sem compromissos, o previsto = Resumo Anual no Previsto', await p.evaluate(() => {
    const o = dadosApuracaoAno(gs(), 2026); setRelView('previsto'); const tr = [...document.querySelectorAll('#rel-ano-tbody tr')];
    const ok = o.rec.every((v, i) => fmtR(+(v + o.aRec[i]).toFixed(2)) === tr[i].children[1].textContent) && o.des.every((v, i) => fmtR(+(v + o.aPag[i]).toFixed(2)) === tr[i].children[2].textContent);
    setRelView('realizado'); return ok; }), true);
  eq('apuração: visual de demonstrativo (grade, rótulos sombreados, total e resultados destacados)', await p.evaluate(() => {
    const t = document.getElementById('rel-apur'); return [t.classList.contains('demo-tbl'), t.querySelectorAll('tr.res').length, t.querySelectorAll('tr.vao').length,
      getComputedStyle(t.querySelector('tbody td.cat')).position, getComputedStyle(t.querySelector('tr.res td.tot')).backgroundColor !== 'rgba(0, 0, 0, 0)',
      getComputedStyle(t.querySelector('td.tot')).borderLeftWidth].join('|'); }), 'true|3|2|sticky|true|2px');
  eq('apuração: rótulos de contas a receber/pagar em verde/vermelho', await p.evaluate(() => { const c = l => [...document.querySelectorAll('#rel-apur td.cat')].find(x => x.textContent === l).style.color; return c('Contas a receber') + '|' + c('Contas a pagar'); }), 'var(--green)|var(--red)');
  eq('apuração: linha de filtros como na planilha', await p.evaluate(() => document.querySelector('#rel-apur-sub .demo-filtro').textContent), 'Ano: 2026•Realizado e a realizar•Sem as contas de reserva');
  eq('apuração: mês atual em destaque', await p.evaluate(() => document.querySelector('#rel-apur thead th.agora').textContent), 'Out');
  eq('apuração: avisa de mês passado com conta a pagar', await p.evaluate(() => document.querySelector('#rel-apur-sub .demo-alerta').textContent), '2 meses que já passaram ainda têm contas a pagar');
  eq('apuração: o botão Realizado/Previsto não muda a apuração', await p.evaluate(() => { const a = document.getElementById('rel-apur').textContent; setRelView('previsto'); const b2 = document.getElementById('rel-apur').textContent; setRelView('realizado'); return a === b2; }), true);

  // ── Mês a mês por categoria ──
  await p.evaluate(() => tglRel('cat', document.querySelectorAll('#page-rel .tgl')[1]));
  const cats = () => p.evaluate(() => [...document.querySelectorAll('#rc-matriz tbody tr')].map(t => (t.classList.contains('rc-mat-subl') ? '  ' : '') + t.dataset.nome).join(' | '));
  eq('matriz: categorias pelo total', await cats(), 'Moradia | Alimentação | Educação | Transporte | Saúde | Lazer | Vestuário | Serviços & Financeiro');
  eq('matriz: total e % (sem mudar os valores)', await p.evaluate(() => [...document.querySelectorAll('#rc-matriz tr[data-nome="Moradia"] td')].slice(2).map(c => c.textContent.trim()).join(' ')), '2.241 2.253 2.266 2.287 2.196 2.242 2.304 2.301 2.187 2.231 — — 22.507 2.251 39,0%');
  eq('matriz: linhas numeradas, sem o mapa de calor, zero apagado', await p.evaluate(() => {
    const tds = [...document.querySelectorAll('#rc-matriz tbody td.num')]; return [[...document.querySelectorAll('#rc-matriz tbody td.nro')].map(t => t.textContent).join(''),
      tds.some(t => t.style.background), document.querySelectorAll('#rc-matriz tbody td.zero').length > 0].join('|'); }), '12345678|false|true');
  eq('matriz: linha de filtros', await p.evaluate(() => document.querySelector('#rc-mat-sub .demo-filtro').textContent), 'Período: 2026•Conta: Todas•Modo: Categorias•Tipo: Despesas•Status: Realizado');
  await p.click('#rc-matriz tr[data-nome="Alimentação"] .rc-mat-tg');
  eq('matriz: abre as subcategorias de uma categoria', await cats(), 'Moradia | Alimentação |   Supermercado |   Restaurante | Educação | Transporte | Saúde | Lazer | Vestuário | Serviços & Financeiro');
  eq('matriz: subcategoria recuada com └', await p.evaluate(() => document.querySelector('#rc-matriz tr.rc-mat-subl td.cat').textContent.trim()), '└ Supermercado');
  eq('matriz: subcategorias somam a categoria', await p.evaluate(() => { const v = n => +document.querySelector(`#rc-matriz tr[data-nome="${n}"] td.tot`).textContent.replace(/\./g, ''); return v('Supermercado') + v('Restaurante') === v('Alimentação'); }), true);
  eq('matriz: abrir a seta não muda o foco da página', await p.evaluate(() => _rc.foco), '');
  await p.click('#rc-mat-abrir');
  eq('matriz: abrir todas', (await cats()).split(' | ').filter(x => x.startsWith('  ')).length + '|' + await p.evaluate(() => document.getElementById('rc-mat-abrir').textContent), '10|Fechar subcategorias');
  await p.click('#rc-mat-abrir');
  eq('matriz: fechar todas', (await cats()).includes('  ') + '|' + await p.evaluate(() => document.getElementById('rc-mat-abrir').textContent), 'false|Abrir subcategorias');
  // ordenação
  await p.click('#rc-matriz thead th:nth-child(12)');   // Out
  eq('matriz: ordenar por outubro', await cats(), 'Moradia | Alimentação | Educação | Transporte | Serviços & Financeiro | Lazer | Saúde | Vestuário');   // empate em zero: pelo nome
  eq('matriz: coluna ordenada marcada', await p.evaluate(() => { const th = document.querySelector('#rc-matriz thead th.ord'); return th.textContent + '|' + th.getAttribute('aria-sort'); }), 'Out ▼|descending');
  await p.click('#rc-matriz thead th:nth-child(12)');
  eq('matriz: segundo clique inverte', (await cats()).split(' | ').slice(0, 3).join(' | '), 'Lazer | Saúde | Vestuário');
  await p.click('#rc-matriz thead th:nth-child(2)');
  eq('matriz: ordenar pelo nome', (await cats()).split(' | ').slice(0, 3).join(' | '), 'Alimentação | Educação | Lazer');
  await p.click('#rc-matriz thead th:nth-child(15)');   // Total
  // só pendente
  await p.click('.rc-mat-ctrl button[data-st="pendente"]');
  eq('só pendente: o total de cada mês = "A pagar" da apuração', await p.evaluate(() => [...document.querySelectorAll('#rc-matriz tfoot td')].slice(2).map(c => c.textContent).join(' ')), '— — — — — — 300 300 — 4.645 2.706 2.650 10.601 2.120 100%');
  eq('só pendente: aviso no subtítulo e botão marcado', await p.evaluate(() => document.getElementById('rc-mat-sub').textContent.includes('Status: Só pendente') + '|' + document.querySelector('.rc-mat-ctrl button[data-st="pendente"]').getAttribute('aria-pressed')), 'true|true');
  await p.evaluate(() => rcSet('tipo', 'Receita'));
  eq('só pendente: receitas a receber', await p.evaluate(() => document.querySelector('#rc-matriz tfoot td.tot').textContent), '1.680');
  await p.evaluate(() => rcSet('tipo', 'Despesa'));
  await p.click('.rc-mat-ctrl button[data-st="topo"]');
  eq('botão volta ao modo do topo', await p.evaluate(() => document.getElementById('rc-mat-st-topo').textContent + '|' + document.querySelector('#rc-matriz tfoot td.tot').textContent), 'Realizado|57.723');
  // filtro por conta
  eq('conta: opções vêm dos lançamentos', await p.evaluate(() => [...document.querySelectorAll('#rc-mat-conta option')].map(o => o.textContent).join(',')), 'Todas as contas,Itaú,Nubank');
  await p.selectOption('#rc-mat-conta', 'Nubank');
  const nubank = await p.evaluate(() => document.querySelector('#rc-matriz tfoot td.tot').textContent);
  await p.selectOption('#rc-mat-conta', 'Itaú');
  const itau = await p.evaluate(() => document.querySelector('#rc-matriz tfoot td.tot').textContent);
  eq('conta: as contas somam o total', +nubank.replace(/\./g, '') + +itau.replace(/\./g, '') === 57723 || `${nubank}+${itau}`, true);
  eq('conta: subtítulo diz o filtro', await p.evaluate(() => document.getElementById('rc-mat-sub').textContent.includes('Conta: Itaú')), true);
  await p.selectOption('#rc-mat-conta', '');
  // previsto no topo
  await p.evaluate(() => setRelView('previsto'));
  eq('previsto no topo: o botão acompanha', await p.evaluate(() => document.getElementById('rc-mat-st-topo').textContent), 'Previsto');
  await p.evaluate(() => setRelView('realizado'));
  // foco numa categoria continua funcionando
  await p.click('#rc-matriz tr[data-nome="Moradia"] td.cat');
  eq('foco: clicar no nome analisa só a categoria', await p.evaluate(() => _rc.foco + '|' + document.getElementById('rc-mat-titulo').textContent + '|' + getComputedStyle(document.getElementById('rc-mat-abrir')).display), 'Moradia|Mês a mês — subcategorias de Moradia|none');
  eq('foco: linhas são as subcategorias', await cats(), 'Aluguel | Energia Elétrica');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
