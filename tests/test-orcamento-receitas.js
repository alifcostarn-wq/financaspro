// Orçamento com receitas: resumo Receitas/Despesas/Saldo, aba Receitas editável, quadro do mês e anual (hoje = 2026-10-15)
const { chromium } = require('./_pw.js');
const CHART_STUB = `window.Chart=class Chart{constructor(el,cfg){this.canvas=el;this.config=cfg;}destroy(){}};Chart.defaults={};`;
const base = JSON.parse(JSON.stringify(require('./dados-pagar.js')));
let n = 0;
const L = (data, tipo, cat, subcat, valor, pago) => ({ id:'l' + (++n), data, tipo, cat, subcat, desc:subcat || cat, valor, caixaId:'bk', caixaNome:'Itaú', pago:pago || 'Pago', obs:'', ts:n, status:'ativo' });
base.contas = []; base.ccs = []; base.divs = [];
base.lancs = [
  L('2026-07-05', 'Receita', 'Receitas', 'Pro-Labore', 6000), L('2026-08-05', 'Receita', 'Receitas', 'Pro-Labore', 6000),
  L('2026-09-05', 'Receita', 'Receitas', 'Pro-Labore', 6300), L('2026-09-20', 'Receita', 'Receitas', 'Vendas', 900),
  L('2026-10-05', 'Receita', 'Receitas', 'Pro-Labore', 6000),
  L('2026-10-25', 'Receita', 'Receitas', 'Vendas', 500, 'Pendente'),
  L('2026-10-02', 'Despesa', 'Moradia', 'Aluguel', 1500),
  L('2026-10-20', 'Despesa', 'Alimentação', 'Supermercado', 400, 'Pendente'),
  L('2026-10-03', 'Despesa', 'Lazer', '', 120),
];
base.orcs = [
  { id:'o1', tipo:'Receita', mes:9, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:6000 },
  { id:'o2', tipo:'Despesa', mes:9, ano:2026, cat:'Moradia', subcat:'', val:2000 },
  { id:'o3', tipo:'Despesa', mes:9, cat:'Alimentação', subcat:'', val:800 },      // meta antiga, sem ano: tem que continuar valendo
  { id:'o4', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:5800 },
  { id:'o5', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Vendas', val:300 },
  { id:'o6', tipo:'Despesa', mes:8, ano:2026, cat:'Moradia', subcat:'', val:1500 },
];
delete base._orcAnoMigrado;
const T = []; const eq = (n, g, e) => T.push({ n, g:String(g), e:String(e), ok:String(g) === String(e) });

(async () => {
  const srv = await require('./servidor.js')();
  const b = await chromium.launch();
  for(const vp of [{ width:1440, height:1000 }, { width:390, height:844 }]){
    const ctx = await b.newContext({ viewport:vp });
    await ctx.route('**/chart.umd.js', r => r.fulfill({ status:200, contentType:'application/javascript', body:CHART_STUB }));
    await ctx.route('**fonts.googleapis.com**', r => r.fulfill({ status:200, contentType:'text/css', body:'' }));
    await ctx.addInitScript(({ data }) => { if(localStorage.getItem('__semeado')) return; localStorage.setItem('__semeado', '1');
      localStorage.setItem('financaspro_auth', '1'); localStorage.setItem('fpro_logged_user', JSON.stringify({ nome:'A', perfil:'admin', email:'a@b.c' }));
      localStorage.setItem('fpro_v2', JSON.stringify(data)); }, { data:base });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    p.on('dialog', dl => dl.accept());
    await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
    await p.goto(srv.url, { waitUntil:'load' }); await p.waitForTimeout(400);
    const tag = vp.width < 500 ? '[celular] ' : '';

    if(vp.width < 500){
      const r = await p.evaluate(() => {
        go('orc', document.querySelector('.nav-btn[onclick*="\'orc\'"]'));
        const cards = [...document.querySelectorAll('#orc-resumo .orc-res')].map(c => c.getBoundingClientRect());
        const larg = document.documentElement.scrollWidth <= window.innerWidth + 1;
        setOrcView('receitas');
        const tbl = document.querySelector('#orc-view-receitas .tbl-wrap');
        return { empilha: cards[1].top >= cards[0].bottom - 1 && cards[2].top >= cards[1].bottom - 1, larg, tbl:!!tbl };
      });
      eq(tag + 'os três blocos do resumo ficam um embaixo do outro', r.empilha, true);
      eq(tag + 'a página não estoura a largura', r.larg, true);
      eq(tag + 'sem erros de JavaScript', errs.join(' | '), '');
      await ctx.close();
      continue;
    }

    const r = await p.evaluate(() => {
      const o = {}; const $ = i => document.getElementById(i);
      const txt = id => ($(id) ? $(id).textContent.replace(/\s+/g, ' ').trim() : '∅');
      go('orc', document.querySelector('.nav-btn[onclick*="\'orc\'"]'));
      o.botoes = !!$('orc-btn-receita') + '|' + !!$('orc-btn-despesa');
      o.sub = txt('orc-sub');
      o.recPrev = txt('orc-k-rec-prev'); o.recReal = txt('orc-k-rec-real');
      o.recCard = txt('orc-res-rec');
      o.desPrev = txt('orc-k-prev-des'); o.desReal = txt('orc-k-real-des');
      o.saldo = txt('orc-k-saldo'); o.saldoReal = txt('orc-k-saldo-real');
      o.salCard = txt('orc-res-sal');
      // Quadro do mês
      const q = k => [...document.querySelectorAll(`#orc-quadro-tbody tr.orc-q-${k} td`)].map(td => td.textContent.trim());
      o.qRec = q('rec').slice(1, 6).join(' ; '); o.qDes = q('des').slice(1, 6).join(' ; '); o.qSal = q('sal').slice(1, 6).join(' ; ');
      // Aba Receitas
      setOrcView('receitas');
      o.abaVis = getComputedStyle($('orc-view-receitas')).display + '|' + getComputedStyle($('orc-view-geral')).display;
      const linhaDe = (cat, sub) => document.querySelector(`#orc-rec-tbody tr[data-cat="${cat}"][data-sub="${sub}"]`);
      const cel = tr => [...tr.querySelectorAll('td')].map(td => td.textContent.replace(/\s+/g, ' ').trim());
      const pl = linhaDe('Receitas', 'Pro-Labore'), vd = linhaDe('Receitas', 'Vendas'), dv = linhaDe('Receitas', 'Dividendos');
      o.fontes = !!pl + '|' + !!vd + '|' + !!dv;
      o.plIn = pl.querySelector('input').value;
      o.plCel = cel(pl).slice(2, 7).join(' ; ');
      o.vdCel = cel(vd).slice(2, 7).join(' ; ');
      const catRow = linhaDe('Receitas', '');
      o.catSoma = !catRow.querySelector('input') + '|' + cel(catRow)[1];
      o.totPrev = txt('orc-rec-tot-prev'); o.totReal = txt('orc-rec-tot-real');
      // editar na linha: Vendas passa a ter previsão de 800
      let inp = vd.querySelector('input'); inp.value = '800'; inp.dispatchEvent(new Event('change'));
      o.criou = gs().orcs.filter(x => x.tipo === 'Receita' && x.mes === 9 && x.subcat === 'Vendas').map(x => x.val + '/' + x.ano).join(',');
      o.totPrev2 = txt('orc-rec-tot-prev');
      o.vdCel2 = cel(linhaDe('Receitas', 'Vendas')).slice(4, 7).join(' ; ');
      // alterar a de Pro-Labore
      inp = linhaDe('Receitas', 'Pro-Labore').querySelector('input'); inp.value = '6500'; inp.dispatchEvent(new Event('change'));
      o.alterou = gs().orcs.find(x => x.id === 'o1').val;
      o.saldoDepois = txt('orc-k-saldo');
      // zerar remove
      inp = linhaDe('Receitas', 'Vendas').querySelector('input'); inp.value = '0'; inp.dispatchEvent(new Event('change'));
      o.removeu = gs().orcs.filter(x => x.tipo === 'Receita' && x.mes === 9 && x.subcat === 'Vendas').length;
      // Copiar receitas do mês anterior: troca só as receitas, despesas ficam
      orcCopiarMesAnterior('Receita');
      const out = gs().orcs.filter(x => x.mes === 9 && x.ano === 2026);
      o.copiou = out.filter(x => x.tipo === 'Receita').map(x => x.subcat + '=' + x.val).sort().join(',') + ' | desp ' + out.filter(x => x.tipo === 'Despesa').length;
      // Replicar só receitas para nov e dez
      orcReplicar('Receita');
      o.replicou = [10, 11].map(m => gs().orcs.filter(x => x.mes === m && x.tipo === 'Receita').length + '/' + gs().orcs.filter(x => x.mes === m && x.tipo === 'Despesa').length).join(',');
      // Sugerir pela média recebida (mês sem previsão: dezembro → limpa e sugere)
      orcIrMes(11, 2026);
      const dd = gs(); dd.orcs = dd.orcs.filter(x => !(x.mes === 11 && x.tipo === 'Receita')); ss(dd);
      orcSugerirPelaMedia('Receita');
      o.sugeriu = gs().orcs.filter(x => x.mes === 11 && x.tipo === 'Receita').map(x => x.cat + '=' + x.val).join(',');
      // Mês sem receita prevista: aviso e botão para prever pelo salário
      const d2 = gs(); d2.orcs = d2.orcs.filter(x => !(x.mes === 11 && x.tipo === 'Receita')); ss(d2);
      renderOrc();
      o.subSem = txt('orc-sub');
      o.avisoSem = !!document.querySelector('#orc-rec-aviso .orc-rec-aviso') + '|' + !!$('orc-btn-usar-renda');
      $('orc-btn-usar-renda').click();
      o.previuSal = gs().orcs.filter(x => x.mes === 11 && x.tipo === 'Receita').map(x => x.cat + '=' + x.val).join(',');
      // Modal já abre no tipo Receita, com título e rótulo próprios
      orcNovaMeta('Receita');
      o.modal = $('o-tipo').value + '|' + txt('m-orc-titulo') + '|' + txt('o-val-lbl');
      closeM('m-orc');
      orcNovaMeta('Despesa');
      o.modalD = $('o-tipo').value + '|' + txt('m-orc-titulo');
      closeM('m-orc');
      // Anual: colunas de receita e saldo
      orcIrMes(9, 2026);
      setOrcView('anual');
      o.anualHd = [...document.querySelectorAll('#orc-view-anual thead th')].map(t => t.textContent).join(',');
      const out1 = [...document.querySelectorAll('#orc-anual-tbody tr')][9];
      o.anualOut = [...out1.querySelectorAll('td')].slice(1, 8).map(td => td.textContent.trim()).join(' ; ');
      o.anualLinhas = CH['ch-orc-anual'].config.data.datasets.map(x => (x.type || 'bar') + ':' + x.label).join(',');
      // Acompanhamento: receitas vêm primeiro e há total de receitas e saldo no rodapé
      setOrcView('acomp');
      o.acompGrupos = [...document.querySelectorAll('#orc-acomp-tbody .orc-tr-grupo')].map(t => t.textContent.trim()).join(',');
      o.acompRod = [...document.querySelectorAll('#orc-acomp-tfoot tr')].map(t => t.querySelector('td').textContent.trim().split(' (')[0]).join(',');
      // Ajustar: bloco de Receitas primeiro
      setOrcView('ajustar');
      o.ajBlocos = [...document.querySelectorAll('#orc-ajustar-lista .orc-bloco-hd span:first-child')].map(t => t.textContent).join(',');
      return o;
    });
    eq('cabeçalho tem os botões "+ Receita prevista" e "+ Meta de despesa"', r.botoes, 'true|true');
    eq('subtítulo mostra a receita prevista', r.sub, 'Outubro de 2026 · receita prevista: R$ 6.000,00');
    eq('resumo: receita prevista', r.recPrev.startsWith('R$ 6.000,00'), true);
    eq('resumo: receita recebida', r.recReal, 'R$ 6.000,00');
    eq('resumo: a receber + sem previsão', /A receber\s*R\$ 500,00/.test(r.recCard) && /R\$ 500,00 sem previsão/.test(r.recCard), true);
    eq('resumo: despesa orçada (inclui meta antiga sem ano)', r.desPrev.startsWith('R$ 2.800,00'), true);
    eq('resumo: despesa paga', r.desReal, 'R$ 1.620,00');
    eq('resumo: saldo previsto = receitas − despesas', r.saldo.startsWith('R$ 3.200,00'), true);
    eq('resumo: saldo realizado', r.saldoReal, 'R$ 4.380,00');
    eq('resumo: saldo projetado com pendentes', /Projetado com pendentes\s*R\$ 4\.480,00/.test(r.salCard), true);
    eq('quadro do mês: receitas', r.qRec, 'R$ 6.000,00 ; R$ 6.000,00 ; R$ 500,00 ; R$ 6.500,00 ; +R$ 500,00');
    eq('quadro do mês: despesas', r.qDes, 'R$ 2.800,00 ; R$ 1.620,00 ; R$ 400,00 ; R$ 2.020,00 ; +R$ 780,00');
    eq('quadro do mês: saldo', r.qSal, 'R$ 3.200,00 ; R$ 4.380,00 ; R$ 100,00 ; R$ 4.480,00 ; +R$ 1.280,00');
    eq('aba Receitas abre e esconde a Visão Geral', r.abaVis, 'block|none');
    eq('todas as fontes aparecem (com e sem previsão)', r.fontes, 'true|true|true');
    eq('Pro-Labore: previsão no campo editável', r.plIn, '6000');
    eq('Pro-Labore: recebido, a receber, falta, %', r.plCel, 'R$ 6.000,00 ; — ; +R$ 0,00 ; 100.0% ; ✓ Recebido');
    eq('Vendas: a receber sem previsão', r.vdCel, '— ; R$ 500,00 ; — ; — ; Não previsto');
    eq('categoria só com fontes previstas mostra a soma (sem campo)', r.catSoma, 'true|R$ 6.000,00soma das fontes');
    eq('rodapé: totais de receitas', r.totPrev + ' | ' + r.totReal, 'R$ 6.000,00 | R$ 6.000,00');
    eq('digitar na linha cria a previsão no mês e ano certos', r.criou, '800/2026');
    eq('total previsto atualiza', r.totPrev2, 'R$ 6.800,00');
    eq('Vendas: falta e situação após prever', r.vdCel2, 'R$ 300,00 ; 0.0% ; ↓ Abaixo do previsto');
    eq('alterar o valor grava a meta existente', r.alterou, '6500');
    eq('saldo previsto acompanha a receita', r.saldoDepois.startsWith('R$ 4.500,00'), true);
    eq('valor 0 remove a previsão', r.removeu, '0');
    eq('copiar receitas do mês anterior não mexe nas despesas', r.copiou, 'Pro-Labore=5800,Vendas=300 | desp 2');
    eq('replicar receitas leva só as receitas (nov, dez)', r.replicou, '2/0,2/0');
    eq('sugerir pela média recebida (set–nov, arredonda para baixo)', r.sugeriu, 'Receitas=4400');
    eq('sem receita prevista, o subtítulo avisa a referência usada', r.subSem, 'Dezembro de 2026 · sem receita prevista — usando salário das Configurações (R$ 8.000,00) como referência');
    eq('sem receita prevista: aviso e botão de prever pelo salário', r.avisoSem, 'true|true');
    eq('botão cria a receita prevista com o salário', r.previuSal, 'Receitas=8000');
    eq('modal abre como receita prevista', r.modal, 'Receita|Prever Receita Prevista|Valor previsto (R$) *');
    eq('modal abre como meta de despesa', r.modalD, 'Despesa|Definir Meta de Despesa');
    eq('anual: colunas de receita e saldo', r.anualHd, 'Mês,Receita prevista,Receita recebida,Despesa orçada,Despesa realizada,Pendente,Saldo previsto,Saldo realizado,Situação');
    eq('anual: outubro (receitas copiadas de setembro)', r.anualOut, 'R$ 6.100,00 ; R$ 6.000,00 ; R$ 2.800,00 ; R$ 1.620,00 ; R$ 400,00 ; R$ 3.300,00 ; R$ 4.380,00');
    eq('anual: linhas de receita sobre as colunas de despesa', r.anualLinhas, 'line:Receita prevista,line:Receita recebida,bar:Despesa orçada,bar:Despesa realizada,bar:Despesa pendente');
    eq('acompanhamento: receitas primeiro', r.acompGrupos, 'Receitas,Despesas');
    eq('acompanhamento: rodapé com receitas, despesas e saldo', r.acompRod, 'Total de receitas,Total de despesas,Saldo');
    eq('ajustar metas: receitas primeiro', r.ajBlocos, 'Receitas,Despesas,Sem meta neste mês');
    eq('sem erros de JavaScript', errs.join(' | '), '');
    await ctx.close();
  }
  await b.close(); srv.fechar();
  T.forEach(t => console.log(`${t.ok ? '✓' : '✗'} ${t.n}${t.ok ? '' : `  → obtido: ${t.g} | esperado: ${t.e}`}`));
  const ok = T.filter(t => t.ok).length;
  console.log(`\n${ok}/${T.length} verificações passaram`);
  process.exit(ok === T.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
