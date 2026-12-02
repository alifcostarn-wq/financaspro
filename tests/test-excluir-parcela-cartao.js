// Cartão: excluir só uma parcela da compra na fatura em aberto (e recalcular tudo) + vencimento da fatura em destaque
// hoje = 2026-10-27 · Nubank fecha dia 3, vence dia 10 · "Fone 3x" (R$ 600, 20/09) cai em out, nov e dez · fatura de set paga
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = require('./dados-cartao.js');
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = []; const dialogos = [];
  const nova = async (vp, extra = {}) => {
    const ctx = await b.newContext({ viewport: vp, ...extra });
    await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
    await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
      localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
      localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
    const p = await ctx.newPage();
    p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>{ dialogos.push(d.message()); d.accept(); });
    await p.clock.setFixedTime(new Date('2026-10-27T12:00:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
    return p;
  };
  const p = await nova({ width:1440, height:1000 });
  const txt = (sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const abrirFatura = (mes) => p.evaluate(mes => { go('cartoes', document.querySelector('.nav-btn[onclick*="\'cartoes\'"]')); _ccSel = 'cc1'; verFatura(mes, 2026); }, mes);
  const linha = (desc) => p.evaluate(desc => { const tr = [...document.querySelectorAll('#cc-fatdet-tbody tr')].find(t => t.textContent.includes(desc));
    return tr ? [...tr.cells].slice(0, 6).map(td => td.textContent.replace(/\s+/g, ' ').trim()).join(' # ') : 'sem linha'; }, desc);
  const menuDe = (desc) => p.evaluate(desc => { const tr = [...document.querySelectorAll('#cc-fatdet-tbody tr')].find(t => t.textContent.includes(desc));
    return tr ? [...tr.querySelectorAll('.cp-acoes-lista button')].map(x => x.textContent).join(',') : 'sem linha'; }, desc);
  const acao = async (desc, rotulo) => { await p.locator(`#cc-fatdet-tbody tr:has-text("${desc}") .cp-mais`).click(); await p.locator(`#cp-acoes-pop button:has-text("${rotulo}")`).click(); };
  const fone = () => p.evaluate(() => { const g = gs().ccs[0].gastos.find(x => x.id === 'g3'); return g ? JSON.stringify(g.parcExc || []) : 'excluída'; });
  const total = () => txt('#cc-fatdet-total');
  const aberto = id => p.evaluate(id => getComputedStyle(document.getElementById(id)).display === 'flex', id);

  // ════ Vencimento da fatura em destaque ════
  await abrirFatura(10);
  eq('fatura detalhada: vencimento em destaque, com o dia da semana e quanto falta', `${await txt('#cc-fatdet-venc .kpi-label')}|${await txt('#cc-fatdet-venc .fatdet-venc-data')}|${await txt('#cc-fatdet-venc .fatdet-venc-rel')}|${await p.evaluate(() => document.getElementById('cc-fatdet-venc').className)}`,
    '📅 Vencimento|10/11/2026|terça · em 14 dias|fatdet-venc longe');
  eq('a data vem em letra grande (não mais escondida no subtítulo)', await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#cc-fatdet-venc .fatdet-venc-data')).fontSize) >= 20), true);
  eq('o subtítulo fica só com o fechamento e os itens', await txt('#cc-fatdet-sub'), 'Fecha em 03/11/2026 · 3 item(ns)');
  eq('o vencimento aparece antes do total', await p.evaluate(() => document.querySelector('.fatdet-nums').firstElementChild.id), 'cc-fatdet-venc');
  await abrirFatura(9);
  eq('fatura vencida e não paga: em vermelho, "venceu há"', `${await txt('#cc-fatdet-venc .fatdet-venc-rel')}|${await p.evaluate(() => document.getElementById('cc-fatdet-venc').className)}`, '⚠ venceu há 17 dias|fatdet-venc vencida');
  await abrirFatura(8);
  eq('fatura paga: em verde, com a data do pagamento', `${await txt('#cc-fatdet-venc .fatdet-venc-rel')}|${await p.evaluate(() => document.getElementById('cc-fatdet-venc').className)}`, '✓ paga em 09/09/2026|fatdet-venc paga');
  eq('cores da urgência: até 7 dias, hoje, sem compras', await p.evaluate(() => [
    vencDestaque({ venc:'2026-11-01', valor:10 }), vencDestaque({ venc:'2026-10-27', valor:10 }), vencDestaque({ venc:'2026-12-10', valor:0 })].map(v => v.cls + ':' + v.longo).join(' | ')),
    'perto:domingo · em 5 dias | hoje:⚠ vence hoje | neutra:quinta · sem compras');
  await abrirFatura(10);
  eq('ciclo da fatura: o vencimento em linha própria, colorida', await p.evaluate(() => [...document.querySelectorAll('#cc-ciclo .cc-ct-venc')].map(e => e.className.replace('cc-ct-venc ', '') + ':' + e.textContent.trim()).join(' | ')),
    'vencida:📅 Vencimento 10/10/2026 · ⚠ venceu há 17 dias | longe:📅 Vencimento 10/11/2026 · em 14 dias');
  eq('cartão: o vencimento da fatura do mês', await txt('.cc-visual[data-cc="cc1"] .cc-fatura-venc'), '📅 vence 10/11');
  await p.evaluate(() => { document.getElementById('cc-mes').value = '9'; renderCartoes(); });
  eq('cartão com a fatura vencida: "venceu", em vermelho', `${await txt('.cc-visual[data-cc="cc1"] .cc-fatura-venc')}|${await p.evaluate(() => document.querySelector('.cc-visual[data-cc="cc1"] .cc-fatura-venc').classList.contains('vencida'))}`, '📅 venceu 10/10|true');
  eq('faturas do ano: as que faltam pagar mostram quanto falta', await p.evaluate(() => [...document.querySelectorAll('#cc-fat-tbody tr')].map(tr => tr.cells[0].textContent.slice(0, 3) + ' ' + tr.cells[2].textContent.trim() + (tr.cells[2].querySelector('.fat-rel.atraso') ? ' [vermelho]' : '')).join(' | ')),
    'Set 10/09/2026 | Out 10/10/2026 · há 17 dias [vermelho] | Nov 10/11/2026 · em 14 dias | Dez 10/12/2026 · em 44 dias');

  // ════ Excluir só uma parcela ════
  await abrirFatura(10);
  eq('menu da parcelada: "Excluir só esta parcela"', await menuDe('Fone'), '✎ Editar compra,↪ Adiar as parcelas um mês (Nov/26 a Jan/27),✕ Excluir só esta parcela (2/3),✕ Excluir compra');
  eq('compra à vista: sem a opção (excluir a compra é o mesmo)', await menuDe('Farmácia'), '✎ Editar compra,↪ Passar para a próxima fatura (Dez/26),✕ Excluir compra');
  eq('antes: fatura de novembro', await total(), 'R$ 490,00');
  await acao('Fone', 'Excluir só esta parcela');
  eq('abre a confirmação com a parcela', `${await aberto('m-del-parc')}|${await txt('#xp-sub')}|${await txt('#xp-desc')}|${await txt('#xp-venc')}|${await txt('#xp-valor')}`,
    'true|Nubank · fatura de Novembro/2026|Fone 3x — parcela 2/3|Compra em 20/09/2026 · a fatura vence 10/11/2026|R$ 200,00');
  eq('mostra o antes e o depois: fatura, compra e limite', await txt('#xp-aviso .xpc-efeitos > div'),
    '🧾 A fatura de Novembro/2026 passa de R$ 490,00 para R$ 290,00. | 🛍️ A compra passa de R$ 600,00 para R$ 400,00: ficam as parcelas 1/3 e 3/3, com o mesmo valor e a mesma numeração. | 💳 O limite do cartão libera R$ 200,00.');
  eq('um botão: excluir só esta parcela', await txt('#xp-opcoes .btn > div > div:first-child'), '✕ Excluir só esta parcela');
  const limAntes = await p.evaluate(() => limiteUsado(gs().ccs[0]));
  await p.click('#xp-opcoes .btn');
  eq('excluída: o total da fatura é recalculado na hora', `${await aberto('m-del-parc')}|${await total()}|${await linha('Fone')}|${await txt('#cc-fatdet-sub')}`, 'false|R$ 290,00|sem linha|Fecha em 03/11/2026 · 2 item(ns)');
  eq('fica guardado só o número da parcela excluída', await fone(), '[2]');
  eq('o limite do cartão é liberado', await p.evaluate(() => limiteUsado(gs().ccs[0])), limAntes - 200);
  eq('aviso com desfazer', await txt('#cc-fatdet-aviso span'), '✕ Parcela 2/3 de “Fone 3x” excluída: a fatura passou de R$ 490,00 para R$ 290,00.');
  eq('Contas a Pagar e orçamento enxergam a fatura nova', await p.evaluate(() => {
    const f = pagaveis(gs()).find(i => i.tipo === 'fatura' && i.cc.id === 'cc1' && i.mes === 10);
    return f.valor + '|' + parcelasComoLancs(gs(), 10, 2026).some(l => l.desc.includes('Fone')) + '|' + parcelasComoLancs(gs(), 11, 2026).some(l => l.desc === 'Fone 3x (3/3)'); }), '290|false|true');
  await p.click('#cc-fatdet-aviso button:has-text("Desfazer")');
  eq('desfazer: a parcela volta e o total também', `${await fone()}|${await total()}|${await p.evaluate(() => getComputedStyle(document.getElementById('cc-fatdet-aviso')).display)}`, '[]|R$ 490,00|none');

  // as outras faturas: o selo "sem a 2/3" e o valor da compra recalculado
  await acao('Fone', 'Excluir só esta parcela'); await p.click('#xp-opcoes .btn');
  await abrirFatura(9);
  eq('na fatura de outubro: selo e valor da compra recalculado (o original riscado)', await linha('Fone'), '20/09/2026 # Fone 3x sem a 2/3 # Lazer # 1/3 # R$ 600,00 R$ 400,00 # R$ 200,00');
  eq('o selo diz qual parcela e de que fatura', await p.evaluate(() => document.querySelector('#cc-fatdet-tbody .cc-exc').title), 'Parcela excluída: 2/3 (fatura de Nov/26). Para restaurar, edite a compra.');
  eq('compras: o selo e o valor novo', await p.evaluate(() => { tglCC('gastos', null); const tr = [...document.querySelectorAll('#cc-gas-tbody tr')].find(t => t.textContent.includes('Fone'));
    return tr.cells[3].textContent.trim() + ' # ' + tr.cells[5].textContent.trim(); }), '3x sem a 2/3 # R$ 600,00 R$ 400,00');
  eq('término do compromisso continua em dezembro (a 3/3 ficou)', await p.evaluate(() => { const g = gs().ccs[0].gastos.find(x => x.id === 'g3'); const v = valoresParcelasCompra(g); return v.map(x => x == null ? '—' : x).join(','); }), '200,—,200');

  // edição: o quadro da parcela excluída, com restaurar
  await p.evaluate(() => editGasto('cc1', 'g3'));
  eq('edição: mostra a parcela excluída', await txt('#g-exc .g-exc-tit, #g-exc .g-exc-lin > *'), '✕ Parcela excluída · a compra vale R$ 400,00 nas faturas | Parcela 2/3 · fatura de Novembro/2026 · R$ 200,00 | ↺ Restaurar');
  eq('edição: sem repetir a mesma informação na prévia', await p.evaluate(() => !!document.querySelector('#g-preview .g-dest-nota.exc')), false);
  await p.fill('#g-val', '900'); await p.evaluate(() => updGastoPreview());
  eq('mudando o valor, a prévia diz quanto a compra passa a valer', await txt('#g-preview .g-dest-nota.exc'), '✕ Sem a parcela 2/3 (excluída): a compra vale R$ 600,00 nas faturas.');
  await p.fill('#g-val', '600'); await p.fill('#g-parc', '4'); await p.evaluate(() => updGastoPreview());
  eq('mudando o número de parcelas, avisa que a excluída volta', await txt('#g-preview .g-dest-nota.muda'), '↺ Ao mudar o número de parcelas, a parcela excluída (2/3) volta para as faturas.');
  await p.fill('#g-parc', '3'); await p.evaluate(() => updGastoPreview());
  await p.click('#g-exc button:has-text("Restaurar")');
  eq('restaurar: a parcela volta e o quadro some', `${await fone()}|${await p.evaluate(() => getComputedStyle(document.getElementById('g-exc')).display)}`, '[]|none');
  await p.evaluate(() => closeM('m-gasto'));
  // salvar com outro valor mantém a excluída; com outro número de parcelas, ela volta
  await p.evaluate(() => { const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = [3]; ss(d); editGasto('cc1', 'g3'); });
  await p.fill('#g-val', '660'); await p.click('#btn-salvar-gasto');
  eq('salvar com outro valor: a parcela continua excluída', await p.evaluate(() => { const g = gs().ccs[0].gastos.find(x => x.id === 'g3'); return g.val + '|' + JSON.stringify(g.parcExc) + '|' + valorEfetivoCompra(g); }), '660|[3]|440');
  await p.evaluate(() => editGasto('cc1', 'g3')); await p.fill('#g-val', '600'); await p.fill('#g-parc', '2'); await p.click('#btn-salvar-gasto');
  eq('salvar com outro número de parcelas: a excluída volta', await p.evaluate(() => { const g = gs().ccs[0].gastos.find(x => x.id === 'g3'); return g.parc + '|' + (g.parcExc === undefined); }), '2|true');
  await p.evaluate(() => { const d = gs(); const g = d.ccs[0].gastos.find(x => x.id === 'g3'); g.parc = 3; ss(d); renderCartoes(); });

  // a última parcela que sobrou: excluí-la é excluir a compra
  await p.evaluate(() => { const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = [2, 3]; ss(d); });
  await abrirFatura(9);
  eq('só sobrou uma parcela: o menu não oferece "excluir só esta"', await menuDe('Fone'), '✎ Editar compra,↪ Adiar as parcelas um mês (Nov/26 a Jan/27),✕ Excluir compra');
  await p.evaluate(() => abrirExcluirParcCompra('cc1', 'g3', 1));
  eq('chamando assim mesmo: explica e oferece excluir a compra', `${await txt('#xp-aviso')}|${await txt('#xp-opcoes .btn > div > div:first-child')}`, 'É a única parcela que sobrou de “Fone 3x”: tirá-la é o mesmo que excluir a compra.|✕ Excluir a compra');
  await p.evaluate(() => { closeM('m-del-parc'); excluirParcCompra(); });
  eq('e a exclusão direta não deixa a compra sem parcela', await fone(), '[2,3]');

  // ════ Fatura paga fica travada ════
  await p.evaluate(() => { const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = [1];
    d.ccs[0].faturas.push({ id:'f10', mes:9, ano:2026, valor:100, status:'Pago', dataPg:'2026-10-09', gerarLanc:false }); ss(d); });
  await abrirFatura(9);
  eq('fatura paga: as linhas ficam travadas, sem menu', await p.evaluate(() => [...document.querySelectorAll('#cc-fatdet-tbody tr')].every(t => !t.querySelector('.cp-acoes') && t.querySelector('td.cc-trava'))), true);
  await p.evaluate(() => abrirExcluirParcCompra('cc1', 'g3', 2));   // a 2/3 está em novembro (aberta): ok
  eq('parcela em fatura aberta: pode excluir', await txt('#xp-opcoes .btn > div > div:first-child'), '✕ Excluir só esta parcela');
  await p.evaluate(() => { closeM('m-del-parc'); const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = []; ss(d); abrirExcluirParcCompra('cc1', 'g3', 1); });
  eq('parcela em fatura paga: travada, a única opção é desfazer o pagamento', `${(await txt('#xp-aviso')).startsWith('🔒 Esta parcela está numa fatura já paga.')}|${await txt('#xp-opcoes .btn > div > div:first-child')}`, 'true|↩ Desfazer o pagamento da fatura');
  await p.evaluate(() => excluirParcCompra());
  eq('nem chamando a exclusão direto ela sai', await fone(), '[]');
  await p.evaluate(() => closeM('m-del-parc'));
  // restaurar parcela numa fatura que foi paga depois: travado
  await p.evaluate(() => { const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = [1]; ss(d); });
  dialogos.length = 0;
  eq('restaurar numa fatura paga: travado, com o motivo', `${await p.evaluate(() => restaurarParcCompra('cc1', 'g3', 1))}|${await fone()}|${dialogos[0] || ''}`,
    'false|[1]|🔒 A fatura de Outubro/2026 já foi paga.\n\nPara devolver a parcela 1/3 a ela, desfaça o pagamento da fatura.');
  await p.evaluate(() => editGasto('cc1', 'g3'));
  eq('na edição: a linha mostra o cadeado no lugar de restaurar', await txt('#g-exc .g-exc-lin > *'), 'Parcela 1/3 · fatura de Outubro/2026 · R$ 200,00 | 🔒 fatura paga');
  await p.evaluate(() => { closeM('m-gasto'); const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = []; ss(d); renderCartoes(); });

  // ════ Excluir a compra: a parcela em fatura paga fica ════
  await abrirFatura(10);
  dialogos.length = 0;
  await acao('Fone', 'Excluir compra');
  eq('o aviso explica o que fica e o que sai', dialogos[0], 'Excluir a compra "Fone 3x" (3x)?\n\n• A parcela em fatura já paga fica: 1/3 (Out/26).\n• Saem as 2 parcelas em aberto: 2/3 (Nov/26), 3/3 (Dez/26) — R$ 400,00.\n\nParcela em fatura paga não é excluída.');
  eq('a compra continua só com a parcela da fatura paga', `${await fone()}|${await total()}`, '[2,3]|R$ 290,00');
  await abrirFatura(9);
  eq('a fatura paga continua com a parcela dela', await linha('Fone'), '20/09/2026 # Fone 3x sem 2 parcelas # Lazer # 1/3 # R$ 600,00 R$ 200,00 # R$ 200,00');
  dialogos.length = 0;
  eq('compra toda em fatura paga: travada', `${await p.evaluate(() => delGasto('cc1', 'g0'))}|${await p.evaluate(() => !!gs().ccs[0].gastos.find(x => x.id === 'g0'))}|${dialogos[0]}`,
    'false|true|🔒 "Compra de agosto" está numa fatura já paga: Set/26.\n\nCompra em fatura paga não pode ser excluída: para excluir, desfaça o pagamento da fatura.');
  // pelo modal de edição: excluir só as em aberto fecha o modal
  await p.evaluate(() => { const d = gs(); d.ccs[0].gastos.find(x => x.id === 'g3').parcExc = []; ss(d); editGasto('cc1', 'g3'); });
  await p.click('#g-excluir');
  eq('pelo modal: sai o que está em aberto e o modal fecha', `${await fone()}|${await aberto('m-gasto')}`, '[2,3]|false');
  // compra sem nada pago: excluir continua excluindo tudo
  await abrirFatura(10);
  await acao('Farmácia', 'Excluir compra');
  eq('compra sem parcela paga: excluída inteira', await p.evaluate(() => !!gs().ccs[0].gastos.find(x => x.id === 'g2')), false);

  // ════ Celular ════
  const m = await nova({ width:390, height:844 }, { isMobile:true, hasTouch:true });
  await m.evaluate(() => { goMob('cartoes'); _ccSel = 'cc1'; verFatura(10, 2026); window.scrollTo(0, 0); });
  eq('celular: o vencimento ocupa a largura toda no topo da fatura', await m.evaluate(() => { const v = document.getElementById('cc-fatdet-venc').getBoundingClientRect(), hd = document.querySelector('.fatdet-hd').getBoundingClientRect();
    return (v.width > hd.width * 0.8) + '|' + (document.documentElement.scrollWidth <= 390); }), 'true|true');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
