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

  // ── Apuração mensal: três meses lado a lado ──
  const apm = () => p.evaluate(() => [...document.querySelectorAll('#rel-apm table')].map(t => t.querySelector('th').textContent.trim() + ' # ' +
    [...t.querySelectorAll('tbody tr:not(.vao)')].map(r => r.children[1].textContent.trim()).join(' ')));
  let ap = await apm();
  eq('apuração mensal: mês passado, este e o próximo', ap.map(x => x.split(' # ')[0]).join(' | '), 'Setembro, 2026 | Outubro, 2026 este mês | Novembro, 2026');
  eq('apuração mensal: mesmas linhas nas três (valores alinhados)', await p.evaluate(() => [...document.querySelectorAll('#rel-apm table')].map(t =>
    [...t.querySelectorAll('tbody td.cat')].map(c => c.textContent.trim()).join(',')).every((x, i, arr) => x === arr[0])), true);
  eq('apuração mensal: outubro (realizado, a realizar, previsto)', ap[1].split(' # ')[1], 'R$ 8.064,00 R$ 4.566,40 — R$ 3.497,60 R$ 1.680,00 R$ 4.644,80 R$ 672,00 −R$ 3.636,80 −R$ 139,20');
  eq('apuração mensal: bate com a apuração do ano', await p.evaluate(() => { const o = dadosApuracaoAno(gs(), 2026);
    return [o.resReal[9], o.resFalta[9], o.resPrev[9]].map(fmtR).join(' '); }), 'R$ 3.497,60 -R$ 3.636,80 -R$ 139,20');
  await p.click('.apm-nav button[aria-label="Próximos meses"]'); await p.click('.apm-nav button[aria-label="Próximos meses"]'); await p.click('.apm-nav button[aria-label="Próximos meses"]');
  ap = await apm();
  eq('apuração mensal: atravessa a virada do ano', ap.map(x => x.split(' # ')[0]).join(' | '), 'Dezembro, 2026 | Janeiro, 2027 | Fevereiro, 2027');
  await p.click('.apm-nav button:nth-child(2)');
  eq('apuração mensal: "Hoje" volta', (await apm())[1].split(' # ')[0], 'Outubro, 2026 este mês');
  eq('apuração mensal: linha de filtros', await p.evaluate(() => document.querySelector('#rel-apm-sub .demo-filtro').textContent), 'Meses: Set/2026 a Nov/2026•Realizado e a realizar•Sem as contas de reserva');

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

  // ── Mês a mês por conta e forma de pagamento ──
  await p.evaluate(() => rcFoco(''));
  const fp = () => p.evaluate(() => [...document.querySelectorAll('#rc-fp tbody tr, #rc-fp tfoot tr')].map(r => [...r.children].slice(1).map(c => c.textContent.trim()).join(' ')).join(' | '));
  eq('formas: contas × meses, total, média e %', await fp(),
    'Itaú 4.117 4.129 4.142 4.163 4.072 4.118 4.180 4.177 4.063 3.502 — — 40.664 4.066 70,4% | Nubank 1.880 1.984 1.504 1.714 1.504 1.894 2.282 1.804 1.429 1.064 — — 17.059 1.706 29,6% | Total 5.997 6.113 5.646 5.877 5.576 6.012 6.461 5.981 5.492 4.566 — — 57.723 5.772 100%');
  eq('formas: total igual ao da matriz de categorias', await p.evaluate(() => document.querySelector('#rc-fp tfoot td.tot').textContent === document.querySelector('#rc-matriz tfoot td.tot').textContent), true);
  await p.click('#rc-fp thead th:nth-child(2)');
  eq('formas: ordenar pelo nome', await p.evaluate(() => [...document.querySelectorAll('#rc-fp tbody tr')].map(r => r.dataset.nome).join(',')), 'Itaú,Nubank');
  await p.click('#rc-fp thead th:nth-child(2)');
  eq('formas: inverter', await p.evaluate(() => [...document.querySelectorAll('#rc-fp tbody tr')].map(r => r.dataset.nome).join(',')), 'Nubank,Itaú');
  await p.click('.rc-mat-ctrl button[data-st="pendente"]');
  eq('formas: segue o "Só pendente" da matriz', await p.evaluate(() => document.querySelector('#rc-fp tfoot td.tot').textContent + '|' + document.getElementById('rc-fp-sub').textContent.includes('Status: Só pendente')), '10.601|true');
  await p.click('.rc-mat-ctrl button[data-st="topo"]');
  await p.evaluate(() => rcFoco('Alimentação'));
  eq('formas: segue a categoria em foco', await p.evaluate(() => document.querySelector('#rc-fp tfoot td.tot').textContent + '|' + document.getElementById('rc-fp-sub').textContent.includes('Categoria: Alimentação')), '13.765|true');
  await p.evaluate(() => rcFoco(''));

  // ── Orçamento: medidores de % atingido ──
  await p.evaluate(() => { irPagina('orc'); setOrcView('geral'); });
  const med = id => p.evaluate(id => [...document.getElementById(id).children].map(c => c.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' '), id);
  eq('medidor: despesas (pago + pendente sobre o orçado)', await med('orc-med-des'), 'Orçamento de despesas usado 207% R$ 4.566,40 pago + R$ 3.294,80 pendente de R$ 3.800,00 passou R$ 4.061,20 do orçado');
  eq('medidor: confere com o resumo do orçamento', await p.evaluate(() => { const t = _orcCache.tot; return Math.round((t.desReal + t.desPend) / t.desMeta * 100) + '%'; }), '207%');
  eq('medidor: sem meta', await med('orc-med-rec'), 'Receitas recebidas — sem meta neste mês');
  eq('medidor: acima de 100% fica vermelho e com o arco cheio', await p.evaluate(() => { const v = document.querySelector('#orc-med-des .orc-med-v');
    const arcos = document.querySelectorAll('#orc-med-des path:not(.trilho)'); return v.style.color + '|' + arcos.length + '|' + arcos[arcos.length - 1].getAttribute('stroke-dasharray').split(' ')[0]; }), 'var(--red)|1|163.36');
  await p.evaluate(() => { const d = gs(); d.orcs.push({ id:'tmed1', tipo:'Receita', cat:'Receitas', subcat:'', val:10000, mes:9, ano:2026, obs:'' }); ss(d); renderOrc(); });
  eq('medidor: receita com meta (recebido e a receber)', await med('orc-med-rec'), 'Receitas recebidas 81% R$ 8.064,00 de R$ 10.000,00 · R$ 1.680,00 a receber faltam R$ 1.936,00');
  eq('medidor: receita abaixo da meta em azul, com a parte a receber mais clara', await p.evaluate(() => document.querySelector('#orc-med-rec .orc-med-v').style.color + '|' + document.querySelectorAll('#orc-med-rec path.pend').length), 'var(--blue)|1');
  await p.evaluate(() => { const d = gs(); d.orcs = d.orcs.filter(o => o.id !== 'tmed1'); ss(d); renderOrc(); });

  // ── Orçamento › Matriz: uma categoria no ano ──
  await p.evaluate(() => setOrcView('matriz'));
  const cg = () => p.evaluate(() => { const c = CH['ch-orc-cat-ano'].config.data.datasets; return { sel:document.getElementById('orc-cat-ano-sel').value, o:c[0].data.join(','), r:c[1].data.join(','),
    sub:document.getElementById('orc-cat-ano-sub').textContent }; });
  let g = await cg();
  eq('categoria no ano: começa pela maior despesa orçada', g.sel, 'Despesa|Moradia');
  eq('categoria no ano: realizado mês a mês = matriz', g.r, '2241,2252.5,2266,2286.75,2196,2241.75,2303.5,2301,2187,2231,0,0');
  eq('categoria no ano: orçado mês a mês', g.o, '2300,2300,2300,2300,2300,2300,2300,2300,2300,2300,2300,2300');
  eq('categoria no ano: resumo', g.sub, 'Despesas•Realizado no ano: R$ 22.506,50•Orçado no ano: R$ 27.600,00•Até out: 98% do orçado');
  eq('categoria no ano: mês acima do orçado em vermelho', await p.evaluate(() => { const c = CH['ch-orc-cat-ano'].config.data.datasets[1].backgroundColor; return c[6] !== c[0]; }), true);
  await p.click('#orc-mz td.mz-link:text-is("Alimentação")');
  g = await cg();
  eq('categoria no ano: clicar na categoria da matriz troca o gráfico', g.sel + '|' + g.r.split(',').slice(0, 3).join(','), 'Despesa|Alimentação|1680,1478.4,1344');
  await p.selectOption('#orc-cat-ano-sel', 'Receita|Receitas');
  eq('categoria no ano: escolher no seletor', (await cg()).sel, 'Receita|Receitas');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
