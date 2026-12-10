// Relatórios → Fluxo de Caixa (redesenho): a conta do caixa, a leitura curta, os gráficos de saldo e de
// resultado (projeção tracejada), o período a período, o detalhe e o celular — hoje = 2026-10-15
const { chromium } = require('./_pw.js');
// Chart de mentira que guarda a configuração, para conferir os dados dos gráficos
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-rel.js')));
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const nova = async (vp, extra = {}) => {
    const ctx = await b.newContext({ viewport: vp, ...extra });
    await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
    await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
      localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
      localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
    const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
    await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
    return p;
  };
  const p = await nova({ width:1366, height:900 });
  const txt = (sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const eqv = () => txt('#fx-eq .fx-eq-val');
  const linhas = () => p.evaluate(() => document.querySelectorAll('#fx-tbody tr.fx-row').length);
  const graf = (id, f) => p.evaluate(([id, f]) => { const c = CH[id]; return c ? new Function('c', 'return ' + f)(c) : 'sem gráfico'; }, [id, f]);
  await p.evaluate(() => { go('rel', document.querySelector('.nav-btn[onclick*="\'rel\'"]')); tglRel('fluxo', [...document.querySelectorAll('#page-rel .tgl')].find(t => t.textContent.includes('Fluxo'))); });

  // ══ Realizado, mês a mês ══
  eq('realizado: o ano para em hoje (sem meses futuros vazios)', `${await txt('#fx-periodo-lbl')}|${await linhas()}`, 'Ano de 2026 · até hoje|10');
  eq('modo explicado, com atalho para o previsto', await txt('#fx-modo'), '✓ Realizado só o que já foi pago Ver o previsto →');
  eq('a conta do caixa: inicial + entradas − saídas = final', `${await txt('#fx-eq .fx-eq-op:not(.vazio)')}|${await eqv()}`, '+ | − | =|R$ 50.693,00 | R$ 85.680,00 | R$ 63.770,50 | R$ 72.602,50');
  eq('a conta fecha', await p.evaluate(() => { const c = _fxCache, ent = c.linhas.reduce((a, l) => a + l.ent, 0), sai = c.linhas.reduce((a, l) => a + l.sai, 0);
    return Math.abs(c.abertura.saldo + ent - sai - c.linhas[c.linhas.length - 1].fim) < 0.005; }), true);
  eq('saldo final com o quanto sobrou e a data', `${await txt('#fx-eq .fim .fx-res')}|${await txt('#fx-eq .fim .fx-eq-nota')}`, '▲ sobrou R$ 21.909,50|em 31/10/2026');
  eq('entradas e saídas com a média por mês', await txt('#fx-eq .ent .fx-eq-nota, #fx-eq .sai .fx-eq-nota'), 'R$ 8.568,00 por mês em média | R$ 6.377,05 por mês em média');
  eq('valores sem quebrar o "R$" da linha do número', await p.evaluate(() => [...document.querySelectorAll('#fx-eq .fx-eq-val')].every(v => getComputedStyle(v).whiteSpace === 'nowrap' && v.getClientRects().length === 1)), true);
  eq('leitura curta: no máximo 4 linhas, a principal primeiro', `${await p.evaluate(() => document.querySelectorAll('#fx-alertas .fx-li').length <= 4)}|${await txt('#fx-alertas .fx-li:first-child')}`,
    'true|✅ O caixa não fica negativo. O ponto mais baixo é R$ 53.767,80 em Jan.');
  eq('gráficos: 10 meses no saldo e no resultado, sem projeção nem marca de hoje', `${await graf('ch-fx-disp', 'c.config.data.datasets[0].data.length')}|${await graf('ch-rel-fluxo', 'c.config.data.datasets[0].data.length')}|${await graf('ch-fx-disp', 'c.config.options.plugins.marcaHojeFluxo.idx')}`, '10|10|-1');
  eq('saldo é um só (sem eixo duplo) e o resultado é uma série por cor de sinal', `${await graf('ch-fx-disp', "c.config.data.datasets.map(d => d.label).join(',')")}|${await graf('ch-rel-fluxo', "c.config.data.datasets.length + '/' + Object.keys(c.config.options.scales).join(',')")}`, 'Saldo|1/x,y');
  eq('clicar no gráfico abre o período', await graf('ch-rel-fluxo', "typeof c.config.options.onClick + typeof CH['ch-fx-disp'].config.options.onClick"), 'functionfunction');
  eq('tabela enxuta: 5 colunas (sem "Reservado" zerado nem "Disponível" repetido)', await txt('#fx-thead-tr th'), 'Período | Entradas | Saídas | Resultado | Saldo no fim');
  eq('linha de outubro: agora, resultado com sinal e saldo', await p.evaluate(() => { const tr = [...document.querySelectorAll('#fx-tbody tr.fx-row')].pop();
    return [...tr.cells].map(td => td.textContent.replace(/\s+/g, ' ').trim()).join(' # '); }), 'Out agora # R$ 8.064,00 # R$ 4.566,40 # ▲ R$ 3.497,60 # R$ 72.602,50');
  eq('total no rodapé', await txt('#fx-tfoot td'), 'Total | R$ 85.680,00 | R$ 63.770,50 | ▲ R$ 21.909,50 | R$ 72.602,50');

  // ══ Demonstrativo no modelo de planilha ══
  const demoRot = () => p.evaluate(() => [...document.querySelectorAll('#fx-demo tbody tr:not(.vao) td.cat')].map(c => c.textContent.replace(/[▾▸]/g, '').trim()).join(' | '));
  const demoLin = rot => p.evaluate(rot => { const tr = [...document.querySelectorAll('#fx-demo tbody tr')].find(t => t.children[0].textContent.replace(/[▾▸]/g, '').trim() === rot);
    return tr ? [...tr.children].slice(1).map(c => c.textContent.trim()).join(' ') : 'sem linha'; }, rot);
  eq('demonstrativo: meses nas colunas, Total e Participação', await txt('#fx-demo thead th'), 'Fluxo de caixa | Jan | Fev | Mar | Abr | Mai | Jun | Jul | Ago | Set | Out | Total | Participação');
  eq('demonstrativo: blocos da planilha (saldo, entradas, saídas, saldo do mês, saldo final)', (await demoRot()).replace(/\d+ - [^|]+\| /g, '# | '),
    'Saldo inicial | ( + ) Entradas | # | Total de entradas | ( − ) Saídas | # | # | # | # | # | # | # | # | # | Total de saídas | Saldo do mês | Saldo final');
  eq('demonstrativo: categorias numeradas pelo total', (await demoRot()).split(' | ').filter(x => /^\d+ - /.test(x)).slice(0, 4).join(' | '), '1 - Receitas | 1 - Moradia | 2 - Alimentação | 3 - Educação');
  eq('demonstrativo: totais = o período a período (nada recalculado)', await p.evaluate(() => { const c = _fxCache, g = dadosDemoFluxo(c.linhas);
    return c.linhas.every((l, i) => Math.abs(g.ent.reduce((a, x) => a + x.vals[i], 0) - l.ent) < 0.01 && Math.abs(g.sai.reduce((a, x) => a + x.vals[i], 0) - l.sai) < 0.01); }), true);
  eq('demonstrativo: total de entradas', await demoLin('Total de entradas'), '9.744 8.064 8.064 9.744 8.064 8.064 9.744 8.064 8.064 8.064 85.680 100%');
  eq('demonstrativo: saldo inicial e final batem com a conta do caixa', `${(await demoLin('Saldo inicial')).trim().split(' ').pop()}|${(await demoLin('Saldo final')).trim().split(' ').pop()}`, '50.693|72.603');
  eq('demonstrativo: participação das saídas soma 100%', await p.evaluate(() => { const g = dadosDemoFluxo(_fxCache.linhas), t = g.sai.reduce((a, x) => a + x.tot, 0);
    return Math.abs(t - _fxCache.linhas.reduce((a, l) => a + l.sai, 0)) < 0.01; }), true);
  eq('demonstrativo: visual de demonstrativo e mês atual em destaque', await p.evaluate(() => { const t = document.getElementById('fx-demo');
    return [t.classList.contains('demo-tbl'), t.querySelectorAll('tr.res').length, t.querySelector('thead th.agora').textContent].join('|'); }), 'true|5|Out');
  // expandir e retrair
  await p.click('#fx-demo tr.grp[data-grp="sai"]');
  eq('retrair Saídas: só o total fica, com a contagem', `${(await demoRot()).replace(/\d+ - [^|]+\| /g, '# | ')}|${await p.evaluate(() => document.querySelector('#fx-demo tr[data-grp="sai"]').getAttribute('aria-expanded'))}`,
    'Saldo inicial | ( + ) Entradas | # | Total de entradas | ( − ) Saídas 9 categorias | Total de saídas | Saldo do mês | Saldo final|false');
  await p.click('#fx-demo tr.grp[data-grp="sai"]');
  eq('expandir Saídas de novo', (await demoRot()).split(' | ').filter(x => /^\d+ - /.test(x)).length, 10);
  await p.click('#fx-demo tr.cat.tg[data-cat="sai|Alimentação"]');
  const subs = await p.evaluate(() => [...document.querySelectorAll('#fx-demo tr.sub td.cat')].map(c => c.textContent.trim()));
  eq('abrir uma categoria mostra as subcategorias', `${subs.length > 0}|${subs.every(x => x.startsWith('└ '))}`, 'true|true');
  eq('as subcategorias somam a categoria', await p.evaluate(() => { const c = dadosDemoFluxo(_fxCache.linhas).sai.find(x => x.nome === 'Alimentação');
    return c.vals.every((v, i) => Math.abs(c.subs.reduce((a, s) => a + s.vals[i], 0) - v) < 0.01); }), true);
  await p.click('#fx-demo tr.cat.tg[data-cat="sai|Alimentação"]');
  eq('fechar a categoria esconde as subcategorias', await p.evaluate(() => document.querySelectorAll('#fx-demo tr.sub').length), 0);
  await p.evaluate(() => fxDemoTudo(false));
  eq('retrair tudo: só saldos e totais', (await demoRot()).replace(/ \d+ categorias?/g, ''), 'Saldo inicial | ( + ) Entradas | Total de entradas | ( − ) Saídas | Total de saídas | Saldo do mês | Saldo final');
  await p.evaluate(() => fxDemoTudo(true));
  eq('expandir tudo: abre as categorias com subcategoria', await p.evaluate(() => document.querySelectorAll('#fx-demo tr.sub').length > 0 && document.querySelectorAll('#fx-demo tr.grp[aria-expanded="true"]').length === 2), true);
  eq('expandir/retrair não muda os totais', await demoLin('Total de entradas'), '9.744 8.064 8.064 9.744 8.064 8.064 9.744 8.064 8.064 8.064 85.680 100%');
  await p.evaluate(() => fxDemoTudo(false)); await p.evaluate(() => { fxDemoGrupo('ent'); fxDemoGrupo('sai'); });
  eq('a escolha continua ao trocar de modo', await p.evaluate(() => { setRelView('previsto'); const n = document.querySelectorAll('#fx-demo tr.sub').length; setRelView('realizado'); return n; }), 0);
  await p.click('#fx-demo thead th.per:nth-child(10)');
  eq('demonstrativo: clicar no mês abre as movimentações', `${await p.evaluate(() => getComputedStyle(document.getElementById('fx-detalhe-card')).display)}|${await txt('#fx-demo thead th.sel')}`, 'block|Set');
  await p.click('#fx-demo thead th.per:nth-child(10)');
  eq('demonstrativo: CSV no modelo da planilha', await p.evaluate(() => { let nome = ''; const orig = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ nome = this.download; };
    try { exportarDemoFluxoCSV(); } finally { HTMLAnchorElement.prototype.click = orig; } return nome; }), 'fluxo-de-caixa-demonstrativo-mensal-2026.csv');

  // ══ Previsto: o ano todo, com a projeção ══
  await p.click('#fx-modo .fx-link');
  eq('previsto: os 12 meses, com o atalho de volta e os compromissos', `${await txt('#fx-periodo-lbl')}|${await linhas()}|${await txt('#fx-modo .fx-chip')}|${await txt('#fx-modo .fx-link')}`,
    'Ano de 2026|12|contas, faturas e dívidas em aberto (R$ 26.255,90)|Ver o realizado →');
  eq('previsto: a conta do ano', `${await eqv()}|${await txt('#fx-eq .fim .fx-res')}`, 'R$ 50.693,00 | R$ 87.360,00 | R$ 75.043,20 | R$ 63.009,80|▲ sobrou R$ 12.316,80');
  eq('projeção: novembro e dezembro marcados', await p.evaluate(() => [...document.querySelectorAll('#fx-tbody tr.fx-proj')].map(tr => tr.cells[0].textContent.replace(/\s+/g, ' ').trim()).join(',')), 'Nov projeção,Dez projeção');
  eq('gráfico: "hoje" em outubro e a linha tracejada depois dele', `${await graf('ch-fx-disp', 'c.config.options.plugins.marcaHojeFluxo.idx')}|${await graf('ch-fx-disp', "JSON.stringify([9, 10, 11].map(i => c.config.data.datasets[0].segment.borderDash({ p1DataIndex:i }) || null))")}`, '9|[null,[5,4],[5,4]]');
  eq('barra da projeção mais clara', await graf('ch-rel-fluxo', "[c.config.data.datasets[0].backgroundColor({ raw:-10, dataIndex:9 }), c.config.data.datasets[0].backgroundColor({ raw:-10, dataIndex:10 })].join(',')"), '#d95926,#d9592673');
  eq('leitura do previsto: meses com déficit e valores ainda não pagos', await txt('#fx-alertas .fx-li'),
    '✅ O caixa não fica negativo. O ponto mais baixo é R$ 53.767,80 em Jan. | 📈 Sobram em média R$ 1.026,40 por mês — 14,1% do que entrou. | 🔻 Em 3 de 12 meses saiu mais do que entrou; o pior foi Nov (faltou R$ 2.705,90). | 📋 A conta inclui 21 valores ainda não pagos.');
  await p.click('#fx-compr');
  eq('desmarcar os compromissos: a conta muda e a escolha fica', `${await txt('#fx-eq .sai .fx-eq-val')}|${await p.evaluate(() => document.getElementById('fx-compr').checked)}`, 'R$ 65.787,30|false');
  await p.click('#fx-compr');

  // ══ Detalhe do período ══
  await p.click('#fx-tbody tr.fx-row:nth-child(10)');
  eq('clicar no mês abre as movimentações', `${await p.evaluate(() => getComputedStyle(document.getElementById('fx-detalhe-card')).display)}|${await txt('#fx-det-titulo')}|${await p.evaluate(() => document.querySelectorAll('#fx-det-tbody tr').length)}`, 'block|Movimentações de Set|11');
  await p.click('#fx-tbody tr.fx-row:nth-child(10)');
  eq('clicar de novo fecha', await p.evaluate(() => getComputedStyle(document.getElementById('fx-detalhe-card')).display), 'none');

  // ══ Semanal e diário ══
  await p.evaluate(() => { setRelView('realizado'); setFxGran('semanal', [...document.querySelectorAll('#rel-fluxo .toggle-row .tgl')][1]); });
  eq('semanal realizado: só as semanas até hoje', `${await txt('#fx-periodo-lbl')}|${await linhas()}|${await txt('#fx-tab-titulo')}`, 'Semanas de outubro de 2026 · até hoje|3|Semana a semana');
  await p.evaluate(() => { setRelView('previsto'); setFxGran('diario', [...document.querySelectorAll('#rel-fluxo .toggle-row .tgl')][2]); });
  eq('demonstrativo diário: 31 dias nas colunas, com o dia da semana', `${await p.evaluate(() => document.querySelectorAll('#fx-demo thead th.per').length)}|${await txt('#fx-demo thead th.per:nth-child(2) small')}|${(await demoRot()).includes('Saldo do dia')}`, '31|Qui|true');
  eq('diário previsto: 31 dias, com o dia da semana', `${await linhas()}|${await txt('#fx-tbody tr.fx-row:nth-child(2) .fx-sub')}|${await txt('#fx-ch-titulo')}`, '31|Qui|Saldo no fim de cada dia');
  eq('média por dia sem prazo absurdo ("dura 6875 dias")', await p.evaluate(() => { const t = document.getElementById('fx-alertas').textContent; return t.includes('Faltam em média R$ 4,49 por dia') && !t.includes('dura cerca'); }), true);
  await p.evaluate(() => setFxGran('mensal', [...document.querySelectorAll('#rel-fluxo .toggle-row .tgl')][0]));

  // ══ Reservas: aparece o disponível ══
  await p.evaluate(() => { const d = gs(); d.bancos.push({ id:'pp', nome:'Poupança', banco:'Itaú', tipo:'Conta Poupança', saldoInicial:5000, cor:'', ts:9, movs:[] }); ss(d); renderRel(); });
  eq('com reserva: coluna "Disponível" e o disponível no saldo final', `${await txt('#fx-thead-tr th:last-child')}|${(await txt('#fx-eq .fim .fx-eq-nota')).includes('disponível')}|${await graf('ch-fx-disp', "c.config.data.datasets.map(d => d.label).join(',')")}`, 'Disponível|true|Caixa total,Disponível');
  await p.evaluate(() => { const d = gs(); d.bancos = d.bancos.filter(x => x.id !== 'pp'); ss(d); renderRel(); });

  // ══ Ano sem nada realizado ══
  await p.evaluate(() => { const d = gs(); d.cfg.ano = 2027; ss(d); setRelView('realizado'); });
  eq('ano futuro no realizado: explica e aponta o previsto; esconde gráficos e tabela', `${await txt('#fx-alertas .fx-vazio')}|${await p.evaluate(() => ['fx-graf-card', 'fx-tab-card'].map(id => getComputedStyle(document.getElementById(id)).display).join(','))}`,
    '🔍 Ainda não há nada realizado em 2027. Ver a projeção no Previsto →|none,none');
  await p.evaluate(() => { const d = gs(); d.cfg.ano = 2026; ss(d); renderRel(); });
  eq('CSV continua saindo', await p.evaluate(() => { let nome = ''; const orig = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ nome = this.download; };
    try { exportarFluxoCSV(); } finally { HTMLAnchorElement.prototype.click = orig; } return nome; }), 'fluxo-de-caixa-mensal-2026.csv');

  // ══ Celular ══
  const m = await nova({ width:390, height:844 }, { isMobile:true, hasTouch:true });
  await m.evaluate(() => { goMob('rel'); tglRel('fluxo', [...document.querySelectorAll('#page-rel .tgl')].find(t => t.textContent.includes('Fluxo'))); window.scrollTo(0, 0); });
  eq('celular: a conta vira lista (rótulo à esquerda, valor à direita)', await m.evaluate(() => { const c = document.querySelector('#fx-eq .ent'), r = c.querySelector('.fx-eq-rot').getBoundingClientRect(), v = c.querySelector('.fx-eq-val').getBoundingClientRect();
    return getComputedStyle(document.getElementById('fx-eq')).gridTemplateColumns.split(' ').length + '|' + (v.left > r.right) + '|' + (Math.abs(v.top - r.top) < 12); }), '1|true|true');
  eq('celular: tabela em cartões, saldo e resultado dentro da tela', await m.evaluate(() => { const tr = document.querySelector('#fx-tbody tr.fx-row'), dentro = e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 390; };
    return [getComputedStyle(document.querySelector('.tbl-fx thead')).display, getComputedStyle(tr).display, dentro(tr.querySelector('.fx-c-saldo')), dentro(tr.querySelector('.fx-c-res')),
      tr.querySelector('.fx-c-ent').getClientRects().length === 1 && getComputedStyle(tr.querySelector('.fx-c-ent')).whiteSpace].join('|'); }), 'none|grid|true|true|nowrap');
  await m.evaluate(() => abrirDetalheFluxo(9));
  eq('celular: movimentações em cartões, sem rolar de lado', await m.evaluate(() => [getComputedStyle(document.querySelector('#fx-det-tbody tr')).display, document.documentElement.scrollWidth <= 390].join('|')), 'grid|true');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
