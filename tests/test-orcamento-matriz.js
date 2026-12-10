// Itens trazidos da planilha de orçamento: Matriz do ano (categoria × mês), Acompanhamento por
// trimestre / acumulado do ano / ano, e receitas + resultado no relatório Orçado × Realizado (hoje = 2026-10-15)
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
  L('2026-11-03', 'Despesa', 'Lazer', '', 999),          // pago no futuro: não puxa o acumulado para novembro
];
base.orcs = [
  { id:'o1', tipo:'Receita', mes:9, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:6000 },
  { id:'o2', tipo:'Despesa', mes:9, ano:2026, cat:'Moradia', subcat:'', val:2000 },
  { id:'o3', tipo:'Despesa', mes:9, cat:'Alimentação', subcat:'', val:800 },
  { id:'o4', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Pro-Labore', val:5800 },
  { id:'o5', tipo:'Receita', mes:8, ano:2026, cat:'Receitas', subcat:'Vendas', val:300 },
  { id:'o6', tipo:'Despesa', mes:8, ano:2026, cat:'Moradia', subcat:'', val:1500 },
  { id:'o7', tipo:'Despesa', mes:11, ano:2026, cat:'Moradia', subcat:'', val:2000 },   // dezembro: fora do acumulado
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
        setOrcView('matriz');
        const wrap = document.querySelector('#orc-view-matriz .orc-mz-wrap');
        return { larg:document.documentElement.scrollWidth <= window.innerWidth + 1, rola:wrap.scrollWidth > wrap.clientWidth,
                 fixa:getComputedStyle(document.querySelector('#orc-mz td.mz-cat')).position };
      });
      eq(tag + 'a página não estoura a largura com a matriz', r.larg, true);
      eq(tag + 'a matriz rola de lado dentro do cartão', r.rola, true);
      eq(tag + 'a coluna da categoria fica fixa ao rolar', r.fixa, 'sticky');
      eq(tag + 'sem erros de JavaScript', errs.join(' | '), '');
      await ctx.close();
      continue;
    }

    const r = await p.evaluate(() => {
      const o = {}; const $ = i => document.getElementById(i);
      go('orc', document.querySelector('.nav-btn[onclick*="\'orc\'"]'));
      orcIrMes(9, 2026);
      // ── Matriz ──
      o.aba = !!document.querySelector('#orc-views .tgl[data-v="matriz"]');
      setOrcView('matriz');
      o.vis = getComputedStyle($('orc-view-matriz')).display + '|' + getComputedStyle($('orc-view-geral')).display;
      const linha = nome => [...document.querySelectorAll('#orc-mz tbody tr:not(.orc-tr-grupo)')].find(tr => tr.cells[0].textContent.trim() === nome);
      const cel = (tr, i) => tr.cells[i].textContent.trim();
      const rec = linha('Receitas');
      // mês m: real na coluna 1+2m, orçado em 2+2m; depois acumulado (25,26), % (27), total do ano (28,29)
      o.recSet = cel(rec, 17) + '/' + cel(rec, 18) + '|' + rec.cells[17].className.includes('mz-bom');
      o.recJul = cel(rec, 13) + '/' + cel(rec, 14);
      o.recAc = [25, 26, 27, 28, 29].map(i => cel(rec, i)).join(' ; ');
      const mor = linha('Moradia');
      o.morOut = cel(mor, 19) + '/' + cel(mor, 20) + '|' + mor.cells[19].className.includes('mz-ruim');
      o.morAc = [25, 26, 27, 28, 29].map(i => cel(mor, i)).join(' ; ');
      const laz = linha('Lazer');
      o.lazNov = cel(laz, 21) + '|' + cel(laz, 25) + '|' + cel(laz, 28);
      const tdes = linha('Total de despesas');
      o.totDes = [25, 26, 27].map(i => cel(tdes, i)).join(' ; ');
      const res = linha('Resultado');
      o.res = [25, 26, 27].map(i => cel(res, i)).join(' ; ');
      o.grupos = [...document.querySelectorAll('#orc-mz tbody .orc-tr-grupo')].map(t => t.cells[0].textContent.trim()).join(',');
      o.cabAc = [...document.querySelectorAll('#orc-mz thead tr:first-child th')].map(t => t.textContent.trim()).filter(t => /Acumulado|Total/.test(t)).join(' | ');
      o.agora = document.querySelector('#orc-mz th.mz-agora').textContent;
      // Só realizado e filtro por tipo
      $('orc-mz-modo').value = 'real'; $('orc-mz-tipo').value = 'Despesa'; renderOrc();
      o.soReal = linha('Moradia').cells.length + '|' + !linha('Receitas') + '|' + !linha('Resultado');
      $('orc-mz-modo').value = 'ambos'; $('orc-mz-tipo').value = ''; renderOrc();
      // Clicar no mês abre a Visão Geral naquele mês
      document.querySelectorAll('#orc-mz th.mz-mes')[8].click();
      o.clique = _orcView + '|' + _orcMes;
      // Ano sem nada
      orcIrMes(9, 2027); setOrcView('matriz');
      o.vazio = document.querySelector('#orc-mz tbody').textContent.trim();
      orcIrMes(9, 2026);

      // ── Acompanhamento por período ──
      setOrcView('acomp');
      const acomp = nome => { const tr = [...document.querySelectorAll('#orc-acomp-tbody tr:not(.orc-tr-grupo)')].find(t => t.cells[0].textContent.trim().startsWith(nome));
        return tr ? [1, 2, 3, 6].map(i => tr.cells[i].textContent.replace(/\s+/g, ' ').trim()).join(' ; ') + ' ; ' + tr.cells[7].textContent.trim() : '∅'; };
      o.perMes = $('orc-acomp-per').textContent + ' || ' + acomp('Moradia');
      o.btnMeta = !!document.querySelector('#orc-acomp-tbody button');
      $('orc-per-acomp').value = 'acum'; renderOrc();
      o.perAcum = $('orc-acomp-per').textContent + ' || ' + acomp('Moradia') + ' || ' + acomp('Receitas');
      o.btnMetaAcum = !!document.querySelector('#orc-acomp-tbody button');
      o.rodAcum = [...document.querySelectorAll('#orc-acomp-tfoot tr')].map(t => t.cells[0].textContent.trim().split(' (')[0] + '=' + t.cells[1].textContent.trim()).join(' ; ');
      $('orc-per-acomp').value = 'tri'; renderOrc();
      o.perTri = $('orc-acomp-per').textContent + ' || ' + acomp('Moradia');
      $('orc-per-acomp').value = 'ano'; renderOrc();
      o.perAno = $('orc-acomp-per').textContent + ' || ' + acomp('Moradia');
      $('orc-per-acomp').value = 'mes'; renderOrc();
      o.dados = gs().orcs.length + '|' + gs().lancs.length;

      // ── Relatório Orçado × Realizado com receitas e resultado ──
      go('rel', document.querySelector('.nav-btn[onclick*="\'rel\'"]'));
      tglRel('central', document.querySelector('#page-rel .tgl-central'));
      _cr.periodo = 'u12';
      crAbrir('orcado');
      const tl = [...document.querySelectorAll('#cr-rel .cr-tabela tbody tr')].map(tr => [...tr.cells].map(c => c.textContent.trim()));
      const ach = k => (tl.find(l => l[0] === k) || []).slice(1).join(' ; ');
      o.relRec = ach('Receitas');
      o.relTotRec = ach('Total de receitas');
      o.relMor = ach('Moradia');
      o.relTotDes = ach('Total de despesas');
      o.relRod = [...document.querySelectorAll('#cr-rel .cr-tabela tfoot td')].map(c => c.textContent.trim()).join(' ; ');
      o.relKpis = [...document.querySelectorAll('#cr-rel .cr-kpi')].map(k => k.querySelector('.cr-kpi-l').textContent + '=' + k.querySelector('.cr-kpi-v').textContent).join(' ; ');
      o.relCols = [...document.querySelectorAll('#cr-rel .cr-tabela thead th')].map(t => t.textContent).join(',');
      return o;
    });
    eq('aba Matriz existe', r.aba, true);
    eq('matriz aparece e a visão geral some', r.vis, 'block|none');
    eq('setembro: receita 7.200 contra 6.100 previstos, em verde', r.recSet, '7.200/6.100|true');
    eq('julho: receita sem previsão', r.recJul, '6.000/—');
    eq('receitas: acumulado jan–out, % e total do ano', r.recAc, '25.200 ; 12.100 ; 208% ; 25.200 ; 12.100');
    eq('moradia em outubro: 1.500 de 2.000, sem vermelho', r.morOut, '1.500/2.000|false');
    eq('moradia: acumulado não inclui a meta de dezembro, o total do ano sim', r.morAc, '1.500 ; 3.500 ; 43% ; 1.500 ; 5.500');
    eq('lazer pago em novembro aparece no mês e no ano, mas não no acumulado', r.lazNov, '999|120|1.119');
    eq('total de despesas no acumulado', r.totDes, '1.620 ; 4.300 ; 38%');
    eq('resultado no acumulado (sem %)', r.res, '23.580 ; 7.800 ; —');
    eq('grupos na ordem receitas, despesas', r.grupos, 'Receitas,Despesas');
    eq('cabeçalho mostra a faixa do acumulado e o total do ano', r.cabAc, 'Acumuladojan–out | Total 2026');
    eq('mês atual destacado', r.agora, 'Out');
    eq('só realizado tem uma coluna por mês e o filtro esconde receitas e resultado', r.soReal, '16|true|true');
    eq('clicar no mês abre a visão geral nele', r.clique, 'geral|8');
    eq('ano sem dados mostra aviso', r.vazio, 'Sem metas nem realizado em 2027.');
    eq('acompanhamento do mês continua igual', r.perMes, 'Período: Outubro de 2026 || R$ 2.000,00 ; R$ 1.500,00 ; — ; 75.0% ; ✓ No limite');
    eq('acompanhamento só analisa: sem botão de criar meta (metas ficam nas abas de metas)', r.btnMeta, false);
    eq('acumulado: faixa, moradia e receitas somadas', r.perAcum,
      'Período: Acumulado de 2026: jan–out · até o último mês com realizado, para comparar os mesmos meses || R$ 3.500,00 ; R$ 1.500,00 ; — ; 42.9% ; ✓ No limite || R$ 12.100,00 ; R$ 25.200,00 ; R$ 500,00 ; 208.3% ; ✓ Atingida');
    eq('acumulado: sem botão de criar meta (ele cria meta de um mês só)', r.btnMetaAcum, false);
    eq('acumulado: rodapé com totais do período', r.rodAcum, 'Total de receitas=R$ 12.100,00 ; Total de despesas=R$ 4.300,00 ; Saldo=R$ 7.800,00');
    eq('trimestre do mês selecionado', r.perTri, 'Período: 4º trimestre de 2026 (out–dez) || R$ 4.000,00 ; R$ 1.500,00 ; — ; 37.5% ; ✓ No limite');
    eq('ano inteiro', r.perAno, 'Período: Ano de 2026 inteiro (jan–dez) || R$ 5.500,00 ; R$ 1.500,00 ; — ; 27.3% ; ✓ No limite');
    eq('nada foi gravado ao trocar de visão', r.dados, '7|10');
    eq('relatório: colunas', r.relCols, 'Categoria,Tipo,Orçado,Realizado,Diferença a favor,% atingido,Situação');
    eq('relatório: linha de receitas', r.relRec, 'Receitas ; R$ 12.100,00 ; R$ 25.200,00 ; R$ 13.100,00 ; 208,3% ; ✓ atingida');
    eq('relatório: total de receitas', r.relTotRec, 'Receitas ; R$ 12.100,00 ; R$ 25.200,00 ; R$ 13.100,00 ; 208,3% ; ');
    eq('relatório: moradia', r.relMor, 'Despesas ; R$ 3.500,00 ; R$ 1.500,00 ; R$ 2.000,00 ; 42,9% ; ✓ dentro');
    eq('relatório: resultado orçado e realizado no rodapé', r.relRod, 'Resultado (receitas − despesas − investimentos) ;  ; R$ 7.800,00 ; R$ 23.580,00 ; R$ 15.780,00 ;  ; ');
    eq('sem erros de JavaScript', errs.join(' | '), '');
    await ctx.close();
  }
  await b.close(); srv.fechar();
  T.forEach(t => console.log(`${t.ok ? '✓' : '✗'} ${t.n}${t.ok ? '' : `  → obtido: ${t.g} | esperado: ${t.e}`}`));
  const ok = T.filter(t => t.ok).length;
  console.log(`\n${ok}/${T.length} verificações passaram`);
  process.exit(ok === T.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
