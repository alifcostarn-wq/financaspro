// Senha, backup, importação OFX e data de hoje — relógio em 31/10/2026, 22h em Brasília
const { chromium } = require('./_pw.js');
const fs = require('fs'), path = require('path');
const T=[]; const eq=(n,g,e)=>T.push({n,g:String(g),e:String(e),ok:String(g)===String(e)});
const FLAGS = { _orcAnoMigrado:true, _caixaRelinked:true };
const BASE = { ...FLAGS, cfg:{ sal:1000, si:0, ano:2026, pct:20 },
  bancos:[{ id:'b1', nome:'Banco A', banco:'A', saldoInicial:1000, movs:[] }, { id:'b2', nome:'Banco B', banco:'B', saldoInicial:0, movs:[] }],
  lancs:[{ id:'l1', data:'2026-10-05', tipo:'Despesa', cat:'Alimentação', desc:'Mercado', valor:50, caixaId:'b1', caixaNome:'Banco A', pago:'Pago', status:'ativo' },
         { id:'l2', data:'2026-10-07', tipo:'Despesa', cat:'Lazer', desc:'Sem conta', valor:15, caixaId:'', caixaNome:'', pago:'Pago', status:'ativo' }],
  contas:[{ id:'c1', desc:'Vence hoje', venc:'2026-10-31', valor:10, status:'Pendente' }] };
(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch(); const errs = [];
  const nova = async (dados, extra = {}) => {
    const ctx = await b.newContext({ viewport:{ width:1366, height:900 }, timezoneId:'America/Sao_Paulo' });
    await ctx.route('**/chart.umd.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:'window.Chart=class{destroy(){}}'}));
    await ctx.route('**fonts.googleapis.com**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    await ctx.addInitScript(({dados,extra})=>{ if(localStorage.getItem('__s')) return; localStorage.setItem('__s','1');
      if(dados) localStorage.setItem('fpro_v2',JSON.stringify(dados)); Object.entries(extra).forEach(([k,v])=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))); },{dados,extra});
    const p = await ctx.newPage(); p.msgs=[]; p.aceitar=true;
    p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>{ p.msgs.push(d.message()); p.aceitar?d.accept():d.dismiss(); });
    await p.clock.setFixedTime(new Date('2026-10-31T22:00:00-03:00'));
    await p.goto(srv.url,{waitUntil:'load'}); await p.waitForTimeout(300); return p;
  };
  const LOGADO = { financaspro_auth:'1', fpro_logged_user:{ nome:'Ana', perfil:'admin', email:'ana@x.com' } };
  const fechado = p => p.evaluate(() => document.getElementById('login-overlay').classList.contains('hidden'));

  // ── nada pessoal no código, e navegador novo começa vazio ──
  const html = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  eq('código: sem senha nem lançamentos embutidos', /AUTH_PASS|seedLancamentos|seedDadosIniciais|"caixaId":"__resolve__"/.test(html), false);
  let p = await nova(null);
  eq('navegador novo: começa vazio', await p.evaluate(() => { const d=gs(); return [d.lancs,d.divs,d.bancos,d.contas].map(x=>x.length).join()+'|'+d.cfg.sal; }), '0,0,0,0|0');

  // ── primeira senha, sair, entrar, trocar ──
  eq('primeiro acesso: pede para criar a senha', await p.textContent('#login-sub'), 'Crie a senha de administrador deste aparelho');
  const criar = async (s1,s2) => { await p.fill('#login-nova',s1); await p.fill('#login-nova2',s2); await p.click('#login-btn'); await p.waitForFunction(()=>!document.getElementById('login-btn').disabled); };
  await p.fill('#login-email','ana@x.com');
  await criar('curta','curta'); eq('senha curta é recusada', await p.textContent('#login-error'), 'A senha precisa ter ao menos 8 caracteres.');
  await criar('senha-boa-1','outra-senha'); eq('senhas diferentes são recusadas', await p.textContent('#login-error'), 'As senhas não conferem.');
  await criar('senha-boa-1','senha-boa-1'); eq('senha criada: entra', await fechado(p), true);
  eq('senha guardada só como PBKDF2', await p.evaluate(() => /^pbkdf2\$600000\$/.test(JSON.parse(localStorage.fpro_admin).senha) && !JSON.stringify(localStorage).includes('senha-boa-1')), true);
  const entrar = async (m,s) => { await p.fill('#login-email',m); await p.fill('#login-password',s); await p.click('#login-btn'); await p.waitForFunction(()=>!document.getElementById('login-btn').disabled); };
  await p.evaluate(() => doLogout());
  eq('sair: volta a pedir a senha', `${await fechado(p)}|${await p.textContent('#login-sub')}`, 'false|Acesse sua conta');
  await entrar('ana@x.com','errada-123'); eq('senha errada não entra', await fechado(p), false);
  await entrar('ana@x.com','senha-boa-1'); eq('senha certa entra', await fechado(p), true);
  for(const g of ['dash','lanc','contas','cartoes','bancos','invest','dividas','orc','kanban','rel','diag','cfg']) await p.evaluate(g => go(g), g);
  await p.click('#cfg-senha-btn'); await p.fill('#login-password','errada-123'); await criar('senha-nova-2','senha-nova-2');
  eq('trocar: exige a senha atual', await p.textContent('#login-error'), 'A senha atual está incorreta.');
  await p.fill('#login-password','senha-boa-1'); await criar('senha-nova-2','senha-nova-2');
  await p.evaluate(() => doLogout()); await entrar('ana@x.com','senha-boa-1'); eq('trocada: a antiga não entra', await fechado(p), false);
  await entrar('ana@x.com','senha-nova-2'); eq('trocada: a nova entra', await fechado(p), true);

  // ── usuários com a senha no formato antigo continuam entrando ──
  p = await nova(BASE, { fpro_users:[{ id:'u1', nome:'Bia', email:'bia@x.com', perfil:'admin', status:'ativo', senhaHash:'__' }] });
  await p.evaluate(() => { const u=JSON.parse(localStorage.fpro_users); u[0].senhaHash=_hashAntigo('segredo'); localStorage.fpro_users=JSON.stringify(u); });
  await entrar('bia@x.com','segredo');
  eq('usuário antigo: entra e a senha passa ao formato novo', `${await fechado(p)}|${await p.evaluate(() => JSON.parse(localStorage.fpro_users)[0].senhaHash.split('$')[0])}`, 'true|pbkdf2');

  // ── quem já usava continua dentro, com os dados; ao sair, cria a senha ──
  p = await nova(BASE, LOGADO);
  eq('quem já estava logado segue logado, com os dados', `${await fechado(p)}|${await p.evaluate(() => gs().lancs.length)}`, 'true|2');

  // ── hoje no fuso do aparelho ──
  eq('22h: hoje é hoje e a conta do dia não está vencida', await p.evaluate(() => today()+'|'+statusConta(gs().contas[0])), '2026-10-31|Pendente');

  // ── OFX ──
  const t=(d,v,f)=>`<STMTTRN><TRNTYPE>OTHER<DTPOSTED>${d}<TRNAMT>${v}<FITID>${f}<MEMO>COMPRA</STMTTRN>`;
  const ofx = async (...l) => { await p.evaluate(() => { go('bancos'); selectBanco('b1'); openM('m-ofx'); if(typeof ofxVoltarStep1==='function') ofxVoltarStep1(); });
    await p.setInputFiles('#ofx-file-input',{ name:'e.ofx', mimeType:'application/x-ofx', buffer:Buffer.from('<BANKTRANLIST>'+l.join('')+'</BANKTRANLIST>') }); await p.waitForSelector('#ofx-tbody tr');
    return p.textContent('#ofx-info-line'); };
  const saldo = () => p.evaluate(() => calcSaldoConta(gs().bancos[0], gs()));
  const l1=t('20261005','-50.00','A'), l2=t('20261010','-20.00','B'), l3=t('20261010','-20.00','C'), l4=t('20261010','20.00','D');
  eq('OFX: saldo antes', await saldo(), 950);
  eq('OFX: o já lançado é reconhecido', await ofx(l1,l2,l3), '3 transações lidas · 2 novas · 1 já lançadas · 0 já importadas');
  eq('OFX: só as novas vêm marcadas', await p.evaluate(() => [...document.querySelectorAll('#ofx-tbody input[type=checkbox]')].map(c=>+c.checked).join('')), '011');
  await p.evaluate(() => { ofxToggleAll(false); ofxToggleAll(true); ofxImportar(); });
  eq('OFX: duas compras iguais entram e o saldo fica certo', await saldo(), 910);
  eq('OFX: o mesmo arquivo de novo não traz nada', await ofx(l1,l2,l3), '3 transações lidas · 0 novas · 1 já lançadas · 2 já importadas');
  await p.evaluate(() => ofxImportar()); eq('OFX: saldo não muda', await saldo(), 910);
  eq('OFX: banco que muda o FITID a cada extrato não duplica', await ofx(t('20261010','-20.00','X'),t('20261010','-20.00','Y')), '2 transações lidas · 0 novas · 0 já lançadas · 2 já importadas');
  eq('OFX: terceira compra igual e entrada de mesmo valor são novas', await ofx(l2,l3,t('20261010','-20.00','E'),l4), '4 transações lidas · 2 novas · 0 já lançadas · 2 já importadas');
  eq('OFX: lançamento sem conta é avisado', await ofx(t('20261007','-15.00','F')), '1 transações lidas · 0 novas · 1 já lançadas · 0 já importadas');
  eq('OFX: valores com milhar', await p.evaluate(() => ['-1.234,56','-1,234.56','-1234.56','100','-20,5'].map(ofxValor).join()), '-1234.56,-1234.56,-1234.56,100,-20.5');
  await p.evaluate(() => closeM('m-ofx'));

  // ── backup ──
  await p.evaluate(() => go('cfg'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Exportar backup')]);
  eq('exportar: nome com a data', dl.suggestedFilename(), 'financas-backup-2026-10-31.json');
  const arq = fs.readFileSync(await dl.path(),'utf8');
  const enviar = (txt) => p.setInputFiles('#bkp-file',{ name:'b.json', mimeType:'application/json', buffer:Buffer.from(txt) });
  for(const [n,x] of [['texto qualquer','oi'],['outro JSON','{"a":1}'],['lista danificada','{"lancs":[null]}']]){
    const antes = await p.evaluate(() => localStorage.fpro_v2); p.msgs.length=0; await enviar(x); await p.waitForTimeout(150);
    eq(`restaurar ${n}: recusa sem alterar`, `${/Nada foi alterado/.test(p.msgs[0])}|${antes===await p.evaluate(() => localStorage.fpro_v2)}`, 'true|true');
  }
  await p.evaluate(() => { const d=gs(); d.lancs=[]; ss(d); });
  p.aceitar=false; await enviar(arq); await p.waitForTimeout(150); eq('restaurar: cancelar não muda nada', await p.evaluate(() => gs().lancs.length), 0); p.aceitar=true;
  await Promise.all([p.waitForNavigation(), enviar(arq)]); await p.waitForTimeout(300);
  eq('restaurar: os dados voltam iguais', await p.evaluate(a => JSON.stringify(gs().lancs)===JSON.stringify(JSON.parse(a).lancs) && calcSaldoConta(gs().bancos[0],gs())===910, arq), true);
  await p.evaluate(() => go('cfg'));
  await Promise.all([p.waitForNavigation(), p.click('#bkp-desfazer')]); await p.waitForTimeout(300);
  eq('desfazer: volta ao que era', await p.evaluate(() => gs().lancs.length+'|'+localStorage.getItem('fpro_v2_antes')), '0|null');
  await p.evaluate(() => go('cfg'));
  await Promise.all([p.waitForNavigation(), p.click('text=Limpar Dados')]); await p.waitForTimeout(300);
  eq('Limpar Dados: fica vazio de verdade', await p.evaluate(() => { const d=gs(); return [d.lancs,d.divs,d.bancos].map(x=>x.length).join(); }), '0,0,0');

  // ── armazenamento cheio ──
  p.msgs.length=0;
  const r = await p.evaluate(() => { const o=Storage.prototype.setItem; Storage.prototype.setItem=()=>{ throw new DOMException('x','QuotaExceededError'); }; try{ ss(gs()); return 'gravou'; }catch(e){ return e.name; }finally{ Storage.prototype.setItem=o; } });
  eq('armazenamento cheio: avisa', `${r}|${/NÃO foi gravada/.test(p.msgs[0])}`, 'QuotaExceededError|true');

  eq('sem erros de JavaScript', errs.join(' / ') || 'nenhum', 'nenhum');
  await b.close(); srv.fechar();
  T.forEach(t => console.log(`${t.ok?'✓':'✗'} ${t.n}${t.ok?'':`\n    obtido: ${t.g}\n    esperado: ${t.e}`}`));
  console.log(`\n${T.filter(t=>t.ok).length}/${T.length} passaram`); process.exit(T.every(t=>t.ok)?0:1);
})().catch(e => { console.error('ERRO', e); process.exit(1); });
