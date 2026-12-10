// Investimentos › Desafios de poupança (hoje = 2026-10-28): dados próprios, sem mexer em saldos nem nos cálculos
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = require('./dados-aba-invest.js');
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
const R = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits:2, maximumFractionDigits:2 });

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
  await p.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  const txt = (sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
  const vis = id => p.evaluate(id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && !!e.getClientRects().length; }, id);
  // tudo o que os cálculos usam, para conferir que nada muda
  const base = () => p.evaluate(() => { const d = gs(); const { desafios, ...resto } = d; return JSON.stringify(resto); });

  // ── 1. As contas de cada tipo ──
  eq('52 semanas (R$ 1): 1, 2… 52 = R$ 1.378', await p.evaluate(() => { const c = dzCasas({ tipo:'s52', base:1 }); return [c.length, c[0].v, c[51].v, dzSituacao({ tipo:'s52', base:1, inicio:'2026-01-01' }).total].join('|'); }), '52|1|52|1378');
  eq('52 semanas invertido: começa no maior', await p.evaluate(() => dzCasas({ tipo:'s52i', base:2 }).filter((c, i) => i === 0 || i === 51).map(c => c.v).join('|')), '104|2');
  eq('365 dias (R$ 0,05): R$ 3.339,75', await p.evaluate(() => { const s = dzSituacao({ tipo:'d365', base:0.05, inicio:'2026-01-01' }); return [s.n, s.casas[364].v, s.total].join('|'); }), '365|18.25|3339.75');
  eq('100 envelopes (R$ 1): R$ 5.050, sem calendário', await p.evaluate(() => { const s = dzSituacao({ tipo:'env', base:1, qtd:100, inicio:'2026-01-01' }); return [s.total, s.agenda, s.fim].join('|'); }), '5050|false|');
  eq('meta: R$ 1.000 em 3 partes iguais, o centavo que sobra vai no último', await p.evaluate(() => dzCasas({ tipo:'meta', meta:1000, qtd:3 }).map(c => c.v).join('|')), '333.33|333.33|333.34');
  eq('calendário: semana, dia e mês de cada depósito', await p.evaluate(() => [dzDataCasa({ tipo:'s52', inicio:'2026-01-05' }, 3), dzDataCasa({ tipo:'d365', inicio:'2026-12-31' }, 2), dzDataCasa({ tipo:'meta', freq:'mes', inicio:'2026-01-15' }, 3),
    dzIdx({ tipo:'meta', freq:'mes', inicio:'2026-01-15' }, '2026-03-14'), dzIdx({ tipo:'meta', freq:'mes', inicio:'2026-01-15' }, '2026-03-15')].join('|')), '2026-01-19|2027-01-01|2026-03-15|1|2');

  // ── 2. A aba dentro de Investimentos ──
  await p.evaluate(() => irPagina('invest'));
  eq('Investimentos abre na Carteira', `${await vis('inv-v-carteira')}|${await vis('inv-v-desafios')}|${await vis('inv-ctrl-carteira')}`, 'true|false|true');
  const kpisAntes = await txt('#ik-valor, #ik-aplic, #ik-rend, #ik-mes');
  const dadosAntes = await base();
  await p.click('#inv-t-desafios');
  eq('aba Desafios: mostra os desafios e troca os botões do topo', `${await vis('inv-v-carteira')}|${await vis('inv-v-desafios')}|${await vis('inv-ctrl-desafios')}|${await vis('inv-ctrl-carteira')}|${await p.getAttribute('#inv-t-desafios', 'aria-selected')}`, 'false|true|true|false|true');
  eq('sem desafio: cinco modelos para escolher', await p.evaluate(() => [...document.querySelectorAll('#dz-modelos .dz-mod')].map(b => b.dataset.tipo).join(',')), 's52,s52i,d365,env,meta');
  eq('modelo das 52 semanas mostra quanto junta', await txt('#dz-modelos .dz-mod[data-tipo="s52"] .t'), 'ex.: R$ 1.378,00 no final');
  eq('números vazios', await txt('#dzk-guard, #dzk-ativos, #dzk-seq'), 'R$ 0,00 | 0 | —');

  // ── 3. Criar pelo formulário ──
  await p.click('#dz-modelos .dz-mod[data-tipo="s52"]');
  eq('formulário abre no tipo escolhido', await p.evaluate(() => document.querySelector('#dzf-tipos [aria-checked="true"]').dataset.tipo + '|' + document.getElementById('dzf-nome').value), 's52|Desafio das 52 semanas');
  await p.fill('#dzf-base', '2'); await p.fill('#dzf-ini', '2026-10-01'); await p.dispatchEvent('#dzf-ini', 'change');
  eq('prévia: total, faixa e fim', await txt('#dzf-previa'), 'No final você terá R$ 2.756,0052 depósitos de R$ 2,00 a R$ 104,00 · um por semana · termina em 23/09/2027');
  await p.fill('#dzf-base', '0');
  await p.click('#dzf-ok');
  eq('valor zero não salva', await txt('#dzf-err') + '|' + await p.evaluate(() => desafiosDe(gs()).length), 'Informe um valor maior que zero.|0');
  await p.fill('#dzf-base', '2'); await p.click('#dzf-ok');
  const id = await p.evaluate(() => desafiosDe(gs())[0].id);
  eq('salvo em d.desafios', await p.evaluate(() => { const z = gs().desafios[0]; return [z.tipo, z.nome, z.base, z.inicio, Object.keys(z.marcados).length].join('|'); }), 's52|Desafio das 52 semanas|2|2026-10-01|0');
  eq('cartão: 52 casas, a semana 4 é a atual e as 3 anteriores ficaram para trás', await p.evaluate(id => { const c = document.getElementById('dz-' + id);
    return [c.querySelectorAll('.dz-c').length, c.querySelector('.dz-c.agora').dataset.n, [...c.querySelectorAll('.dz-c.atras')].map(e => e.dataset.n).join(',')].join('|'); }, id), '52|4|1,2,3');
  eq('chip: atrasado 4 depósitos', await txt(`#dz-${id} .dz-chip.ruim`), '⏰ faltam 4 depósitos para ficar em dia');
  eq('próximo depósito', await txt(`#dz-${id} .dz-prox > span`), 'Próximo: Semana 1 · R$ 2,00 · era para 01/10/2026 · para ficar em dia: R$ 20,00');

  // ── 4. Marcar depósitos ──
  await p.click(`#dz-${id} .dz-prox .btn`);
  eq('"Guardei" marca a semana 1 com a data de hoje', await p.evaluate(() => JSON.stringify(gs().desafios[0].marcados)), '{"1":"2026-10-28"}');
  eq('progresso e conquista do primeiro depósito', await txt(`#dz-${id} .dz-guard, #dz-${id} .dz-pct`) + ' # ' + await txt(`#dz-${id} .dz-bdg.on`), 'R$ 2,00 | 0,1% # 🌱Primeiro depósito');
  eq('comemora a conquista', await p.evaluate(() => document.getElementById('dz-festa').textContent.includes('Nova conquista: Primeiro depósito')), true);
  for(const n of [2, 3, 4]) await p.click(`#dz-${id} .dz-c[data-n="${n}"]`);
  eq('quatro marcados: em dia', await txt(`#dz-${id} .dz-chip.bom`), '✅ em dia');
  await p.click(`#dz-${id} .dz-c[data-n="5"]`);
  eq('cinco: adiantado e conquista 🚀', await txt(`#dz-${id} .dz-chip.bom`) + '|' + await p.evaluate(() => !!gs().desafios[0].conq.adiant), '✅ adiantado 1 depósito|true');
  await p.click(`#dz-${id} .dz-c[data-n="5"]`);
  eq('clicar de novo desmarca; a conquista ganha fica', await p.evaluate(() => Object.keys(gs().desafios[0].marcados).join(',') + '|' + !!gs().desafios[0].conq.adiant), '1,2,3,4|true');
  eq('números do topo', await txt('#dzk-guard, #dzk-ativos'), `${R(20)} | 1`);

  // ── 5. Sequência ──
  await p.evaluate(() => { const d = gs(); d.desafios[0].marcados = { 1:'2026-10-02', 2:'2026-10-09', 3:'2026-10-16', 4:'2026-10-27' }; ss(d); renderDesafios(); });
  eq('uma marcação em cada semana: 4 semanas seguidas', await p.evaluate(() => dzSituacao(gs().desafios[0]).seq) + '|' + await txt(`#dz-${id} .dz-chip.fogo`), '4|🔥 4 semanas seguidas');
  eq('conquista de 4 semanas aparece', await p.evaluate(id => [...document.querySelectorAll(`#dz-${id} .dz-bdg.on`)].some(e => e.textContent.includes('4 semanas seguidas')), id), true);
  await p.evaluate(() => { const d = gs(); d.desafios[0].marcados = { 1:'2026-10-02', 2:'2026-10-09' }; ss(d); });
  eq('pulou uma semana (e nada nesta): a sequência zera; o recorde fica', await p.evaluate(() => { const s = dzSituacao(gs().desafios[0]); return s.seq + '|' + s.melhorSeq; }), '0|2');
  await p.evaluate(() => { const d = gs(); d.desafios[0].marcados = { 1:'2026-10-15', 2:'2026-10-22' }; ss(d); });
  eq('depositou na semana passada e ainda não nesta: a sequência continua viva', await p.evaluate(() => dzSituacao(gs().desafios[0]).seq), 2);

  // ── 6. Nada muda nos cálculos ──
  await p.click('#inv-t-carteira');
  eq('Carteira: os quatro números continuam iguais', await txt('#ik-valor, #ik-aplic, #ik-rend, #ik-mes'), kpisAntes);
  eq('nenhum outro dado salvo mudou (lançamentos, contas, investimentos…)', await base() === dadosAntes, true);
  eq('contador de desafios ativos na aba', await txt('#inv-t-desafios-n'), '1');

  // ── 7. Envelopes, meta mensal, editar e excluir ──
  await p.click('#inv-t-desafios');
  await p.click('#inv-ctrl-desafios .btn');
  await p.click('#dzf-tipos [data-tipo="env"]');
  eq('envelopes: campos próprios', `${await vis('dzf-qtd-fg')}|${await vis('dzf-meta-fg')}|${await p.inputValue('#dzf-qtd')}|${await p.inputValue('#dzf-nome')}`, 'true|false|100|Desafio dos envelopes');
  await p.fill('#dzf-qtd', '20'); await p.click('#dzf-ok');
  const idE = await p.evaluate(() => gs().desafios[1].id);
  await p.click(`#dz-${idE} .dz-prox .btn`);
  eq('sortear: destaca um envelope ainda livre', await p.evaluate(id => { const c = document.querySelector(`#dz-${id} .dz-c.agora`); return !!c && !c.classList.contains('ok'); }, idE), true);
  await p.click('#inv-ctrl-desafios .btn'); await p.click('#dzf-tipos [data-tipo="meta"]');
  await p.fill('#dzf-meta', '3000'); await p.fill('#dzf-qtd', '12'); await p.selectOption('#dzf-freq', 'mes'); await p.fill('#dzf-ini', '2026-09-10'); await p.dispatchEvent('#dzf-ini', 'change');
  eq('meta: prévia em parcelas iguais por mês', await txt('#dzf-previa'), 'No final você terá R$ 3.000,0012 depósitos de R$ 250,00 · um por mês · termina em 10/08/2027');
  await p.click('#dzf-ok');
  const idM = await p.evaluate(() => gs().desafios[2].id);
  eq('meta mensal: o mês atual é o 2º depósito', await p.evaluate(id => document.querySelector(`#dz-${id} .dz-c.agora`).dataset.n, idM), '2');
  await p.click(`#dz-${idM} .dz-acoes .btn:first-child`);
  eq('editar: tipo travado', await p.evaluate(() => [...document.querySelectorAll('#dzf-tipos .dzf-tipo')].every(b => b.disabled)), true);
  await p.fill('#dzf-nome', 'Viagem'); await p.fill('#dzf-qtd', '6'); await p.click('#dzf-ok');
  eq('editado: nome e parcelas novas', await p.evaluate(() => { const z = gs().desafios[2]; return z.nome + '|' + dzCasas(z).map(c => c.v)[0]; }) + '|' + await txt(`#dz-${idM} .dz-tit h2`), 'Viagem|500|Viagem');
  await p.click(`#dz-${idE} .dz-acoes .btn:last-child`);
  eq('excluir (confirmado)', await p.evaluate(() => gs().desafios.map(z => z.tipo).join(',')), 's52,meta');
  eq('365 dias: grade compacta', await p.evaluate(() => { const d = gs(); d.desafios.push({ id:'x365', tipo:'d365', nome:'365', base:0.05, inicio:'2026-10-01', marcados:{} }); ss(d); renderDesafios();
    const c = document.getElementById('dz-x365'); return c.querySelector('.dz-grade').classList.contains('mini') + '|' + c.querySelectorAll('.dz-c').length + '|' + c.querySelector('.dz-c.agora').dataset.n; }), 'true|365|28');
  eq('backup: os desafios vão junto no JSON exportado', await p.evaluate(() => 'desafios' in gs()), true);

  // ── 8. Concluir e celular ──
  await p.evaluate(() => { const d = gs(); const z = d.desafios[1]; z.marcados = {}; for(let i = 1; i < 6; i++) z.marcados[i] = '2026-10-2' + (i % 9); ss(d); renderDesafios(); });
  await p.click(`#dz-${idM} .dz-c[data-n="6"]`);
  eq('último depósito: troféu e mensagem de concluído', await p.evaluate(id => [!!gs().desafios[1].conq.p100, document.querySelector(`#dz-${id} .dz-fim`)?.textContent.includes('Desafio concluído!'), document.getElementById('dz-festa').textContent.includes('Desafio concluído!')].join('|'), idM), 'true|true|true');
  await p.setViewportSize({ width:390, height:844 });
  await p.evaluate(() => { goMob('invest'); setInvVista('desafios'); window.scrollTo(0, 0); });
  eq('celular: a aba cabe na largura', await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.evaluate(() => abrirDesafioForm(null, 'meta'));
  eq('celular: formulário cabe na tela', await p.evaluate(() => { const m = document.querySelector('#m-desafio .modal').getBoundingClientRect(); return m.left >= 0 && m.right <= 390; }), true);
  await p.evaluate(() => { closeM('m-desafio'); applyTheme('light'); renderDesafios(); });
  eq('tema claro sem erro', await p.evaluate(() => document.querySelectorAll('.dz-card').length), 3);

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
