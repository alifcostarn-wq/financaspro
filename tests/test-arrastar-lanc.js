// Janela de lançamento arrastável: segurar o topo e mover; fica dentro da tela; lembra a posição; centraliza; celular não arrasta
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};`;
const DATA = require('./dados-rel.js');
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
    const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(400);
    return p;
  };
  const p = await nova({ width:1400, height:900 });
  const caixa = () => p.evaluate(() => { const r = document.querySelector('#m-lanc .modal').getBoundingClientRect(); return { l:Math.round(r.left), t:Math.round(r.top), r:Math.round(r.right), b:Math.round(r.bottom) }; });
  const aberto = () => p.evaluate(() => document.getElementById('m-lanc').style.display === 'flex');
  const arrastar = async (dx, dy, sel = '#m-lanc-titulo') => { const r = await p.locator(sel).boundingBox(); const x = r.x + 10, y = r.y + r.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2, { steps:4 }); await p.mouse.move(x + dx, y + dy, { steps:4 }); await p.mouse.up(); };

  await p.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  const c0 = await caixa();
  eq('cabeçalho mostra que dá para arrastar', await p.evaluate(() => getComputedStyle(document.querySelector('#m-lanc .modal-hd')).cursor + '|' + !!document.querySelector('#m-lanc .arr-grip')), 'grab|true');
  await arrastar(-300, -120);
  const c1 = await caixa();
  eq('arrastar pelo topo move a janela', `${c1.l - c0.l}|${c1.t - c0.t}`, '-300|-120');
  eq('continua aberta depois de soltar (mesmo soltando fora)', await aberto(), true);
  eq('movida, o fundo fica mais claro para ver o que está atrás', await p.evaluate(() => document.getElementById('m-lanc').classList.contains('movido') + '|' + (getComputedStyle(document.querySelector('#m-lanc .arr-centro')).display !== 'none')), 'true|true');
  await p.fill('#l-desc', 'Mercado');
  eq('os campos continuam funcionando depois de mover', await p.inputValue('#l-desc'), 'Mercado');

  await arrastar(-2000, -2000);
  const c2 = await caixa();
  eq('não sai da tela (canto de cima à esquerda)', `${c2.l}|${c2.t}`, '8|8');
  await arrastar(3000, 3000);
  const c3 = await caixa();
  eq('não sai da tela (direita e embaixo)', `${c3.r <= 1392}|${c3.b <= 892}`, 'true|true');

  await p.evaluate(() => closeM('m-lanc'));
  await p.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  eq('reabre onde foi deixada', JSON.stringify(await caixa()) === JSON.stringify(c3), true);
  await p.reload({ waitUntil:'load' }); await p.waitForTimeout(300);
  await p.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  eq('lembra a posição mesmo recarregando a página', JSON.stringify(await caixa()), JSON.stringify(c3));

  await p.dblclick('#m-lanc-titulo'); await p.waitForTimeout(350);
  eq('duplo clique no topo volta ao centro', JSON.stringify(await caixa()) === JSON.stringify(c0), true);
  eq('no centro, o fundo volta ao normal e o "Centralizar" some', await p.evaluate(() => document.getElementById('m-lanc').classList.contains('movido') + '|' + getComputedStyle(document.querySelector('#m-lanc .arr-centro')).display), 'false|none');
  await arrastar(200, 60);
  await p.click('#m-lanc .arr-centro'); await p.waitForTimeout(350);
  eq('botão "Centralizar" também volta ao centro', JSON.stringify(await caixa()) === JSON.stringify(c0), true);

  await p.click('#m-lanc .modal-hd button:last-child');
  eq('o ✕ do topo continua fechando', await aberto(), false);
  await p.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  await p.waitForTimeout(450); await p.mouse.click(30, 450);
  eq('clicar fora (sem arrastar) continua fechando', await aberto(), false);

  // ── janela pequena: a posição guardada é ajustada para caber ──
  await p.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  await arrastar(500, 0);
  await p.setViewportSize({ width:900, height:700 }); await p.waitForTimeout(200);
  const c4 = await caixa();
  eq('ao diminuir a janela do navegador, ela continua dentro da tela', `${c4.l >= 8}|${c4.r <= 892}`, 'true|true');

  // ── celular: folha presa ao rodapé, sem arrastar ──
  const m = await nova({ width:390, height:844 }, { isMobile:true, hasTouch:true });
  await m.evaluate(() => { localStorage.setItem('fpro_pos_modal', JSON.stringify({ 'm-lanc': { x:-200, y:-200 } })); });
  await m.reload({ waitUntil:'load' }); await m.waitForTimeout(300);
  await m.evaluate(() => { openM('m-lanc'); concluirAberturaModal(); });
  eq('celular: abre presa ao rodapé, ignorando a posição do computador', await m.evaluate(() => { const r = document.querySelector('#m-lanc .modal').getBoundingClientRect(); return Math.round(r.bottom) + '|' + (document.querySelector('#m-lanc .modal').style.translate || 'nenhum'); }), '844|nenhum');
  eq('celular: sem alça nem botão de centralizar', await m.evaluate(() => ['.arr-grip','.arr-centro'].map(s => getComputedStyle(document.querySelector('#m-lanc ' + s)).display).join(',')), 'none,none');

  eq('sem erros de JS', errs.join(' ; '), '');
  let ok=0; T.forEach(t=>{ if(t.ok) ok++; console.log((t.ok?'✓ ':'✗ ')+t.n+(t.ok?'':`  → obtido: ${t.g} | esperado: ${t.e}`)); });
  console.log(`\n${ok}/${T.length} passaram`);
  await b.close(); srv.fechar();
  process.exit(ok===T.length?0:1);
})();
