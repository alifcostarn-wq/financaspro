# ChangeLog — FinançasPro

Todas as alterações relevantes do sistema são registradas neste arquivo.

---

## [2026-12-29] Senha, backup, extrato OFX e data de hoje

### Corrigido
- **Importação do extrato (OFX):**
  - Duas compras de mesmo valor no mesmo dia agora entram as duas. Antes, a segunda era descartada.
  - O que você já lançou não entra de novo: aparece como "Já lançado" e vem desmarcado.
  - Lançamento igual em aberto ou sem conta aparece como "Lançamento em aberto", também desmarcado.
  - Entrada e saída de mesmo valor no mesmo dia não se confundem mais.
  - Valores com separador de milhar são lidos certo.
- **Data depois das 21h:** o app já contava o dia seguinte. Agora "hoje" segue o relógio do aparelho, e a conta que vence no dia só fica vencida depois da meia-noite.
- **"Limpar Dados"** trazia de volta registros antigos. Agora o app fica vazio.

### Alterado
- **A senha de administrador saiu do código.** Cada aparelho tem a sua, criada por você, guardada de forma protegida e só no navegador. A senha antiga não funciona mais.
- **Os lançamentos, dívidas e contas que vinham no código saíram.** Num navegador novo, o app começa vazio. Os dados já salvos nos aparelhos em uso não mudam.

### Implementado
- **Restaurar backup**, em Configurações › Dados: mostra o que há no arquivo e o que será substituído antes de confirmar. "Desfazer restauração" volta ao que era.
- **Criar ou trocar a senha**, em Configurações › Senha de administrador.
- **Aviso quando não dá para salvar**, se o armazenamento do navegador estiver cheio.

### Melhorado
- O arquivo de backup leva a data no nome.
- As senhas dos usuários cadastrados também passam ao formato protegido, no próximo acesso de cada um.

Lançamentos já importados ou gravados com a data errada não são corrigidos automaticamente.

### Testes
- Novo `tests/test-dados-seguros.js`, com 36 verificações.

---

## [2026-12-29] Dívidas: parcela mensal só das dívidas em aberto

### Corrigido
- **"Pgto Mensal" e "% Salário"**, na aba Dívidas, somavam também a parcela de dívidas já quitadas. Agora contam só as que ainda têm saldo.

### Alterado
- **Dashboard:** "Dívidas / salário" e a nota de saúde financeira usam a mesma conta. Quem tem dívida quitada pode ver o percentual cair e a nota subir.
- O alerta de limite do salário na aba Dívidas segue o valor corrigido.

### Melhorado
- Aba Dívidas, Dashboard e Painel executivo agora usam a mesma função e mostram sempre o mesmo valor. O Diagnóstico e o relatório de quitação já contavam só as dívidas em aberto.

### Testes
- `tests/test-dividas-painel.js`: duas verificações novas (31 no total).

---

## [2026-12-28] Menu principal em nova ordem

### Alterado
- **Os módulos do menu seguem o uso do dia a dia**, do que se abre mais para o que se abre menos:
  - Visão Geral: Dashboard
  - Dia a dia: Lançamentos, Contas a Pagar, Cartões de Crédito
  - Patrimônio: Contas Bancárias, Investimentos, Dívidas
  - Planejamento: Orçamento, Kanban
  - Análises: Relatórios, Diagnóstico
  - Sistema: Configurações

### Melhorado
- Os títulos dos grupos dizem o que há em cada um. "Lançamentos", "Financeiro" e "Organização" deram lugar a "Dia a dia", "Patrimônio", "Planejamento" e "Análises".

Nenhum módulo foi renomeado ou removido, e nenhum cálculo ou dado salvo mudou. A ordem vale no computador, no menu recolhido e no celular.

### Testes
- `tests/test-menu.js`: confere a nova ordem.

## [2026-12-28] Baixa de fatura: cada compra na sua categoria

### Alterado
- **O pagamento da fatura não conta mais inteiro em "Serviços & Financeiro".** Cada compra do cartão entra na categoria e subcategoria dela.
- Vale no Dashboard, Relatórios, DRE, Orçamento, Fluxo de Caixa, Despesas Pessoais e na análise por categoria de Contas Bancárias.
- **Vale também para as faturas já pagas.** A divisão é calculada na hora; nenhum dado salvo foi alterado.
- Faturas em aberto, nas previsões por categoria, seguem a mesma regra.
- Pagou mais que a soma das compras: só a diferença (juros, multa ou compra não lançada) vai para a categoria escolhida, que começa em "Serviços & Financeiro".
- Pagou menos: a redução é dividida entre as compras, na proporção de cada uma.
- Fatura sem compras lançadas: vai inteira para a categoria escolhida, como antes.

### Implementado
- **"Pagar Fatura" mostra quanto vai para cada categoria** antes de confirmar. A categoria só é pedida quando há diferença ou quando a fatura não tem compras.
- **Lançamentos:** a linha da fatura mostra o valor de cada categoria.

### Melhorado
- Em Lançamentos, Contas a Pagar e Contas Bancárias, a busca por categoria encontra a fatura pelas compras. O filtro de categoria de Contas a Pagar também.

Saldo, valor pago e extrato não mudam: a fatura continua sendo um lançamento só, e nada é contado em dobro.

### Testes
- Novo `tests/test-fatura-categorias.js`, com 22 verificações.
- `tests/test-detalhe-pagar.js`: a fatura mostra a categoria da compra.

---

## [2026-12-27] Dívidas: painel, indicadores e relatórios

### Implementado
- **Três visões na aba Dívidas:** Painel, Minhas dívidas (a lista de sempre) e Relatórios.
- **Painel com 5 indicadores novos**, abaixo dos que já existiam: vencidas, próxima parcela, próximos 30 dias, só registro e fim das parcelas.
- **Quatro quadros no Painel:**
  - **Para quem você deve:** da maior dívida para a menor, com o peso no total e quanto já foi quitado. Tocar abre a dívida.
  - **Próximas parcelas:** as vencidas primeiro, com o botão "✓ Pagar".
  - **Saldo devedor daqui para frente:** quanto falta no fim de cada mês, separando com parcelas e só registro.
  - **Parcelas por mês:** pago, vencido e a pagar.
- **Três relatórios novos**, na aba Dívidas e na Central de Relatórios:
  - **Posição por credor:** valor original, já pago, quanto falta, situação e observação.
  - **Parcelas a pagar:** as vencidas e as dos próximos 12 meses.
  - **Pagamentos feitos:** por período, com o que foi pago a mais (juros, multa) ou a menos.
- Todos têm gráfico, tabela, CSV e impressão. "Quitação projetada" também aparece na aba.

### Alterado
- A aba Dívidas abre no Painel. Depois de salvar uma dívida, abre em "Minhas dívidas".
- Dívidas "só registro" entram nos totais e na posição por credor, mas ficam fora das parcelas e da data de término.

### Melhorado
- Relatório "Quitação projetada": com mais de 5 dívidas, as menores se juntam em "Outras" no gráfico. Antes, ficavam várias séries com o mesmo cinza.
- Celular: os valores dos indicadores nos relatórios não aparecem mais cortados.
- "Ver dívida" em Contas a Pagar abre direto na lista.

Nenhuma regra de cálculo mudou: painel e relatórios só leem o que já está cadastrado.

### Testes
- Novo `tests/test-dividas-painel.js`, com 29 verificações.
- `tests/test-relatorios.js` e `tests/test-excluir-parcela.js` ajustados às novas visões e ao catálogo de 18 relatórios.

---

## [2026-12-27] Dívidas: só registrar, sem criar parcelas

### Implementado
- **"Só registrar" em "+ Nova Dívida".** A janela agora pergunta "Como quer controlar esta dívida?":
  - **Com parcelas:** como já era.
  - **Só registrar:** anota para quem deve e quanto deve hoje. Valor original e observação são opcionais.
- **Bloco "Só registro" na aba Dívidas**, com o total e um cartão por dívida: credor, valor, observação e data da última atualização.
- **"✎ Atualizar"** no cartão, para mudar o valor quando pagar uma parte ou a dívida crescer. O cartão mostra quanto já foi pago; com valor 0, a dívida aparece como "Quitada".
- O registro soma na dívida total, no saldo devedor e no patrimônio. **Não** cria parcelas, contas a pagar, previsão no fluxo de caixa nem lançamentos, e não conta no pagamento mensal nem no % do salário.

### Alterado
- Dívidas antigas sem parcelas e sem parcela mensal aparecem no bloco "Só registro" e podem ser atualizadas. Os valores delas não mudam.
- Relatório "Dívidas: quitação projetada": dívida sem parcelas nem parcela mensal não entra mais na data de quitação. Antes, o relatório inventava uma data dez anos à frente.

### Melhorado
- A janela "Nova Dívida" abre sempre limpa. Antes, trazia os dados da última dívida digitada.

### Testes
- Novo `tests/test-divida-registro.js`, com 23 verificações.
- `tests/test-baixa-parcial.js`: um seletor agora olha só para a janela de pagamento.
- Suíte completa: 1209 verificações em 32 arquivos.

---

## [2026-12-15] Contas a Pagar: nova baixa parcial depois da primeira

### Corrigido
- **Depois de uma baixa parcial, a conta só oferecia "Pagar o restante".** Agora dá para registrar outra baixa parcial, quantas vezes precisar, até quitar a conta.
- O campo de valor vazio mostrava um aviso errado de "a mais (juros/multa)". Não mostra mais.

### Implementado
- **"+ Nova baixa parcial"** na conta "Parcial", em dois lugares:
  - no rodapé do detalhe, ao lado de "✓ Pagar o restante";
  - no menu ⋯ da lista.

  O botão abre o pagamento com o valor em branco e o cursor no campo. A janela mostra o que já foi pago e o que falta ("Já pago R$ 345,93 em 1 pagamento · falta R$ 854,07").
- **"O que vai pagar agora?"** no topo da janela de pagamento, em toda conta:
  - **Pagar tudo** (ou **Tudo o que falta**, se a conta já tem pagamento): preenche o valor que quita a conta, por exemplo "R$ 854,07 · quita a conta".
  - **Só uma parte:** deixa o valor em branco, com o aviso "Digite quanto vai pagar agora. O que faltar de R$ 854,07 continua em aberto.", e o botão vira "Registrar baixa parcial".
  - A escolha acompanha o valor digitado: um valor menor marca "Só uma parte" e o valor que falta marca "Tudo o que falta".
  - Com valor menor, a janela continua perguntando como registrar ("Baixa parcial" já marcada ou "Quitar com desconto") e mostra quanto vai faltar.

### Melhorado
- **Botão de confirmar sempre à vista.** A janela de pagamento agora tem cabeçalho e rodapé fixos. Em tela baixa, como a de um notebook, só o meio rola.
- **Teclado:** as setas trocam entre "Tudo o que falta" e "Só uma parte" sem tirar o foco da escolha.
- **Celular:** no detalhe da conta parcial, "+ Nova baixa parcial" e "✓ Pagar o restante" ficam lado a lado, numa linha só.

### Testes
- `tests/test-baixa-parcial.js` passou de 31 para 49 verificações. Agora cobre:
  - a escolha no topo e "Só uma parte" sem valor;
  - a 2ª e a 3ª baixa parcial, pelo detalhe e pelo menu ⋯;
  - o teclado e a quitação depois de três pagamentos;
  - o botão de confirmar à vista numa tela de 650 px de altura.
- `tests/test-botoes-destaque.js` agora espera a transição de cor terminar antes de medir. Com a máquina ocupada, ele às vezes lia a cor no meio da troca de tema.
- Suíte completa, já com as mudanças da `main` (PRs #1 a #12): 1186/1186 em 31 arquivos.

---

## [2026-12-10] Novo módulo: Diagnóstico

Novo item **Diagnóstico** no menu (logo abaixo de Relatórios). Ele lê os lançamentos, contas, cartões, dívidas e metas que você já tem e explica, em linguagem simples, para onde está indo o seu dinheiro e o que fazer para melhorar. É só leitura: nada é gravado e nenhuma regra de cálculo mudou.

### Implementado
- **Resumo em poucas frases**: quanto entrou, quanto saiu, quanto foi investido e quanto sobrou; as 3 categorias que mais pesam; se os gastos subiram ou caíram e o que puxou; e quanto dá para economizar seguindo as recomendações.
- **Indicadores** com a comparação com o período anterior: Recebeu, Gastou, Investiu, Sobrou e Guardou da renda (referência de 20%).
- **O que fazer para melhorar**: recomendações em ordem de prioridade (Urgente, Importante, Oportunidade), cada uma com o porquê, um atalho para a tela certa e a **economia estimada por mês**. Regras: contas em atraso, gastar mais do que ganha, dívidas acima do limite, categorias acima da meta, gastos que subiram ou são novos, guardar menos de 20%, reserva de emergência abaixo de 3 meses, parcelas pesando na próxima fatura, assinaturas, gastos por escolha acima de 30%, maiores gastos sem meta e despesas sem categoria.
- **Potencial de economia** por mês e por ano, sem contar duas vezes a mesma categoria.
- **Para onde vai o dinheiro**: as categorias com média por mês, % das despesas e tendência (▲▼, estável ou novo). Toque numa categoria para abrir as subcategorias.
- **Necessidades, desejos e investimento** comparados com a regra 50/30/20 (mesma classificação do Orçamento).
- **O que mais mudou**: os gastos que mais subiram e os que caíram, por subcategoria.
- **Gastos que se repetem**: contas recorrentes e o que aparece quase todo mês com o mesmo valor, com destaque para as assinaturas. Compras parceladas não entram.
- **Cartão, parcelas e dívidas**: quanto das despesas vai no cartão, parcelas da próxima fatura e dos próximos 12 meses, parcelas de dívidas e quantos meses a reserva cobre.
- **Contas e metas**: contas em atraso (as mesmas de Contas a Pagar) e cada meta do orçamento contra o gasto médio.
- Períodos: Este mês, Mês passado, 3, 6 e 12 meses. Os períodos longos usam meses fechados, para a média não cair por causa de um mês pela metade.

### Alterado
- Menu lateral ganhou o item Diagnóstico.

### Melhorado
- Funciona no celular (indicadores em 2 colunas, cartões empilhados) e no tema claro.
- Novo `tests/test-diagnostico.js` com 41 verificações, incluindo a que confere que nada é gravado e que os números batem com os lançamentos.
## [2026-12-10] Investimentos: aba "Desafios" para poupar de forma gamificada

Inspirado no Desafio das 52 semanas (só a ideia, feito do zero no visual Noite Clara). Os desafios guardam os próprios dados à parte (`desafios` no backup): marcar um depósito não cria lançamento e não muda saldos, investimentos, orçamento nem relatórios. Nenhuma regra de cálculo mudou.

### Implementado
- **Aba Desafios** em Investimentos, ao lado da **Carteira** (a tela de antes, sem mudanças). O botão do topo vira "+ Novo desafio" e a aba mostra quantos desafios estão ativos.
- **Cinco tipos de desafio**, com prévia do total antes de começar:
  - **52 semanas**: semana 1 guarda 1×, semana 2 guarda 2×… (valor inicial à escolha; com R$ 1 junta R$ 1.378).
  - **52 semanas invertido**: começa pelo maior valor e termina leve.
  - **365 dias**: um depósito por dia, crescendo aos poucos (com R$ 0,05 junta R$ 3.339,75).
  - **Envelopes**: envelopes numerados, sem ordem nem data, com botão **🎲 Sortear envelope**.
  - **Minha meta**: quanto quer juntar e em quantos depósitos (por semana ou por mês), em partes iguais.
- **Grade para riscar** cada depósito com um clique (clicar de novo desmarca). Destaca a semana/dia/mês atual e o que ficou para trás.
- **Progresso**: barra com o guardado × total e a marca de onde você deveria estar hoje; aviso de "em dia", "adiantado" ou "falta X para ficar em dia" (com o valor); próximo depósito com botão "✓ Guardei".
- **Sequência 🔥**: semanas (ou dias/meses) seguidas com depósito, e o recorde.
- **Conquistas**: primeiro depósito, 25%, 50%, 75%, sequências, adiantado, R$ 1.000 guardados e desafio concluído, com comemoração (confete) ao ganhar. Uma conquista ganha não se perde.
- **Resumo no topo**: guardado nos desafios, desafios ativos, melhor sequência e conquistas.
- Editar (nome, valores, início) e excluir desafios.

### Alterado
- Investimentos agora tem duas abas: Carteira e Desafios.

### Melhorado
- Testes novos: `tests/test-desafios.js`, com 46 verificações, incluindo que nenhum número da Carteira e nenhum outro dado salvo muda ao marcar depósitos. `test-botoes-destaque` passa a contar o "Cancelar" do novo formulário.

---

## [2026-12-10] Fluxo de Caixa: expandir e retrair as categorias

O demonstrativo do Fluxo de Caixa agora abre e fecha as linhas, como os grupos de uma planilha. É só apresentação, os valores não mudam.

### Implementado
- Clique em **( + ) Entradas** ou **( − ) Saídas** para esconder ou mostrar as categorias do grupo. Fechado, o grupo mostra quantas categorias tem e o total continua aparecendo.
- Clique numa **categoria** (as que têm a seta ▸) para abrir as **subcategorias** dela, com os valores de cada período, o total e a participação.
- Botões **⊞ Expandir tudo** (abre os grupos e todas as subcategorias) e **⊟ Retrair tudo** (deixa só saldos e totais).
- Funciona também pelo teclado (Tab + Enter).

### Alterado
- A dica embaixo do título explica que dá para expandir e retrair.
- A escolha de aberto ou fechado continua ao trocar entre Realizado/Previsto e Mensal/Semanal/Diário.

### Melhorado
- 9 verificações novas em `tests/test-fluxo-caixa.js` (agora 53), incluindo a que confere que as subcategorias somam exatamente a categoria.

---

## [2026-12-10] Fluxo de Caixa no modelo de planilha

O Fluxo de Caixa ganhou um demonstrativo no formato das planilhas clássicas de fluxo de caixa: os períodos nas colunas e as entradas e saídas por categoria nas linhas. É só outra forma de mostrar os mesmos números da tela. Nenhuma regra de cálculo mudou.

### Implementado
- **Demonstrativo do fluxo de caixa** (Relatórios › Fluxo de Caixa), logo abaixo da conta do caixa:
  - Linhas como na planilha: Saldo inicial, **( + ) Entradas** por categoria, Total de entradas, **( − ) Saídas** por categoria, Total de saídas, Saldo do período e Saldo final.
  - Colunas: os meses do ano, as semanas ou os dias do mês, conforme o botão Mensal / Semanal / Diário. No diário aparecem os 31 dias com o dia da semana.
  - À direita, a coluna **Total** e a **Participação** de cada categoria no total de entradas ou de saídas.
  - Categorias numeradas ("1 - Moradia", "2 - Alimentação"...) e ordenadas pelo total.
  - Segue o Realizado / Previsto e a opção de incluir contas, faturas e dívidas em aberto. O período atual fica destacado e a projeção aparece em itálico.
  - Clicar no título de um período abre as movimentações dele.
  - Botão **⬇ CSV** que exporta o demonstrativo no mesmo formato.

### Alterado
- O cartão "Período a período" e os gráficos continuam como estavam, agora abaixo do demonstrativo.

### Melhorado
- 11 verificações novas em `tests/test-fluxo-caixa.js` (agora 44). Elas conferem que cada coluna do demonstrativo soma exatamente as entradas e saídas do período a período e que os saldos batem com a conta do caixa.

---

## [2026-12-10] Apuração mensal, matriz por conta, gráfico de uma categoria e medidores de metas

Mais quatro ideias das planilhas (J-Fin e orçamento do provedor), no mesmo estilo de demonstrativo da Apuração do ano. Elas só mostram de outro jeito os números que o app já calcula. Nenhuma regra de cálculo mudou.

### Implementado
- **Apuração mensal** (Relatórios › Visão Anual): três meses lado a lado (por padrão o mês passado, este e o próximo). Cada um mostra receitas, despesas e resultado realizados, depois a receber, a pagar e a realizar, e por último o previsto. Os botões ‹ › e "Hoje" mudam os meses, inclusive na virada do ano. As três tabelas têm sempre as mesmas linhas, para os valores ficarem alinhados.
- **Mês a mês por conta e forma de pagamento** (Relatórios › Por Categoria): cada conta ou cartão × os 12 meses, com total, média e %. Segue o "Só pendente" e a categoria em foco da matriz de categorias, e ordena clicando no título da coluna. Com "compras no cartão" ligado, cada compra aparece no cartão em que foi feita.
- **Uma categoria no ano** (Orçamento › Matriz): gráfico com o realizado (barras) e o orçado (linha) de cada mês da categoria escolhida, com o resumo do ano e o % do orçado até o mês atual. O mês acima do orçado fica em vermelho. Escolha a categoria no seletor ou clicando no nome dela na matriz.
- **Metas atingidas** (Orçamento › Visão Geral): três medidores em meia-lua.
  - Receitas recebidas sobre a previsão, com a parte a receber mais clara.
  - Orçamento de despesas usado (pago + pendente): verde até 80%, amarelo até 100% e vermelho acima disso.
  - Investimento feito sobre a meta.
  - Sem meta no mês, o medidor avisa.

### Alterado
- Na Matriz do Orçamento, o nome da categoria agora é clicável e abre o gráfico dela.

### Melhorado
- 26 verificações novas em `tests/test-demonstrativos.js`, que agora tem 68. Os números conferem com a Apuração do ano, com a matriz de categorias e com o resumo do orçamento.

---

## [2026-12-10] Relatórios: "Apuração do ano" e matriz de categorias no estilo de demonstrativo

Ideias dos demonstrativos da planilha J-Fin (Apuração e Grupos e Subgrupos), feitas do zero no visual Noite Clara. As tabelas só reorganizam os lançamentos que já existem. Nenhuma regra de cálculo mudou.

### Implementado
- **Apuração do ano** (Relatórios › Visão Anual): os 12 meses nas colunas e o total do ano.
  - Bloco **realizado**: receitas e despesas realizadas, investido e resultado realizado.
  - Bloco **a realizar**: contas a receber, contas a pagar e resultado a realizar. Em "a pagar" entram os lançamentos pendentes e também as contas, faturas e parcelas de dívida em aberto, pelo vencimento.
  - Por último, o **resultado previsto** de cada mês (realizado + a realizar).
  - Mostra os dois ao mesmo tempo, então não depende do botão Realizado/Previsto. O mês atual fica destacado e há um aviso quando um mês que já passou ainda tem contas a pagar.
- **Mês a mês por categoria** (Relatórios › Por Categoria) ganhou controles próprios:
  - **Abrir subcategorias** na própria tabela: pela seta de cada categoria ou por "Abrir subcategorias", que abre todas.
  - **Só pendente**: o que ainda falta pagar ou receber. Em despesas entram também as contas, faturas e parcelas de dívida em aberto, e o total do mês bate com "Contas a pagar" da Apuração.
  - **Filtro por conta ou cartão**.
  - **Ordenar** clicando no título de qualquer coluna (nome, mês ou total). O segundo clique inverte a ordem.

### Alterado
- As duas tabelas usam um visual de demonstrativo: grade com colunas separadas, linhas zebradas, coluna de rótulos sombreada, total separado e destacado, resultados em faixa, subcategorias recuadas com "└", linhas numeradas, % fora da grade e uma linha de filtros no topo (Período • Conta • Modo • Tipo • Status).
- A matriz de categorias **deixou de ter o mapa de calor**. Agora o zero aparece apagado e o total fica em destaque.
- Clicar no nome do mês na matriz agora ordena a tabela. Para analisar um mês, use os botões de mês no topo da tela.

### Melhorado
- Testes novos: `tests/test-demonstrativos.js`, com 42 verificações. A apuração confere com o Resumo Anual no Realizado e no Previsto.

---

## [2026-12-10] Dashboard: "O mês dia a dia" e "Calendário de contas"

Duas ideias tiradas da planilha J-Fin, feitas do zero no visual do app. Elas só mostram de outro jeito os dados que o app já tinha. Nenhuma regra de cálculo mudou.

### Implementado
- **Gráfico "O mês dia a dia"**: o valor acumulado de cada dia do mês escolhido (linha cheia) contra o mês anterior (linha tracejada). Dá para alternar entre **Despesas**, **Receitas** e **Saldo**.
  - O resumo compara até o mesmo dia, por exemplo "Despesas até o dia 15: R$ 4.566,40 · ▲ 2,2% vs R$ 4.469,20 em set". A cor diz se a variação é boa ou ruim (despesa subindo é ruim).
  - Segue o botão Realizado/Previsto do topo. No Realizado, o mês atual para em hoje; no Previsto, vai até o fim do mês.
  - O último ponto da linha é sempre igual ao cartão do topo (Receitas, Despesas ou Saldo do mês).
- **Calendário de contas**: o mês em grade, com quanto falta pagar (vermelho) e receber (verde) em cada dia, e o total do mês no topo.
  - Entram as contas a pagar, as faturas de cartão e as parcelas de dívida em aberto, mais os lançamentos ainda pendentes ou agendados.
  - Dia com conta atrasada fica destacado em vermelho e o dia de hoje fica contornado.
  - Clicar no dia mostra a lista daquele dia, com o botão **Pagar**, que abre o pagamento na aba certa. Clicar de novo fecha a lista.
  - No celular, cada dia mostra só pontinhos coloridos; o toque mostra os valores.

### Alterado
- O Dashboard ganhou uma linha nova, logo abaixo de "Receitas e despesas" e "Precisa de atenção".

### Melhorado
- 20 verificações novas em `tests/test-dashboard.js` (gráfico, calendário, Previsto, celular). A verificação da altura da página passou de 1.500px para 2.000px por causa da linha nova.

---

## [2026-12-10] Orçamento: abas separadas "Metas de Receitas" e "Metas de Despesas"

A antiga aba "Ajustar Metas" misturava tudo num seletor e não deixava criar meta por subcategoria. Agora cada tipo tem a sua aba, e as outras abas ficam só para a análise do orçado × realizado. Nenhuma regra de cálculo mudou e as metas já salvas continuam valendo, no mesmo formato.

### Implementado
- **Aba "💸 Metas de Despesas"**: lista todas as categorias de despesa com as suas subcategorias. Basta digitar o teto na linha da **categoria** ou da **subcategoria**; grava ao sair do campo e o valor 0 remove a meta.
  - Cada linha mostra pago, pendente (inclusive contas a pagar da subcategoria), saldo, % usado, média dos últimos 3 meses e situação (No limite, Atenção, Vai estourar, Estourou).
  - Atalhos só de despesas: copiar do mês anterior, replicar para os próximos meses, sugerir pela média de 3 meses, meta com observação e limpar as despesas do mês.
  - **Metas de Investimento** ficam numa seção recolhível no fim dessa aba.
- **Busca de categoria** nas duas abas de metas (acha também pelo nome da subcategoria).
- Subcategorias sem meta nem movimento ficam recolhidas: o botão "＋ Meta em outra subcategoria" abre todas da categoria.

### Alterado
- **Aba "Receitas" virou "💰 Metas de Receitas"**, só com a edição das receitas previstas por categoria e por subcategoria (fonte). O gráfico "Receitas: Previsto × Recebido por Fonte" foi para a **Visão Geral**.
- A aba **"Ajustar Metas" saiu**. Links antigos para ela abrem "Metas de Despesas".
- Abas de análise primeiro (Visão Geral, Acompanhamento, Anual, Matriz) e depois as duas de metas, separadas por um divisor.
- Visão Geral, Acompanhamento, Anual e Matriz não editam mais metas: saíram os botões "+ Receita prevista" e "+ Meta de despesa" do cabeçalho, o "Editar receitas" da Visão Geral e o "+ Meta" do Acompanhamento. Os botões "Metas ›" do resumo levam à aba certa.
- "Limpar mês" agora limpa só o tipo da aba (receitas, ou despesas e investimentos).

### Melhorado
- A categoria que só tem metas nas subcategorias mostra a soma delas e continua aceitando um teto próprio para a categoria inteira.
- Testes novos (`tests/test-orcamento-metas.js`, 23 verificações) e testes de receitas e matriz atualizados para as abas novas.

---

## [2026-12-09] Orçamento: matriz do ano, acumulado do ano e receitas no Orçado × Realizado

Ideias trazidas da planilha "ORÇAMENTO MENSAL". Nenhuma regra de cálculo existente mudou: as telas novas só somam o que o Orçamento já calcula mês a mês.

### Implementado
- **Aba "🗂 Matriz" no Orçamento.** Uma tabela com as categorias nas linhas e os 12 meses nas colunas, com realizado e orçado lado a lado.
  - Agrupada em Receitas, Despesas e Investimentos, com total de cada grupo e a linha **Resultado** (receitas − despesas − investimentos).
  - Colunas finais: **Acumulado** (de janeiro até o último mês com realizado), **% atingido** do acumulado e **Total do ano**.
  - Despesa acima do orçado fica em vermelho; receita que atingiu a previsão fica em verde.
  - Opções para mostrar só o realizado ou só o orçado e para filtrar por tipo. Clicar num mês abre esse mês na Visão Geral.
  - No celular a tabela rola de lado e a coluna da categoria fica fixa.
- **Período no Acompanhamento:** além do mês selecionado, agora dá para ver o **trimestre do mês**, o **acumulado do ano** e o **ano inteiro**, com metas, realizado, pendente, saldo, % e situação somados no período.
  - O acumulado vai só até o último mês com realizado (no ano atual, no máximo até o mês de hoje). Assim o orçado e o realizado cobrem os mesmos meses.

### Alterado
- **Relatório "Orçado × Realizado"** (Central de Relatórios) agora mostra receitas e investimentos, além das despesas:
  - indicadores de receita recebida contra a prevista, despesa realizada contra a orçada e **resultado realizado contra o orçado**;
  - gráfico com receita prevista, receita recebida, despesa orçada e despesa realizada;
  - tabela com a coluna Tipo, total de cada tipo, "Diferença a favor" e "% atingido", e o resultado orçado × realizado no rodapé.

### Melhorado
- No acumulado, trimestre e ano, o botão "+ Meta" do Acompanhamento some, porque ele cria a meta de um mês só.
- Testes novos (`tests/test-orcamento-matriz.js`, 34 verificações) conferem a matriz, os períodos e o relatório com valores calculados à mão.

---

## [2026-12-09] Orçamento reorganizado: receitas com o mesmo peso das despesas

### Implementado
- **Aba "💰 Receitas" no Orçamento.** Lista cada fonte de receita (categoria e subcategorias) com Previsto, Recebido, A receber, Falta, % e Situação.
  - O valor previsto é digitado direto na linha e grava ao sair do campo. Digitar 0 remove a previsão.
  - Atalhos só de receitas: copiar do mês anterior, replicar para os próximos meses e sugerir pela média recebida em 3 meses (arredonda para baixo).
  - Gráfico de colunas Previsto × Recebido por fonte.
  - Fontes que receberam dinheiro sem previsão aparecem como "Não previsto".
- **Botão "+ Receita prevista"** no topo da tela, ao lado de "+ Meta de despesa". O modal já abre no tipo certo, com título e rótulo próprios.
- **Quadro do Mês** na Visão Geral: Receitas, Despesas, Investimentos e Saldo, com Previsto, Realizado, Pendente, Projetado e Diferença.
- **Sem receita prevista no mês**, a tela avisa qual referência está usando (salário das Configurações ou receita recebida) e oferece um botão para transformar esse valor em receita prevista.

### Alterado
- **Topo do Orçamento:** os 6 indicadores focados em despesa viraram 3 blocos do mesmo tamanho:
  - **Receitas:** previsto, recebido, a receber e quanto falta entrar;
  - **Despesas:** orçado, pago, pendente e quanto ainda cabe;
  - **Saldo do mês:** previsto (receitas − despesas − investimentos), realizado até agora e projetado com os pendentes.
- **"Renda de referência" saiu da tela.** O texto agora fala em "receita prevista" e só cita o salário quando não há previsão.
- **Visão Anual:** a tabela ganhou Receita prevista, Receita recebida, Saldo previsto e Saldo realizado. O gráfico mostra as receitas em linhas sobre as colunas de despesa.
- **Acompanhamento e Ajustar Metas:** as receitas vêm primeiro. O rodapé mostra os totais de receitas, despesas, investimentos e o saldo, e não só as despesas.
- **Títulos das pizzas e colunas** da Visão Geral deixam claro que são de despesas.

### Melhorado
- **Leitura do Orçamento:** passa a avisar quando não há receita prevista, quando falta receita para entrar e quando entrou mais que o previsto.
- **Modal de meta:** mostra a média dos últimos 3 meses também para receitas.
- **Celular:** os três blocos do resumo ficam um embaixo do outro, sem estourar a largura.

### Regras
- **Cálculos de despesa iguais.** Realizado, pendente, hierarquia categoria/subcategoria e regra 50/30/20 continuam os mesmos.
- **Dados salvos compatíveis, sem migração.** As receitas previstas usam as mesmas metas do tipo Receita que já existiam (`orcs`). Metas antigas sem ano continuam valendo.

### Testes
- Novo `tests/test-orcamento-receitas.js` (44 verificações, no computador e no celular).
- Suíte completa: 939/939.

---

## [2026-12-09] Relatórios no design "Noite Clara" (só aparência)

### Alterado
- **Abas dos Relatórios** (Central, Visão Anual, Por Categoria, Despesas Pessoais, Fluxo de Caixa e DRE Mensal, Semanal e Diário):
  - viraram um controle segmentado, igual ao Realizado/Previsto do Dashboard;
  - o texto ficou maior (13 px), em Inter;
  - a Central de Relatórios fica em verde.
- **Despesas em laranja nos relatórios.** Valores de despesa nas tabelas, no DRE e nos números do topo seguem o laranja do Dashboard, no lugar do vermelho. Quedas e prejuízos continuam com o sinal (−) e as setas ▲/▼.
- **Números do topo com menos cores.** Só receitas (verde) e despesas (laranja) têm cor. Média, maior despesa, quantidade e demais números ficam em texto claro, sem o amarelo, o roxo e o azul misturados.

### Melhorado
- **Seletores de período, fonte e comparação:** Inter, cantos de 12 px e campos mais altos.
- **Botões Previsto e Realizado:** maiores e na fonte nova.
- **Central de Relatórios:**
  - o item escolhido no menu virou uma pílula com o ícone em verde;
  - os títulos ficaram maiores;
  - os rótulos estão em letra normal, sem tudo em maiúsculas.
- **Indicadores da Central:**
  - o que está bom ganha um fundo verde suave, e o que pede atenção um fundo cor de tijolo, no lugar do traço na lateral;
  - os valores ficaram maiores.
- **Painel fixado:** blocos com mais respiro e títulos em Sora.
- **Leitura do Período (Despesas Pessoais):**
  - saiu a faixa colorida na lateral de cada linha, porque a cor já aparece no texto;
  - o texto ficou maior.
- **Tema claro:** recebeu os mesmos ajustes.

### Regras
- **Nenhuma lógica financeira foi alterada.** A mudança é só CSS no bloco `design-v2`, válida apenas dentro da página de Relatórios. Cálculos, totais, gráficos e dados salvos continuam iguais.
- **As cores dos gráficos foram mantidas.** São as validadas para daltonismo (`--viz-*`).

### Testes
- Suíte completa: 895/895.

---

## [2026-12-09] Novo design "Noite Clara" (só aparência)

### Alterado
- **Paleta mais calma.** O fundo agora é azul-noite (`#070b12`), as superfícies são mais escuras e as bordas mais discretas. O verde da marca ficou mais claro (`#34e3a0`) e aparece nas ações e nas receitas.
- **Despesas em laranja.** Os números de despesa usam o laranja `#ff9470`, no claro `#c2522e`. O vermelho continua reservado para o que é urgente: vencidas, exclusões e erros.
- **Tipografia.** Os textos usam **Inter**, os títulos continuam em **Sora** e os valores em **JetBrains Mono**.
- **Textos secundários mais legíveis.** O cinza dos rótulos ficou mais claro (`#7a8ba3`, antes `#4d6178`) e passa no contraste mínimo.

### Melhorado
- **Menu lateral:**
  - o item ativo virou uma pílula arredondada com o ícone em verde, sem o traço na lateral;
  - o saldo no rodapé fica num cartão.
- **Cabeçalho das páginas:** título maior (28 px) e mais espaço em volta.
- **Números do topo:**
  - cartões com cantos de 16 px, sem a mancha colorida no canto;
  - valores maiores;
  - no Dashboard, o "Saldo do mês" ganha destaque em verde suave.
- **Precisa de atenção:** cada aviso é um cartão. O urgente tem fundo cor de tijolo e o de atenção um contorno âmbar, no lugar do traço lateral.
- **Botões, campos e janelas:**
  - cantos mais arredondados e campos mais altos, mais fáceis de tocar;
  - as janelas têm mais respiro e títulos maiores.
- **Tabelas:**
  - mais espaço entre as linhas;
  - os selos ("Pendente", "Pago") não quebram mais em duas linhas.
- **Tema claro:** recebeu os mesmos ajustes, com fundo `#f3f6fa` e cartões brancos.
- **Celular:** as mesmas cores e cantos. As medidas que os testes conferem continuam iguais.

### Implementado (parcelas)
- **Selo de parcela "3/10" com barrinha de progresso.** A barra fica azul e verde na última parcela. Aparece em:
  - **Contas a Pagar**, no lugar do selo azul antigo;
  - **Lançamentos**, embaixo da descrição, em toda descrição que termina em "(3/10)" ou "parcela 3/10";
  - **Dashboard**, em "Últimos lançamentos".
- **Detalhe do parcelamento: linha do tempo.** Ao abrir uma conta parcelada (ou dívida, ou recorrência), uma faixa mostra um trecho por parcela:
  - verde: paga;
  - amarelo: a próxima;
  - vermelho: vencida;
  - meio verde: paga em parte;
  - cinza: em aberto.

  A parcela aberta fica contornada, e ao passar o mouse aparecem número, data e situação. Fica acima da barra de progresso, que não mudou.
- **Nova conta parcelada: prévia em destaque.**
  - No topo da prévia, o valor de cada parcela em letras grandes ("10 × R$ 459,90") e o período ("Ago/2026 → Mai/2027").
  - Quando o 1º vencimento está no passado, a prévia avisa quantas já venceram ("3 já venceram") e cada uma ganha a marca **venceu** na tabela.

### Regras
- **Nenhuma lógica financeira foi alterada.**
  - As cores, fontes e componentes são um bloco de estilo (`<style id="design-v2">`) no fim do `<head>`.
  - As parcelas usam três funções novas que só montam HTML (`seloParcela`, `seloParcelaDaDesc` e a linha do tempo no detalhe), com os números que o sistema já calculava.
  - Nada muda nos cálculos, nos totais nem nos dados salvos.
- **O texto das listas continua igual.** Em Lançamentos e no Dashboard, o número do selo vem do estilo, porque a descrição já traz o "(3/10)".
- **As cores dos gráficos foram mantidas.** São as validadas para daltonismo (`--viz-*`).

### Testes
- Novo `tests/test-design-v2.js` (18 verificações), cobrindo:
  - o bloco de estilo, a fonte e a cor das despesas;
  - o selo em Contas a Pagar, Lançamentos e Dashboard;
  - a linha do tempo no detalhe;
  - o destaque e as parcelas vencidas na prévia.
- Suíte completa: 895/895.

---

## [2026-12-07] Contas a Pagar: baixa parcial

### Corrigido
- **Pagar menos do que o valor quitava a conta.** O valor menor era tratado como "desconto" e a conta ia direto para "Pago". Agora, quando o valor pago é menor do que falta, a janela pergunta como registrar, já marcada em **Baixa parcial**:
  - **Baixa parcial:** a conta fica **"Parcial"** e o resto continua em Contas a Pagar ("faltam R$ 120,00");
  - **Quitar com desconto:** a conta fica paga, como antes.

### Implementado
- **Cada pagamento em parte é um lançamento próprio**, na data e na conta bancária em que o dinheiro saiu ("Luz — 1º pagamento", "Luz — 2º pagamento (quitação)"). O saldo do banco e o fluxo de caixa ficam certos.
- **Pagar o restante.** A janela mostra "Já pago R$ 80,00 em 1 pagamento · falta R$ 120,00", sugere o que falta e já vem com a conta bancária do último pagamento. O pagamento que completa o valor quita a conta.
- **Na lista:**
  - **Linha:** selo azul "Parcial", o que falta ("R$ 120,00 · falta · de R$ 200,00") e o que já foi pago ("R$ 80,00 pago · último em 15/10/2026");
  - **Menu ⋯:** "✓ Pagar o restante" e "↩ Desfazer o último pagamento";
  - **Filtro:** novo status "Pago em parte".
- **Detalhe da conta:** a seção **"Pagamentos desta conta"** lista cada pagamento (data, conta bancária, observação, valor), com **↩ Desfazer** em cada um e o total pago e o que falta. No rodapé, "✓ Pagar o restante".
- **O que falta vale em todo o sistema:**
  - totais de Contas a Pagar: "A pagar" conta só o que falta e "Pago" inclui os pagamentos em parte;
  - dashboard, compromissos, projeção do fluxo de caixa e orçamento.
- **Conta vencida paga em parte** continua em atraso pelo que falta: data em vermelho, "Venceu há 10d" e entra em "Vencidas".

### Regras
- **Exclusão:** conta com pagamento em parte fica travada, como a conta paga. A única opção é "↩ Desfazer o último pagamento". Ao excluir um parcelamento, as parcelas com pagamento (pagas ou em parte) ficam.
- **Desfazer:** "Desfazer pagamento" numa conta paga em partes desfaz só o último pagamento, e a conta volta a ficar "Parcial".
- **Edição da conta:**
  - marcar como paga registra o que falta como pagamento final;
  - voltar para "em aberto" desfaz o pagamento que quitou;
  - se o valor da conta ficar menor ou igual ao já pago, ela fica quitada;
  - não dá para passar para o cartão uma conta que já tem pagamento.
- **Recorrência:** encerrar a recorrência não apaga uma ocorrência futura que já tem pagamento em parte.
- **Valor a mais** continua sendo registrado como juros/multa.

### Testes
- Novo `tests/test-baixa-parcial.js` (31 verificações), cobrindo:
  - a escolha na janela e o lançamento de cada pagamento, com o banco;
  - a lista, os totais, o filtro, os compromissos e o "pagar o restante";
  - a quitação, o detalhe, desfazer e quitar com desconto;
  - a conta vencida, a trava da exclusão, a edição e a recorrência.
- Suíte completa: 877/877.

---

## [2026-12-02] Relatórios: aba Fluxo de Caixa redesenhada

### O que incomodava
- **Tela longa:** cerca de 2.500 px, com os mesmos totais repetidos três vezes (quadros, "Leitura do Caixa" e tabela).
- **Números quebrados:** com 6 quadros lado a lado, o "R$" ficava numa linha e o número na outra.
- **Cores demais:** verde, vermelho, azul, roxo, amarelo e laranja ao mesmo tempo, sem hierarquia.
- **Gráficos que confundiam:** no Realizado, a linha do saldo seguia reta pelos meses que ainda não aconteceram. Havia notas técnicas como "Dois gráficos no mesmo eixo do tempo…".
- **Tabela de 8 colunas:** "Reservado" toda zerada e "Disponível" repetindo o saldo. No celular rolava de lado e os valores quebravam.

### Melhorado
- **A conta do caixa no topo:** Saldo inicial **+** Entradas **−** Saídas **=** Saldo final.
  - Entradas e saídas trazem a média por período.
  - O saldo final vem em destaque, com "▲ sobrou" ou "▼ faltou" no período.
- **Leitura curta, no máximo quatro linhas:**
  - se o caixa fica negativo, ou o ponto mais baixo;
  - quanto sobra ou falta em média;
  - os períodos com déficit, ou o melhor período;
  - o que está em reserva, ou quantos valores ainda não foram pagos.
- **Gráfico do saldo:**
  - no Realizado, termina hoje;
  - no Previsto, a projeção fica tracejada, com ponto vazado e a marca "hoje";
  - sombra vermelha só quando o saldo fica abaixo de zero.
- **Gráfico "quanto sobrou ou faltou":** uma barra por período (verde sobrou, laranja faltou; a projeção fica mais clara). Ao passar o mouse aparecem entradas, saídas e o resultado. Clicar numa barra ou num ponto abre as movimentações do período.
- **Tabela enxuta:** Período, Entradas, Saídas, Resultado (com ▲/▼) e Saldo no fim.
  - "Disponível" só aparece quando há conta de reserva.
  - Linhas marcadas como "agora" e "projeção"; dá para abrir pelo teclado (Enter).
- **Modo à vista:** a etiqueta "✓ Realizado" ou "📋 Previsto" explica o que entra na conta, com o atalho para o outro modo. No Previsto, a opção das contas, faturas e dívidas em aberto vira um botão que guarda a escolha.
- **Ano sem nada realizado:** a tela explica e aponta o Previsto, em vez de mostrar gráficos vazios.
- **Celular:**
  - a conta vira uma lista (rótulo à esquerda, valor à direita);
  - a tabela e as movimentações viram cartões, sem rolar de lado;
  - entradas e saídas aparecem como "+R$" e "−R$", nas cores da legenda.
- **Tamanho:** a tela ficou cerca de 15% mais curta no computador e muito mais leve de ler.

### Corrigido
- A média de falta por dia mostrava um prazo sem sentido ("o saldo dura cerca de 6875 dias"). Agora a média considera todos os períodos, e o prazo só aparece quando importa: até 36 meses, 26 semanas ou 60 dias.

### Testes
- Novo `tests/test-fluxo-caixa.js` (33 verificações), cobrindo:
  - a conta fechando;
  - o Realizado parando em hoje e o Previsto com projeção;
  - os gráficos sem eixo duplo, com a marca de hoje e o tracejado;
  - a tabela, o detalhe, o semanal e o diário;
  - as reservas, o ano sem dados e o CSV;
  - o celular.
- Suíte completa: 846/846.

---

## [2026-12-02] Cartão: aumentar o limite

### Implementado
- **"⬆ Aumentar limite".** O banco aumentou o limite? Registre na janela própria, que mostra:
  - **hoje:** o limite atual, quanto está em uso e quanto está disponível, com a barra de uso;
  - **novo limite:** digitado, ou por um atalho (**+R$ 500, +R$ 1.000, +R$ 2.000, +R$ 5.000, +10%, +25%, +50%**). O campo tem a calculadora;
  - **data e observação:** a data é hoje por padrão; a observação é opcional (ex.: "aumento oferecido pelo app do banco");
  - **antes e depois:** o limite (com quanto e quantos % aumentou), o disponível e o uso do limite. O botão confirma o valor: "⬆ Aumentar para R$ 6.000,00".
- **Histórico do limite.** Cada aumento fica guardado com data, de quanto para quanto e a observação. Mudanças feitas pela edição do cartão também entram, inclusive reduções, em vermelho. O histórico aparece na janela do aumento.
- **Desfazer.** Depois de salvar aparece o aviso "✓ Limite aumentado de … para …", com **↩ Desfazer**.
- **Onde aparece o atalho:**
  - no detalhe do cartão, ao lado do nome;
  - no próprio cartão (ícone ⬆, junto com editar e excluir);
  - no alerta que surge quando **80% ou mais** do limite está em uso ("⚠️ 90% do limite em uso: sobram R$ 110,00");
  - na **compra que passa do limite** e na **conta a pagar no cartão que passa do limite livre**. Nesses casos, a janela já vem com o limite redondo que cobre a compra e abre por cima dela; ao salvar, a compra continua aberta e já usa o limite novo;
  - na edição do cartão, com uma dica que leva ao aumento com data e histórico.
- **Último aumento à vista.** Embaixo do "Limite Total" do detalhe aparece "↑ +R$ 1.000,00 em 02/12/2026".
- **Limite novo vale na hora** para o disponível, o % de uso, o destino das compras e os relatórios.

### Regras
- O novo limite precisa ser **maior que o atual**. Para diminuir, use ✎ Editar cartão; a redução também fica no histórico.
- A data do aumento não pode ser depois de hoje.

### Corrigido
- Editar um cartão com bandeira fora da lista (ex.: "Master", de dados antigos) apagava a bandeira ao salvar. Agora ela é mantida.

### Testes
- Novo `tests/test-aumentar-limite.js` (35 verificações), cobrindo:
  - a janela, os atalhos e a prévia;
  - as validações;
  - salvar e desfazer;
  - o histórico, inclusive pela edição do cartão;
  - o atalho no cartão e o alerta de 80%;
  - a compra e a conta no cartão que passam do limite;
  - o celular.
- `test-calculadora.js`, `test-fatura-fechada.js` e `test-botoes-destaque.js` ajustados ao novo campo e ao novo botão.
- Suíte completa: 813/813.

---

## [2026-12-02] Botões de excluir e cancelar em destaque

### Melhorado
- **Excluir na confirmação em vermelho cheio.** Quando a janela pergunta se é para excluir, o botão de exclusão é vermelho cheio com texto branco e em negrito. Vale para:
  - "Excluir conta";
  - "Excluir as N parcelas em aberto" e "Encerrar a recorrência";
  - "Excluir só esta parcela" e "Excluir e diminuir a dívida";
  - "Sim, excluir" e o "Excluir" do plano de contas.
- **Excluir como ação secundária com contorno vermelho forte.** Onde a exclusão fica ao lado de outras ações, o botão tem borda vermelha de 2px e texto vermelho em negrito; ao passar o mouse, fica vermelho cheio. Vale para:
  - "✕ Excluir compra" na edição da compra;
  - "Excluir" da aplicação;
  - "✕ Excluir" no detalhe da conta a pagar;
  - "Excluir" nas opções do lançamento;
  - as opções menores de exclusão ("Excluir somente esta parcela/conta", "Excluir e dividir o valor").
- **"Cancelar" e "Voltar" bem visíveis** (24 botões, em todas as janelas): texto claro em negrito, borda de 2px e fundo destacado do resto da janela.
- **Contraste medido.** Título e explicação de cada botão ficam acima de 4,5:1, no tema escuro e no claro. O vermelho cheio é um pouco mais fechado para o texto branco ficar legível, e no tema claro o contorno usa um vermelho mais escuro.
- **Mais detalhes:**
  - opção desligada fica apagada e sem clique;
  - o foco do teclado fica visível;
  - o ✕ pequeno das listas continua discreto.

### Testes
- Novo `tests/test-botoes-destaque.js` (16 verificações), cobrindo:
  - os 24 "Cancelar"/"Voltar";
  - vermelho cheio e contorno em cada janela;
  - contraste medido no tema escuro e no claro;
  - o efeito ao passar o mouse e a opção desligada;
  - o ✕ das listas sem mudança.
- Suíte completa: 778/778.

---

## [2026-12-02] Cartão: excluir só uma parcela na fatura em aberto + vencimento da fatura em destaque

### Implementado
- **Excluir só esta parcela.** Na fatura em aberto, o menu ⋯ de uma compra parcelada ganhou **"✕ Excluir só esta parcela (3/3)"**. A confirmação mostra o antes e o depois:
  - **fatura:** por exemplo, de R$ 424,80 para R$ 357,98;
  - **compra:** por exemplo, de R$ 200,46 para R$ 133,64. As outras parcelas ficam com o mesmo valor e a mesma numeração, como no extrato do banco;
  - **limite:** quanto é liberado.
- **Recálculo automático em todo o sistema.** O total da fatura, o limite disponível, Contas a Pagar, Dashboard, Relatórios e Orçamento passam a contar sem a parcela excluída.
- **Desfazer na hora.** Depois de excluir aparece o aviso "Parcela 3/3 de … excluída: a fatura passou de … para …", com **↩ Desfazer**.
- **Restaurar depois.** Na edição da compra aparece o quadro "Parcela excluída", com **↺ Restaurar**.
- **Selo "sem a 3/3".** Nas outras faturas e na lista de Compras, a compra mostra o selo e o valor original riscado ao lado do valor novo.
- **Vencimento da fatura em destaque:**
  - **Fatura Detalhada:** o vencimento ganhou um quadro próprio, antes do total, com a data em letra grande, o dia da semana e quanto falta ("sexta · em 23 dias").
  - **Cores da urgência:** azul (mais de 7 dias), âmbar (até 7 dias), vermelho (vence hoje ou vencida) e verde (paga).
  - **Ciclo da fatura:** a fatura fechada e a aberta têm uma linha colorida "📅 Vencimento dd/mm/aaaa · em N dias".
  - **Cartão:** mostra "📅 vence dd/mm" da fatura do mês.
  - **Faturas do Ano:** as que faltam pagar mostram quanto falta para vencer ("· em 14 dias"; vencidas em vermelho, "· há 3 dias").
  - **Celular:** o quadro do vencimento ocupa a largura toda, no topo da fatura.

### Regras (as mesmas das contas pagas)
- **Parcela em fatura paga** fica travada: a única opção é **↩ Desfazer o pagamento da fatura**.
- **Última parcela que sobrou** não se exclui por aqui: a opção some do menu, porque excluí-la é o mesmo que excluir a compra.
- **"Excluir compra"** com parcela em fatura já paga: a parcela paga **fica** e saem só as parcelas em aberto. O aviso lista quais ficam e quais saem.
- **Compra toda em faturas pagas** fica travada até desfazer o pagamento.
- **Edição:** mudar o valor mantém a parcela excluída, e a prévia mostra o novo valor da compra. Mudar o número de parcelas faz a excluída voltar; a prévia avisa antes de salvar.

### Testes
- Novo `tests/test-excluir-parcela-cartao.js` (51 verificações), cobrindo:
  - vencimento em destaque: cores, ciclo, cartão, tabela e celular;
  - excluir, desfazer e restaurar a parcela;
  - recálculo da fatura, do limite, de Contas a Pagar e do orçamento;
  - trava de fatura paga e excluir compra com parcela paga;
  - edição da compra.
- `test-editar-compras.js` e `test-fatura-fechada.js` ajustados ao novo menu e ao vencimento em destaque.
- Suíte completa: 762/762.

---

## [2026-11-30] Janela de lançamento arrastável

### Implementado
- **Arrastar a janela "Novo Lançamento".** Segure o topo da janela (onde fica o título e a alça **⋮⋮**) e arraste para qualquer lugar da tela. Assim dá para ver o que está atrás enquanto preenche o lançamento.
- **O fundo clareia** quando a janela sai do centro (sem o desfoque), para facilitar a consulta das informações atrás dela.
- **A janela fica sempre inteira na tela.** Não dá para arrastá-la para fora, e ela se reajusta se a janela do navegador diminuir ou se o formulário crescer.
- **Lembra a posição.** A janela reabre onde você a deixou, inclusive depois de recarregar a página (a posição fica salva neste navegador).
- **Voltar ao centro:** botão **⌖ Centralizar** no topo (aparece quando a janela está fora do centro) ou **duplo clique** no topo.
- O ✕, o "clicar fora para fechar" e todos os campos continuam funcionando como antes. Soltar o arraste fora da janela não a fecha.
- **No celular** nada muda: a janela continua presa ao rodapé, como uma folha, sem arrastar.

### Testes
- Novo `tests/test-arrastar-lanc.js` (18 verificações): mover, limites da tela, lembrar a posição, centralizar, fechar e celular.
- `test-conta-cartao.js`: a verificação da fatura paga agora não depende da data de hoje (falhava perto do fim do mês). Suíte completa: 711/711.

---

## [2026-11-18] Contas a Pagar: conta paga não se exclui; excluir o parcelamento mantém as pagas

### Corrigido
- **Excluir o parcelamento apagava parcelas já pagas.** Agora "Excluir todo o parcelamento" remove **somente as parcelas em aberto**. As pagas e os lançamentos delas continuam. O mesmo vale para "encerrar a recorrência".
- O aviso diz quantas parcelas já estão pagas. O botão passa a ser **"Excluir as N parcela(s) em aberto"**.

### Alterado
- **Conta paga fica travada.** Ao tentar excluir uma conta paga, o sistema mostra 🔒 *"Conta paga não pode ser excluída"*, e a única opção é **↩ Desfazer o pagamento**. Desfeito o pagamento, a conta volta a ficar em aberto e a exclusão aparece no mesmo instante.
- **Conta no cartão com a fatura já paga** também fica travada, com o atalho **💳 Ver a fatura do cartão** (para excluir, reabra ou desfaça o pagamento da fatura).
- **Parcela paga de dívida** segue a mesma regra: para excluí-la, desfaça o pagamento antes. Antes ela podia ser excluída junto com o pagamento.
- A trava vale para todos os caminhos: menu ⋯, detalhe da conta, aba Dívidas e exclusão da compra pelo cartão.

### Testes
- Novo `tests/test-excluir-conta.js` (14 verificações): parcelamento com parcela paga, conta paga travada, desfazer e excluir, recorrência e fatura paga.
- `test-excluir-parcela.js` e `test-conta-cartao.js` ajustados à nova regra. Suíte completa: 693/693.

---

## [2026-11-18] Celular: listas em cartões, filtros recolhíveis e extrato em páginas

### 🎯 O que foi pedido

Analisar a parte móvel do sistema e corrigir os problemas encontrados.

### 🔎 O que a análise mostrou

Foram verificadas 11 telas a 390 px e a 360 px de largura, mais as janelas de cadastro:

- nenhuma tela passava da largura;
- as listas de **Lançamentos** e **Contas a Pagar** eram tabelas largas (917 e 792 px), e o **valor**, a
  **situação** e o botão **⋯** ficavam escondidos à direita;
- o extrato de **Bancos** mostrava todas as movimentações de uma vez (página com quase 18.000 px de altura);
- os filtros ocupavam meia tela;
- havia textos de 9 px e botões de 21 a 26 px, pequenos para o dedo;
- a saudação do Dashboard aparecia deslocada para a direita.

### ✨ Implementado

- **Listas em cartões no celular:** cada item mostra a descrição e o **valor** em cima, e a data, a categoria (ou
  origem) e a situação embaixo, com o ⋯ ao lado. Nada fica fora da tela e nada rola de lado.
  - **Lançamentos**;
  - **Contas a Pagar** (as compras da fatura abrem em largura inteira);
  - **extrato de Bancos** (mostra só o lado com valor, entrada ou saída, e o saldo depois do movimento);
  - **faturas do ano em Cartões**.
- **Filtros recolhíveis:** à vista ficam só o ano, o mês e a busca. O botão **"⚙ Mais filtros"** mostra os
  outros e, fechado, avisa quantos estão em uso (ex.: "· 1 em uso"). Vale para Lançamentos, Contas a Pagar e
  Bancos.
- **Extrato em páginas:** mostra 60 movimentações por vez (as mais recentes), e "Mostrar mais" traz as outras.
  Ao mudar um filtro, a contagem recomeça. Isso vale também no computador.
- **Textos e toques maiores no celular:**
  - rótulos e notas dos números com 10,5 px (eram 9 px);
  - botões pequenos com pelo menos 32 px;
  - ✎/✕ dos cartões com 34 px;
  - links como "Ver investimentos" com área de toque maior.

### 🔧 Corrigido

- Saudação do Dashboard alinhada à esquerda no celular.
- Saiu o "+" da barra do topo: ele repetia o botão flutuante de novo lançamento.
- Os meses do eixo dos gráficos não ficam mais inclinados; quando não cabem, alguns são pulados.

### 🧪 Testes

- **`test-celular.js` — 21 verificações:**
  - nenhuma tela passa da largura;
  - cartões nas quatro listas (valor e ações dentro da tela);
  - extrato em páginas;
  - filtros recolhíveis com o contador;
  - tamanho dos textos e dos botões, saudação, barra do topo e eixo dos gráficos;
  - nenhum erro de JS.
- `test-editar-compras.js` atualizado: no celular, a lista de Contas a Pagar não rola mais de lado.
- **676 verificações** passando em 17 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

- Nenhum: só muda a forma de mostrar. No computador, a única diferença é o extrato de Bancos em páginas de 60.

---

## [2026-11-18] Dívidas: excluir uma parcela só e recalcular o restante

### 🎯 O que foi pedido

Poder excluir **apenas uma parcela** de uma dívida (por exemplo, numa renegociação), com o restante
**recalculado automaticamente**. Antes só dava para excluir a dívida inteira.

### ✨ Implementado

- **Botão ✕ em cada parcela** da dívida, em três lugares:
  - na tabela de parcelas da aba Dívidas;
  - no menu ⋯ da parcela em Contas a Pagar;
  - no detalhe da parcela em Contas a Pagar.
- **Duas formas de excluir**, e cada botão já mostra o resultado antes de confirmar:
  - **Excluir e diminuir a dívida:** o total cai pelo valor da parcela e as outras parcelas não mudam
    (ex.: R$ 2.400,00 vira R$ 2.000,00);
  - **Excluir e dividir o valor nas que ficam:** o valor da parcela é repartido entre as parcelas em aberto
    e o total da dívida continua o mesmo (ex.: cerca de +R$ 133,33 em cada uma de 3 parcelas).
- **Recálculo automático do que fica:**
  - as parcelas são renumeradas (de 6 parcelas, a dívida passa a ter 5: 1/5 a 5/5);
  - total, saldo devedor, parcela mensal e quantidade de parcelas pagas são recalculados;
  - os lançamentos dos pagamentos que já foram feitos passam a mostrar a numeração nova.
- **Parcela paga:** o aviso diz que o pagamento e o lançamento dela também saem.
- Com o detalhe aberto, ele continua na próxima parcela em aberto da mesma dívida.
- **Limites:**
  - a única parcela de uma dívida não se exclui por aqui (para isso, exclua a dívida);
  - "dividir o valor" fica desligado quando não sobra nenhuma parcela em aberto para receber o valor.

### 🧪 Testes

- **`test-excluir-parcela.js` — 15 verificações:**
  - diminuir a dívida pela aba Dívidas;
  - dividir o valor pelo detalhe de Contas a Pagar;
  - excluir parcela paga (o lançamento sai e a numeração dos outros muda);
  - menu ⋯;
  - os limites e nenhum erro de JS.
- `test-acoes.js` e `test-detalhe-pagar.js` atualizados com o botão novo.
- **655 verificações** passando em 16 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

- Nada muda sozinho: só muda a dívida em que você excluir uma parcela, e só depois de escolher a opção.

---

## [2026-10-31] Contas a Pagar: detalhe da conta com todas as parcelas

### 🎯 O que foi pedido

Ao clicar numa conta a pagar, mostrar as **informações dela** e as **parcelas pagas ou em aberto**, com a
**descrição completa**.

### ✨ Implementado

- **Clique na linha abre o detalhe** (em qualquer ponto fora dos botões). A descrição também é um botão, então
  dá para abrir pelo teclado. No menu ⋯ entrou "🔎 Detalhes e parcelas"; o primeiro item continua sendo "Pagar".
- **Informações da conta ou parcela:**
  - vencimento;
  - valor (e o valor pago, com juros/multa ou desconto quando difere do previsto);
  - situação (paga em…, vence em…, venceu há…);
  - conta usada no pagamento, ou o cartão e a fatura;
  - categoria › subcategoria;
  - tipo (parcela X de N, ocorrência da recorrência com a regra, conta única);
  - observação e observação do pagamento.
- **Todas as parcelas, com a descrição completa de cada uma:** número, descrição, observações, vencimento, valor
  e situação (paga em dd/mm com a conta, vencida há N dias, vence em N dias).
  - Resumo: total, pagas, em aberto (e vencidas), próxima parcela e barra de quanto já foi pago.
  - Filtros: Todas · Em aberto · Pagas · Vencidas.
  - A parcela clicada fica marcada e a lista rola até ela; clicar noutra parcela mostra as informações dela.
  - **✓ Pagar** e **↺ Desfazer** em cada parcela, sem sair do detalhe.
- **Funciona para todas as origens:**
  - **conta parcelada:** todas as parcelas do parcelamento;
  - **conta recorrente:** todas as ocorrências geradas, com a periodicidade, desde quando e até quando;
  - **parcela de dívida:** todas as parcelas da dívida, com valor da dívida, saldo devedor e juros;
  - **dívida sem parcelas cadastradas:** as parcelas estimadas, o saldo, a parcela mensal e quantos meses faltam;
  - **fatura de cartão:** as compras da fatura com a parcela de cada uma (ex.: 1 de 10) e o valor total da compra;
  - **conta no cartão:** em qual fatura entra e quando ela vence;
  - **conta única:** as informações, sem lista de parcelas.
- **Botões do rodapé**, sempre à vista: Pagar ou Desfazer pagamento, Editar e Excluir (contas); Pagar parcela e
  Ver dívida (dívidas); Pagar fatura e Ver fatura no cartão (faturas). Pagar, editar e excluir abrem por cima do
  detalhe, e ele se atualiza sozinho depois. Se a conta for excluída, o detalhe fecha.

### 🔧 Alterado

- Menu ⋯ da lista: novo item "Detalhes e parcelas" (ou "Detalhes e compras", na fatura), antes de "Excluir".
- A descrição das contas na lista passa a ser protegida contra HTML (o texto aparece igual).

### 🧪 Testes

- **`test-detalhe-pagar.js` — 48 verificações:**
  - clique na linha, informações, resumo e lista completa com observações e pagamento com desconto;
  - filtros, escolha de outra parcela, pagar e desfazer pela lista;
  - dívida (pagar pela janela e "Ver dívida"), recorrente (rolagem até a ocorrência e filtro de vencidas) e
    fatura (compras e parcelas);
  - dívida estimada, conta única, conta no cartão e conta paga;
  - editar e excluir pelo detalhe, menu ⋯, teclado e clique no "▸ compras" sem abrir o detalhe;
  - celular e nenhum erro de JS.
- `test-acoes.js` atualizado com o item novo do menu ⋯.
- **640 verificações** passando em 15 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

- Nenhum: o detalhe só lê os dados. Pagar, desfazer, editar e excluir usam os mesmos caminhos de antes.

---

## [2026-10-28] Aba Investimentos: aplicações, juros por mês e projeção de lucro

### 🎯 O que foi pedido

Criar uma aba no sistema para tratar de **investimentos**: aplicações financeiras, **rendimentos mensais de juros**
e **projeções de lucro** dos investimentos.

### ✨ Implementado

- **Nova aba "Investimentos"** no menu (em Financeiro, depois de Contas Bancárias; no celular, em "Mais").
- **A carteira em quatro números:** valor atual, total aplicado, rendimento acumulado (em R$ e %) e juros por mês
  (com quanto isso dá no ano).
- **Cadastro de aplicações com rentabilidade:**
  - produto (CDB, LCI, LCA, Tesouro Selic, Prefixado e IPCA+, poupança, debênture, CRI/CRA, fundo, previdência,
    ações, FII, ETF, cripto), banco ou corretora, data da aplicação, vencimento e isenção de IR;
  - rentabilidade em % do CDI, prefixada, IPCA + taxa, Selic + taxa, regra da poupança ou sem taxa fixa (renda
    variável, com retorno esperado opcional para a projeção);
  - o formulário mostra quanto a taxa dá ao ano e ao mês (ex.: 110% do CDI ≈ 15,11% ao ano);
  - **"Estou aplicando agora"**: cria o lançamento de aplicação e o dinheiro sai da conta escolhida;
  - **"Já tenho essa aplicação"**: registra o que já estava aplicado antes do sistema, sem mexer no saldo das
    contas (e, se quiser, quanto vale hoje).
- **Lista de aplicações:** rentabilidade, aplicado, valor atual (estimado ou informado), rendimento, juros por mês e
  vencimento (com quanto falta), total da carteira e as aplicações encerradas num grupo à parte.
- **Detalhe de cada aplicação:**
  - aplicado, valor atual, rendimento e quanto sobra se resgatar hoje (já sem IR e IOF);
  - juros por mês e quanto deve valer no vencimento (lucro, IR e líquido);
  - todas as movimentações;
  - botões Aportar, Resgatar, Atualizar saldo, Editar e Excluir.
- **Valor de hoje:**
  - estimado pela taxa a partir das aplicações e dos resgates (dias corridos; para de render no vencimento);
  - **"Atualizar saldo"** usa o valor que o banco ou a corretora mostra, e a estimativa recomeça dali;
  - renda variável vale pelo último saldo informado.
- **Juros por mês:**
  - gráfico do ano com o que já rendeu (até hoje) e o que ainda deve render (até dezembro), com seletor de ano;
  - resumo com total, média por mês e quanto entrou na conta, mais uma tabela com os mesmos valores;
  - ao passar o mouse, o mês mostra as aplicações que mais renderam e o acerto quando um saldo informado corrige
    a estimativa.
- **Onde está o dinheiro:** valor por produto e quanto da carteira é isento de IR.
- **Projeção de lucro:**
  - prazo de 6 meses a 20 anos, aporte por mês opcional e taxa dos aportes (padrão: a média da carteira);
  - mostra o valor no fim, os juros do período, o IR estimado, o lucro líquido e os juros por mês no fim;
  - gráfico do dinheiro aplicado × juros e tabela por aplicação (hoje, no fim, juros, IR e líquido);
  - sem nenhuma aplicação, funciona como simulador de aportes.
- **IR e IOF estimados:**
  - tabela regressiva da renda fixa: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% depois;
  - IOF nos resgates dos primeiros 30 dias;
  - LCI, LCA, CRI, CRA e poupança são isentos; renda variável e previdência ficam de fora (têm regras próprias).
- **Taxas de referência editáveis:** CDI 13,65% ao ano, Selic 13,75% ao ano, IPCA 4,58% em 12 meses e TR 0,17% ao mês
  (valores de 28/10/2026). Depois de 45 dias, a aba lembra de conferir.
- **Avisos na aba:**
  - aplicação vencida sem resgate, com botão para registrar o resgate total;
  - movimentações que parecem investimento mas estão contadas como receita ou despesa.
- **Investimentos antigos sem taxa** (inclusive os feitos em Bancos ou vindos do extrato) aparecem por categoria ›
  subcategoria, pelo valor aplicado, com o botão **"Cadastrar taxa"**: as movimentações passam a ser da aplicação.
- **No lançamento:**
  - campo **"Aplicação"** em aplicações e resgates (e em Receitas › Rendimentos);
  - no resgate, a estimativa de quanto do valor é rendimento, com o botão "Usar";
  - **"Resgatei tudo"** preenche o valor e o rendimento e encerra a aplicação;
  - **"Rendimento que entrou na conta"** (dividendos, cupons) liga a receita à aplicação.

### 🔧 Alterado

- **Dashboard:**
  - o patrimônio soma os investimentos pelo valor de hoje, com o rendimento estimado ou informado (sem aplicações
    cadastradas, o valor continua o mesmo);
  - o link "investido" abre a nova aba;
  - "Precisa de atenção" avisa de aplicação vencida.
- **Lançamentos:** "Ver carteira ›" virou "Ver investimentos ›" e abre a aba.
- O modal **"Seus investimentos"** saiu: a aba faz o que ele fazia, e mais.
- Cores dos gráficos novos (dinheiro aplicado × juros) validadas para daltonismo e contraste nos temas claro e escuro.

### 🧪 Testes

- **`test-aba-investimentos.js` — 98 verificações, conferidas com contas feitas no próprio teste, sem o código do
  sistema:**
  - taxas, IR e IOF;
  - valor de hoje de cada tipo de aplicação (CDB, LCI vencida, Tesouro IPCA+ com saldo informado, ações e
    poupança com resgate);
  - a aba (números, lista, aviso e composição) e os juros por mês (o total do ano bate com a variação do valor;
    acerto pelo saldo informado);
  - projeção (valor, IR e aportes);
  - detalhe, aportar, resgate parcial e total, rendimento recebido, editar lançamento, atualizar e apagar saldo;
  - cadastro (validações, "aplicando agora", "já tenho"), cadastrar taxa de grupo antigo, editar, taxas de
    referência e excluir;
  - Dashboard e Lançamentos, celular, tema claro, tela vazia e nenhum erro de JS.
- `test-investimentos.js` e `test-menu.js` atualizados para a aba.
- **592 verificações** passando em 14 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

- **Nada muda sozinho:** caixa, DRE, relatórios e orçamento continuam iguais, porque aplicação e resgate seguem
  sendo os mesmos lançamentos.
- O que já foi investido aparece na aba agrupado por categoria, pelo valor aplicado (sem rendimento), até você
  cadastrar a taxa.
- Tudo na aba é **estimativa** com as taxas de referência. Para o valor exato, use "Atualizar saldo" com o número
  do banco ou da corretora.

---

## [2026-10-27] Investimentos: aplicação não é despesa, resgate não é receita

### 🎯 O que foi pedido

Corrigir e melhorar a parte de **investimento**: o dinheiro que volta de um investimento entrava como
**receita**, e o que era investido aparecia nas **despesas**.

### 🐛 O que estava errado

- **Não existia "resgate".** Para registrar o dinheiro voltando do investimento, só dava para lançar uma
  Receita: a receita do mês ficava inflada e o patrimônio contava o mesmo dinheiro duas vezes (no caixa e
  como "investido").
- **DRE (Relatórios → DRE mensal, semanal e diário):** as movimentações feitas direto em Bancos entravam
  assim: toda entrada como receita e toda saída como despesa — inclusive aplicação e resgate. Exemplo: uma
  aplicação de R$ 700 em RDB aparecia em "Despesas Operacionais" e um resgate de R$ 300 em "Receitas Brutas".
- **Importação de extrato (OFX):** todo crédito virava Receita e todo débito virava Despesa — "APLICACAO
  RDB", "RES APLIC AUT", "RESGATE CDB" do banco entravam como despesa e receita.
- **Bancos → Nova entrada** só oferecia categorias de receita.

### ✨ Implementado

- **Novo tipo "Resgate de investimento"** no lançamento, ao lado de "Investimento (aplicação)":
  - usa as categorias de investimento (Tesouro Direto, Renda Fixa, LCI & LCA…);
  - o dinheiro volta para a conta, mas **não é receita** — e diminui o que está investido;
  - campo opcional **"Desse valor, quanto é rendimento?"**: o lucro vira uma receita à parte
    (Receitas › Rendimentos) e o resto fica como resgate;
  - o formulário explica: "Aplicação: não é despesa" / "Resgate: não é receita".
- **Investimento fica fora de receitas e despesas em todas as telas:**
  - **Dashboard:** "Investido" = aplicações − resgates (no mês com resgate: "aplicou R$ X · resgatou R$ Y");
    saldo do mês certo; patrimônio sem contar o resgate em dobro — e somando também o que foi aplicado
    pela tela Bancos;
  - **Lançamentos:** "Investido no mês" (líquido), filtro e selo "Resgate", rodapé da seleção;
  - **DRE mensal:** seção própria "Aplicações e Resgates de Investimentos" (por categoria) e "Investido no
    mês"; no fluxo de caixa, resgates e aplicações em linhas próprias;
  - **DRE semanal e diário:** receitas, resgates, despesas e aplicações separados;
  - **Central de Relatórios e relatório anual:** investimentos líquidos; receitas sem resgate;
  - **Orçamento:** o resgate desconta da meta de investimento.
- **Bancos:** Nova entrada → "Resgate de investimento (não é receita)"; Nova saída → "Aplicação em
  investimento (não é despesa)". Movimentação com categoria de investimento conta como aplicação ou resgate.
- **Importação de extrato (OFX):**
  - reconhece aplicação e resgate pelo histórico do banco (aplicação, aplic. automática, resgate,
    res. aplic., CDB, RDB, LCI/LCA, Tesouro, poupança, previdência…); rendimento, dividendo e JCP
    continuam receita;
  - nova coluna **"Lançar como"** para conferir ou trocar cada linha antes de importar;
  - subcategoria sugerida pelo produto (Tesouro Direto, Renda Fixa…).
- **Corrigir o que entrou errado antes:** aviso em Lançamentos (e em "Precisa de atenção" no Dashboard)
  quando há receitas ou despesas com cara de resgate ou aplicação. A revisão mostra cada uma ("Receita →
  Resgate", "Despesa → Aplicação"), **corrige só o que você marcar** e não sugere de novo o que você
  desmarcar ou disser que não é investimento.
- **Seus investimentos (carteira):** aplicado, resgatado e investido hoje, por categoria › subcategoria,
  com as últimas movimentações e os atalhos ↗ Aplicar e ↙ Resgatar. Abre em "Ver carteira" (Lançamentos)
  e em "investido" no patrimônio (Dashboard).
- **Plano de contas:** subcategoria "Rendimentos" em Receitas (no plano padrão) e dois papéis do sistema
  (rendimento de investimento; aplicação ou resgate importado por OFX).

### 🧪 Testes

- **`test-investimentos.js` — 41 verificações:** DRE (movimentações de Bancos classificadas; receitas e
  despesas sem investimento; seção de investimentos; caixa igual); revisão (sugestões, aviso, "Precisa de
  atenção", corrige só o marcado, o desmarcado não volta); Dashboard e DRE depois da correção; resgate novo
  (categorias, dica, rendimento separado, validação, caixa e conta); Lançamentos (números, filtro, selo);
  aplicação; edição de resgate; carteira e patrimônio; Central de Relatórios, Orçamento, relatório anual e
  plano de contas; Bancos; OFX (sugestão, troca manual e importação); celular; sem erros de JS.
- `test-botao-lancamento.js`: a linha do rendimento, escondida, não entra na animação.
- **493 verificações** passando em 13 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

- **Movimentações de Bancos com categoria de investimento** passam a contar como aplicação/resgate no DRE
  (antes eram despesa/receita).
- **Lançamentos antigos só mudam quando você confirma na revisão:** valor e data ficam iguais; mudam o tipo e
  a categoria, e a observação registra "corrigido: era receita/despesa".
- O **patrimônio** passa a somar o que foi aplicado pela tela Bancos e a descontar os resgates.
- O **saldo de caixa** não muda em nenhum caso: o dinheiro é o mesmo, só a classificação ficou certa.

---

## [2026-10-27] Dashboard enxuto: menos texto, cada informação num lugar só

### 🎯 O que foi pedido

Melhorar o **Dashboard**, que estava **muito poluído de informação e textos**.

### 🐛 O que poluía

- **12 cartões de números** (8 no topo e mais 4 na agenda), quase todos com uma linha de texto embaixo
  ("vs R$ 8.064,00 mês ant.", "Caixa: … · Investimentos: … · Dívidas: …").
- **Os mesmos avisos em três lugares:** o painel "O que fazer agora" (6 cartões, cada um com etiqueta,
  frase, explicação e botão), a lista "Alertas" e a tabela da agenda.
- **Três cabeçalhos:** banner de boas-vindas, título "Dashboard" e subtítulo.
- **Tabela de compromissos** com 8 colunas e filtros, repetindo o que já está em Contas a Pagar.
- Gráficos que pouco ajudavam: rosca de categorias com legenda ao lado (e as barras de orçamento num bloco
  separado) e o "ritmo de gastos da semana".
- A **"Projeção de fechamento"** multiplicava a receita do mês pelos dias do mês: com o salário recebido no
  dia 5, projetava R$ 16.665 de receita em vez de R$ 8.064 — e mostrava +R$ 7.228 de saldo quando o mês
  caminhava para fechar no vermelho.

### ✨ Como ficou (de cima para baixo)

1. **Cabeçalho único:** "Boa tarde, Alif!" e a data; à direita, Realizado/Previsto, o mês e + Lançamento.
2. **O mês em 4 números** — Receitas, Despesas, Investido e Saldo — cada um com **uma linha só**: a variação
   sobre o mês anterior ("▼ 16,9% vs set": verde quando é bom, vermelho quando é ruim; o valor do mês
   anterior aparece ao passar o mouse). No modo Realizado, o saldo mostra o **previsto do mês** (com os
   lançamentos pendentes e agendados).
3. **Receitas e despesas do ano:** colunas com o mês escolhido em destaque; clique num mês para ver o resumo
   dele; o saldo aparece ao passar o mouse.
4. **Precisa de atenção:** uma lista só, em ordem de gravidade, **uma linha por assunto** — atrasos (contas,
   faturas e parcelas juntos), o que vence em 7 dias, caixa que não cobre o mês, mês no vermelho, orçamento
   (inclusive a categoria que **vai passar** da meta com os pendentes), tarefas atrasadas e a dica de investir.
   Mostra 4 e "Mostrar mais"; sem nada pendente, "✓ Tudo em dia". Cada linha leva para a tela certa.
5. **Despesas por categoria:** as 5 maiores (o resto em "Outras") em barras, com o aviso de orçamento na
   própria categoria ("⚠ perto do limite · 97%", "▲ passou do orçamento · 103%").
6. **Próximos pagamentos:** os 5 primeiros dos próximos 30 dias, atrasados antes, com **Pagar**; no rodapé,
   quantos são, o total e se o caixa cobre. A lista completa continua em Contas a Pagar ("Ver todos").
7. **Últimos lançamentos:** os 5 mais recentes.
8. **Patrimônio** (valor, composição numa linha e o gráfico do ano — sem desenhar os meses que ainda não
   chegaram) e **Saúde financeira** (nota, o que mais pesa e os 4 indicadores: abertos no computador,
   recolhidos no celular).

- **Celular:** uma coluna; "Precisa de atenção" logo depois dos números; o botão "+ Lançamento" do topo dá
  lugar ao ＋ flutuante; o seletor de mês ficou legível (antes ficava espremido).
- As cores de receitas × despesas no gráfico foram **validadas** para daltonismo e contraste nos dois temas.
- A página ficou com **menos da metade da altura**: 1.310 px em vez de 2.843 px no computador e 2.502 px em
  vez de 5.060 px no celular.

### 🗑 O que saiu do Dashboard

Banner de boas-vindas (a saudação virou o título); a segunda linha de indicadores (score, patrimônio,
projeção e contas pendentes — viraram parte dos blocos acima); o painel "O que fazer agora" e a lista
"Alertas" (viraram "Precisa de atenção"); a Agenda de Compromissos com tabela e filtros (completa em Contas a
Pagar); a rosca de categorias; o ritmo de gastos da semana; e a projeção de fechamento.

### 🧪 Testes

- **`test-dashboard.js` — 38 verificações:** cabeçalho; blocos antigos fora; ordem dos blocos; altura da
  página; os 4 números e suas variações (cores e detalhe do mês anterior); gráfico (cores validadas, mês em
  destaque, saldo no detalhe, clique escolhe o mês); "Precisa de atenção" (assuntos, gravidade, valores,
  orçamento com pendentes, clique leva a Contas a Pagar, "Mostrar mais", "Tudo em dia"); categorias e avisos
  de orçamento; próximos pagamentos (ordem, situação, total, Pagar abre o pagamento da fatura); últimos
  lançamentos; patrimônio; saúde; modo Previsto; mês sem movimento; celular (uma coluna, ordem, sem rolagem
  lateral, mês legível, indicadores recolhidos); sem erros de JS.
- **452 verificações** passando em 12 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

Nenhum: muda só a tela. Os cálculos de receitas, despesas, saldo, patrimônio, saúde e compromissos são os
mesmos de antes.

---

## [2026-10-27] Efeito ao clicar no botão de lançamento e ao abrir o Novo Lançamento

### 🎯 O que foi pedido

Adicionar um **efeito ao clicar no botão** flutuante e **ao abrir o modal de lançamento**.

### ✨ Implementado

- **Ao apertar o botão ＋:** uma **onda de luz** sai do ponto do toque (pelo teclado, do centro) e o
  **＋ dá um giro**.
- **O modal "nasce" do botão:** o Novo Lançamento cresce a partir do botão até o centro da tela — começa
  redondo e do tamanho do botão, como se o botão virasse o formulário — enquanto o fundo escurece. Em
  seguida o título, cada linha de campos e os botões **entram em cascata**, de cima para baixo.
- **O botão some enquanto o modal está aberto** e **volta com um pequeno "pop"** ao fechar (por Cancelar,
  ✕, Salvar ou clique fora).
- O mesmo crescimento vale para os outros botões de lançamento: **"+ Novo Lançamento"** (Lançamentos),
  **"+ Lançamento"** (Dashboard), o **＋ do topo no celular** e o atalho "Novo lançamento →" do painel
  *O que fazer agora* — o modal cresce a partir do botão clicado.
- Rápido (menos de meio segundo) e só visual: o formulário já pode ser usado desde o primeiro instante.
  Com **"reduzir movimento"** ligado no aparelho, não há onda nem crescimento — o modal só aparece.

### 🐛 Corrigido

- **Clique duplo** no botão de lançamento abria e fechava o modal na hora (o 2º clique caía no fundo
  escuro, que fecha o modal). Agora o clique fora só fecha depois de 0,4 s da abertura — vale para todos
  os modais.
- Dois trechos antigos que "embrulham" a função de abrir modais passavam adiante só o primeiro dado;
  agora repassam todos (era o que impedia o modal de saber de qual botão ele veio).
- A calculadora 🧮 aberta durante a animação ficaria fora do lugar: agora a animação termina na hora e a
  calculadora aparece junto do campo, como sempre.

### 🧪 Testes

- **`test-botao-lancamento.js` — 33 verificações** (11 novas): onda, giro e botão escondido ao clicar;
  modal crescendo a partir do botão (canto inferior direito) e do "+ Novo Lançamento" do topo; aberto sem
  botão, sobe do centro; campos em cascata; no fim, modal no centro e nada animando; botão volta ao
  fechar; onda do centro pelo teclado; clique duplo (rápido e lento); calculadora no lugar certo durante o
  efeito; "reduzir movimento".
- **414 verificações** passando em 11 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

Nenhum: muda só a tela.

---

## [2026-10-27] Botão flutuante "Novo lançamento" em todo o sistema

### 🎯 O que foi pedido

Criar um **botão flutuante de lançamento** na aba Lançamentos e **em todo o sistema**, no **canto inferior
direito**.

### 🐛 O que limitava

- O botão **+** flutuante só existia no celular. No computador, para lançar era preciso voltar ao topo da
  página Lançamentos ou do Dashboard.
- Ao abrir **"Novo lançamento"** depois de salvar outro (ou de cancelar uma edição), o formulário vinha
  com o **tipo, a descrição e o valor do anterior** já preenchidos — fácil salvar um lançamento repetido
  sem perceber.

### ✨ Implementado

- **Botão flutuante ＋ em todas as telas** (Dashboard, Relatórios, Lançamentos, Orçamento, Contas a Pagar,
  Dívidas, Cartões, Bancos, Kanban e Configurações), fixo no **canto inferior direito**:
  - abre o **Novo Lançamento** de qualquer tela, sem sair de onde você está;
  - no computador, ao passar o mouse (ou chegar pelo Tab), abre o nome **"Novo lançamento"**;
  - no celular, fica logo acima da barra de navegação de baixo e respeita a área do "home" do iPhone;
  - mesmo visual nos temas claro e escuro; não aparece na impressão; com "reduzir movimento" ligado no
    aparelho, não anima.
- **Espaço no fim das páginas:** dá para rolar o último conteúdo de cada tela para cima do botão — ele
  nunca esconde a última linha de uma tabela nem um botão.
- **Novo lançamento sempre limpo:** abre com tipo **Despesa**, data de hoje e descrição e valor em branco,
  venha de onde vier (botão flutuante, "+ Novo Lançamento", Dashboard ou celular).

### 🧪 Testes

- **`test-botao-lancamento.js` — 22 verificações:** botão em todas as 10 telas, no canto certo e por
  cima do conteúdo (computador e celular); fim de cada tela livre; nome ao passar o mouse e pelo teclado;
  abre o Novo Lançamento limpo (depois de salvar e depois de cancelar uma edição, sem sobrescrever o
  lançamento editado); atrás dos modais; fora da impressão; tema claro; toque no celular sem o nome ficar
  aberto; sem rolagem lateral; sem erros de JS.
- **403 verificações** passando em 11 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

Nenhum: muda só a tela.

---

## [2026-10-27] Cartões: editar as compras dentro das faturas em aberto

### 🎯 O que foi pedido

Criar a opção de **editar as compras dentro das faturas em aberto**.

### 🐛 O que limitava

- A **Fatura Detalhada** só listava as compras: para corrigir uma, era preciso ir na aba Compras e achá-la
  na lista do ano.
- Não havia como passar uma compra para a fatura seguinte sem abrir a edição e escolher a fatura à mão.
- Ao editar, o formulário não dizia em que fatura a compra estava, nem avisava que ela ia mudar de fatura
  ou que mexia numa fatura já paga.
- Em **Contas a Pagar**, a lista de compras da fatura era só leitura. No celular, essa lista ficava mais
  larga que a tela: o valor sumia à direita e a data invadia a descrição.

### ✨ Implementado

- **Fatura Detalhada (Cartões)** — em toda fatura **ainda não paga** (aberta, fechada ou vencida):
  - **clique (ou Enter) numa compra** para editar;
  - **menu ⋯** em cada compra:
    - ✎ **Editar compra**;
    - ↪ **Passar para a próxima fatura (Dez/26)** — na compra parcelada, **Adiar as parcelas um mês**,
      mostrando o novo intervalo (ex.: "Nov/26 a Jan/27");
    - ↺ **Voltar para a fatura automática** (quando a fatura foi escolhida à mão);
    - ✕ **Excluir compra** (com confirmação);
  - depois de mover, um aviso diz para onde a compra foi, com **↩ Desfazer**;
  - compra com fatura escolhida à mão aparece marcada **"à mão"**;
  - botão **+ Adicionar compra**, já apontado para aquela fatura (inclusive faturas futuras);
  - conta a pagar lançada no cartão: Editar e Excluir abrem a própria conta. Ela segue o vencimento da
    conta, por isso não tem "passar para a próxima".
- **Fatura paga fica travada** na Fatura Detalhada: 🔒 em cada compra e o aviso "Para editar as compras,
  desfaça o pagamento", com **↩ Desfazer pagamento** ali mesmo.
- **Formulário de edição da compra:**
  - título **"Editar compra"** e, embaixo, onde ela está hoje ("Hoje na fatura de Novembro/2026" ou
    "Hoje: 3x, da fatura de Outubro/2026 até a de Dezembro/2026");
  - ao mudar data, parcelas ou fatura: **"↪ Ao salvar, a compra sai da fatura de Novembro/2026 e vai para
    a de Dezembro/2026"**;
  - aviso quando a compra tem parcela em fatura já paga (o pagamento registrado não muda) — um aviso só,
    sem repetir o da fatura paga;
  - botão **✕ Excluir compra** no próprio formulário.
- **Contas a Pagar:** na lista de compras de uma fatura em aberto, cada compra ganhou **✎** para editar
  ali mesmo (fatura paga continua só leitura). No celular, a lista agora cabe na tela e acompanha a
  rolagem lateral da tabela — valor e ✎ sempre à vista, data curta (dd/mm).

### 🧪 Testes

- **`test-editar-compras.js` — 34 verificações:** compras editáveis e menu na fatura aberta; clique e
  Enter abrem a edição; salvar atualiza o total e continua na fatura; mudar a data avisa a troca de
  fatura; passar para a próxima, desfazer e voltar à automática (à vista e parcelada); avisos de fatura
  paga sem repetição; fatura paga travada e desfazer pagamento; excluir pelo menu e pelo formulário;
  adicionar compra na fatura aberta e numa futura; conta a pagar no cartão; ✎ em Contas a Pagar;
  celular (tabela, formulário e lista de compras com a tabela rolada de lado); sem erros de JS.
- `test-fatura-fechada.js` atualizado: o cabeçalho da fatura agora tem "+ Adicionar compra".
- **381 verificações** passando em 10 arquivos (`node tests/rodar.js`).

### ⚠️ Impacto nos dados existentes

Nenhum dado muda sozinho. Passar uma compra para outra fatura grava só a fatura escolhida na própria
compra — o mesmo campo `fatura` de "Lançar na fatura" — e voltar ao automático apaga esse campo. A trava
de fatura paga vale na Fatura Detalhada; pela aba Compras a edição continua como antes, agora com o aviso
de parcela em fatura já paga.

---

## [2026-10-27] Cartões: fatura fechada (informação e opção de fechar) e para qual fatura vai cada compra

### 🎯 O que foi pedido

Na parte de cartão de crédito, colocar a **opção e a informação de fatura fechada** e, ao lançar uma
compra, **mostrar para qual fatura ela vai**.

### 🐛 O que limitava

- A situação da fatura só aparecia como uma palavra pequena na tabela: não havia um lugar dizendo qual
  fatura já fechou, qual está aberta e até quando.
- Se o banco fechasse a fatura em outro dia (fim de semana, feriado), não dava para acertar — as compras
  desses dias iam para a fatura errada. Cartão sem dia de fechamento nunca fechava.
- Ao lançar a compra, a fatura de destino aparecia numa linha discreta no rodapé do formulário, e não
  dava para escolher outra.
- O indicador "Fatura Aberta" do detalhe do cartão continuava com esse nome mesmo quando a fatura do mês
  escolhido já tinha fechado ou vencido. Em Contas a Pagar, fatura de cartão sem dia de fechamento
  aparecia como "fechada".

### ✨ Implementado

- **Painel "Ciclo da fatura"** no cartão selecionado:
  - 🔒 **Fatura fechada** (a pagar, vencida ou paga): mês, valor, quando fechou e o vencimento — com
    ✓ Pagar e 👁 Ver compras;
  - 🟢 **Fatura aberta**: onde entram as compras de hoje, o valor até agora e em quantos dias ela fecha —
    com 🔒 **Fechar fatura**;
  - ⭐ **Melhor dia de compra**: o dia seguinte ao fechamento, a fatura em que a compra cai e quantos dias
    até pagar;
  - aviso de **faturas mais antigas vencidas sem pagamento**, para não sumirem de vista.
- **Fechar a fatura à mão** — quando o banco fecha em outro dia ou o cartão não tem dia de fechamento:
  - escolha o último dia de compras da fatura (atalhos "até ontem", "até hoje" e "dia do cartão");
  - a prévia mostra o que fica na fatura, para onde vão as próximas compras e **quais compras já
    lançadas mudam de fatura**;
  - validação: o fechamento não pode invadir a fatura anterior nem a seguinte, nem passar do vencimento;
  - **📅 Ajustar fechamento** e **↺ Voltar ao automático** a qualquer momento; o fechamento feito à mão
    aparece marcado **"à mão"**;
  - disponível também em **Faturas do Ano** (menu ⋯ com Ver compras, Pagar/Desfazer, Fechar/Ajustar e
    Voltar ao automático) e na **Fatura Detalhada**.
- **Ao lançar uma compra**, a caixa **"Esta compra vai para a fatura de …"** mostra:
  - a situação da fatura (aberta, 🔒 fechada ou ✓ paga), o fechamento e o vencimento;
  - o valor das parcelas e de qual fatura até qual ("3x de R$ 200,00 · da fatura de Novembro/2026 até a
    de Janeiro/2027");
  - por que ela vai para essa fatura ("A fatura de Outubro/2026 já fechou em 03/10/2026");
  - aviso quando a fatura já está fechada ou paga, e o **limite livre depois da compra** (em vermelho se
    passar do limite);
  - a mesma informação aparece embaixo da data e no botão: **"Registrar na fatura de Nov/26"**.
- **Lançar na fatura:** campo para escolher outra fatura (a anterior ou as próximas), para quando o banco
  lança a compra em outro mês. A escolha fica marcada "à mão" em Compras e pode voltar para a automática
  ao editar.
- **Conta a pagar no cartão:** o aviso diz se a fatura está aberta (e quando fecha), já fechada ou já paga.
- **Detalhe do cartão:** o indicador da fatura mostra o mês e a situação (ex.: "Fatura Out/26 · ⚠ Vencida");
  o cartão mostra a situação com ícone (🔒 Fechada, ⚠ Vencida, ✓ Paga).
- **Contas a Pagar:** fatura de cartão sem dia de fechamento aparece como aberta (antes, "fechada"), e o
  fechamento à mão aparece na linha da fatura.

### 🧪 Testes

- O ambiente de trabalho foi reiniciado e apagou os testes que ficavam fora do repositório. Recuperei
  6 suítes pelo histórico (Contas a Pagar, menu de ações, relatórios, conta no cartão, menu lateral e
  calculadora) e, a partir de agora, os testes ficam **no repositório, na pasta `tests/`** — fora do site
  publicado (`.vercelignore`). Para rodar tudo: `node tests/rodar.js`.
- **`test-cartao-base.js` — 24 verificações**, escritas antes da mudança para garantir que o que já
  existia continua igual: fatura de cada compra (inclusive no dia do fechamento e em cartão que fecha no
  mês anterior ao vencimento), valores, situação, limite, próximo vencimento, telas, lançar/editar/excluir
  compra e pagar/desfazer fatura.
- **`test-fatura-fechada.js` — 55 verificações:** ciclo da fatura (fechada, aberta e melhor dia) em três
  tipos de cartão, painel, fechar à mão com compra mudando de fatura, validações, ajustar, voltar ao
  automático, cartão sem dia de fechamento, destino da compra (aberta, fechada, paga, parcelada, limite
  estourado), escolher outra fatura, conta no cartão e celular.
- **`smoke.js`:** passa por todas as páginas e abre todos os modais, no computador e no celular, sem erro.
- **347 verificações** passando. As demais suítes antigas não estavam no histórico e não puderam ser
  recuperadas.

### ⚠️ Impacto nos dados existentes

Nenhum dado muda sozinho: sem fechamento à mão nem fatura escolhida, tudo funciona exatamente como antes
(é o que o teste de base confere). Os recursos novos só gravam algo quando usados — `fechamentos` no
cartão e `fatura` na compra.

---

## [2026-10-16] Contas a Pagar: ações da linha num menu só (⋯)

### 🎯 O que foi pedido

Juntar os botões de ação de Contas a Pagar num só, que ao clicar mostra as opções, para compactar o espaço.

### ✨ Implementado

- Cada linha tem agora **um único botão ⋯** no lugar de 2–3 botões. Clicando, abre um **menu** com as
  ações daquela linha, com o nome completo de cada uma:
  - **Conta:** ✓ Pagar (ou ↩ Desfazer pagamento, se já paga), ✎ Editar, ✕ Excluir;
  - **Conta no cartão:** 💳 Ver fatura do cartão, ✎ Editar, ✕ Excluir;
  - **Fatura:** ✓ Pagar fatura (ou ↩ Desfazer), 💳 Ver fatura no cartão;
  - **Parcela de dívida:** ✓ Pagar parcela (ou ↩ Desfazer), 📉 Ver dívida.
- **Pagar** vem em destaque no topo e **Excluir** fica separado no fim, em vermelho (e continua pedindo
  confirmação).
- O menu abre embaixo do botão — ou para cima, quando não há espaço — sempre dentro da tela, também no
  celular. Fecha ao escolher uma opção, ao clicar fora, no ⋯ de novo ou com **Esc**; dá para navegar
  pelas opções com as **setas** do teclado.
- A coluna de ações ficou estreita, sobrando mais espaço para descrição e valores.

### 🧪 Testes

- **`test-acoes.js` — 28 verificações** (computador e celular): um botão por linha, opções certas para
  conta, conta paga, conta no cartão, fatura, parcela e dívida estimada, teclado (setas e Esc), fechar
  clicando fora, Pagar abrindo o pagamento, Excluir pedindo confirmação, menu dentro da tela no fim da
  lista e sem rolagem lateral.
- Todas as suítes passando — **884 verificações**.

### ⚠️ Impacto nos dados existentes

Nenhum: só muda a forma de acessar as ações.

---

## [2026-10-16] Central de Relatórios: 15 relatórios analíticos, modulares e dinâmicos

### 🎯 O que foi pedido

Melhorar os relatórios com **projeção de pagamentos**, **contas a pagar**, **comparação por período, meses e
anos** de despesas e faturamento, e **mais uns 10 tipos de relatório** com gráficos analíticos em diversos
formatos — relatórios **modulares e dinâmicos**.

### ✨ Implementado

Nova aba **★ Central de Relatórios** em Relatórios (as abas antigas continuam iguais).

- **Filtros que valem para todos os relatórios:** período (este mês, mês passado, este trimestre, últimos
  3/6/12 meses, este ano, ano passado ou **personalizado de/até**), **comparar com** (período anterior,
  mesmo período do ano passado ou sem comparação), **Previsto/Realizado** (o botão do topo) e
  **💳 compras do cartão por categoria**.
- **15 relatórios**, em 5 grupos:
  - *Visão geral:* **Painel executivo** (receitas, despesas, resultado, taxa de poupança, despesa média,
    maior gasto, a pagar em 30 dias, comprometimento com dívidas — tudo com a variação) e **Evolução do saldo**.
  - *Receitas e despesas:* **Receitas × Despesas (faturamento)** mês a mês com o resultado,
    **Comparação de períodos** por categoria (o que subiu e o que caiu), **Comparativo entre anos** (cada ano
    numa linha, comparando até o mesmo mês) e **Orçado × Realizado** (categorias estouradas).
  - *Pagamentos:* **Projeção de pagamentos** dos próximos 12 meses (contas, cartões e dívidas) e **A pagar
    por vencimento** (vencido há mais de 60, 31–60, 1–30 dias; vence em 7, 30, 60, 90 dias ou depois).
  - *Cartões e dívidas:* **Cartões de crédito** (faturas por cartão, maior fatura, uso do limite) e
    **Dívidas: quitação projetada** (saldo de cada dívida caindo até zerar e quando fica livre).
  - *Padrões de gasto:* **Composição por categoria**, **Mapa de calor** (gasto por dia e média por dia da
    semana), **Por conta e forma de pagamento** (ticket médio), **Sazonalidade** (meses que costumam pesar
    mais, com índice) e **Curva ABC / Pareto 80/20**.
- **Diversos formatos:** cada relatório oferece os formatos que fazem sentido para ele — colunas, linhas,
  área, empilhado, barras horizontais, rosca e mapa de calor — e lembra o escolhido.
- **Sempre gráfico + indicadores + tabela + notas explicativas**; cores testadas para daltonismo, um eixo
  só, claro e escuro.
- **Exportar:** ⬇ **CSV** (abre direto no Excel: separador `;`, decimal com vírgula) e 🖨 **Imprimir/PDF**
  só do relatório.
- **Meu painel (modular):** 📌 fixe os relatórios que quiser; eles aparecem lado a lado, com ◀ ▶ para
  reordenar e ✕ para tirar. Começa com um painel sugerido e fica salvo no navegador.
- **Celular:** o catálogo vira um seletor, indicadores em duas colunas e tabelas com rolagem própria.

### 🧪 Testes

- **`test-relatorios.js` — 43 verificações:** catálogo, todos os períodos e comparações, painel executivo
  conferido contra a soma dos lançamentos, Previsto × Realizado, troca de formato (colunas, linhas, área,
  rosca, barras, empilhado), comparação de períodos, receitas, ano a ano sem zerar meses futuros, projeção
  igual à de Contas a Pagar, faixas de vencimento somando o aberto, dívidas zerando, curva ABC, orçado,
  cartão por categoria, personalizado, CSV, impressão, painel (fixar, salvar, reordenar, tirar, abrir) e
  celular. Além disso, todos os relatórios × formatos × períodos × comparações × tipos renderizados sem erro.
- Todas as suítes passando — **856 verificações**.

### ⚠️ Impacto nos dados existentes

Nenhum. Os relatórios só leem os dados; o único item salvo é a lista do "Meu painel" (no navegador).

---

## [2026-10-16] Contas a Pagar com tudo o que há para pagar (contas, cartões e dívidas) e quanto reduz nos próximos meses

### 🎯 O que foi pedido

Toda conta a pagar — boleto, cartão etc. — tem que aparecer em **Contas a Pagar**, mesmo atrelada ao
cartão, para analisar o **total de contas a pagar no mês** e saber, **para frente, quanto ele reduz**.

### 🐛 O que limitava

- Contas a Pagar só listava as contas cadastradas nela. Compras feitas no cartão (inclusive as
  parceladas) e parcelas de dívidas não apareciam: o total do mês ficava menor do que o que de fato
  sai do caixa.
- A conta lançada no cartão aparecia, mas ficava fora do "Em Aberto" (só uma nota "+ no cartão"), sem
  a fatura que a paga.
- Não havia visão dos próximos meses: quanto vai sair em cada um e quando cada parcelamento termina.

### ✨ Implementado

- **Tudo numa lista só**, com a nova coluna **Origem** (mesma cor do gráfico):
  - 🧾 **Contas** (boleto, PIX, débito…), como antes;
  - 💳 **Faturas de cartão** — uma linha por fatura, no mês em que vence, com o valor da fatura (o mesmo
    da aba Cartões). Mostra se está aberta para compras ou fechada e quantas compras e parceladas tem;
    **▸ N compras** abre o que compõe a fatura (data, descrição, parcela 4/10, valor nesta fatura).
    Botões **✓ Pagar** (abre o pagamento já no mês certo), **↩** desfazer e **💳 Fatura** (abre na aba Cartões);
  - 💳 **Contas no cartão** continuam na lista, marcadas "dentro da fatura": entram no total **uma vez só**,
    pela fatura — nada é contado em dobro;
  - 📉 **Parcelas de dívidas** — cada parcela no seu vencimento, com **✓ Pagar** (abre a parcela certa),
    **↩** desfazer e **📉 Dívida** (abre a dívida com as parcelas à mostra);
  - 📉 **Dívidas sem parcelas cadastradas** (só saldo e parcela mensal, como as que vieram das planilhas)
    entram com a **parcela mensal estimada** até o saldo acabar, marcadas "Estimada" e "sem dia definido".
- **KPIs do mês com todas as origens:** "Total a pagar · Out/2026" (com quantas contas, faturas e
  parcelas), Em Aberto (com quanto é de cartão), Pago, Vencidas e Vence em 7 dias.
- **Filtro de Origem** (Contas, Cartões, Dívidas). Status, categoria e busca valem para tudo — a busca
  acha a compra dentro da fatura e já abre a fatura.
- **"Vence HOJE"** mostra também fatura e parcela de dívida, cada uma com o seu botão de pagar.
- **Novo painel "Total a pagar por mês"** (12 meses, do atual em diante):
  - destaques do **mês atual** (pago, falta e o que ficou vencido de meses anteriores), do **próximo mês**
    e do **último mês da projeção**, com a variação — ▼ quanto reduz, em R$ e em %;
  - **gráfico de colunas empilhadas** Contas · Cartões · Dívidas (cores testadas para daltonismo, um eixo
    só, legenda) e a mesma informação em **Tabela**, com "vs. este mês" e o que termina em cada mês;
  - **"Parcelamentos que terminam"**: o último mês de cada parcelamento (conta parcelada, compra parcelada
    no cartão, dívida, recorrência com fim) e quanto deixa de sair a partir do mês seguinte;
  - resumo em texto, por exemplo: "Até Setembro/2027 o total do mês cai de R$ 3.464,22 para R$ 1.500,00:
    R$ 1.964,22 a menos por mês (−57%)";
  - clicar num mês (coluna, linha da tabela ou parcelamento) leva a lista para esse mês; clicar de novo
    volta para o ano todo.
- **Pílula do menu** (Contas a Pagar) conta também faturas e parcelas vencidas ou a vencer em 7 dias.
- Pagar uma fatura de outro ano (ex.: uma atrasada) já abre o modal com o ano certo.
- Na lista, Categoria e Subcategoria passaram a dividir a mesma coluna, para caber a coluna Origem.

### 🧪 Testes

- **`test-pagar.js` — 73 verificações:** motor (fatura igual à da aba Cartões, fatura paga vale o que
  foi pago, conta no cartão fora da soma e dentro da fatura, dívida estimada com o resto no último mês,
  totais dos 12 meses, invariantes, o que termina — inclusive quinzenal, parcelada no cartão e recorrente
  com fim), tela (KPIs, origem, linhas, compras da fatura, filtros, busca, "vence hoje", pílula,
  destaques, gráfico, tabela, clique no mês, mês do ano seguinte), pagar e desfazer fatura e parcela pela
  lista, tema claro, sem dados, celular e desempenho (1.200 compras + 300 contas: a tela monta em ~26 ms).
- `test-conta-cartao.js` atualizado para a regra nova: "Em Aberto" agora é o que sai do caixa (as
  faturas) e a pílula conta a fatura vencida — a conta no cartão continua sem contar duas vezes.
- Os testes que recarregam a página passaram a usar um servidor HTTP local: no `file://` o Chromium às
  vezes recarregava com o armazenamento vazio — era a causa das falhas intermitentes do teste do plano
  de contas (agora 25 de 25).
- Todas as suítes passando — **813 verificações**.

### ⚠️ Impacto nos dados existentes

Nenhum dado é alterado: faturas, parcelas e estimativas são calculadas na hora, a partir do que já está
cadastrado. O que muda é o que aparece na aba e nos totais:

- "Em Aberto", "Vencidas" e a pílula do menu agora incluem faturas de cartão e parcelas de dívidas.
- Faturas antigas que nunca foram registradas como pagas aparecem como **vencidas** (como já aparecem
  na aba Cartões). Registre o pagamento delas para os totais ficarem certos.

---

## [2026-10-15] Parcelamento: quinzenal, parcelas e vencimentos digitados, prazos

### 🎯 O que foi pedido

Na conta a pagar parcelada: opção de **parcelas quinzenais**, **número de parcelas digitado**,
**vencimentos digitados** e **prazos**.

### 🐛 O que limitava

- O número de parcelas era uma lista fixa (2x a 12x, 18x, 24x, 36x, 48x, 60x): 13x, 15x ou 20x não
  dava para escolher.
- As parcelas venciam sempre **mês a mês** a partir do 1º vencimento — não havia quinzenal, semanal
  nem prazos como "30/60/90 dias".
- Não dava para mudar a data ou o valor de uma parcela específica antes de salvar.

### ✨ Implementado

- **Nº de parcelas digitado:** qualquer número de 2 a 360, com sugestões rápidas ao clicar no campo.
- **"Vencimento das parcelas"**, um campo novo com as regras:
  - **Todo mês** (como antes, mesmo dia; dia 31 vira o último dia do mês quando preciso);
  - **Quinzenal** (a cada 15 dias) e **Semanal** (a cada 7 dias);
  - **A cada 2 meses** e **A cada 3 meses**;
  - **A cada N dias** — você digita o intervalo (ex.: 10 dias);
  - **Prazos em dias** — como no boleto, contados da **data da compra**: digite `30/60/90` (ou use
    os atalhos 30/60/90, 30/60/90/120, 28/56/84 e "entrada + 30/60"). O nº de parcelas sai da
    quantidade de prazos;
  - **Digitar cada vencimento** — você escolhe a data de cada parcela.
- **Tabela de parcelas editável na prévia:** mostra todas as parcelas com data e valor, e qualquer
  uma pode ser alterada:
  - **data digitada** fica, mesmo mudando o total ou o número de parcelas (trocar a regra refaz as
    datas);
  - **valor digitado** fica, e as **outras parcelas se ajustam** para fechar o total; se você
    digitar o valor de todas, o **valor total passa a ser a soma**;
  - os campos digitados ficam **em destaque**, e o **↺** volta a parcela ao automático;
  - a tabela é atualizada no lugar: dá para ir de campo em campo com Tab sem perder o cursor.
- **Avisos que impedem salvar errado:** parcelas fora de ordem ("A parcela 3 vence antes da
  parcela 2"), valores digitados que passam do total, prazos inválidos ou fora de ordem, e menos
  de 2 parcelas.
- **No cartão:** a prévia mostra quantas faturas as parcelas ocupam — no quinzenal, algumas faturas
  recebem duas parcelas.
- **Compra no cartão:** o campo "Parcelas" também passou a ser digitado (1 = à vista, até 99x).

### 🧪 Testes

- **`test-parcelas.js` — 32 verificações:** 13 parcelas digitadas (com fim de mês), quinzenal,
  semanal, a cada 2/3 meses, a cada N dias, prazos 30/60/90 e entrada + 30/60, prazos inválidos,
  valores digitados (um, dois, todos), ↺, valor acima do total, datas digitadas que ficam e que
  são refeitas ao trocar a regra, vencimentos digitados, datas fora de ordem, parcelas no cartão
  e compra no cartão em 11x/150x.
- Suítes existentes seguem passando — **740 verificações** no total (as contas parceladas mês a mês
  continuam iguais).

### ⚠️ Impacto nos dados existentes

Nenhum. Só muda como as **novas** contas parceladas são criadas; as já cadastradas ficam como estão.

---

## [2026-10-14] Logo e ícones do FinançasPro

### 🎯 O que foi pedido

Criar a **logo** e os **ícones** do FinançasPro.

### ✨ Implementado — a marca

- **Símbolo "F que decola":** um **F** cuja perna de cima vira uma **seta subindo** — finanças sob
  controle e crescendo. Fica num quadrado de cantos arredondados no gradiente **verde → ciano**
  que o sistema já usava, com o desenho em tinta escura para ter contraste.
- Escolhido entre cinco conceitos testados de 16 px a 160 px nos fundos escuro e claro: os outros
  ficavam genéricos (barras de gráfico) ou viravam borrão em tamanho pequeno.
- **Logotipo:** "Finanças" + **"Pro" em gradiente**, na fonte **Sora** (a mesma do sistema).
  Versões horizontal e vertical (com a assinatura "CONTROLE FINANCEIRO"), para fundo escuro e claro.
  No fundo claro o "Pro" usa um verde e um ciano mais escuros, para não ficar apagado no branco.
- **Arquivos em `marca/`:** símbolo, símbolo monocromático, logotipos em SVG (com o nome convertido
  em curvas — ficam iguais em qualquer computador) e em PNG de alta resolução para usar fora do
  sistema, mais um **guia da marca** (`marca/README.md`) com cores, fonte e regras de uso, e a
  prancha `marca/apresentacao.png`.

### ✨ Implementado — ícones

- **Aba do navegador:** `favicon.svg` e `favicon.ico` (16, 32 e 48 px), numa versão reforçada para
  tamanho pequeno (desenho maior e traço mais grosso).
- **iPhone:** ícone de 180 px para "Adicionar à Tela de Início".
- **Android / computador:** ícones de 192 e 512 px e um *maskable* (o Android recorta em círculo ou
  quadrado sem cortar o desenho), declarados no novo `manifest.webmanifest` — com nome, cores e
  ícone ao adicionar o FinançasPro à tela inicial.
- **Prévia do link:** imagem de compartilhamento (1200 × 630) que aparece ao mandar o endereço do
  sistema no WhatsApp ou por e-mail.
- **Cor da barra do navegador** no celular acompanha o tema (escuro ou claro).

### 🎨 No sistema

- O 💰 saiu do **menu lateral**, do **topo do celular** e da **tela de login**: no lugar entra o
  símbolo, e o nome passa a ser "Finanças**Pro**" com o "Pro" em gradiente (com as cores certas em
  cada tema). O login ganhou o símbolo em destaque acima do nome.
- O símbolo é definido uma vez só na página e reaproveitado nos três lugares.

### ℹ️ Sobre adicionar à tela inicial

No **iPhone**, o atalho abre no Safari, de propósito: lá, um app "em tela cheia" guarda os dados
separados do Safari e os seus lançamentos pareceriam ter sumido. No **Android** e no computador
o FinançasPro pode ser instalado como app e usa os mesmos dados do navegador.

### 🧪 Testes

- **`test-marca.js` — 29 verificações:** todos os arquivos existem com o tamanho certo, o manifesto
  aponta para ícones existentes, o `favicon.ico` é válido, os logotipos não dependem da fonte, e —
  conferindo os pixels — os ícones têm o fundo em gradiente, o F escuro e os cantos certos; no
  sistema, símbolo e nome no menu, no celular, no login e com o menu recolhido, e a troca de tema.
- Durante a geração apareceu um defeito (os PNGs saíam só com o F, sem o fundo); foi corrigido, e
  a verificação de pixels acima existe para não deixar acontecer de novo.
- Suítes existentes seguem passando — **708 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. Só a aparência e os arquivos de ícone mudaram.

---

## [2026-10-13] Lançamentos: conta paga aparece como paga

### 🎯 O que foi pedido

No extrato de **Lançamentos**, a conta que foi paga pela tela Contas a Pagar deve aparecer
**em verde e como "Pago — conta a pagar"**: do jeito que estava, parecia que ainda estava em aberto.

### 🐛 O que estava errado

- O lançamento gerado ao pagar uma conta mostrava um selo **azul "📋 Conta a Pagar"** na coluna
  Status, sem dizer se estava pago. Azul é a mesma cor de "Agendado", então a conta paga
  parecia pendente — embora o valor já estivesse descontado do saldo.

### ✅ Corrigido

- O selo agora segue a **situação do pagamento**: **verde "✓ Pago"**, com a origem escrita
  embaixo em letra pequena — **📋 conta a pagar**.
- O mesmo vale para os outros lançamentos que o sistema cria sozinho:
  **💳 fatura do cartão** (pagamento de fatura) e **📉 parcela de dívida**.
- Se um desses lançamentos estiver pendente, aparece **amarelo "⏳ Pendente"**, também com a origem.
- Passar o mouse no selo explica de onde veio e onde desfazer (ex.: "para desfazer o pagamento,
  use a tela Contas a Pagar").
- Lançamentos feitos à mão continuam iguais. O filtro **"✓ Pago"** já incluía essas contas e
  continua incluindo; **"⏳ Aberto"** não as mostra.

### 🧪 Testes

- **`test-status-lanc.js` — 11 verificações:** conta paga pelo fluxo real de Contas a Pagar
  aparece verde com a origem, sem o selo azul; fatura e dívida com a origem; lançamentos
  manuais iguais a antes; pendente de conta em amarelo; filtros Pago/Aberto; desfazer o
  pagamento tira o lançamento do extrato.
- Suítes existentes seguem passando — **679 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. Só a aparência do selo mudou; os lançamentos já estavam gravados como pagos.

---

## [2026-10-08] Menu lateral recolhível

### 🎯 O que foi pedido

Ajustar o menu principal para **recolher** e aumentar o espaço na tela.

### ✨ Implementado

- **Botão « no topo do menu** recolhe o menu lateral para uma faixa só com os ícones
  (de 240px para 68px). As telas ganham **172px de largura**: gráficos, tabelas e cartões se
  ajustam na hora. O mesmo botão (agora »») expande de novo.
- **A escolha fica salva** neste navegador: ao voltar, o menu abre do jeito que você deixou.
  Sem escolha salva, telas estreitas (menos de 1100px de largura) já abrem com o menu recolhido.
- **Recolhido, nada se perde:**
  - passar o mouse num ícone mostra o **nome do item** ao lado (ex.: "Contas a Pagar · 1");
  - o contador de contas vira um **selo no ícone**;
  - os títulos das seções viram linhas divisórias;
  - o **saldo atual** sai do rodapé e aparece ao passar o mouse no avatar;
  - o botão de tema continua no rodapé.
- **Acessível pelo teclado:** os itens do menu agora recebem foco com **Tab** e abrem com
  **Enter** ou **Espaço**; a dica com o nome aparece também no foco.
- No **celular** nada muda: o menu continua sendo a gaveta lateral com os nomes.

### 🐛 Corrigido

- O botão **Sair** ficava solto no canto da tela, **por cima dos itens do menu** (cobria Kanban e
  Configurações). Agora é um item no **rodapé do menu**, com ícone — e também aparece na gaveta
  do celular, onde antes não havia como sair.

### 🧪 Testes

- **`test-menu.js` — 22 verificações:** abrir/recolher, escolha salva × largura da tela,
  larguras do menu e do conteúdo, nomes escondidos e dicas (no mouse e no foco, com contador),
  saldo na dica do avatar, Tab + Enter navegando, Sair dentro do menu e celular sem mudanças.
- Dois testes antigos dependiam da data de hoje e passaram a falhar com a virada do mês; agora
  rodam com a data em que foram montados, e o que verificam não mudou.
- Suítes existentes seguem passando — **668 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. Só a preferência do menu é guardada neste navegador.

---

## [2026-09-23] Calculadora nos campos de valor

### 🎯 O que foi pedido

Na hora de fazer um lançamento, ter a opção de uma **calculadora**.

### ✨ Implementado

- **Botão 🧮 dentro do campo Valor** do lançamento. Abre uma calculadora; o resultado vai direto
  para o campo com **✓ Usar valor** (ou Enter), já arredondado em centavos.
- Também nos outros campos de valor em R$: **conta a pagar**, **registrar pagamento**,
  **compra no cartão**, **pagamento de fatura** e **movimentação bancária**. As prévias desses
  modais (fatura em que a compra cai, juros/desconto do pagamento, parcelas) se atualizam com o
  valor calculado.
- **Contas:** soma, subtração, multiplicação, divisão, parênteses e **porcentagem** como nas
  calculadoras de mesa — `200 + 10%` = 220, `200 − 10%` = 180, `200 × 10%` = 20. Aceita vírgula
  ou ponto como decimal. Exemplo: dividir o almoço — `(85,90 + 64) ÷ 3` = R$ 49,97.
- **Resultado ao vivo** enquanto digita; **=** fecha a conta e guarda o que foi feito na linha de
  cima. Depois do =, um número novo começa outra conta e um operador continua a partir do
  resultado.
- **Abre com o valor que já está no campo**, pronto para continuar a conta.
- **Atalho:** digitar **+**, **\*** ou **/** direto no campo Valor abre a calculadora com o valor
  e a operação.
- **Teclado físico:** números, + − * / ( ) % e vírgula/ponto; **Enter** usa o valor, **Backspace**
  apaga, **Delete** limpa e **Esc** fecha.
- **Proteções:** não deixa usar resultado negativo nem dividir por zero, avisando na tela; a conta
  é calculada sem executar texto como código.
- **Posição:** no computador abre embaixo do campo ou **ao lado do modal**, sem cobrir o
  formulário; no celular vira um painel no rodapé com teclas grandes.
- Fecha ao clicar fora, no ✕, com Esc ou ao fechar o modal. Funciona nos temas claro e escuro.

### 🧪 Testes

- **`test-calculadora.js` — 52 verificações:** 18 contas conferidas (porcentagem, parênteses,
  precedência, vírgula/ponto, erros), regras do teclado da tela, teclado físico, Enter/Esc,
  abrir/fechar, atalho no campo, lançamento salvo com o valor calculado, prévias de conta a pagar
  e compra no cartão, pagamento de fatura e o painel no celular.
- Suítes existentes seguem passando — **646 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. A calculadora só preenche o campo; o lançamento continua sendo salvo como antes.

---

## [2026-09-23] Relatório por categoria: análise mês a mês

### 🎯 O que foi pedido

Melhorar o relatório **Por Categoria** e colocar opções de analisar **os meses separados** —
antes ele mostrava só o ano inteiro.

### 🐛 O que estava errado

- Só existia a visão do **ano inteiro**: não dava para ver um mês, um trimestre ou comparar períodos.
- Mostrava apenas **despesas**, sem subcategorias e sem o que puxou cada valor.
- A **cor de cada categoria mudava conforme a posição** no ranking (a 1ª era sempre verde, a 2ª
  sempre azul…): a mesma categoria trocava de cor quando mudava de lugar.
- Os valores do eixo apareciam como "R$2.000" (sem espaço).
- No celular, a barra de abas dos Relatórios (Visão Anual, Por Categoria…) deixava a página mais
  larga que a tela, com rolagem lateral. Isso já acontecia antes e foi corrigido junto.

### ✨ Implementado

- **Escolha do período:** botões **Ano · Jan · Fev · … · Dez** (um clique por mês), setas **‹ ›**
  para andar mês a mês — inclusive para o ano anterior — e **Outros períodos**: 1º a 4º trimestre,
  1º e 2º semestre e últimos 3, 6 ou 12 meses. Meses sem lançamento ficam apagados.
- **Comparação:** com o **período anterior** (ex.: julho × junho) ou com o **mesmo período do ano
  passado** (julho/2026 × julho/2025), ou sem comparação.
- **Receitas e investimentos** além de despesas, e opção **Lançamentos + cartão**: cada compra do
  cartão entra na categoria dela, na fatura em que cai, e o pagamento da fatura sai da conta (senão
  a mesma despesa contaria duas vezes).
- **Abrir subcategorias:** clicar numa categoria (no gráfico, na lista ou na tabela) mostra a tela
  inteira por subcategoria — ex.: Transporte → Combustível × Manutenção. "✕ limpar" volta.
- **Indicadores do período:** total com variação, média mensal (ou por dia, quando é um mês),
  maior categoria com % do total, **maior alta** e **maior queda** em relação à comparação, número
  de lançamentos e ticket médio.
- **Comparativo por categoria:** barras do período ao lado das do período comparado, com o valor
  escrito na ponta e a variação no tooltip.
- **Participação no período:** ranking com valor, % e variação (▲ ▼) de cada categoria.
- **Evolução mês a mês:** colunas empilhadas das 5 maiores categorias do ano + "Outras", com os
  meses fora do período em tom mais claro. **Clicar num mês** abre a análise daquele mês.
- **Tabela mês a mês:** categoria × mês com total, média e %, tom mais forte no mês de maior valor
  de cada linha e a coluna do período destacada. Clicar no mês ou na categoria detalha.
- **Maiores lançamentos do período:** os 10 que mais pesaram, com categoria › subcategoria e a
  marca 💳 nas compras de cartão.
- Respeita o seletor **Previsto / Realizado** do topo dos Relatórios.

### 🎨 Gráficos

- **Cor segue a categoria**, não a posição: as 5 categorias com mais gasto no ano têm cor fixa
  enquanto você troca de mês.
- Cores **validadas para daltonismo** nos dois temas; "Outras" em cinza neutro e a comparação em
  cinza, para o período atual se destacar.
- Um eixo só em cada gráfico; a tabela mês a mês traz os números exatos de tudo que está nos
  gráficos.
- No celular, os meses rolam de lado, o mês escolhido fica centralizado e nada passa da largura
  da tela.

### 🧪 Testes

- **`test-rel-cat.js` — 55 verificações:** períodos (mês, trimestre, semestre, móvel, virada do
  ano), comparações, totais e variações conferidos à mão, Previsto × Realizado, lançamentos
  cancelados, modo cartão sem contar a fatura em dobro, subcategorias, cliques no mês e na
  categoria, receitas, eixo único e cores estáveis.
- Suítes existentes seguem passando — **594 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. É só leitura: nada é gravado ou alterado.

---

## [2026-09-23] Plano de contas editável e conta a pagar no cartão de crédito

### 🎯 O que foi pedido

1. Criar em **Configurações** as opções de criar, editar e gerenciar o **plano de contas**
   (categorias e subcategorias do sistema).
2. Ao criar uma **conta a pagar**, poder **atrelar a despesa a um cartão de crédito**.

### 🐛 O que estava errado

- As categorias eram **fixas no código**: não havia como criar, renomear ou excluir nenhuma.
- Cada tela tinha **sua própria lista**: o modal de Contas a Pagar tinha as categorias escritas à
  mão; o extrato bancário usava listas separadas ("Freelance", "Aluguel"…) que não existiam no
  resto do sistema. Uma movimentação lançada no banco caía em categoria que o DRE e o orçamento não
  conheciam.
- Categorias antigas (ex.: "Assinaturas", "Viagens" de compras de cartão) ficavam **invisíveis**:
  tinham registros, mas não apareciam em nenhuma lista para corrigir.
- Conta a pagar só podia ser paga **pelo caixa**. Uma assinatura cobrada no cartão ou era lançada
  duas vezes (na conta e no cartão), ou ficava fora da fatura.

### ✨ Implementado — Plano de Contas (Configurações)

- **Novo cartão "Plano de Contas"** com abas **Despesas / Receitas / Investimentos** (com a
  contagem de cada uma), busca por categoria ou subcategoria e resumo de uso.
- **Categorias:** criar (com a classe **Essencial / Escolha / Financeiro / Outros**, que define a
  regra 50/30/20 e o relatório de Despesas Pessoais), **renomear** (duplo clique ou ✎), mudar a
  classe, **reordenar** (↑ ↓) e **excluir**.
- **Subcategorias:** criar, renomear e excluir direto nos chips, cada um com a quantidade de
  registros que o usa.
- **Renomear propaga para tudo:** lançamentos, contas a pagar, metas do orçamento, compras de
  cartão, pagamentos de fatura e movimentações bancárias. Renomear para um nome que já existe
  **mescla** as duas categorias (as subcategorias se juntam e metas repetidas do mesmo mês são
  somadas, sem duplicar).
- **Excluir com segurança:** o sistema mostra quantos registros usam a categoria e onde
  (ex.: "6 lançamentos, 2 contas a pagar") e pede o **destino** dos registros antes de apagar —
  com a opção de levar as subcategorias junto. Nada fica órfão.
- **Categorias do sistema protegidas:** as que o sistema usa sozinho (pagamento de fatura, parcela
  de dívida, importação OFX, despesa sem categoria) aparecem com o selo **⚙ sistema**; ao
  renomear, o sistema passa a usar o novo nome; para excluir, é preciso escolher outra categoria
  para assumir a função.
- **"Em uso, mas fora do plano":** lista categorias antigas ou importadas que têm registros mas não
  estão no plano, com **Adicionar ao plano** ou **Mover** os registros para uma categoria existente.
- **Restaurar padrão** volta ao plano original (os registros não são apagados).
- **Uma lista só no sistema inteiro:** Contas a Pagar, lançamentos, cartões, orçamento e o
  **extrato bancário** passam a usar o plano. A movimentação bancária ganhou **subcategoria** e
  separa despesas de investimentos.

### ✨ Implementado — Conta a pagar no cartão de crédito

- **Forma de pagamento** no modal da conta: **🏦 Conta / dinheiro** (como antes) ou
  **💳 Cartão de crédito**, com a escolha do cartão.
- **Prévia da fatura:** ao escolher o cartão, o sistema mostra em qual fatura a cobrança entra
  (respeitando o dia de fechamento), quando ela vence e o **limite livre** — em vermelho se a
  cobrança passar dele.
- Funciona para conta **única, parcelada** (uma parcela por fatura) e **recorrente** (cada
  cobrança entra na fatura do mês em que vence; as próximas ocorrências já nascem no cartão).
- A conta vira uma **compra na fatura** do cartão, marcada com **📄 Conta a pagar**: soma na
  fatura, no limite, no orçamento por categoria (com "incluir cartão") e nos relatórios.
- **Sem contar em dobro:** a conta no cartão **não gera lançamento** nem sai do caixa sozinha —
  o dinheiro sai no **pagamento da fatura**, como qualquer compra no cartão. Ela também sai dos
  alertas de vencimento, do contador do menu, das contas pendentes do painel e dos compromissos
  futuros (onde entra pela fatura).
- **Na lista de Contas a Pagar:** status **💳 No cartão** (ou **💳 Fatura paga** quando a fatura
  daquele mês foi quitada), o cartão e a fatura na coluna de pagamento e o botão **💳 Fatura**,
  que abre a aba Cartões direto na fatura certa. Novo filtro de status "No cartão" e o KPI
  **Em Aberto** mostra à parte quanto está no cartão.
- **Limite:** cobrança futura (ex.: os próximos meses de uma assinatura) **só ocupa o limite
  quando é cobrada**.
- **Tudo sincronizado:** editar a conta (valor, data, categoria, cartão — inclusive "esta e as
  próximas") atualiza a compra na fatura; trocar de volta para caixa remove a compra; trocar uma
  conta **já paga** para o cartão desfaz o lançamento e a movimentação bancária. Na aba Cartões,
  editar ou excluir a compra marcada abre a própria conta. Encerrar a recorrência ou excluir a
  conta limpa as compras; excluir o cartão avisa e devolve as contas para pagamento pelo caixa.

### 🧪 Testes

- **`test-plano.js` — 50 verificações:** criar, duplicar, renomear, mesclar, excluir com destino,
  mover, classes, papéis do sistema, órfãs, restaurar padrão, extrato bancário e propagação para
  todos os módulos.
- **`test-conta-cartao.js` — 50 verificações:** modal, prévia, compra espelho, fatura, limite,
  compromissos, contador do menu, única/parcelada/recorrente, edição em série, lista, filtro,
  KPI, navegação para a fatura, fatura paga, troca caixa ↔ cartão, plano de contas, exclusões e
  validação.
- Suítes existentes seguem passando — **539 verificações** no total. (O antigo `test-contas.js`
  já não roda desde a reformulação de Contas a Pagar — usa um campo que não existe mais; foi
  substituído pelo `test-contas2.js`.)

### ⚠️ Impacto nos dados existentes

- Nenhum dado é apagado. Sem plano salvo, o sistema usa o plano padrão (o mesmo de antes).
- Categorias antigas que estavam fora da lista aparecem em **"Em uso, mas fora do plano"** para
  você decidir o que fazer com elas.
- Contas a pagar existentes continuam como **pagamento pelo caixa**.

---

## [2026-09-23] Gráficos de fluxo de caixa sem eixo duplo

### 🎯 O que foi pedido

Separar o gráfico do Fluxo de Caixa que usava duas escalas verticais no mesmo desenho.

### 🐛 O que estava errado

- **Dois gráficos com eixo duplo** — o do **Fluxo de Caixa** (entradas e saídas à esquerda,
  saldo à direita) e o do **DRE Diário** (o mesmo arranjo). Com duas escalas diferentes no mesmo
  desenho, a altura da linha do saldo e a altura das barras parecem comparáveis, mas não são: o
  ponto onde a linha cruza uma barra não significa nada. É o erro de gráfico mais comum.
- **A curva suavizada do saldo inventava valores.** Entre dois pontos a linha fazia arcos que
  passavam acima ou abaixo do saldo real — no DRE Diário ela mergulhava abaixo do saldo antes de
  um salário; no mensal inchava acima do valor entre setembro e outubro.
- **Área preenchida com eixo que não começa em zero** — a área sugere tamanho a partir do zero,
  mas o eixo começava em R$ 4.000 ou R$ 17.000, exagerando a variação.
- **"R$-2.000"** no eixo, em vez de "-R$ 2.000".
- O gráfico do DRE Diário usava cores fixas do tema escuro também no tema claro.

### ✅ Corrigido

- Cada um virou **dois gráficos empilhados no mesmo eixo do tempo**:
  - em cima, **entradas acima de zero e saídas abaixo**, uma coluna por período, com o
    resultado do período no tooltip;
  - embaixo, o **saldo acumulado** (no Fluxo de Caixa, com o caixa total e o disponível quando há
    contas de reserva; sem reserva, as duas linhas seriam iguais e fica uma só).
- **Alinhamento exato:** eixo vertical com a mesma largura e a mesma folga nos dois, para cada
  período cair na mesma coluna — medido em pixels nos dois temas.
- Saldo em **segmentos retos**, sem valores inventados entre os pontos. Sem área sob a linha;
  **só o trecho abaixo de zero** ganha sombra vermelha.
- **Nome de cada linha escrito na ponta**, em cor de texto — a identificação não depende só da cor.
- **Linha do zero destacada** como referência dos dois gráficos; valores do eixo em pt-BR.
- **Cores validadas para daltonismo** nos dois temas: entradas em verde-água e saídas em laranja
  (mantém a intuição de verde/vermelho sem a dupla verde × vermelho, que some para quem tem
  deuteranopia); saldo total em azul e disponível em âmbar.

### 🧪 Testes

- `test-fluxo-caixa.js` passa de 52 para **71 verificações**: séries, sinal das saídas, um eixo só
  em cada gráfico, eixo x compartilhado, largura e folga iguais, segmentos retos, sombra só no
  negativo, formato do eixo, DRE Diário dividido e uma **varredura de todas as visões de Relatórios
  confirmando que nenhum gráfico do sistema tem mais de um eixo vertical**.
- Suítes existentes seguem passando — **439 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhum. Só a forma de desenhar mudou; os números são os mesmos.

---

## [2026-09-23] Orçamento completo: sliders, pizzas, colunas e motor corrigido

### 🎯 O que foi pedido

Melhorar e deixar **completa** a aba de Orçamento, com **gráficos de pizza**, **gráficos de
colunas** e **ajuste de valor por barra que aumenta e diminui**.

### 🐛 O que estava errado (antes de acrescentar qualquer coisa)

1. **Meta não tinha ano.** Guardava só o mês: uma meta de setembro valia para setembro de
   *todos* os anos, e não havia como orçar 2027 diferente de 2026.
2. **"Realizado" contava despesa não paga.** Lançamento pendente entrava como gasto feito.
3. **Meta de categoria + meta de subcategoria somavam em dobro.** Alimentação R$ 1.000 com
   Supermercado R$ 600 e Restaurante R$ 500 aparecia como R$ 2.100 orçados. Na base de teste,
   o KPI mostrava **R$ 5.099** orçados onde o certo era **R$ 3.000** (dupla contagem mais uma
   meta de 2025 vazando para 2026).
4. **Gasto sem meta era invisível.** Se uma categoria não tinha meta, o orçamento nunca a
   mostrava — o dinheiro sumia da análise.
5. **Editar uma meta podia criar duplicata** (a checagem só existia na criação).
6. **O Dashboard comparava meta de subcategoria com o gasto da categoria inteira**, gerando
   alerta falso de "estourou" — em três lugares diferentes (barras, alertas e "O que fazer agora").
7. **A paleta dos gráficos reprovava no teste de daltonismo** (roxo × azul com ΔE 4,3 para
   deuteranopia) e as cores seguiam a *posição* no ranking, não a categoria: ao mudar um valor,
   as categorias trocavam de cor.

### ✅ Motor refeito

- Toda meta passa a ter **mês e ano**. Migração automática: metas antigas são vinculadas ao ano
  de referência das Configurações, uma única vez.
- **Realizado = pago.** O que está em aberto — lançamento pendente **e conta a pagar do mês** —
  vira **Pendente**, mostrado à parte e somado no **Projetado**.
- **Hierarquia sem dupla contagem:** a meta da categoria é o teto da categoria inteira; metas de
  subcategoria são limites dentro dela. Quando as subcategorias somam mais que a categoria, o
  sistema avisa.
- **Gastos sem meta** aparecem em lista própria, com botão para criar a meta no ato.
- Situação de cada meta: *No limite*, *Atenção* (≥ 80%), *Vai estourar* (o pendente passa),
  *Estourou*; para receita e investimento, *Atingida*, *A caminho* ou *Abaixo da meta*.
- Edição recusa duplicata com mensagem clara, sem apagar nada.
- Dashboard (barras, alertas e painel "O que fazer agora") passa a usar o mesmo motor.

### ✅ Ajuste de metas por barra deslizante

- Nova visão **🎚 Ajustar Metas**: **uma barra por meta** — arraste, use **−** / **+** ou digite
  o valor. Grava ao soltar a barra, sem redesenhar a tela (o foco fica onde estava).
- **Tudo recalcula enquanto você arrasta:** KPIs, a barra de distribuição da renda, o total de
  cada categoria e a situação.
- **Cor do trilho diz a situação:** azul dentro do limite, âmbar quando o pendente vai estourar,
  vermelho quando a meta já está abaixo do que foi gasto, verde para receita atingida. Embaixo
  de cada barra, em texto: "sobram R$ X · 84% usado", "já estourou em R$ Y"…
- **Marcadores no trilho:** um traço no valor **realizado + pendente** e um triângulo na **média
  dos últimos 3 meses** — dá para ver onde a meta fica em relação ao seu gasto real.
- A barra cresce sozinha quando você digita um valor acima da escala.
- O modal de nova meta também ganhou a barra, com o gasto do mês e a média de 3 meses da
  categoria escolhida como referência.

### ✅ Gráficos

- **Pizzas** do **orçado** e do **realizado** por categoria, lado a lado, com o total no centro
  e legenda com valor e percentual. As duas usam o **mesmo mapa de cores** (a mesma categoria tem
  a mesma cor nas duas), com as 4 categorias que mais pesam no mês e o resto em **"Outras"**.
- **Colunas "Orçado × Realizado por categoria"**: a coluna do realizado empilha o **pago** e o
  **pendente**; o tooltip mostra a sobra ou o excesso.
- **Colunas "Evolução anual"**: os 12 meses do ano; clicar em um mês abre esse mês.
- **Paleta validada** para daltonismo (protanopia, deuteranopia e tritanopia) nos temas claro e
  escuro, com passos próprios para cada fundo. Um eixo só em todos os gráficos.

### ✅ Visões e ferramentas

- **📊 Visão Geral:** KPIs, distribuição da renda, pizzas, colunas, **regra 50/30/20** (medidores
  de necessidades, desejos e investimentos contra a referência) e **Leitura do orçamento** —
  estouros, o que vai estourar, gastos sem meta, subcategorias acima da categoria, renda sem destino
  e **quanto você pode gastar por dia** até o fim do mês.
- **📋 Acompanhamento:** tabela categoria › subcategoria com meta, realizado, pendente, projetado,
  saldo, % e situação, com barra de progresso em cada linha.
- **📅 Anual:** colunas e tabela mês a mês com totais do ano.
- **Seletor de ano** ao lado das abas de mês; as abas marcam com um ponto os meses que têm metas.
- **Atalhos:** copiar metas do mês anterior · replicar para os próximos meses · **sugerir metas pela
  média de 3 meses** · limpar o mês.
- Novos KPIs: **renda de referência** (receita orçada, ou o salário das Configurações) e
  **livre para orçar** (quanto da renda ainda não tem destino).
- No celular, a barra ocupa a largura toda e o mês ativo fica centralizado na faixa de meses.

### 🧪 Testes

- `test-orcamento.js` — **84 verificações**: migração do ano, isolamento entre anos, hierarquia
  sem dupla contagem, pago × pendente (incluindo conta a pagar), situações, média de 3 meses, KPIs,
  pizzas (fatias, mesma cor por categoria, "Outras"), colunas (séries, empilhamento, eixo único),
  50/30/20, leitura, sliders (pintura na abertura, atualização ao vivo sem gravar, gravação ao
  soltar, botões ± em metas diferentes, arrasto sem reler o armazenamento, valor digitado acima da escala), atalhos, modal, acompanhamento, visão anual e
  os alertas do Dashboard.
- `test-conexoes.js` deixou de depender da data do relógio (a contagem de dias em atraso era fixa).
- Suítes existentes seguem passando — **420 verificações** no total.

### ⚠️ Impacto nos dados existentes

Nenhuma meta é apagada. As metas antigas **ganham o ano de referência** configurado e deixam de
valer para os outros anos. Os números do orçamento mudam onde estavam errados: o orçado deixa de
somar categoria e subcategoria em dobro, e o realizado deixa de contar o que ainda não foi pago.

---

## [2026-09-21] Auditoria geral: os módulos passam a conversar entre si

### 🎯 O que foi pedido

Entender toda a lógica do sistema, corrigir o que está errado e **conectar todos os pontos**.

### 🔍 O diagnóstico

Cada módulo funcionava bem sozinho, mas o sistema não era um sistema: era um conjunto de
ilhas. O padrão comum a quase todos os erros: **Contas a Pagar, Cartões e Dívidas só viram
lançamento quando são pagos.** Antes disso, eram invisíveis para o resto do programa.

Uma sonda automatizada em cima de uma base com uma conta a pagar, uma fatura e uma parcela
de dívida em aberto mostrou o tamanho do buraco:

| O que se esperava | O que o sistema respondia |
|---|---|
| Outubro com R$ 3.300 a sair | resultado **R$ 0,00** |
| Projeção de dezembro realista | **+R$ 10.000** (não sabia de nada que devia) |
| Pagar parcela de dívida move o caixa | **0 lançamentos, 0 movimentos, saldo intacto** |
| Painel avisa sobre fatura e dívida | **só falava de Contas a Pagar** |
| Orçamento de Alimentação vê o mercado do cartão | **R$ 0,00** |

### 🐛 O que estava errado

1. **A projeção de caixa desconhecia os compromissos.** O modo Previsto incluía lançamentos
   não pagos, mas ignorava contas a pagar, faturas de cartão e parcelas de dívida em aberto.
   O saldo projetado era ficção otimista.
2. **Dívidas era uma ilha completa.** `savePgDiv` só mexia em `dv.saldo` e nas parcelas: não
   gerava lançamento, não debitava conta, não aparecia no DRE, no fluxo nem no extrato. O
   dinheiro saía da conta e o sistema não ficava sabendo. Havia ainda um segundo caminho de
   pagamento (`pagarParcela`) que marcava a parcela como paga sem passar por lugar nenhum.
3. **O saldo devedor era acumulado à mão** (`saldo - val`), podendo divergir das parcelas.
4. **O painel "O que fazer agora" só enxergava Contas a Pagar** — fatura vencendo e parcela
   de dívida atrasada não geravam aviso.
5. **O contador de contas pendentes zerava na virada do mês**: filtrava pelo mês exibido, então
   uma conta vencida em agosto sumia do KPI em setembro.
6. **O Orçamento não enxergava o cartão.** Um mercado de R$ 800 pago no cartão não pesava na
   meta de Alimentação — só aparecia, meses depois, como "Serviços & Financeiro" no pagamento
   da fatura.
7. **O Score de Saúde era vaidoso.** Só olhava o fluxo do mês: dava **81/100 "Excelente"** para
   quem tinha patrimônio líquido de **−R$ 11.640**, nenhuma reserva de emergência e R$ 5.319
   de compromissos contra R$ 6.360 em caixa.
8. **`gs()` não inicializava `bancos` nem `kanban`**, o que exigia um monkey-patch de `gs()`
   no fim do arquivo e guardas `(d.bancos||[])` espalhadas pelo código.

### ✅ Corrigido e conectado

**Motor de compromissos — o elo que faltava**
- Nova função `compromissosFuturos(d)`: devolve, numa lista só, tudo o que está em aberto em
  **Contas a Pagar, Cartões e Dívidas**, com data, valor, categoria, tipo e se está vencido.
- Faturas entram pela **competência** (respeitando o fechamento do cartão), inclusive as
  atrasadas dos últimos 6 meses e as projetadas dos próximos 12.
- Compromissos **não entram** em `calcSaldoAte()` nem no DRE: são compromissos, não fatos.
  Entram na projeção e nos avisos. O saldo de hoje continua sendo o saldo de hoje.

**Fluxo de Caixa**
- O modo **Previsto** passa a somar os compromissos em aberto, com uma opção para desligar.
- O detalhamento do período marca cada um com o selo do módulo de origem.
- No exemplo da sonda, a projeção de dezembro saiu de **+R$ 10.000** para **−R$ 4.300**.

**Agenda de Compromissos (nova, no Dashboard)**
- Uma tabela única com contas, faturas e parcelas ordenadas por vencimento, com valor
  **acumulado** linha a linha, situação (em atraso / vence hoje / em N dias) e botão que leva
  direto ao modal de pagamento do módulo certo.
- Janela de 7, 30, 60 ou 90 dias e filtro por tipo.
- KPIs: vencido, a vencer na janela, caixa disponível hoje e **sobra após compromissos** —
  a resposta para "o dinheiro que tenho cobre o que devo?".

**Dívidas conectada ao caixa**
- Pagar uma parcela agora **gera lançamento de despesa** (Serviços & Financeiro › Pagamento de
  Dívida) e pode **debitar uma conta bancária**, aparecendo no DRE, nos relatórios e no extrato.
- Modal com seleção da parcela, valor pré-preenchido, conta de débito e prévia do que sobra.
- **Desfazer pagamento** remove o lançamento e a movimentação e reabre a parcela.
- Caminho único de pagamento: o atalho que marcava a parcela sem avisar o caixa foi eliminado.
- **Saldo devedor recalculado a partir das parcelas** (fonte única), usado também no
  patrimônio líquido.
- Excluir dívida pede confirmação e limpa os lançamentos vinculados.

**Painel "O que fazer agora"**
- Novas ações para **faturas e parcelas vencidas**, **vencendo em 7 dias** e, acima de tudo,
  **"Caixa insuficiente"** quando os compromissos do mês passam do disponível.
- O contador de contas pendentes passa a incluir atrasos de meses anteriores.

**Orçamento**
- Opção **"incluir gastos do cartão de crédito"**: as parcelas do mês entram na categoria da
  compra, substituindo o lançamento de pagamento da fatura para não contar duas vezes.

**Score de Saúde honesto e explicável**
- Passa a penalizar **patrimônio líquido negativo**, **reserva de emergência abaixo de 3 meses**,
  **contas em atraso** e **compromissos maiores que o caixa**.
- Deixa de ser um número solto: o rótulo mostra o fator que mais pesa contra e o tooltip lista
  cada desconto com o motivo. No cenário da sonda o score caiu de 81 para 57.

**Base**
- `gs()` inicializa todas as coleções (`bancos` e `kanban` incluídos), tornando o monkey-patch
  desnecessário.

### 🧪 Testes

- `test-conexoes.js` — **44 verificações**: motor de compromissos nos três módulos, projeção
  com e sem compromissos, isolamento em relação ao saldo real e ao DRE, agenda (ordem, janelas,
  filtros, KPIs), pagamento de dívida gerando lançamento e movimento bancário, desfazer, e
  orçamento com cartão.
- `test-score.js` — **11 verificações** em três cenários (saudável, endividado, em atraso).
- Suítes existentes seguem passando: `test-full` (21), `test-fluxo` (10), `test-contas2` (37),
  `test-reserva` (22), `test-lanc-reserva` (23), `test-extrato` (24), `test-cc` (53),
  `test-despesas` (39), `test-fluxo-caixa` (52) e `test-invariante` (24 cenários).

### ⚠️ Impacto nos dados existentes

Nenhum dado é migrado ou apagado. Os números mudam onde estavam errados: a projeção do fluxo
passa a descontar o que você deve, o score cai para quem tem dívida ou atraso, e o saldo
devedor passa a vir das parcelas. Pagamentos de dívida **já registrados antes desta versão não
geram lançamento retroativo** — para trazê-los ao caixa, desfaça e refaça o pagamento.

---

## [2026-09-18] Fluxo de Caixa: detalhamento, granularidade e correção do motor

### 🎯 O que foi pedido

Melhorar e detalhar a parte de **Fluxo de Caixa**.

### 🐛 O que estava errado

A aba tinha apenas um gráfico de linha e uma lista de 12 valores — e a curva **não batia
com o saldo real do sistema**. O motivo era uma mistura de duas fontes:

- O **saldo de abertura** vinha do motor de saldo (lançamentos + contas bancárias), mas os
  **incrementos mês a mês** vinham só dos lançamentos. Resultado:
  - **movimentação bancária avulsa não mexia na curva** — um reembolso importado por OFX ou
    uma tarifa lançada direto no extrato mudavam o saldo real e não apareciam na projeção;
  - dinheiro que ia para uma **conta de reserva** saía da conta corrente mas a linha não caía;
  - o valor final da projeção **divergia do saldo exibido na barra lateral**.
- **Transferência para a poupança não movia os trilhos.** A transferência é (corretamente)
  neutra no caixa consolidado, mas o dinheiro muda de lugar: o disponível deveria cair e o
  reservado subir. Nenhum dos dois acontecia — nem no fluxo, nem na coluna de saldo da aba
  Lançamentos.
- Só existia visão **anual/mensal**: não dava para olhar o caixa por semana nem por dia.
- Não havia entradas e saídas separadas, saldo de abertura, totais, nem como saber **quais
  movimentações** formavam o resultado de um período.

### ✅ Corrigido e melhorado

**Correção do motor (a parte que muda números)**
- O fluxo de caixa passou a ser calculado **inteiramente a partir de `timelineCaixa()`**, a
  mesma linha do tempo que alimenta o saldo do sistema. Abertura e incrementos vêm da mesma
  fonte, então a curva fecha com o saldo real.
- Cada evento do caixa agora carrega um **`deltaReserva`**: quanto do seu efeito recai sobre
  contas de reserva. Com isso a transferência para a poupança passa a ser neutra no total e a
  **mover corretamente o disponível e o reservado** — no fluxo e também na coluna de saldo da
  aba Lançamentos, que usava a mesma decomposição incompleta.
- Invariantes garantidas por teste: o fechamento de todo período é igual a
  `calcSaldoAte(data)`, o reservado é igual a `calcReservasAte(data)`, o fim de um período é
  o início do seguinte, e abertura + soma dos resultados = saldo final.

**Granularidade**
- Três visões: **Mensal** (os 12 meses do ano), **Semanal** (semanas do mês selecionado) e
  **Diário** (dias do mês selecionado).
- O seletor de mês do topo passou a valer também para o Fluxo de Caixa.

**Indicadores**
- Saldo de abertura, entradas, saídas, resultado (com a média por período), saldo final
  (separando disponível e reservado) e **menor saldo do período**, com o período em que ocorre.

**Gráficos**
- Gráfico combinado: **barras de entradas e saídas** com a **linha do saldo acumulado** em
  eixo próprio — dá para ver o movimento e o acumulado na mesma leitura.
- Segundo gráfico **Caixa Total × Disponível**, mostrando o quanto do saldo está preso em
  reservas ao longo do tempo.

**Tabela período a período**
- Linha de abertura ("saldo anterior ao período"), e para cada período: saldo inicial,
  entradas, saídas, resultado, saldo final, reservado e disponível.
- Selo **"agora"** no período corrente e **"projeção"** nos períodos futuros.
- Rodapé com o total do período.
- **Clicar em um período abre o detalhamento** com todas as movimentações que o compõem:
  data, descrição, categoria, origem (lançamento, conta a pagar, fatura de cartão,
  movimentação bancária ou importação OFX), situação (efetivado / a pagar / reserva),
  entrada, saída e o saldo corrido.

**Leitura do Caixa**
- Texto gerado a partir dos números: se e quando o caixa fica negativo, em quantos períodos
  você gastou mais do que entrou, maior déficit e melhor período, **taxa de queima**
  (quanto saiu para cada R$ 100,00 que entrou), quanto o dinheiro ainda dura no ritmo atual,
  quanto está preso em reservas e quanto o caixa cresceu ou encolheu no período.

**Exportação**
- Botão **CSV** com o fluxo do período na granularidade escolhida.

### 🧪 Testes

- `test-fluxo-caixa.js` — **52 verificações**: abertura com histórico anterior, movimentação
  bancária avulsa entrando na curva, transferência neutra no total movendo os trilhos,
  invariantes contra o motor de saldo nas três granularidades, encadeamento dos períodos,
  KPIs, tabela, rodapé, detalhamento (abrir e fechar) e modo Previsto × Realizado.
- Suítes existentes seguem passando: `test-full` (21), `test-fluxo` (10), `test-contas2` (37),
  `test-reserva` (22), `test-lanc-reserva` (23), `test-extrato` (24), `test-cc` (53),
  `test-despesas` (39) e `test-invariante` (24 cenários).

### ⚠️ Impacto nos dados existentes

Nenhum dado é migrado ou apagado. Os **valores exibidos mudam** onde antes estavam errados:
o fluxo passa a incluir movimentações bancárias avulsas e o efeito das reservas, e a coluna
de saldo da aba Lançamentos passa a refletir transferências para contas de reserva.

---

## [2026-09-18] Cartão de crédito corrigido e relatório de despesas pessoais

### 🎯 O que foi pedido

Acrescentar **relatórios para análise de despesas pessoais** e analisar, melhorar e
**corrigir os problemas da aba Cartão de Crédito**.

---

## Parte 1 — Cartão de Crédito

### 🐛 O que estava errado

- **O dia de fechamento era ignorado.** O campo existia no cadastro, mas nenhum cálculo
  o usava: uma compra feita no dia 25, com fechamento no dia 20, caía na fatura do próprio
  mês em vez da seguinte. Todas as faturas ficavam um mês adiantadas.
- **Não dava para editar nem excluir um cartão.** Errou o limite ou o dia de vencimento?
  Só apagando todos os dados.
- **Não dava para editar um gasto** — só excluir e lançar de novo, perdendo o histórico.
- **Pagar a fatura não gerava lançamento nem debitava conta nenhuma.** O gasto do cartão
  era invisível para o DRE, para o fluxo de caixa e para o extrato bancário: o dinheiro
  saía da conta e o sistema não registrava.
- **Não havia como ver quais compras compunham uma fatura** — só o total.
- **A aba mostrava sempre o mês corrente do ano corrente.** Não havia como olhar a fatura
  de outubro, nem a de dezembro do ano passado.
- **O "próximo vencimento" estourava a data** em meses curtos: vencimento dia 31 em
  fevereiro virava 3 de março (`setDate(31)`).
- **As categorias do gasto eram uma lista própria** ("Assinaturas", "Viagens",
  "Eletrônicos"…), desconectada das categorias do resto do sistema — o que impedia
  qualquer análise cruzada.
- **Excluir gasto ou fatura não pedia confirmação.** Um clique errado e o dado sumia.
- A tabela de faturas só listava faturas **já pagas**; as em aberto não existiam ali.

### ✅ Corrigido e melhorado

**Fechamento e competência (a correção central)**
- Nova noção de **competência**: o mês de vencimento da fatura. Cada compra é associada à
  primeira fatura que **ainda não havia fechado** na data da compra.
- Quando o dia de fechamento é igual ou posterior ao de vencimento, a fatura do mês fecha
  no **mês anterior** (ex.: fecha dia 20, vence dia 5 → a fatura de maio fecha em 20/abril).
- Parcelas seguem a competência da primeira: compra em 3x na fatura de maio pesa em maio,
  junho e julho — inclusive **virando o ano** corretamente.
- O **limite comprometido** passou a considerar a competência de cada parcela.
- Datas de fechamento e vencimento **nunca estouram o mês**: dia 31 em fevereiro vira 28
  (ou 29 em ano bissexto).

**Navegação por competência**
- Seletores de **mês e ano** no topo da aba. Todos os números — KPIs, gráficos, faturas e
  detalhe — seguem a competência escolhida.
- O seletor de ano se popula sozinho com os anos que têm movimento (incluindo os anos
  futuros alcançados por parcelamentos longos).

**Fatura detalhada (nova aba)**
- Mostra **quais compras compõem a fatura** da competência: data da compra, descrição,
  categoria, parcela *x de n*, valor total da compra e quanto pesa naquela fatura.
- Cabeçalho com total, datas de fechamento e vencimento, situação e o pagamento registrado.
- Rodapé fechando com o total da fatura.

**Faturas do ano**
- A tabela agora lista **as 12 competências do ano** (as que têm valor ou registro), não só
  as pagas, cada uma com sua situação: *Aberta*, *Fechada*, *Vencida*, *Paga* ou
  *Sem movimento*.
- Ações por linha: **ver as compras**, **pagar**, **desfazer o pagamento** e **excluir**.

**Pagamento da fatura integrado ao caixa**
- O pagamento agora **gera um lançamento de despesa** (opcional, marcado por padrão) e
  pode **debitar uma conta bancária**, aparecendo no DRE, nos relatórios e no extrato.
- Modal com mês, ano, data, valor pré-preenchido com o total calculado, conta de débito e
  categoria do lançamento — além de uma prévia com fechamento, vencimento e total.
- **Desfazer o pagamento** remove o lançamento e a movimentação bancária gerados e reabre
  a fatura.
- Excluir cartão ou fatura também limpa os lançamentos vinculados — sem sobras órfãs.

**Cadastro e edição**
- **Editar e excluir cartão** (botões no próprio cartão), com confirmação que informa
  quantos gastos, faturas e lançamentos serão afetados.
- **Editar gasto**, com validação inline (nada de `alert`) para nome, limite, dia de
  vencimento e dia de fechamento fora da faixa 1–31.
- Gastos passaram a usar as **categorias e subcategorias do sistema**.
- **Prévia no cadastro do gasto**: "3x de R$ 300,00 · entra na fatura de Julho/2026
  (vence 05/07/2026) · última parcela em Setembro/2026".
- Confirmação antes de excluir gasto e fatura.

---

## Parte 2 — Relatório de Análise de Despesas Pessoais

Nova aba em **Relatórios & DRE → Despesas Pessoais**.

### ✅ O que foi implementado

**Período e fonte**
- Janela de análise de **1, 3, 6 ou 12 meses**, ancorada no mês selecionado.
- Comparação automática com o **período anterior de mesmo tamanho**.
- Fonte alternável: **somente lançamentos** ou **lançamentos + parcelas de cartão**.
- No modo com cartão, as parcelas entram na data de vencimento da fatura e **substituem**
  os lançamentos gerados por pagamento de fatura — nada é contado duas vezes.
- Respeita os modos **Previsto / Realizado** e mantém as contas de reserva fora do resultado.

**Indicadores**
- Total do período, média mensal, média diária, maior despesa, número de despesas e
  **percentual da renda** comprometido, com a variação frente ao período anterior.

**Análises**
- **Evolução mensal** das despesas com a linha da média do período.
- **Essenciais × Escolhas**: classificação por grupo de categoria (moradia, alimentação,
  transporte, saúde, educação e vestuário são essenciais; lazer, beleza, festas e esporte
  são escolhas), com o peso de cada classe sobre o total e sobre a renda.
- **Tabela por categoria** com total, % do total, média mensal, número de lançamentos,
  maior gasto, valor do período anterior e **variação** (▲/▼, "novo", "estável").
- **Subcategorias** — onde o dinheiro realmente escorre, com a contagem de ocorrências.
- **Gasto por dia da semana**.
- **Maiores despesas do período**, com categoria, subcategoria e origem (lançamento ou
  qual cartão).

**Leitura do período**
- Texto gerado a partir dos números: variação total, quanto da renda foi consumido e
  quanto sobrou, proporção entre essencial e escolha, maior categoria, **maior alta**,
  **maior economia** e o dia da semana mais caro.

### 🧪 Testes

- `test-cc.js` — **53 verificações**: competência com fechamento (antes, depois e virada de
  ano), datas de fechamento/vencimento, totais por fatura, limite comprometido, dia seguro
  em meses curtos, composição da fatura, navegação por competência, pagamento gerando
  lançamento e movimento bancário, desfazer pagamento, edição de cartão e de gasto, validação.
- `test-despesas.js` — **39 verificações**: janelas de 1/3/12 meses, comparativo com o
  período anterior, classificação essencial/escolha, tabela por categoria, subcategorias,
  maiores despesas, evolução mensal e ausência de dupla contagem no modo com cartão.
- Suítes existentes seguem passando: `test-full` (21), `test-fluxo` (10), `test-contas2` (37),
  `test-reserva` (22), `test-lanc-reserva` (23), `test-extrato` (24) e `test-invariante`
  (24 cenários DRE × motor de saldo).

### ⚠️ Impacto nos dados existentes

Nenhum dado é migrado ou apagado. Como o **dia de fechamento passou a ser respeitado**,
compras feitas após o fechamento agora aparecem na fatura do mês seguinte — que é o
comportamento correto. Se algum cartão estiver com o dia de fechamento errado no cadastro,
basta editá-lo: os valores se reorganizam sozinhos.

---

## [2026-09-18] Extrato bancário: ordem cronológica e análise do período

### 🎯 O que foi pedido

Melhorar a análise e a visualização das movimentações das contas bancárias — o extrato —
começando da **data mais antiga para a mais atual**.

### 🐛 O que estava errado

- O extrato vinha em ordem **decrescente** (mais recente primeiro) e o saldo era reconstruído
  de trás para frente — o oposto de como se lê um extrato bancário.
- O filtro de mês **ignorava o ano**: setembro de 2025 aparecia junto com setembro de 2026.
- Não havia saldo anterior, totais do período nem qualquer fechamento.
- A análise ao lado (categorias) usava **todas** as movimentações da conta, sem relação com o
  período filtrado na tabela.

### ✅ Corrigido e melhorado

**Ordem e saldo**
- Extrato em **ordem cronológica**: da movimentação mais antiga para a mais recente, com o
  saldo corrido acumulando linha a linha, como em um extrato de banco.
- Linha de abertura **"Saldo anterior ao período"**, para o saldo corrido começar do lugar certo.
- Botão para **inverter a ordem** quando quiser ver primeiro o mais recente.

**Leitura**
- Colunas **Entrada** e **Saída** separadas (antes um único campo com sinal).
- **Separadores por mês** com o subtotal de entradas, saídas e o resultado daquele mês.
- Data com o **dia da semana**, destaque para a linha de **hoje**, e selo de origem da
  movimentação (lançamento, transferência ou OFX).
- Cabeçalho da tabela **fixo** ao rolar extratos longos.

**Resumo do período**
- Faixa com **Saldo anterior → Entradas → Saídas → Resultado → Saldo final**.
- Rodapé com o total do que está listado e a contagem de movimentações.
- Quando um filtro de tipo ou busca reduz a lista, o resumo continua mostrando o período
  inteiro e o cabeçalho indica *"X de Y exibidas"* — sem números contraditórios.

**Filtros**
- Novo **filtro de ano** (o de mês deixou de misturar anos diferentes).
- O extrato passa a abrir com o **histórico completo** em ordem cronológica, em vez de já vir
  preso ao mês atual.
- **Exportar CSV** do que está sendo exibido.

**Análise**
- "Saídas por Categoria" agora reflete o **período filtrado**, e não a conta inteira.
- "Top Categorias" deu lugar a **Maiores Movimentações** do período, com valor, barra
  proporcional e data.
- Os gráficos **Evolução do Saldo** e **Entradas vs Saídas** passam a seguir o **ano escolhido
  no extrato**, com o ano no título.

### 🧪 Verificação

**24 verificações automatizadas** cobrindo a ordem cronológica, o saldo corrido acumulado, a
linha de saldo anterior, os separadores de mês, o resumo do período, o rodapé de totais, a
inversão da ordem, os filtros de ano/mês/tipo/busca (inclusive a independência entre o resumo
do período e o filtro de exibição) e a análise acompanhando o período. As suítes anteriores
seguem passando: **19/19** (saldo), **10/10** (fluxo), **37/37** (contas a pagar), **22/22**
(contas de reserva), **23/23** (lançamentos × reservas) e **24/24** (invariante DRE).

---

## [2026-09-18] Lançamentos: reservas separadas do resultado

### 🎯 O que foi pedido

Na aba **Lançamentos**, separar as contas de reserva dos resultados — elas ainda apareciam
misturadas ali.

### 🐛 O que estava misturado

Os KPIs de Receitas/Despesas já excluíam as reservas, mas o resto da aba continuava somando
tudo junto:

- o **Saldo Acumulado** incluía o dinheiro da poupança;
- a coluna **Saldo Caixa** corria um único trilho, misturando conta corrente e reserva;
- a **lista** trazia as linhas de reserva no meio das demais, com apenas um selo pequeno;
- o **rodapé de seleção** somava as linhas de reserva no saldo líquido.

### ✅ Corrigido

**Dois blocos de KPI, com papéis distintos**
- **Resultado do mês** (primeira linha): Receitas, Despesas, Saldo Líquido e Investimentos —
  todos com a nota *"sem contas de reserva"*.
- **Saldos** (segunda linha), separados:
  - **Saldo Disponível** — o que está nas contas que entram no resultado (o "Anterior" do mês
    passado agora também é o disponível, não o total);
  - **🔒 Em Reservas** — quanto está guardado, com o movimento do mês ao lado
    (*+R$ 36,50 no mês*). O cartão só aparece quando existe alguma conta de reserva;
  - **Patrimônio em Caixa** — disponível + reservas, para o total continuar visível.

**Filtro de visão no extrato**
- Novo seletor com três opções:
  - **📈 Resultado (sem reservas)** — padrão, mostra só o que compõe o resultado;
  - **🔒 Somente reservas** — o extrato da poupança;
  - **Tudo** — a lista completa.

**Coluna de saldo em dois trilhos**
- Cada linha passa a mostrar o saldo acumulado **do seu próprio trilho**: linhas de conta
  corrente seguem o saldo disponível, linhas de reserva seguem o saldo da reserva (com o
  cadeado 🔒). Antes um único trilho misturava os dois, e a coluna "pulava" valores quando as
  reservas estavam ocultas.

**Seleção de linhas**
- Ao marcar linhas, as de reserva passam a ser somadas em um bloco próprio (**🔒 Em reservas**)
  e não entram mais no saldo líquido. A contagem indica quantas das selecionadas são de reserva.

### 🧪 Verificação

**23 verificações automatizadas** cobrindo os três modos do filtro, os valores dos três KPIs de
saldo, o "anterior" usando o disponível, o movimento de reservas no mês, os dois trilhos da
coluna de saldo e a separação no rodapé de seleção. As suítes anteriores seguem passando:
**19/19** (saldo), **10/10** (fluxo), **37/37** (contas a pagar), **22/22** (contas de reserva)
e **24/24** (invariante DRE × motor de saldo).

### ℹ️ Observações

- A aba abre por padrão na visão **Resultado**. Se sentir falta das linhas da poupança, troque
  o seletor para *Somente reservas* ou *Tudo* — nada foi apagado.

---

## [2026-09-18] Contas de reserva: poupança fora do resultado

### 🎯 O que foi pedido

Ter contas **corrente** e **poupança**, e uma forma de as movimentações da poupança **não
entrarem na contabilidade do sistema** (DRE, relatórios financeiros mensais e afins).

### ✨ Implementado

**Tipo de conta**
- O cadastro de contas bancárias já oferecia Corrente e Poupança; a lista foi reorganizada
  (Corrente e Poupança primeiro) e ganhou **Carteira / Dinheiro**.

**Conta de reserva (o pedido principal)**
- Nova opção **🔒 Conta de reserva — fora do resultado** no cadastro da conta.
- Ao escolher **Conta Poupança** ou **Conta Investimento**, a opção já vem marcada
  automaticamente — e pode ser desmarcada. Qualquer conta pode ser marcada como reserva.
- O que entra e sai de uma conta de reserva **não aparece em**:
  - DRE (mensal, semanal e diário);
  - Relatórios (visão anual, por categoria e fluxo de caixa);
  - Dashboard (receitas, despesas, investimentos, gráficos, score e saúde financeira);
  - Orçamento (realizado por categoria);
  - KPIs de Receitas/Despesas/Saldo Líquido da aba Lançamentos.
- O **saldo continua contando no patrimônio** — o dinheiro não some do sistema, apenas deixa
  de ser tratado como receita ou despesa do mês.
- Vale tanto para **lançamentos vinculados à conta** quanto para **movimentações lançadas
  direto nela** (incluindo importação OFX).
- Transferência entre a conta corrente e a poupança continua **neutra**: sai de um lado, entra
  no outro, sem virar receita nem despesa em lugar nenhum.

**Onde isso aparece na tela**
- **Sidebar**: abaixo do saldo, quanto está guardado em reservas (o disponível fica no tooltip).
- **Dashboard**: o detalhamento do patrimônio passou a separar **Caixa** e **🔒 Reservas**.
- **Contas Bancárias**: novo KPI **"Em Reservas"**, selo **🔒 RESERVA** no card da conta e um
  aviso no detalhe explicando a regra.
- **Lançamentos**: as linhas de conta de reserva ganham a marca **🔒 reserva** — continuam
  visíveis no extrato, mas não entram nos totais do mês.

### ✅ Corrigido de quebra

- **Editar conta bancária** abria apenas um `prompt()` que mexia no saldo inicial e nada mais.
  Agora abre o cadastro completo (nome, banco, tipo, saldo inicial, agência, conta, cor e a
  marcação de reserva) — necessário, entre outras coisas, para marcar uma conta já existente
  como reserva.

### 🧪 Verificação

**22 verificações automatizadas** cobrindo: marcação automática por tipo, exclusão do DRE, dos
relatórios, do orçamento, do dashboard e dos KPIs de lançamentos, permanência do saldo no
patrimônio, transferências entre corrente e poupança, movimentações avulsas na reserva,
marcar/desmarcar contas manualmente e preservação dos dados na edição. As suítes anteriores
seguem passando: **19/19** (saldo), **10/10** (fluxo), **37/37** (contas a pagar) e **24/24**
(invariante DRE × motor de saldo).

### ℹ️ Observações

- Contas de poupança **já cadastradas** passam a ser tratadas como reserva automaticamente.
  Se você preferir que alguma delas continue entrando no resultado, basta editá-la e
  desmarcar a opção.

---

## [2026-09-18] Contas a Pagar: recorrência funcional e módulo reconstruído

### 🐛 Problema relatado

As **funções de recorrência não funcionavam**. O campo "Recorrência" (Única / Mensal / Anual)
era gravado na conta, mas **nada no sistema o utilizava**: nenhuma conta futura era criada.
Na prática o campo era decorativo. Pior, quando a conta era parcelada o sistema sobrescrevia
a escolha do usuário (`rec: parc>1 ? 'Mensal' : rec`), confundindo dois conceitos diferentes:

- **Parcelamento** — um valor total dividido em N parcelas (R$ 1.200 em 12x de R$ 100);
- **Recorrência** — a mesma despesa que se repete indefinidamente (aluguel de R$ 1.500/mês).

### ✅ Corrigido

**Recorrência de verdade**
- Contas recorrentes agora **geram as próximas ocorrências automaticamente**, mantendo sempre
  os **12 meses à frente** preenchidos. A geração roda ao abrir o sistema e ao entrar na aba.
- Periodicidades: **Semanal, Quinzenal, Mensal, Bimestral, Trimestral, Semestral e Anual**.
- **Término configurável**: sem data final, até uma data, ou após N ocorrências.
- **Encerrar recorrência**: para de gerar novas e remove as futuras em aberto, preservando
  todo o histórico já pago.
- Ocorrências excluídas manualmente **não são recriadas**.
- Editar uma ocorrência permite escolher o escopo: **somente esta** ou **esta e as próximas**
  (as já pagas nunca são alteradas). Novas ocorrências herdam o valor atualizado.

**Datas de vencimento (bug que afetava também os parcelamentos)**
- A soma de meses estourava o fim do mês: **31/01 + 1 mês virava 03/03**, pulando fevereiro.
  Um parcelamento em 3x a partir de 31/01 gerava 31/01, 03/03 e 31/03 — fevereiro sem parcela e
  março com duas. Agora o dia é preservado e, quando não existe no mês de destino, usa o último
  dia dele: **31/01 → 28/02 → 31/03**.

**Status das contas**
- Uma conta que vencia **hoje** era marcada como **Vencida** (a comparação usava a hora atual
  contra a meia-noite do vencimento). A mesma linha exibia "Vence hoje" e o selo "Vencida".
  Agora o status é derivado por data: vence hoje = **Pendente**.
- A mesma correção foi aplicada aos alertas do Dashboard, ao painel "O que fazer agora" e às
  parcelas de dívidas.

**Pagamento**
- Antes o botão "Pagar" quitava a conta com a data de hoje, valor cheio e **sem conta bancária**.
  Agora abre um modal onde se informa **data do pagamento, valor pago e conta bancária**, com
  aviso automático de **juros/multa ou desconto** quando o valor difere do previsto.
- O lançamento gerado passa a usar o valor efetivamente pago, herda a **subcategoria** e fica
  **vinculado à conta bancária** (antes ficava sem caixa, distorcendo o saldo por conta).
- Novo botão **desfazer pagamento**: a conta volta a Pendente e o lançamento (com a
  movimentação bancária) é removido.

**Edição e exclusão**
- Voltar uma conta de **Pago para Pendente deixava o lançamento de despesa ativo** — o dinheiro
  continuava debitado. Agora o lançamento e a movimentação são removidos junto.
- A exclusão usava dois `confirm()` encadeados **sem opção de cancelar**. Agora há um modal
  com as opções corretas conforme o caso: somente esta conta, todo o parcelamento, ou encerrar
  a recorrência.

### ✨ Melhorado

- **Modal reorganizado** com escolha explícita do tipo — Única / Parcelada / Recorrente — e
  campos que mudam conforme a escolha (nada de campo que não se aplica).
- **Prévia antes de salvar**: quantas contas serão criadas, de que valor, em que datas e o
  total do compromisso.
- **Validação inline** no lugar de `alert()`, apontando os campos que faltam.
- **KPIs**: "Vencidas" passou a mostrar o **valor** em atraso (antes só a quantidade) e foi
  adicionado **"Vence em 7 dias"**.
- **Filtros** por categoria e **busca por texto**, somados aos de ano, mês e status.
- **Tabela**: selo de recorrência com a periodicidade, destaque das contas de série, conta
  bancária usada no pagamento e o valor previsto quando o pago foi diferente.
- **Badge do menu lateral** passou a contar apenas o que exige ação (vencidas + a vencer em 7
  dias). Com recorrências geradas para 12 meses, contar tudo inflava o número sem motivo.

### 🧪 Verificação

**37 verificações automatizadas** no app real cobrindo: datas de fim de mês, geração das
ocorrências (mensal, semanal, com término por data e por quantidade), não duplicação ao rodar
novamente, parcelamento com fechamento exato de centavos, status de contas que vencem hoje,
pagamento com juros e vínculo bancário, desfazer pagamento, edição com escopo, encerramento de
recorrência, exclusões por escopo, filtros e busca. As suítes anteriores (saldo, fluxo e
invariante DRE) continuam passando: **19/19**, **10/10** e **24/24**.

### ℹ️ Observações

- Contas já cadastradas continuam funcionando normalmente. O campo "Recorrência" antigo não
  gerava nada, então nenhuma conta existente passa a se multiplicar sozinha — para ativar,
  basta cadastrar a conta como **Recorrente**.

---

## [2026-09-18] Correção dos cálculos de saldo, DRE, faturas e parcelamentos

### 🐛 Problema relatado

Na aba **Lançamentos**, o **saldo do mês anterior** aparecia **negativo mesmo quando era
positivo**.

**Causa raiz:** o saldo era recalculado do zero a cada ano (partindo apenas do "Saldo Inicial
em Conta" das Configurações) e **ignorava as contas bancárias**. Assim, o resultado de
dezembro não era transportado para janeiro do ano seguinte e todo o dinheiro das contas ficava
de fora — o que fazia um saldo real positivo ser exibido como negativo.

Além disso, o sistema tinha **três cálculos de saldo diferentes e divergentes** (sidebar,
KPI de Lançamentos e coluna "Saldo Caixa"), que mostravam três valores distintos para a
mesma coisa.

### ✅ Corrigido

**Saldo (o problema relatado)**
- **Saldo do mês anterior agora é o saldo real de fechamento do mês anterior**, com transporte
  contínuo entre anos — dezembro fecha e janeiro seguinte abre com esse valor.
- Criado um **motor de saldo único** (`calcSaldoAte`), usado por todas as telas, que:
  - parte da soma dos saldos iniciais das contas bancárias (ou do saldo inicial das
    Configurações, quando não há contas cadastradas);
  - considera lançamentos **e** movimentações bancárias;
  - **nunca conta o mesmo dinheiro duas vezes** (lançamento pago com conta vinculada gera uma
    movimentação espelhada — agora contada uma única vez);
  - trata **transferência entre contas como neutra**: o dinheiro muda de lugar, o total não muda.
- Sidebar, KPI "Saldo Acumulado" e coluna "Saldo Caixa" passam a usar esse mesmo motor —
  os três valores agora batem entre si.
- O subtítulo do KPI mostra o saldo do mês anterior **com o mês de referência** e o
  **saldo realizado** (só o que já foi efetivamente pago), lado a lado.
- **Saldo atual (sidebar)** = caixa consolidado já efetivado até hoje. Havia duas
  implementações duplicadas e esquecidas que somavam transferências como saída (descontavam
  o valor duas vezes); foram removidas.

**Meses misturando anos**
- Dashboard, Relatórios, Orçamento, Cartões, Dívidas e Contas Bancárias filtravam **apenas pelo
  mês**, somando, por exemplo, setembro de 2025 junto com setembro de 2026. Todos os
  agrupamentos mensais agora consideram **mês + ano de referência**.
- Comparativos de "mês anterior" agora atravessam corretamente a virada de ano
  (janeiro compara com dezembro do ano anterior).
- Adicionado **filtro de ano** na aba Contas a Pagar.
- Os filtros de ano passam a preservar a opção "Todos os anos" (antes voltavam sozinhos para o
  ano corrente a cada atualização da tela).

**DRE / Relatórios**
- **Contagem dupla eliminada**: no DRE Mensal e Semanal, um lançamento pago por uma conta
  bancária era somado duas vezes (como lançamento e como movimentação). Agora conta uma vez.
- O DRE Mensal deixou de descartar valores bancários quando a categoria já existia nos
  lançamentos — agora soma corretamente.
- "Saldo Inicial" do DRE deixou de usar o valor fixo das Configurações e passa a ser o
  **saldo real de fechamento do mês anterior**; incluída a linha **"Saldo Final"** do mês.
- DRE Diário passa a abrir com o saldo do mês anterior em vez de começar do zero.
- DRE Semanal passou a descontar investimentos do resultado da semana.
- Fluxo de Caixa anual abre com o saldo do fim do ano anterior (antes reiniciava no valor fixo).
- **Sinal dos valores**: valores negativos eram exibidos como positivos (só uma setinha
  indicava a diferença). Agora o sinal aparece no número.

**Cartões de crédito**
- **Parcelas passam a cair nos meses corretos.** Uma compra em 10x lançada em março pesava
  apenas na fatura de março; agora entra em cada uma das 10 faturas seguintes.
- "Limite usado" e "Disponível" passam a considerar **todas as parcelas em aberto**, e não
  apenas a fatura do mês.
- Pagamento de fatura passa a registrar o **ano**, e o histórico de 6 meses atravessa a virada
  de ano corretamente.

**Parcelamentos (centavos)**
- Contas a pagar, dívidas e compras parceladas usavam `total ÷ parcelas` arredondado, e a soma
  das parcelas não fechava com o total (R$ 100 em 3x virava R$ 99,99). Agora a diferença de
  centavos vai para a última parcela e **a soma fecha exatamente com o valor total**.

**Contas bancárias**
- O saldo da conta ignorava os lançamentos vinculados a ela (campo "Caixa/Conta"), mostrando
  apenas o saldo inicial. Agora o saldo e o extrato da conta incluem esses lançamentos,
  identificados com a etiqueta *lançamento*.
- KPIs de entradas/saídas do mês deixam de contar transferências internas como movimento.
- O gráfico de evolução do saldo passa a abrir com o que ocorreu antes de janeiro do ano exibido.
- **Correção de vínculo:** lançamentos importados podiam ficar presos à conta errada quando um
  nome era prefixo de outro ("Conta Nubank" × "Conta Nubank Casa"). O vínculo passa a ser
  resolvido pelo nome exato, e uma migração automática corrige os registros já salvos
  (executa uma única vez, sem alterar valores — apenas a conta a que pertencem).

**Patrimônio líquido (Dashboard)**
- Passa a usar o caixa consolidado no fim do mês exibido (respeitando Previsto/Realizado),
  somado aos investimentos acumulados e subtraídas as dívidas.
- Corrigida a falha em que um saldo bancário de exatamente R$ 0,00 fazia o sistema voltar a
  usar o valor das Configurações.
- O gráfico de evolução do patrimônio passa a usar o mesmo motor de saldo.
- Os valores do detalhamento (Caixa / Investimentos / Dívidas) mostram o sinal correto.

### 🧪 Verificação

Suite de testes automatizados executada sobre o app real (navegador headless):

- **19 verificações** de cálculo (saldo entre anos, transferências, parcelamentos, faturas
  parceladas, contagem dupla no DRE, consistência entre contas e consolidado);
- **10 verificações** de fluxo ponta a ponta (criar lançamento, parcelar conta, transferir,
  excluir, extrato);
- **24 verificações de invariante**: o DRE e o motor de saldo fecham no mesmo valor em todos os
  12 meses, nos modos Previsto e Realizado;
- navegação completa por todas as abas sem erros de JavaScript.

### ℹ️ Observações

- Nenhum dado é apagado ou recalculado de forma destrutiva: as correções alteram apenas a
  **forma de calcular e exibir**. A única alteração em dados é a migração de vínculo de conta
  descrita acima.
- Os totais podem mudar em relação ao que era exibido antes — porque antes estavam errados.
  O "Saldo atual" da sidebar, por exemplo, agora considera todo o histórico efetivado, e não
  apenas os saldos iniciais das contas.
