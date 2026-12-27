// Contas a Pagar: baixa parcial — pagar menos do que o valor não quita a conta; ela fica "Parcial", com o resto
// em aberto, até o pagamento que completa (ou a quitação com desconto) — hoje = 2026-10-15
// Luz: R$ 200, vence 20/10 · Aluguel de outubro: R$ 1.500, venceu 05/10 (recorrente)
// Depois de uma baixa parcial dá para fazer outras: "Só uma parte" no pagamento, "+ Nova baixa parcial" no detalhe e no menu
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport:{ width:1400, height:900 } });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  const txt = (sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => (e.innerText || e.textContent).replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const vis = sel => p.evaluate(sel => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none'; }, sel);
  const conta = id => p.evaluate(id => { const c = gs().contas.find(x => x.id === id); return c ? `${statusConta(c)}|${saldoConta(c)}|${(c.pags || []).length}|${c.valorPago ?? ''}` : 'excluída'; }, id);
  const lancs = id => p.evaluate(id => gs().lancs.filter(l => l.refContaId === id).map(l => `${l.desc}=${l.valor}@${l.data}${l.caixaId ? '+' + l.caixaNome : ''}`).join(' ; '), id);
  const linha = desc => p.evaluate(desc => { const tr = [...document.querySelectorAll('#cp-tbody tr.cp-clic')].find(t => t.querySelector('.cp-abrir')?.textContent === desc);
    return tr ? [...tr.cells].map(td => td.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' # ') : 'sem linha'; }, desc);
  const menu = desc => p.evaluate(desc => { const tr = [...document.querySelectorAll('#cp-tbody tr.cp-clic')].find(t => t.querySelector('.cp-abrir')?.textContent === desc);
    return tr ? [...tr.querySelectorAll('.cp-acoes-lista button')].map(x => x.textContent).join(',') : 'sem linha'; }, desc);
  const kpis = () => p.evaluate(() => ['ck-total', 'ck-pend', 'ck-pago', 'ck-venc'].map(id => document.getElementById(id).textContent).join(' / '));
  await p.evaluate(() => { irPagina('contas'); document.getElementById('cp-fil-mes').value = ''; renderContas(); });
  const kAntes = await kpis();

  // ══ 1. Pagar menos do que o valor: a escolha começa em "baixa parcial" ══
  await p.evaluate(() => pagarConta('luz'));
  eq('modal abre com o valor da conta, sem escolha', `${await p.inputValue('#pg-valor')}|${await vis('#pg-modo')}|${await txt('#pg-btn')}|${await vis('#pg-parciais')}`, '200|false|✓ Confirmar Pagamento|false');
  eq('no topo, "Pagar tudo" marcado, com o valor que quita', `${await p.evaluate(() => quantoPagamento())}|${await txt('#pg-q-tudo-tit')}|${await txt('#pg-q-tudo')}`, 'tudo|Pagar tudo|R$ 200,00 · quita a conta');
  await p.fill('#pg-valor', '80');
  eq('valor menor: pergunta como registrar, já em "baixa parcial"', `${await vis('#pg-modo')}|${await p.evaluate(() => modoPagamento())}|${await txt('#pg-op-parcial')}|${await txt('#pg-op-desconto')}|${await txt('#pg-btn')}`,
    'true|parcial|Fica como pago em parte: faltam R$ 120,00, que continuam em Contas a Pagar.|A conta fica paga, com R$ 120,00 de desconto.|Registrar baixa parcial');
  eq('e o topo passa para "Só uma parte" sozinho', await p.evaluate(() => quantoPagamento()), 'parte');
  await p.selectOption('#pg-caixa', 'bk'); await p.fill('#pg-obs', 'metade agora');
  await p.click('#pg-btn');
  eq('baixa parcial: a conta fica "Parcial", com R$ 120 em aberto', await conta('luz'), 'Parcial|120|1|');
  eq('o pagamento vira lançamento na data e na conta bancária', await lancs('luz'), 'Luz — 1º pagamento=80@2026-10-15+Itaú');
  eq('e sai do saldo do banco', await p.evaluate(() => gs().bancos[0].movs.filter(m => m.desc === 'Luz — 1º pagamento').map(m => m.val + m.tipo).join(',')), '80saida');

  // ══ 2. Na lista ══
  eq('linha: "Parcial", o que falta e o que já foi pago', await linha('Luz'), '2026-10-20 Vence em 5d # Luz # Conta # Moradia Energia # R$ 120,00 falta · de R$ 200,00 # R$ 80,00 pago último em 15/10/2026 🏦 Itaú # Parcial # ⋯');
  eq('menu: pagar o restante, nova baixa parcial e desfazer o último pagamento', await menu('Luz'), '✓ Pagar o restante,+ Nova baixa parcial,↩ Desfazer o último pagamento,✎ Editar,🔎 Detalhes e parcelas,✕ Excluir');
  const kDepois = await kpis();
  const num = s => parseFloat(s.replace(/[^\d,-]/g, '').replace(',', '.'));
  const [tA, pA, gA] = kAntes.split(' / ').map(num), [tD, pD, gD] = kDepois.split(' / ').map(num);
  eq('totais: o total não muda; R$ 80 saem de "a pagar" e entram em "pago"', `${(tD - tA).toFixed(2)}|${(pA - pD).toFixed(2)}|${(gD - gA).toFixed(2)}`, '0.00|80.00|80.00');
  await p.selectOption('#cp-fil-st', 'Parcial');
  eq('filtro "Pago em parte" mostra só a conta parcial', await p.evaluate(() => [...document.querySelectorAll('#cp-tbody .cp-abrir')].map(x => x.textContent).join(',')), 'Luz');
  await p.selectOption('#cp-fil-st', '');
  eq('compromissos e projeção contam só o que falta', await p.evaluate(() => compromissosFuturos(gs()).filter(x => x.refId === 'luz').map(x => x.valor).join(',')), '120');

  // ══ 3. Pagar o restante ══
  await p.evaluate(() => pagarConta('luz'));
  eq('segundo pagamento: mostra o que já foi pago e sugere o que falta, na mesma conta bancária', `${await txt('#pg-parciais')}|${await p.inputValue('#pg-valor')}|${await txt('#pg-btn')}|${await p.inputValue('#pg-caixa')}`, 'Já pago R$ 80,00 em 1 pagamento · falta R$ 120,00|120|✓ Pagar o restante|bk');
  eq('a escolha mostra o que falta e deixa pagar só mais uma parte', `${await p.evaluate(() => quantoPagamento())}|${await txt('#pg-q-tudo-tit')}|${await txt('#pg-q-tudo')}|${await txt('#m-pagar .pg-q:nth-child(2) b')}`, 'tudo|Tudo o que falta|R$ 120,00 · quita a conta|Só uma parte');
  await p.click('#pg-btn');
  eq('quitada: paga, com o total pago e os dois lançamentos', `${await conta('luz')}|${await lancs('luz')}`, 'Pago|0|2|200|Luz — 1º pagamento=80@2026-10-15+Itaú ; Luz — 2º pagamento (quitação)=120@2026-10-15+Itaú');
  await p.evaluate(() => abrirDetalhePagar('conta:luz'));
  eq('detalhe: os pagamentos da conta, cada um com desfazer', `${await txt('#cpd-corpo .cpd-bx')}|${await txt('#cpd-corpo .cpd-baixas + .cpd-tot')}`,
    '1º 15/10/2026 🏦 Itaú · metade agora R$ 80,00 ↩ Desfazer | 2º 15/10/2026 🏦 Itaú R$ 120,00 ↩ Desfazer|Pago: R$ 200,00 de R$ 200,00 Quitada ✓');

  // ══ 4. Desfazer: o último pagamento, depois um a um ══
  await p.evaluate(() => { closeM('m-cp-det'); desfazerPagamento('luz'); });
  eq('desfazer o pagamento de conta paga em partes: sai só o último', `${await conta('luz')}|${await lancs('luz')}`, 'Parcial|120|1||Luz — 1º pagamento=80@2026-10-15+Itaú');
  await p.evaluate(() => { const c = gs().contas.find(x => x.id === 'luz'); cpdDesfazerBaixa('luz', c.pags[0].id); });
  eq('desfeito o único pagamento: a conta volta a ficar em aberto, sem lançamento', `${await conta('luz')}|${await lancs('luz') || 'nenhum'}|${await p.evaluate(() => gs().bancos[0].movs.some(m => m.desc && m.desc.startsWith('Luz')))}`, 'Pendente|200|0||nenhum|false');

  // ══ 5. Quitar com desconto (a outra escolha) ══
  await p.evaluate(() => pagarConta('luz')); await p.fill('#pg-valor', '150'); await p.check('input[name="pg-modo"][value="desconto"]');
  eq('escolha "quitar com desconto" muda o botão', await txt('#pg-btn'), '✓ Quitar com desconto');
  await p.click('#pg-btn');
  eq('quitada com desconto: paga de uma vez, com um lançamento só', `${await conta('luz')}|${await lancs('luz')}`, 'Pago|0|0|150|Luz=150@2026-10-15');
  await p.evaluate(() => desfazerPagamento('luz'));
  eq('valor a mais continua sendo juros/multa', await p.evaluate(() => { pagarConta('luz'); document.getElementById('pg-valor').value = '230'; updPgDif();
    const r = [getComputedStyle(document.getElementById('pg-modo')).display, document.getElementById('pg-dif').textContent.trim()].join('|'); closeM('m-pagar'); return r; }), 'none|↑ R$ 30,00 a mais que o previsto (juros/multa)');

  // ══ 6. Conta vencida paga em parte: continua em atraso pelo que falta ══
  await p.evaluate(() => { pagarConta('al10'); document.getElementById('pg-valor').value = '500'; updPgDif(); confirmarPagamento(); });
  eq('aluguel vencido pago em parte: Parcial, com R$ 1.000 em aberto', await conta('al10'), 'Parcial|1000|1|');
  eq('a data continua em vermelho, com o atraso', await p.evaluate(() => { const tr = [...document.querySelectorAll('#cp-tbody tr.cp-clic')].find(t => t.dataset.chave === 'conta:al10');
    return getComputedStyle(tr.cells[0].querySelector('.mono')).color + '|' + tr.cells[0].textContent.replace(/\s+/g, ' ').trim(); }), 'rgb(255, 77, 109)|2026-10-05 Venceu há 10d');
  eq('entra em "vencidas" pelo que falta', await p.evaluate(() => pagaveis(gs()).filter(vencidoPagar).filter(x => x.conta && x.conta.id === 'al10').map(x => x.valor).join(',')), '1000');
  await p.evaluate(() => abrirDetalhePagar('conta:al10'));
  eq('detalhe: situação e valor', await p.evaluate(() => [...document.querySelectorAll('#cpd-corpo .cpd-info > div')].slice(1, 3).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' # ')),
    'VALOR R$ 1.500,00 pago R$ 500,00 · falta R$ 1.000,00 # SITUAÇÃO Parcial pago R$ 500,00 de R$ 1.500,00 · venceu há 10 dias');
  eq('rodapé do detalhe: nova baixa parcial e pagar o restante', await txt('#cpd-ft .btn'), '✕ Excluir | ✎ Editar | + Nova baixa parcial | ✓ Pagar o restante');
  await p.evaluate(() => closeM('m-cp-det'));

  // ══ 7. Conta com pagamento não se exclui ══
  await p.evaluate(() => delConta('al10'));
  eq('excluir conta paga em parte: travada, com desfazer o último pagamento', `${(await txt('#del-conta-aviso')).startsWith('🔒 Esta conta tem pagamento parcial (R$ 500,00 de R$ 1.500,00).')}|${await txt('#del-conta-opcoes .btn > div > div:first-child')}`, 'true|↩ Desfazer o último pagamento');
  await p.evaluate(() => { execDelConta('uma'); closeM('m-del-conta'); });
  eq('nem chamando a exclusão direto ela sai', await conta('al10'), 'Parcial|1000|1|');

  // ══ 8. Edição ══
  await p.evaluate(() => editConta('al10'));
  await p.evaluate(() => { setCpForma('cartao'); document.getElementById('cp-cc').value = 'cc1'; saveConta(); });
  eq('não passa para o cartão com pagamento já feito', `${await txt('#cp-err')}|${await conta('al10')}`, '⚠️ Esta conta já tem pagamento registrado (em partes): desfaça os pagamentos antes de lançá-la no cartão.|Parcial|1000|1|');
  await p.evaluate(() => { closeM('m-conta'); editConta('al10'); document.getElementById('cp-st').value = 'Pago'; document.getElementById('cp-data-pg').value = '2026-10-15'; document.getElementById('cp-caixa').value = 'bk'; saveConta(); });
  eq('marcar como paga pela edição registra o que falta', `${await conta('al10')}|${await lancs('al10')}`, 'Pago|0|2|1500|Aluguel — 1º pagamento=500@2026-10-15 ; Aluguel — 2º pagamento (quitação)=1000@2026-10-15+Itaú');
  await p.evaluate(() => { editConta('al10'); document.getElementById('cp-st').value = 'Pendente'; saveConta(); });
  eq('voltar para em aberto pela edição desfaz o pagamento que quitou', await conta('al10'), 'Parcial|1000|1|');
  await p.evaluate(() => { editConta('al10'); document.getElementById('cp-val').value = '450'; saveConta(); });
  eq('valor da conta menor que o já pago: fica quitada', await conta('al10'), 'Pago|0|1|500');

  // ══ 9. Recorrência: encerrar não apaga ocorrência futura paga em parte ══
  await p.evaluate(() => { const d = gs(); let f = d.contas.find(x => x.serieId === 'sAlug' && x.venc > today());
    if(!f){ f = { ...d.contas.find(x => x.id === 'al10'), id:'al11', venc:'2026-11-05', serieNum:11, status:'Pendente', dataPg:'', valorPago:null, valor:1500 }; delete f.pags; d.contas.push(f); }
    f.pags = [{ id:'px', data:'2026-10-15', valor:300, caixaId:'', caixaNome:'', obs:'' }]; ss(d); encerrarRecorrencia('sAlug', true); });
  eq('encerrar a recorrência mantém a futura paga em parte', await p.evaluate(() => gs().contas.filter(x => x.serieId === 'sAlug' && x.venc > today()).map(x => statusConta(x)).join(',')), 'Parcial');

  // ══ 10. Mais de uma baixa parcial: "Só uma parte" quantas vezes quiser ══
  await p.evaluate(() => { irPagina('contas'); renderContas(); pagarConta('luz'); });
  await p.fill('#pg-valor', '');
  eq('campo vazio em "Pagar tudo": sem aviso de juros', `${await vis('#pg-dif')}|${await txt('#pg-btn')}`, 'false|✓ Confirmar Pagamento');
  await p.check('input[name="pg-quanto"][value="parte"]');
  eq('"Só uma parte": valor em branco, à espera de quanto vai pagar', `${await p.inputValue('#pg-valor')}|${await txt('#pg-dif')}|${await txt('#pg-btn')}|${await vis('#pg-modo')}`,
    '|Digite quanto vai pagar agora. O que faltar de R$ 200,00 continua em aberto.|Registrar baixa parcial|false');
  await p.click('#pg-btn');
  eq('sem valor não registra nada', `${await conta('luz')}|${await vis('#m-pagar')}`, 'Pendente|200|0||true');
  await p.fill('#pg-valor', '50'); await p.click('#pg-btn');
  eq('1ª baixa parcial', await conta('luz'), 'Parcial|150|1|');

  // pelo detalhe: o rodapé oferece outra baixa parcial além de pagar o restante
  await p.evaluate(() => abrirDetalhePagar('conta:luz'));
  await p.locator('#cpd-ft button', { hasText:'Nova baixa parcial' }).click();
  eq('abre o pagamento em "Só uma parte", por cima do detalhe e com o cursor no valor', await p.evaluate(() => {
    const r = document.getElementById('pg-btn').getBoundingClientRect(), topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return [quantoPagamento(), document.getElementById('pg-valor').value, document.activeElement.id, topo && topo.id].join('|'); }), 'parte||pg-valor|pg-btn');
  eq('mostra o que já foi pago e o que falta', `${await txt('#pg-parciais')}|${await txt('#pg-q-tudo-tit')}|${await txt('#pg-q-tudo')}`, 'Já pago R$ 50,00 em 1 pagamento · falta R$ 150,00|Tudo o que falta|R$ 150,00 · quita a conta');
  await p.keyboard.type('30');
  eq('digitando: continua baixa parcial e diz quanto vai faltar', `${await txt('#pg-op-parcial')}|${await txt('#pg-btn')}`, 'Fica como pago em parte: faltam R$ 120,00, que continuam em Contas a Pagar.|Registrar baixa parcial');
  await p.setViewportSize({ width:1366, height:650 });
  eq('tela baixa (notebook): o botão de confirmar continua à vista', await p.evaluate(() => { const r = document.getElementById('pg-btn').getBoundingClientRect();
    const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.bottom <= innerHeight && !!topo && topo.id; }), 'pg-btn');
  await p.setViewportSize({ width:1400, height:900 });
  await p.click('#pg-btn');
  eq('2ª baixa parcial: continua Parcial, com dois lançamentos', `${await conta('luz')}|${await lancs('luz')}`, 'Parcial|120|2||Luz — 1º pagamento=50@2026-10-15 ; Luz — 2º pagamento=30@2026-10-15');
  eq('o detalhe atualiza com os dois pagamentos', await txt('#cpd-corpo .cpd-baixas + .cpd-tot'), 'Pago: R$ 80,00 de R$ 200,00 Falta: R$ 120,00');
  await p.evaluate(() => closeM('m-cp-det'));

  // pelo menu ⋯ da lista
  await p.click('tr.cp-clic[data-chave="conta:luz"] .cp-mais');
  await p.locator('#cp-acoes-pop button', { hasText:'Nova baixa parcial' }).click();
  eq('o menu ⋯ abre a terceira baixa parcial', `${await vis('#m-pagar')}|${await p.evaluate(() => quantoPagamento())}|${await p.inputValue('#pg-valor')}`, 'true|parte|');
  // pelo teclado as setas trocam a opção sem tirar o foco do grupo
  await p.focus('input[name="pg-quanto"][value="parte"]'); await p.keyboard.press('ArrowLeft');
  eq('seta: "Tudo o que falta" preenche o que falta, e o foco fica na escolha', `${await p.evaluate(() => quantoPagamento())}|${await p.inputValue('#pg-valor')}|${await p.evaluate(() => document.activeElement.name)}|${await txt('#pg-btn')}`, 'tudo|120|pg-quanto|✓ Pagar o restante');
  await p.keyboard.press('ArrowRight');
  eq('e "Só uma parte" volta a deixar o valor em branco', `${await p.evaluate(() => quantoPagamento())}|${await p.inputValue('#pg-valor')}`, 'parte|');
  await p.fill('#pg-valor', '120');
  eq('digitar tudo o que falta volta para "Tudo o que falta"', `${await p.evaluate(() => quantoPagamento())}|${await txt('#pg-btn')}`, 'tudo|✓ Pagar o restante');
  await p.click('#pg-btn');
  eq('o pagamento do que faltava quita a conta (3 pagamentos)', `${await conta('luz')}|${await lancs('luz')}`, 'Pago|0|3|200|Luz — 1º pagamento=50@2026-10-15 ; Luz — 2º pagamento=30@2026-10-15 ; Luz — 3º pagamento (quitação)=120@2026-10-15');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
