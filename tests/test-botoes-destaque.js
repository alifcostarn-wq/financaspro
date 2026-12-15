// Botões de excluir e cancelar em destaque: vermelho cheio na confirmação, contorno vermelho na ação secundária,
// "Cancelar"/"Voltar" bem visíveis — com contraste medido nos dois temas. hoje = 2026-10-15
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport:{ width:1280, height:900 } });
  await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:CHART_STUB}));
  await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(({data})=>{ if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado','1');
    localStorage.setItem('financaspro_auth','1'); localStorage.setItem('fpro_logged_user',JSON.stringify({nome:'A',perfil:'admin',email:'a@b.c'}));
    localStorage.setItem('fpro_v2', JSON.stringify(data)); },{data:DATA});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
  // contraste (WCAG) entre o texto do botão e o fundo dele (fundo translúcido é somado ao fundo da janela)
  await p.evaluate(() => {
    const rgba = s => { const m = s.match(/[\d.]+/g).map(Number); return { r:m[0], g:m[1], b:m[2], a:m.length > 3 ? m[3] : 1 }; };
    const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const sobre = (c, base) => ({ r:c.r * c.a + base.r * (1 - c.a), g:c.g * c.a + base.g * (1 - c.a), b:c.b * c.a + base.b * (1 - c.a), a:1 });
    window.__contraste = (btn, alvo) => {
      const modal = btn.closest('.modal'), base = rgba(getComputedStyle(modal).backgroundColor);
      const fundo = sobre(rgba(getComputedStyle(btn).backgroundColor), base);
      const el = alvo ? btn.querySelector(alvo) : btn;
      const cor = sobre(rgba(getComputedStyle(el).color), fundo);
      const op = parseFloat(getComputedStyle(el).opacity) || 1;
      const txt = sobre({ ...cor, a:op }, fundo);
      const [l1, l2] = [lum(txt), lum(fundo)].sort((x, y) => y - x);
      return Math.round((l1 + .05) / (l2 + .05) * 10) / 10;
    };
  });
  // .btn tem "transition: all .15s": antes de ler cores, espera as transições (finitas) terminarem
  // (com a máquina ocupada, a espera fixa às vezes pegava a cor no meio da troca de tema ou do hover)
  const semTransicao = () => p.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => isFinite(a.effect?.getComputedTiming().endTime)).map(a => a.finished.catch(() => {}))));
  const medir = async (sel, alvo) => { await semTransicao(); return p.evaluate(([sel, alvo]) => __contraste(document.querySelector(sel), alvo), [sel, alvo || null]); };
  const estilo = async (sel, props) => { await semTransicao();
    return p.evaluate(([sel, props]) => { const cs = getComputedStyle(document.querySelector(sel)); return props.map(k => cs[k]).join('|'); }, [sel, props]); };

  // ── todo "Cancelar" e "Voltar" das janelas usa o estilo novo ──
  eq('todos os "Cancelar"/"Voltar" das janelas com o estilo de destaque', await p.evaluate(() => {
    const bs = [...document.querySelectorAll('.overlay button')].filter(x => /^(Cancelar|Voltar)$/.test(x.textContent.trim()));
    return bs.length + '|' + bs.every(x => x.classList.contains('btn-cancel')); }), '26|true');   // 26: + Cancelar do desafio de poupança

  // ── Excluir conta (parcelada): opção menor com contorno, a maior em vermelho cheio, Cancelar visível ──
  await p.evaluate(() => { irPagina('contas'); delConta('gel1'); });
  const ops = '#del-conta-opcoes .btn';
  eq('a opção menor ("só esta parcela") com contorno vermelho', await p.evaluate(sel => { const x = document.querySelectorAll(sel)[0]; const cs = getComputedStyle(x);
    return x.className + '|' + cs.borderTopWidth + '|' + cs.borderTopColor; }, ops), 'btn btn-red btn-out|2px|rgb(255, 77, 109)');
  eq('a confirmação maior em vermelho cheio, texto branco', await estilo(`${ops}:nth-child(2)`, ['backgroundColor', 'color', 'fontWeight']), 'rgb(212, 42, 72)|rgb(255, 255, 255)|700');
  eq('Cancelar: texto claro, borda visível, negrito', await estilo('#m-del-conta .btn-cancel', ['color', 'borderTopWidth', 'fontWeight']), 'rgb(228, 236, 248)|2px|700');
  const cEscuro = [await medir(`${ops}:nth-child(2)`, 'div > div:first-child'), await medir(`${ops}:nth-child(2)`, 'div > div:last-child'),
    await medir(`${ops}:nth-child(1)`, 'div > div:first-child'), await medir('#m-del-conta .btn-cancel')];
  eq('tema escuro: contraste de pelo menos 4,5 em todos (título e explicação)', cEscuro.every(x => x >= 4.5) + ' ' + cEscuro.join(' / '), 'true ' + cEscuro.join(' / '));
  // passar o mouse no vermelho cheio escurece (o texto continua legível)
  await p.hover(`${ops}:nth-child(2)`); await p.waitForTimeout(250);
  eq('ao passar o mouse, o vermelho cheio escurece', await estilo(`${ops}:nth-child(2)`, ['backgroundColor']), 'rgb(187, 31, 61)');
  await p.mouse.move(5, 5);

  // ── tema claro ──
  await p.evaluate(() => applyTheme('light')); await p.waitForTimeout(250);
  const cClaro = [await medir(`${ops}:nth-child(2)`, 'div > div:first-child'), await medir(`${ops}:nth-child(1)`, 'div > div:first-child'), await medir('#m-del-conta .btn-cancel')];
  eq('tema claro: contraste de pelo menos 4,5', cClaro.every(x => x >= 4.5) + ' ' + cClaro.join(' / '), 'true ' + cClaro.join(' / '));
  eq('tema claro: contorno num vermelho mais escuro', await estilo(`${ops}:nth-child(1)`, ['color']), 'rgb(184, 31, 60)');
  await p.evaluate(() => { applyTheme('dark'); closeM('m-del-conta'); }); await p.waitForTimeout(150);

  // ── Excluir parcela de dívida: as duas opções são exclusão ──
  await p.evaluate(() => abrirExcluirParcela('emp', gs().divs.find(x => x.id === 'emp').parcelas[3].id));
  eq('dívida: "diminuir" cheio e "dividir" com contorno', await p.evaluate(() => [...document.querySelectorAll('#xp-opcoes .btn')].map(x => x.className).join(' / ')), 'btn btn-red / btn btn-red btn-out');
  await p.evaluate(() => { const d = gs(), dv = d.divs.find(x => x.id === 'emp'); dv.parcelas.forEach((x, i) => { if(i >= 2) x.status = i === 3 ? 'Pendente' : 'Pago'; }); ss(d);
    closeM('m-del-parc'); abrirExcluirParcela('emp', dv.parcelas[3].id); });
  eq('opção desligada fica apagada e sem clique', await p.evaluate(() => { const x = document.querySelectorAll('#xp-opcoes .btn')[1]; const cs = getComputedStyle(x); return x.disabled + '|' + cs.opacity + '|' + cs.cursor; }), 'true|0.45|not-allowed');
  await p.evaluate(() => closeM('m-del-parc'));

  // ── excluir como ação secundária: contorno vermelho ao lado de Editar/Salvar ──
  await p.evaluate(() => abrirDetalhePagar('conta:gel1'));
  eq('detalhe da conta: "✕ Excluir" com contorno vermelho', await p.evaluate(() => { const x = document.querySelector('#cpd-ft .btn-red'); return x.textContent + '|' + x.classList.contains('btn-out') + '|' + getComputedStyle(x).borderTopColor; }), '✕ Excluir|true|rgb(255, 77, 109)');
  await p.evaluate(() => closeM('m-cp-det'));
  eq('editar compra e aplicação: "Excluir" com contorno vermelho', await p.evaluate(() => ['g-excluir', null].map((id, i) => {
    const x = i ? document.querySelector('#m-ativo .ad-excluir') : document.getElementById(id); return x.classList.contains('btn-red') && x.classList.contains('btn-out'); }).join('|')), 'true|true');
  // opções do lançamento: "Excluir" com contorno; a confirmação em vermelho cheio
  await p.evaluate(() => { const d = gs(); d.lancs.push({ id:'lx', data:'2026-10-10', tipo:'Despesa', cat:'Casa', subcat:'', desc:'Teste', valor:50,
    pago:'Pago', status:'ativo', caixaId:'', caixaNome:'', ts:1 }); ss(d); openLancOps('lx'); });
  eq('opções do lançamento: "Excluir" com contorno', await p.evaluate(() => document.querySelector('#ops-acoes .btn-red').classList.contains('btn-out')), true);
  await p.evaluate(() => confirmarExclusao());
  eq('confirmação: "Voltar" visível e "Sim, excluir" em vermelho cheio', await p.evaluate(() => { const v = document.querySelector('#ops-confirmar .btn-cancel'), s = document.querySelector('#ops-confirmar .btn-red');
    return v.textContent + '|' + getComputedStyle(v).color + '|' + s.textContent + '|' + getComputedStyle(s).backgroundColor; }), 'Voltar|rgb(228, 236, 248)|Sim, excluir|rgb(212, 42, 72)');
  await p.evaluate(() => closeM('m-lanc-ops'));

  // ── fora das janelas nada muda: o ✕ pequeno das listas continua discreto ──
  await p.evaluate(() => irPagina('dividas'));
  eq('lista: o ✕ pequeno continua discreto (não vira vermelho cheio)', await estilo('#dv-lista .btn-red.btn-xs', ['backgroundColor']), 'rgba(255, 77, 109, 0.133)');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
