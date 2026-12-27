// Dívidas: "Só registrar" (onde deve e quanto, sem criar parcelas) — hoje = 2026-10-15
// Já existem: Empréstimo Itaú (6 parcelas, deve R$ 1.600) e Renner (sem parcelas, R$ 64,22 por mês, deve R$ 522,09)
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [], avisos = [];
  const ctx = await b.newContext({ viewport:{ width:1400, height:900 } });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>{ avisos.push(d.message()); d.accept(); });
  await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  const txt = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const vis = id => p.evaluate(id => getComputedStyle(document.getElementById(id)).display !== 'none', id);
  const div = nome => p.evaluate(nome => { const x = gs().divs.find(x => x.nome === nome);
    return x ? `total ${x.total} · saldo ${x.saldo} · mensal ${x.mensal} · parcelas ${(x.parcelas || []).length} · registro ${x.registro}` : 'não existe'; }, nome);
  // o que não pode mudar com um registro: contas a pagar, compromissos do fluxo, lançamentos e parcela mensal
  const fora = () => p.evaluate(() => { const d = gs(), s = l => l.reduce((a, x) => a + x.valor, 0).toFixed(2), pg = pagaveis(d), c = compromissosFuturos(d);
    return `${pg.length}/${s(pg)} ${c.length}/${s(c)} ${d.lancs.length} ${document.getElementById('dv-mensal').textContent} ${document.getElementById('dv-pct').textContent}`; });
  const nova = async () => { await p.click('#page-dividas .topbar .btn-green'); };
  const salvar = () => p.click('#m-div .modal-ft .btn-green');

  // ── 1. Cadastrar só o registro ──
  await p.evaluate(() => irPagina('dividas'));
  const antes = await fora();
  await nova();
  eq('a janela abre em "Com parcelas", como antes', `${await vis('d-bloco-parc')}|${await vis('d-bloco-reg')}`, 'true|false');
  await p.click('#d-modo label:nth-child(2)');
  eq('"Só registrar" esconde os campos de parcela', `${await vis('d-bloco-parc')}|${await vis('d-bloco-reg')}`, 'false|true');
  await salvar();
  eq('sem o credor, avisa e não salva', `${await txt('#d-err')}|${await vis('m-div')}`, '⚠️ Informe para quem deve.|true');
  await p.fill('#d-nome', 'Tio João <b>'); await salvar();
  eq('sem o valor, avisa e não salva', `${await txt('#d-err')}|${await p.evaluate(() => gs().divs.length)}`, '⚠️ Informe quanto deve hoje.|2');
  await p.fill('#d-reg-hoje', '1500'); await p.fill('#d-reg-obs', 'Sem prazo combinado'); await salvar();
  eq('salva sem parcelas; valor original = o que deve hoje', await div('Tio João <b>'), 'total 1500 · saldo 1500 · mensal 0 · parcelas 0 · registro true');
  eq('aparece no bloco "Só registro", com o total', await txt('#dv-lista .dv-sec'), 'Só registro · R$ 1.500,00 sem parcelas, fora de Contas a Pagar');
  const card = await txt('[data-registro]');
  eq('cartão: credor, valor, data e observação; nada de parcelas', `${['Tio João <b>', 'R$ 1.500,00', 'atualizado em 15/10/2026', 'Sem prazo combinado'].every(x => card.includes(x))}|${/parcela/i.test(card)}`, 'true|false');
  eq('soma na dívida total e no saldo devedor', `${await txt('#dv-total')}|${await txt('#dv-saldo')}`, 'R$ 4.486,31|R$ 3.622,09');
  eq('contas a pagar, fluxo, lançamentos, pgto mensal e % do salário não mudam', await fora(), antes);

  // ── 2. Atualizar o valor ──
  await p.click('[data-registro] .btn-ghost');
  eq('"Atualizar" abre preenchida e sem a escolha do tipo', `${await txt('#m-div-titulo')}|${await vis('d-modo')}|${await p.inputValue('#d-nome')}|${await p.inputValue('#d-reg-hoje')}|${await p.inputValue('#d-reg-obs')}`,
    'Atualizar Dívida|false|Tio João <b>|1500|Sem prazo combinado');
  await p.fill('#d-reg-hoje', '900'); await salvar();
  eq('pagou uma parte: o saldo cai e o valor original fica', await div('Tio João <b>'), 'total 1500 · saldo 900 · mensal 0 · parcelas 0 · registro true');
  eq('o cartão mostra quanto já foi pago', (await txt('[data-registro] .dv-reg-val')).startsWith('R$ 900,00 de R$ 1.500,00 · R$ 600,00 já pago'), true);
  await p.click('[data-registro] .btn-ghost'); await p.fill('#d-reg-hoje', '1800'); await salvar();
  eq('a dívida cresceu: o valor original acompanha', await div('Tio João <b>'), 'total 1800 · saldo 1800 · mensal 0 · parcelas 0 · registro true');
  eq('continua uma dívida só, e nada mudou fora daqui', `${await p.evaluate(() => gs().divs.length)}|${await fora()}`, `3|${antes}`);

  // ── 3. Relatório de quitação ──
  await p.evaluate(() => { irPagina('rel'); tglRel('central', document.querySelector('#page-rel .tgl-central')); crAbrir('dividas'); });
  const rel = await txt('#cr-rel');
  eq('o registro não inventa data de quitação', `${rel.includes('1 só registro, sem parcelas')}|${/2036/.test(rel)}`, 'true|false');
  await p.evaluate(() => { const d = gs(); window._bk = JSON.stringify(d); d.divs = d.divs.filter(x => x.registro); ss(d); crAbrir('dividas'); });
  eq('só com registros: "sem previsão"', (await txt('#cr-rel')).includes('sem previsão · 1 só registro'), true);
  await p.evaluate(() => { ss(JSON.parse(window._bk)); irPagina('dividas'); });

  // ── 4. Quitar e excluir ──
  await p.click('[data-registro] .btn-ghost'); await p.fill('#d-reg-hoje', '0'); await salvar();
  eq('valor 0 = quitada', `${await txt('[data-registro] .badge')}|${await div('Tio João <b>')}`, 'Quitada|total 1800 · saldo 0 · mensal 0 · parcelas 0 · registro true');
  await p.click('[data-registro] .btn-red');
  eq('excluir pede confirmação e tira o bloco', `${avisos.length}|${await div('Tio João <b>')}|${await txt('#dv-lista .dv-sec')}`, '1|não existe|');

  // ── 5. O que já existia ──
  await nova();
  eq('a janela volta limpa e em "Com parcelas"', `${await txt('#m-div-titulo')}|${await vis('d-modo')}|${await vis('d-bloco-parc')}|${await p.inputValue('#d-nome')}`, 'Nova Dívida|true|true|');
  await p.fill('#d-nome', 'Loja'); await p.fill('#d-total', '300'); await p.selectOption('#d-nparc', '3'); await p.fill('#d-data1', '2026-11-10'); await salvar();
  eq('dívida com parcelas continua igual', await div('Loja'), 'total 300 · saldo 300 · mensal 100 · parcelas 3 · registro undefined');
  await p.evaluate(() => { const d = gs(); d.divs.push({ id:'ant', nome:'Banco Pan', total:1923.27, saldo:1923.27, mensal:0, juros:0, cor:'#e9c46a', pags:[], ts:3 }); ss(d); renderDividas(); });
  eq('dívida antiga sem parcelas e sem valor mensal vira registro na tela', await txt('[data-registro] .debt-hd span'), 'Banco Pan');
  await p.click('[data-registro] .btn-ghost'); await p.fill('#d-reg-hoje', '1000'); await salvar();
  eq('e atualizar mantém a cor que ela tinha', await p.evaluate(() => { const x = gs().divs.find(x => x.id === 'ant'); return `${x.saldo}|${x.cor}`; }), '1000|#e9c46a');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
