// Módulo Diagnóstico: resumo de para onde vai o dinheiro e recomendações priorizadas.
// Só lê os dados (nada é gravado) — hoje = 2026-10-15
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-rel.js')));
// uma assinatura que se repete todo mês, para a detecção de gastos recorrentes
['2026-06', '2026-07', '2026-08', '2026-09'].forEach((m, i) => DATA.lancs.push({ id:'sp' + i, data:m + '-12', tipo:'Despesa', cat:'Lazer', subcat:'Streaming',
  desc:'Spotify', valor:21.9, caixaId:'nb', caixaNome:'Nubank', pago:'Pago', obs:'', ts:9000 + i, status:'ativo' }));
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const abrir = async (data, vp) => {
    const ctx = await b.newContext({ viewport:vp || { width:1440, height:900 } });
    await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
    await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
      localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'Alif Costa',perfil:'admin',email:'a@b.c'}));
      localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data});
    const p = await ctx.newPage();
    p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
    await p.clock.setFixedTime(new Date('2026-10-15T15:00:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
    return p;
  };
  const p = await abrir(DATA);
  const antes = await p.evaluate(() => localStorage.getItem('fpro_v2'));

  // ── Menu e tela ──
  await p.click('#sidebar .nav-btn[onclick*="\'diag\'"]');
  eq('menu: item Diagnóstico abre a tela', await p.evaluate(() => _page + '|' + document.querySelector('#page-diag').classList.contains('active') + '|' + document.querySelector('.nav-btn.active').dataset.label), 'diag|true|Diagnóstico');
  eq('menu: logo abaixo de Relatórios', await p.evaluate(() => { const l = [...document.querySelectorAll('#sidebar .nav-btn')].map(b => b.dataset.label); return l.indexOf('Diagnóstico') - l.indexOf('Relatórios'); }), 1);
  eq('período padrão: 3 meses fechados', await p.evaluate(() => document.querySelector('#diag-per button.on').dataset.per + '|' + document.getElementById('diag-per-lbl').textContent), 'u3|Jul/26 a Set/26 · comparado com os 3 meses anteriores');
  eq('seções na tela', await p.evaluate(() => ['.dg-resumo', '.dg-recs', '#dg-cats', '#dg-regra', '#dg-cresc', '#dg-rec', '#dg-cartao', '#dg-contas'].map(s => !!document.querySelector('#diag-corpo ' + s)).join(',')), 'true,true,true,true,true,true,true,true');

  // ── Números: conferidos de forma independente, direto dos lançamentos ──
  const x = await p.evaluate(() => { const o = dadosDiagnostico(gs(), 'u3');
    return { mR:o.mR, mD:o.mD, mI:o.mI, mSobra:o.mSobra, D:o.D, somaCats:+o.cats.reduce((a, g) => a + g.total, 0).toFixed(2), somaSubs:o.cats.every(g => Math.abs(g.subs.reduce((a, s) => a + s.total, 0) - g.total) < 0.01),
      top:o.cats.slice(0, 3).map(g => g.nome).join(','), pctTot:+o.cats.reduce((a, g) => a + g.pctD, 0).toFixed(6), poup:o.poup.toFixed(2),
      recs:o.recs.map(r => r.prioridade), ordem:o.recs.map(r => r.ordem).join(','), eco:o.economiaMes,
      ecoMax:(() => { const m = {}; o.recs.filter(r => r.soma && r.economia > 0).forEach(r => { const k = r.chave || r.id; m[k] = Math.max(m[k] || 0, r.economia); }); return +Object.values(m).reduce((a, v) => a + v, 0).toFixed(2); })(),
      ids:o.recs.map(r => r.id).join(','), rec:o.rec.map(r => r.desc + ':' + r.mensal + ':' + r.assinatura).join('|'), venc:o.venc.length,
      vencRef:compromissosFuturos(gs()).filter(c => c.vencido).length, cart:o.cartao.parcMes.join(','), divM:o.dividas.mensal,
      estouro:o.estouro.map(e => e.cat + ':' + e.excesso).join(','), cresc:o.cresc.map(c => c.sub + ':' + c.delta).join(',') }; });
  const soma = (tipo, de, ate) => DATA.lancs.filter(l => l.tipo === tipo && l.data >= de && l.data <= ate && l.status !== 'cancelado').reduce((a, l) => a + l.valor, 0);
  eq('receita média = soma de jul–set ÷ 3', x.mR, +(soma('Receita', '2026-07-01', '2026-09-30') / 3).toFixed(2));
  eq('investido médio = aplicações de jul–set ÷ 3', x.mI, +(soma('Investimento', '2026-07-01', '2026-09-30') / 3).toFixed(2));
  eq('sobra = receita − despesa − investimento', x.mSobra, +(x.mR - x.mD - x.mI).toFixed(2));
  eq('as categorias somam a despesa do período', x.somaCats, x.D);
  eq('as subcategorias somam a categoria', x.somaSubs, true);
  eq('participações somam 100%', Math.round(x.pctTot), 100);
  eq('maiores categorias', x.top, 'Moradia,Alimentação,Educação');
  eq('taxa de poupança = (receita − despesa) ÷ receita', x.poup, ((x.mR - x.mD) / x.mR * 100).toFixed(2));
  eq('despesas com o cartão detalhado (as compras, não o pagamento da fatura)', await p.evaluate(() => dadosDiagnostico(gs(), 'u3').cats.some(g => g.nome === 'Eletrônicos')), true);
  eq('recomendações em ordem de prioridade e numeradas', x.recs.every((v, i, a) => !i || a[i - 1] <= v) + '|' + x.ordem, 'true|' + x.recs.map((_, i) => i + 1).join(','));
  eq('recomendações deste cenário', x.ids, 'vencidas,cresc-Casa-Sem subcategoria,meta-Lazer,meta-Alimentação,assinaturas,metas');
  eq('potencial de economia = soma sem contar duas vezes a mesma categoria', x.eco, x.ecoMax);
  eq('metas estouradas (média por mês)', x.estouro, 'Lazer:171.23,Alimentação:88.8');
  eq('o que mais cresceu', x.cresc, 'Sem subcategoria:300,Cinema / Teatro / Shows:189.33');
  eq('gastos que se repetem: conta recorrente e assinatura detectada', /^Aluguel:1500:false\|/.test(x.rec) + '|' + /Spotify:21.9:true/.test(x.rec), 'true|true');
  eq('não repete a compra parcelada como gasto fixo', /TV|Celular|Geladeira/.test(x.rec), false);
  eq('contas vencidas = as mesmas de Contas a Pagar', x.venc + '|' + x.vencRef, '4|4');
  eq('parcelas futuras do cartão (próximos 12 meses)', x.cart, '500,500,500,500,300,300,0,0,0,0,0,0');
  eq('parcelas de dívidas por mês', x.divM, 464.22);

  // ── Tela ──
  eq('frases do resumo', await p.evaluate(() => [...document.querySelectorAll('.dg-frases p')].length + '|' + document.querySelector('.dg-frases p').textContent.startsWith('Nos últimos 3 meses você recebeu')), '4|true');
  eq('percentuais com vírgula', await p.evaluate(() => /\(\d+,\d%\)/.test(document.querySelectorAll('.dg-frases p')[1].textContent)), true);
  eq('cartões de recomendação com prioridade e economia', await p.evaluate(() => { const r = document.querySelector('.dg-rec'); return document.querySelectorAll('.dg-rec').length + '|' + r.querySelector('.dg-tag').textContent + '|' + !!r.querySelector('.dg-rec-eco b'); }), '6|Urgente|true');
  eq('potencial de economia no topo', await p.evaluate(() => document.querySelector('#dg-eco b').textContent), await p.evaluate(e => fmtR(e) + '/mês', x.eco));
  eq('botão da recomendação leva para a tela certa', await p.evaluate(() => { document.querySelector('.dg-rec[data-id="vencidas"] button').click(); const r = _page; irPagina('diag'); return r; }), 'contas');
  eq('categoria abre as subcategorias', await p.evaluate(() => { document.querySelector('#dg-cats .dg-cat-hd').click(); return document.querySelectorAll('#dg-cats .dg-sub').length + '|' + document.querySelector('#dg-cats .dg-cat-hd').getAttribute('aria-expanded'); }), '2|true');
  eq('e fecha de novo', await p.evaluate(() => { document.querySelector('#dg-cats .dg-cat-hd').click(); return document.querySelectorAll('#dg-cats .dg-sub').length; }), 0);
  eq('regra 50/30/20: três medidores', await p.evaluate(() => [...document.querySelectorAll('.dg-regra b')].map(b => b.textContent).join(',')), 'Necessidades,Desejos,Investimentos');

  // ── Períodos ──
  eq('mês passado', await p.evaluate(() => { setDiagPer('u1'); return document.getElementById('diag-per-lbl').textContent + '|' + document.querySelector('#diag-per button.on').textContent; }), 'Setembro/2026 · comparado com o mês anterior|Mês passado');
  eq('mês passado: valores do mês, sem "/mês"', await p.evaluate(() => { const o = dadosDiagnostico(gs(), 'u1'); return (o.mR === o.R) + '|' + !document.querySelector('#dg-k-rec small'); }), 'true|true');
  eq('12 meses: média dos 12 meses fechados', await p.evaluate(() => { setDiagPer('u12'); const o = dadosDiagnostico(gs(), 'u12'); return o.p.n + '|' + o.mR.toFixed(2) + '|' + (o.R / 12).toFixed(2); }).then(s => { const [n, a, b] = s.split('|'); return n + '|' + (a === b); }), '12|true');
  eq('este mês: mês em andamento', await p.evaluate(() => { setDiagPer('mes'); return document.getElementById('diag-per-lbl').textContent; }), 'Outubro/2026 (mês em andamento) · comparado com o mês anterior');

  // ── Só leitura ──
  eq('nada foi gravado', await p.evaluate(a => localStorage.getItem('fpro_v2') === a, antes), true);

  // ── Sem dados ──
  const pv = await abrir({ ...require('./dados-pagar.js'), lancs:[], contas:[], ccs:[], divs:[] });
  await pv.evaluate(() => irPagina('diag'));
  eq('sem lançamentos: mensagem simples, sem erro', await pv.evaluate(() => document.querySelector('.dg-frases p').textContent), 'Ainda não há lançamentos neste período. Registre suas receitas e despesas para ver o diagnóstico.');

  // ── Celular ──
  const pc = await abrir(DATA, { width:390, height:844 });
  await pc.evaluate(() => irPagina('diag'));
  eq('celular: sem rolagem lateral', await pc.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  eq('celular: indicadores em 2 colunas e cartões empilhados', await pc.evaluate(() => getComputedStyle(document.querySelector('.dg-kpis')).gridTemplateColumns.split(' ').length + '|' + getComputedStyle(document.querySelector('.dg-grade')).gridTemplateColumns.split(' ').length), '2|1');

  // ── Tema claro ──
  eq('tema claro: renderiza', await p.evaluate(() => { toggleTheme(); irPagina('diag'); const ok = document.body.classList.contains('theme-light') && !!document.querySelector('.dg-rec'); toggleTheme(); return ok; }), true);

  eq('sem erros de página', errs.join(' | '), '');
  await b.close(); srv.close && srv.close();
  T.forEach(t => console.log(`${t.ok ? '✓' : '✗'} ${t.n}${t.ok ? '' : `\n    obtido:   ${t.g}\n    esperado: ${t.e}`}`));
  const ok = T.filter(t => t.ok).length;
  console.log(`\n${ok}/${T.length} verificações passaram`);
  process.exit(ok === T.length ? 0 : 1);
})();
