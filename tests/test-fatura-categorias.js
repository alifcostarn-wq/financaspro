// Baixa da fatura: cada compra do cartão conta na categoria dela (hoje = 2026-10-27)
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-cartao.js')));
// Fatura de setembro paga ANTES desta versão: um lançamento só, na categoria do pagamento
Object.assign(DATA.ccs[0].faturas[0], { gerarLanc:true, cat:'Serviços & Financeiro', caixaId:'bk', caixaNome:'Itaú' });
DATA.lancs = [{ id:'lf9', data:'2026-09-09', tipo:'Despesa', cat:'Serviços & Financeiro', subcat:'', desc:'Fatura Nubank — Setembro/2026', valor:150,
  caixaId:'bk', caixaNome:'Itaú', pago:'Pago', ts:9, status:'ativo', origem:'fatura', refFaturaId:'f9', refCcId:'cc1' }];
DATA.bancos[0].movs = [{ id:'mf9', data:'2026-09-09', val:150, desc:'Fatura Nubank — Setembro/2026', cat:'Serviços & Financeiro', forma:'Lançamento', tipo:'saida', refLancId:'lf9', ts:9 }];
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{ width:1440, height:1000 } });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-10-27T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);

  const r = await p.evaluate(() => {
    const o = {}, $ = i => document.getElementById(i), abs = m => 2026 * 12 + m;
    const vis = id => $(id) && getComputedStyle($(id)).display !== 'none';
    const cats = (l) => Object.entries(l.reduce((m, x) => { m[x.cat] = +((m[x.cat] || 0) + x.valor).toFixed(2); return m; }, {})).sort().map(x => x.join('=')).join(' ');
    const rc = (m, view) => cats(lancsRC(gs(), abs(m), abs(m), 'Despesa', false, view || 'previsto'));
    const orc = m => consolidarOrcamento(gs(), m, 2026, false).cats.filter(g => g.real).map(g => g.cat + '=' + g.real).sort().join(' ');
    const demo = (m, compr) => dadosDemoFluxo(calcularFluxo(gs(), [{ de:`2026-${String(m + 1).padStart(2, '0')}-01`, ate:fimDoMes(2026, m), label:'x' }], !compr, compr).linhas).sai.map(g => g.nome + '=' + g.tot).sort().join(' ');
    const mL = l => l.map(p => `${p.cat}:${p.valor}`).join(' ');

    // fatura já paga em versão anterior: classificada na hora, sem regravar
    const antes = localStorage.getItem('fpro_v2');
    o.antiga = rc(8) + '|' + orc(8) + '|' + demo(8);
    o.semGravar = localStorage.getItem('fpro_v2') === antes;

    // regras do rateio
    const it = [['A', 33.33], ['B', 33.33], ['C', 33.34]].map(([cat, valor]) => ({ g:{ cat, desc:cat }, valor, num:1, total:1 }));
    o.exato = mL(ratearFatura(it, 100, 'Z'));
    o.juros = mL(ratearFatura(it, 110.5, 'Z'));
    const men = ratearFatura(it, 50.01, 'Z');
    o.menor = men.length + '|' + +men.reduce((a, x) => a + x.valor, 0).toFixed(2);
    o.vazia = mL(ratearFatura([], 80, 'Z'));

    // pagar a fatura de outubro: 100 Alimentação + 200 Lazer (1/3 do fone)
    const saldoAntes = calcSaldoAte('2026-12-31', { somentePagos:true });
    pagarFatura('cc1', 9, 2026);
    o.modal = $('pf-val').value + '|' + vis('pf-cat-fg') + '|' + [...$('pf-cats').querySelectorAll('.l-fat-cats span')].map(e => e.textContent.replace(/\s+/g, ' ')).join(';');
    $('pf-val').value = '330'; $('pf-val').oninput(); 
    o.modalMais = vis('pf-cat-fg') + '|' + $('pf-cat-lbl').textContent.replace(/\s/g, ' ');
    $('pf-val').value = '300'; $('pf-val').oninput();
    $('pf-caixa').value = 'bk'; savePagFat();
    const lf = gs().lancs.filter(l => l.origem === 'fatura' && l.data.startsWith('2026-10'));
    o.umLanc = lf.length + '|' + lf[0].valor + '|' + gs().bancos[0].movs.filter(m => m.refLancId === lf[0].id).length;
    o.saldo = +(saldoAntes - calcSaldoAte('2026-12-31', { somentePagos:true })).toFixed(2);
    o.rel = rc(9, 'realizado'); o.orc = orc(9); o.demo = demo(9);
    o.dre = Object.entries(getCashFlowForMonth(gs(), 9).desCats).map(x => x.join('=')).sort().join(' ');
    o.despPess = cats(despesasDoPeriodo(gs(), janelaDespesas(1, 9, 2026), false));
    // com o cartão ligado continua contando uma vez só
    o.comCartao = +lancsRC(gs(), abs(9), abs(9), 'Despesa', true, 'previsto').reduce((a, l) => a + l.valor, 0).toFixed(2);
    // fatura em aberto na projeção também vai pelas compras (novembro: 200 Saúde + 200 Lazer + 90 Alimentação + 50 Transporte)
    o.proj = demo(10, true);

    // telas
    go('lanc'); $('l-fil-ano') && ($('l-fil-ano').value = '2026'); if($('l-fil-mes')) $('l-fil-mes').value = '9'; renderLanc();
    const tr = $('l-tbody').querySelector(`tr[data-id="${lf[0].id}"]`);
    o.linha = tr.cells[3].textContent.trim() + '|' + [...tr.querySelectorAll('.l-fat-cats span')].map(e => e.textContent).join(';');
    o.pag = pagaveis(gs()).filter(x => x.tipo === 'fatura' && x.fatId).map(x => rotuloPartes(x.partes)).join('|');
    o.banco = movimentacoesDaConta(gs().bancos[0], gs()).map(m => rotuloPartes(m.partes)).join('|');
    // desfazer remove tudo
    desfazerPagFat('cc1', gs().ccs[0].faturas.find(f => f.mes === 9).id);
    o.desfez = rc(9) + '|' + calcSaldoAte('2026-12-31', { somentePagos:true });
    return o;
  });
  eq('fatura paga antes: relatório, orçamento e fluxo pela compra', r.antiga, 'Lazer=150|Lazer=150|Lazer=150');
  eq('nada é regravado nos dados', r.semGravar, 'true');
  eq('valor igual ao das compras', r.exato, 'A:33.33 B:33.33 C:33.34');
  eq('pagou a mais: a sobra vai para a categoria da diferença', r.juros, 'A:33.33 B:33.33 C:33.34 Z:10.5');
  eq('pagou a menos: proporcional, sem perder centavo', r.menor, '3|50.01');
  eq('sem compras: categoria do pagamento', r.vazia, 'Z:80');
  eq('modal: mostra as categorias e não pede categoria', r.modal.replace(/\s/g, ' '), '300|false|Lazer R$ 200,00;Alimentação R$ 100,00');
  eq('modal: só pede categoria para a diferença', r.modalMais, 'true|Categoria da diferença (R$ 30,00)');
  eq('continua um lançamento e uma linha no banco', r.umLanc, '1|300|1');
  eq('saldo cai só o valor pago', r.saldo, '300');
  const esp = 'Alimentação=100 Lazer=200';
  eq('relatórios por categoria', r.rel, esp); eq('orçamento', r.orc, esp); eq('demonstrativo do fluxo', r.demo, esp);
  eq('DRE', r.dre, esp); eq('despesas pessoais', r.despPess, esp);
  eq('compras no cartão ligado: sem contar em dobro', r.comCartao, '340');
  eq('fatura em aberto na projeção vai pelas compras', r.proj, 'Alimentação=90 Lazer=200 Saúde=200 Transporte=50');
  eq('Lançamentos: linha mostra as categorias', r.linha, '2 categorias|Lazer 200,00;Alimentação 100,00');
  eq('Contas a Pagar', r.pag, 'Lazer|2 categorias'); eq('Bancos', r.banco, 'Lazer|2 categorias');
  eq('desfazer o pagamento', r.desfez, '|4850');
  eq('sem erros na página', errs.join(' / '), '');
  T.forEach(t => console.log(`${t.ok ? '✓' : '✗'} ${t.n}${t.ok ? '' : `\n    obtido:   ${t.g}\n    esperado: ${t.e}`}`));
  const ok = T.filter(t => t.ok).length;
  console.log(`\n${ok}/${T.length} verificações passaram`);
  await b.close(); srv.fechar(); process.exit(ok === T.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
