// Aumentar o limite do cartão: modal com atalhos, prévia, histórico e desfazer; atalhos no detalhe, no cartão,
// no alerta de limite quase no fim e na compra (ou conta) que passa do limite — hoje = 2026-10-27
// Nubank: limite R$ 3.000, R$ 990 em uso · Inter: R$ 2.000 · Loja: R$ 1.000
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = require('./dados-cartao.js');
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
    await p.clock.setFixedTime(new Date('2026-10-27T12:00:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
    return p;
  };
  const p = await nova({ width:1440, height:1000 });
  const txt = (sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const aberto = id => p.evaluate(id => document.getElementById(id).style.display === 'flex', id);
  const lim = (id = 'cc1') => p.evaluate(id => { const c = gs().ccs.find(x => x.id === id); return c.lim + '|' + (c.limHist || []).length; }, id);
  const prev = () => txt('#lm-prev .lm-linha, #lm-prev .lm-prev-erro, #lm-prev .lm-prev-vazio');
  await p.evaluate(() => { go('cartoes', document.querySelector('.nav-btn[onclick*="\'cartoes\'"]')); selectCC('cc1'); });

  // ── botão no detalhe e o modal ──
  eq('detalhe do cartão tem "⬆ Aumentar limite"; sem aumento ainda, sem alerta (33% em uso)', `${await txt('#cc-btn-lim')}|${await txt('#cc-d-lim-sub')}|${await p.evaluate(() => getComputedStyle(document.getElementById('cc-lim-alerta')).display)}`, '⬆ Aumentar limite||none');
  await p.click('#cc-btn-lim');
  eq('abre com o limite atual, o que está em uso e o disponível', `${await aberto('m-lim')}|${await txt('#lm-sub')}|${await txt('#lm-atual .lm-atual-l')}|${await txt('#lm-atual .lm-pct')}`,
    'true|Nubank · Master|Limite atual R$ 3.000,00 | Em uso R$ 990,00 | Disponível R$ 2.010,00|33% do limite em uso');
  eq('data de hoje (e não deixa escolher depois de hoje), sem valor ainda', `${await p.inputValue('#lm-data')}|${await p.evaluate(() => document.getElementById('lm-data').max)}|${await p.inputValue('#lm-novo')}|${await prev()}`,
    '2026-10-27|2026-10-27||Digite o novo limite ou escolha um atalho acima.');
  eq('atalhos de aumento', await txt('#lm-atalhos button'), '+R$ 500 | +R$ 1.000 | +R$ 2.000 | +R$ 5.000 | +10% | +25% | +50%');
  await p.click('#lm-atalhos button:has-text("+R$ 1.000")');
  eq('atalho +R$ 1.000: o antes e o depois do limite, do disponível e do uso', `${await p.inputValue('#lm-novo')}|${await prev()}|${await txt('#lm-salvar')}`,
    '4000|Limite R$ 3.000,00 → R$ 4.000,00 +R$ 1.000,00 · +33,3% | Disponível R$ 2.010,00 → R$ 3.010,00 | Uso do limite 33% → 24,8%|⬆ Aumentar para R$ 4.000,00');
  const pcts = [];
  for(const a of ['+10%', '+25%', '+50%']){ await p.click(`#lm-atalhos button:has-text("${a}")`); pcts.push(await p.inputValue('#lm-novo')); }
  eq('atalhos em porcentagem sobre o limite atual', pcts.join(','), '3300,3750,4500');
  eq('o campo do novo limite tem a calculadora', await p.evaluate(() => !!document.querySelector('#lm-novo').parentElement.querySelector('.calc-abrir')), true);

  // ── validações ──
  await p.fill('#lm-novo', '2500');
  eq('menor que o atual: explica e aponta a edição para diminuir', await prev(), '⚠️ O novo limite precisa ser maior que o atual (R$ 3.000,00). Para diminuir, use ✎ Editar cartão.');
  await p.fill('#lm-novo', '3000');
  eq('igual ao atual: não é aumento', (await prev()).startsWith('⚠️ O novo limite precisa ser maior'), true);
  await p.fill('#lm-novo', '4000'); await p.fill('#lm-data', '2026-11-05'); await p.evaluate(() => updLimPreview());
  eq('data depois de hoje: não aceita', await prev(), '⚠️ A data do aumento não pode ser depois de hoje.');
  await p.click('#lm-salvar');
  eq('salvar com erro: mostra o erro e não muda o limite', `${await txt('#lm-err')}|${await aberto('m-lim')}|${await lim()}`, '⚠️ A data do aumento não pode ser depois de hoje.|true|3000|0');

  // ── salvar, conferir e desfazer ──
  await p.fill('#lm-data', '2026-10-20'); await p.fill('#lm-obs', 'Aumento oferecido pelo app'); await p.evaluate(() => updLimPreview());
  await p.click('#lm-salvar');
  eq('salvo: limite novo e o registro no histórico', await p.evaluate(() => { const c = gs().ccs[0]; const h = c.limHist[0]; return [c.lim, h.data, h.de, h.para, h.obs, h.origem].join('|'); }), '4000|2026-10-20|3000|4000|Aumento oferecido pelo app|aumento');
  eq('o detalhe mostra o limite, o aumento e o disponível novos', `${await aberto('m-lim')}|${await txt('#cc-d-lim')}|${await txt('#cc-d-lim-sub')}|${await txt('#cc-d-disp')}|${await txt('#cc-d-pct-lbl')}`,
    'false|R$ 4.000,00|↑ +R$ 1.000,00 em 20/10/2026|R$ 3.010,00|24.8%');
  eq('o total de limite e o disponível do topo também mudam', `${await txt('#cc-k-lim')}|${await txt('#cc-k-disp')}`, 'R$ 7.000,00|R$ 5.850,00');
  eq('aviso com desfazer', await txt('#cc-lim-aviso span'), '✓ Limite aumentado de R$ 3.000,00 para R$ 4.000,00 (+R$ 1.000,00).');
  eq('a compra nova já vê o limite livre novo', await p.evaluate(() => destinoCompra(gs().ccs[0], today(), 1, '', null).livre), 3010);
  await p.click('#cc-lim-aviso button:has-text("Desfazer")');
  eq('desfazer: volta o limite e some do histórico', `${await lim()}|${await txt('#cc-d-lim')}|${await p.evaluate(() => getComputedStyle(document.getElementById('cc-lim-aviso')).display)}`, '3000|0|R$ 3.000,00|none');

  // ── histórico: aumento e edição do cartão ──
  await p.evaluate(() => abrirAumentoLimite('cc1')); await p.fill('#lm-novo', '3500'); await p.fill('#lm-obs', 'Pedido no app'); await p.click('#lm-salvar');
  await p.evaluate(() => editCC('cc1'));
  eq('editar cartão: dica do aumento com data e histórico', await p.evaluate(() => getComputedStyle(document.getElementById('cc-lim-dica')).display + '|' + document.getElementById('cc-lim-dica').textContent.trim()),
    'block|O banco aumentou o limite? ⬆ Aumentar limite guarda a data e o histórico.');
  await p.fill('#cc-lim', '3200'); await p.click('#btn-salvar-cc');
  eq('a bandeira fora da lista ("Master") não se perde ao editar', await p.evaluate(() => gs().ccs[0].band), 'Master');
  eq('diminuir pela edição também fica no histórico (em vermelho)', `${await lim()}|${await txt('#cc-d-lim-sub')}|${await p.evaluate(() => document.getElementById('cc-d-lim-sub').className)}`, '3200|2|↓ −R$ 300,00 em 27/10/2026|kpi-sub lim-desce');
  await p.evaluate(() => abrirAumentoLimite('cc1'));
  eq('histórico no modal: o mais novo primeiro, com a observação', await txt('#lm-hist .lm-hist-l'),
    '27/10/2026 R$ 3.500,00 → R$ 3.200,00 −R$ 300,00 pela edição do cartão | 27/10/2026 R$ 3.000,00 → R$ 3.500,00 +R$ 500,00 Pedido no app');
  await p.evaluate(() => closeM('m-lim'));
  await p.evaluate(() => editCC('cc1')); await p.click('#cc-lim-dica a');
  eq('da edição para o aumento: fecha a edição e abre o aumento', `${await aberto('m-cc')}|${await aberto('m-lim')}|${await txt('#lm-sub')}`, 'false|true|Nubank · Master');
  await p.evaluate(() => closeM('m-lim'));
  eq('cartão novo não mostra a dica', await p.evaluate(() => { openM('m-cc'); const v = getComputedStyle(document.getElementById('cc-lim-dica')).display; closeM('m-cc'); return v; }), 'none');

  // ── pelo cartão (visual) ──
  await p.locator('.cc-visual[data-cc="cc2"]').hover();
  await p.click('.cc-visual[data-cc="cc2"] .cc-act[title="Aumentar limite"]');
  eq('atalho no cartão abre o aumento daquele cartão', `${await txt('#lm-sub')}|${await txt('#lm-atual .lm-atual-l b')}`, 'Inter · Visa|R$ 2.000,00 | R$ 120,00 | R$ 1.880,00');
  await p.click('#lm-atalhos button:has-text("+R$ 500")'); await p.click('#lm-salvar');
  eq('salvou o do Inter: o detalhe passa para ele, com o aviso', `${await lim('cc2')}|${await txt('#cc-det-nome')}|${(await txt('#cc-lim-aviso span')).startsWith('✓ Limite aumentado de R$ 2.000,00 para R$ 2.500,00')}`, '2500|1|Inter|true');
  await p.evaluate(() => selectCC('cc1'));

  // ── alerta de limite quase no fim ──
  await p.evaluate(() => { const d = gs(); d.ccs[0].lim = 1100; ss(d); renderCartoes(); selectCC('cc1'); });
  eq('com 80% ou mais em uso: alerta com o atalho', `${await p.evaluate(() => getComputedStyle(document.getElementById('cc-lim-alerta')).display)}|${await txt('#cc-lim-alerta')}`, 'flex|⚠️ 90% do limite em uso: sobram R$ 110,00. ⬆ Aumentar limite');
  await p.click('#cc-lim-alerta button');
  eq('o atalho do alerta abre o aumento', await aberto('m-lim'), true);
  await p.evaluate(() => { closeM('m-lim'); const d = gs(); d.ccs[0].lim = 3000; d.ccs[0].limHist = []; ss(d); renderCartoes(); selectCC('cc1'); });

  // ── compra que passa do limite ──
  await p.evaluate(() => { _ccSel = 'cc1'; openM('m-gasto'); });
  await p.fill('#g-desc', 'TV'); await p.fill('#g-val', '2500'); await p.evaluate(() => updGastoPreview());
  eq('compra que passa do limite: atalho para aumentar', await txt('#g-preview .g-dest-lim'), 'Limite livre depois desta compra: -R$ 490,00 — passa do limite do cartão ⬆ Aumentar limite');
  await p.click('#g-preview .g-dest-lim-bt');
  eq('abre por cima da compra, já com o limite que cobre a compra', `${await aberto('m-gasto')}|${await aberto('m-lim')}|${await p.inputValue('#lm-novo')}|${await p.evaluate(() => { const o = [...document.querySelectorAll('.overlay')]; return o.indexOf(document.getElementById('m-lim')) > o.indexOf(document.getElementById('m-gasto')); })}`, 'true|true|3500|true');
  await p.click('#lm-salvar');
  eq('salvou: a compra continua aberta e a prévia já usa o limite novo', `${await aberto('m-gasto')}|${await txt('#g-preview .g-dest-lim')}`, 'true|Limite livre depois desta compra: R$ 10,00');
  await p.evaluate(() => closeM('m-gasto'));

  // ── conta a pagar no cartão que passa do limite livre ──
  await p.evaluate(() => { irPagina('contas'); openM('m-conta'); const $ = i => document.getElementById(i);
    $('cp-desc').value = 'Seguro'; $('cp-val').value = '4000'; $('cp-venc').value = '2026-11-05'; setCpForma('cartao'); $('cp-cc').value = 'cc1'; updCpPreview(); });
  eq('conta no cartão que passa do limite: atalho para aumentar', await txt('#cp-cc-aviso button'), '⬆ Aumentar limite');
  await p.click('#cp-cc-aviso button');
  eq('sugere o limite (redondo) que cobre a cobrança', await p.inputValue('#lm-novo'), '5000');   // limite 3.500, livre 2.510, cobrança 4.000
  await p.click('#lm-salvar');
  eq('salvou: a conta continua aberta e o aviso some', `${await aberto('m-conta')}|${await p.evaluate(() => !!document.querySelector('#cp-cc-aviso button'))}`, 'true|false');
  await p.evaluate(() => closeM('m-conta'));

  // ── celular ──
  const m = await nova({ width:390, height:844 }, { isMobile:true, hasTouch:true });
  await m.evaluate(() => { goMob('cartoes'); selectCC('cc1'); abrirAumentoLimite('cc1'); lmAtalho('25%'); });
  eq('celular: o modal cabe na tela, sem rolar de lado', await m.evaluate(() => { const md = document.querySelector('#m-lim .modal').getBoundingClientRect();
    return (md.left >= 0 && md.right <= 390) + '|' + (document.documentElement.scrollWidth <= 390) + '|' + document.getElementById('lm-salvar').textContent; }), 'true|true|⬆ Aumentar para R$ 3.750,00');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
