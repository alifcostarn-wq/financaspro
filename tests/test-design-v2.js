// Design v2 "Noite Clara": selo de parcela, linha do tempo do parcelamento e destaque na prévia — hoje = 2026-10-15
// Só aparência: confere que os elementos aparecem com os números certos, sem mexer em nenhum cálculo.
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
DATA.lancs = DATA.lancs || [];
DATA.lancs.push({ id:'nb3', data:'2026-10-14', desc:'Notebook (3/10)', tipo:'Despesa', valor:459.9, cat:'Casa', subcat:'', pago:'Pago', status:'ativo', ts:Date.parse('2026-10-14T10:00:00') });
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

  // ── 1. O bloco de estilo do design está carregado ──
  eq('bloco de estilo do design v2 presente', await p.evaluate(() => !!document.getElementById('design-v2')), true);
  eq('textos em Inter', await p.evaluate(() => getComputedStyle(document.body).fontFamily.startsWith('Inter')), true);
  eq('despesas em laranja no topo (vermelho fica para o urgente)', await p.evaluate(() => { const e = document.createElement('div'); e.className = 'kpi-val r'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; }), 'rgb(255, 148, 112)');

  // ── 2. Selo de parcela ──
  eq('seloParcela: número e barra proporcional', await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = seloParcela(3, 10, true);
    return d.textContent + '|' + d.querySelector('.parc-selo-barra s').style.width; }), '3/10|30%');
  eq('seloParcela: última parcela fica verde', await p.evaluate(() => seloParcela(6, 6, true).includes('parc-selo ult')), true);
  eq('seloParcela: conta não parcelada não ganha selo', await p.evaluate(() => [seloParcela(1, 1, true), seloParcela(0, 5, true)].join('')), '');
  eq('seloParcelaDaDesc: lê "(3/10)" e "parcela 3/10"', await p.evaluate(() => [seloParcelaDaDesc('Notebook (3/10)'), seloParcelaDaDesc('Empréstimo — parcela 2/12'), seloParcelaDaDesc('Mercado')]
    .map(h => (h.match(/data-n="([^"]+)"/) || [,'—'])[1]).join(',')), '3/10,2/12,—');

  await p.evaluate(() => irPagina('contas')); await p.waitForTimeout(200);
  eq('Contas a Pagar: selo com número e barra na Geladeira 2/4', await p.evaluate(() => { const tr = [...document.querySelectorAll('#cp-tbody tr')].find(t => t.textContent.includes('Geladeira (2/4)'));
    const s = tr && tr.querySelector('.parc-selo'); return s ? s.textContent + '|' + s.querySelector('s').style.width : 'sem selo'; }), '2/4|50%');

  await p.evaluate(() => irPagina('lanc')); await p.waitForTimeout(200);
  eq('Lançamentos: selo sob a descrição, sem repetir o número no texto', await p.evaluate(() => { const tr = document.querySelector('#l-tbody tr[data-id="nb3"]');
    const s = tr && tr.querySelector('.parc-selo'); return s ? s.dataset.n + '|' + s.textContent.trim() + '|' + s.querySelector('s').style.width : 'sem selo'; }), '3/10||30%');

  await p.evaluate(() => irPagina('dash')); await p.waitForTimeout(200);
  eq('Dashboard: selo nos últimos lançamentos', await p.evaluate(() => { const s = document.querySelector('#dash-ultimos .parc-selo'); return s ? s.dataset.n : 'sem selo'; }), '3/10');

  // ── 3. Detalhe do parcelamento: linha do tempo ──
  await p.evaluate(() => irPagina('contas'));
  await p.locator('#cp-tbody tr.cp-clic', { hasText:'Geladeira (2/4)' }).first().locator('td').nth(3).click();
  await p.waitForTimeout(300);
  eq('linha do tempo: um trecho por parcela (paga, próxima, em aberto)', await p.evaluate(() => [...document.querySelectorAll('#cpd-corpo .cpd-tempo i')].map(i => i.className.replace(' atual', '*') || 'aberta').join(',')),
    'paga,prox*,aberta,aberta');
  eq('linha do tempo: descrição acessível', await p.evaluate(() => document.querySelector('#cpd-corpo .cpd-tempo').getAttribute('aria-label')), 'Linha do tempo: 1 de 4 parcelas pagas');
  eq('o progresso em texto continua igual', await p.evaluate(() => document.querySelector('#cpd-corpo .cpd-prog span').textContent), '25% pago · 1 de 4 parcelas');
  await p.evaluate(() => closeM('m-cp-det'));

  // ── 4. Nova conta parcelada: destaque e parcelas que já venceram ──
  await p.evaluate(() => { openM('m-conta'); setCpTipo('parcelada');
    document.getElementById('cp-val').value = '4599'; document.getElementById('cp-parc').value = '10'; document.getElementById('cp-venc').value = '2026-08-08'; updCpPreview(); });
  await p.waitForTimeout(200);
  eq('prévia: valor de cada parcela em destaque', await p.evaluate(() => document.querySelector('#cp-preview-body .cp-pl-destaque b').textContent), '10 × R$ 459,90');
  eq('prévia: período e quantas já venceram', await p.evaluate(() => document.querySelector('#cp-preview-body .cp-pl-destaque span').textContent), 'Ago/2026 → Mai/2027 · 3 já venceram');
  eq('prévia: as parcelas vencidas ficam marcadas', await p.evaluate(() => [...document.querySelectorAll('#cp-preview-body .cp-pl-lin')].map(l => l.classList.contains('passou') ? 'v' : '·').join('')), 'vvv·······');
  await p.evaluate(() => { document.getElementById('cp-venc').value = '2026-11-08'; updCpPreview(); });
  eq('prévia: datas futuras não são marcadas', await p.evaluate(() => document.querySelectorAll('#cp-preview-body .cp-pl-lin.passou').length + '|' + document.querySelector('#cp-preview-body .cp-pl-destaque span').textContent), '0|Nov/2026 → Ago/2027');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
