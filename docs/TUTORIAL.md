# Caixa Easy: guia de uso da loja

Todo dia são três passos: abrir o caixa de manhã, vender pela tela **Vender** e fechar o caixa no fim do dia. Na tela, o sistema aparece com o nome **CaixaEzz**.

> Este guia é para quem opera o caixa no dia a dia. A instalação está no [README](../README.md).

## Abrir o sistema

1. Na Área de Trabalho, dê dois cliques no ícone **CaixaEzz**. O sistema abre sozinho no navegador. Não precisa de internet.
2. Digite seu **Usuário** e sua **Senha** e clique em **Entrar**.
3. Do lado esquerdo fica o menu: **Vender**, **Início**, **Caixa**, **Vendas**, **Clientes e fiado**, **Produtos**, **Relatórios** e **Configurações**.
4. No alto, à direita, aparece **Caixa aberto desde…** ou **Caixa fechado**. Assim você sabe na hora se já pode vender.
5. Para sair, clique em **Sair**, embaixo do menu.

Se você fechar a aba do navegador sem querer, é só clicar no ícone **CaixaEzz** de novo. Nada se perde.

Algumas opções só aparecem para usuário **Administrador**: cadastrar produtos, cancelar venda, lançar saldo antigo do fiado e as **Configurações**.

## Abrir o caixa

Sem caixa aberto não dá para vender nem receber fiado. Faça isso assim que chegar.

1. Clique em **Caixa** no menu.
2. Conte o dinheiro que está na gaveta para troco.
3. Digite esse valor em **Troco inicial na gaveta (R$)**. Exemplo: 100,00.
4. Clique em **Abrir caixa**. Aparece a mensagem "Caixa aberto. Boas vendas!".

Se você for direto em **Vender** com o caixa fechado, o mesmo campo aparece ali. Só existe um caixa aberto por vez.

## Fazer uma venda

1. Clique em **Vender** no menu.
2. No campo **Buscar produto, código ou serviço…**, digite um pedaço do nome ou o código. A tecla **F2** leva direto para esse campo.
3. Clique no produto que apareceu. Ele vai para o carrinho, à direita. Apertar **Enter** coloca o primeiro produto da lista.
4. Clicou de novo no mesmo produto? A quantidade sobe para 2, 3 e assim por diante.
5. No carrinho, use **−** e **+** para mudar a quantidade e o **X** para tirar o item. Dá também para mudar o preço do item no campo do valor.
6. Se for dar desconto, digite o valor em reais no campo **Desconto**.
7. Se a cliente for pagar no fiado, escolha o nome dela no campo de cliente. Nas outras vendas, o cliente é opcional.
8. Clique em **Receber pagamento (F9)**, ou aperte **F9**.

Se montou a venda errada, clique em **Limpar venda** para começar de novo.

Quando a quantidade passa do estoque cadastrado, o sistema mostra um aviso "Atenção: estoque de…". Confira a prateleira antes de seguir.

**Cliente novo:** digite o nome no campo de cliente e clique em **➕ Cadastrar**. O sistema pede o telefone com DDD, que pode ficar em branco.

## Receber o pagamento

A janela **Receber pagamento** mostra o total em letras grandes. O campo **Valor** já vem preenchido com o que falta receber.

| Forma | O que fazer |
| --- | --- |
| **Dinheiro** | Digite quanto a cliente te deu. Exemplo: total de 37,00 e ela deu 50,00. O sistema mostra o **Troco** na hora. |
| **PIX** | Confira o PIX no celular antes e deixe o valor como está. |
| **Débito** | Escolha a **Maquininha** usada. |
| **Crédito** | Escolha a **Maquininha** e o número de **Parcelas** (de 1 a 12). |
| **Fiado** | Escolha a cliente em **Cliente do fiado**. Veja a parte Fiado, logo abaixo. |

Depois clique em **Concluir venda (Enter)**, ou aperte **Enter**.

**Pagamento dividido:** escolha a primeira forma, digite a parte que ela vai pagar assim e clique em **Adicionar**. Depois escolha a outra forma para o resto. Exemplo: 40,00 em dinheiro e o resto no PIX. Enquanto faltar dinheiro, aparece **Falta receber**. Quando fechar a conta, aparece **Tudo certo!**. Para tirar uma parte lançada errada, clique no **X** ao lado dela.

Troco só sai no dinheiro. No PIX e no cartão, o sistema não deixa passar do valor da venda.

No fim aparece **Venda nº … concluída**, com o troco em destaque. Você pode clicar em **Imprimir comprovante**, em **Enviar no WhatsApp** (só aparece se a cliente tem telefone) ou em **Nova venda**. O comprovante é um recibo simples e não é nota fiscal.

## Fiado

O sistema faz o papel do caderninho: guarda quanto cada cliente deve e tudo o que ela comprou.

**Vender no fiado**

1. Monte a venda normalmente e clique em **Receber pagamento (F9)**.
2. Clique em **Fiado** e escolha a cliente em **Cliente do fiado**.
3. Clique em **Concluir venda**. Aparece "Anotado no fiado de…" com o nome dela.

Também dá para dividir: uma parte em dinheiro e o resto no fiado.

**Ver quem está devendo**

1. Clique em **Clientes e fiado** no menu.
2. Marque **Só quem está devendo**. Aparece o total a receber.
3. Clique no nome da cliente para abrir a ficha dela, com o **Saldo do fiado** e o **Extrato do fiado**.

**Receber um pagamento do fiado**

O caixa precisa estar aberto.

1. Abra a ficha da cliente e clique em **Receber pagamento**.
2. Escolha a forma: **Dinheiro**, **PIX**, **Débito** ou **Crédito**.
3. Em **Valor recebido (R$)** já vem a dívida toda. Se ela pagar só uma parte, troque pelo valor que ela pagou.
4. Clique em **Confirmar recebimento**. O sistema avisa "Conta quitada" ou mostra quanto ainda falta.

**Cobrar pelo WhatsApp**

Na ficha da cliente, clique em **Cobrar no WhatsApp**. Abre a conversa com ela e a mensagem já escrita, com o valor. Nada sai sozinho: você lê e aperta enviar no WhatsApp. Ali também ficam **Enviar extrato**, **Ligar**, **Copiar número** e **Imprimir extrato**.

**Cadastrar cliente:** em **Clientes e fiado**, clique em **Novo cliente**. Preencha nome, telefone com DDD e, se quiser, uma observação. Depois clique em **Salvar**.

**Passar o caderninho antigo:** na ficha da cliente, clique em **Lançar saldo antigo / ajuste**, digite o valor que ela já devia e o motivo, e clique em **Lançar**. Um valor negativo, como -10,00, diminui a dívida. Essa opção é só para Administrador.

## Retirada e reforço

Toda vez que sair ou entrar dinheiro na gaveta sem ser venda, anote no sistema. Assim a conta bate no fechamento.

1. Clique em **Caixa** no menu. Com o caixa aberto, aparece o quadro **Retiradas e reforços**.
2. Escolha:
    - **Retirar dinheiro**: quando você tira dinheiro da gaveta, por exemplo para pagar um fornecedor ou guardar.
    - **Colocar dinheiro**: quando você põe mais troco na gaveta.
3. Digite o **Valor** e escreva o **Motivo**.
4. Clique em **Confirmar**.

O sistema não deixa retirar mais do que deveria haver na gaveta.

## Fechar o caixa

Faça no fim do dia, antes de ir embora.

1. Clique em **Caixa** no menu e depois em **Fechar o caixa**.
2. O sistema mostra quanto deveria ter em dinheiro na gaveta.
3. Conte todo o dinheiro da gaveta, junto com o troco.
4. Digite o total em **Dinheiro contado (R$)**. Na hora aparece **Bateu certinho!**, **Está sobrando** ou **Está faltando**.
5. Se sobrou ou faltou, explique em **Observação** (opcional).
6. Clique em **Fechar caixa**.
7. Aparece o resumo do dia em **Caixa fechado**. Clique em **Imprimir** se quiser guardar no papel, ou em **OK**.

A conta do fechamento é só do dinheiro em espécie. PIX, débito, crédito e fiado aparecem separados no resumo.

Ao fechar, o sistema faz um backup sozinho. Durante o dia, o botão **Imprimir parcial** imprime como o caixa está até aquele momento. Os dias anteriores ficam em **Caixas anteriores**, mais abaixo na mesma tela.

## Produtos

Cadastrar e editar produtos é tarefa de usuário **Administrador**.

**Cadastrar um produto**

1. Clique em **Produtos** no menu e depois em **Novo produto**.
2. Preencha o **Nome**. Em **Tipo**, escolha **Produto (tem estoque)** ou **Serviço** (xerox, impressão), que não controla estoque.
3. Escolha a **Categoria**, se quiser.
4. Na tabela de variações, preencha **Preço venda**, **Custo** e **Estoque**. Se o produto não tem tamanho nem cor, deixe a **Variação** em branco. O **Código** é opcional.
5. Clique em **Salvar**.

**Produto com tamanhos ou cores:** no campo **Gerar: P, M, G, GG**, digite as variações separadas por vírgula e clique em **Gerar grade**. Cada uma ganha uma linha com seu preço e estoque. Para uma variação a mais, clique em **Adicionar variação**.

**Chegou mercadoria:** clique no produto na lista. Ao lado da variação, clique no ícone de caixinha (**Entrada de mercadoria**) e digite quantas peças chegaram. Para dar baixa por perda ou defeito, use número negativo, como -1.

**Parou de vender um produto:** abra o produto e desmarque **Produto ativo**. Ele some da tela de venda, mas o histórico continua.

Para ver o que está acabando, marque **Só estoque baixo** na lista de produtos. A tela **Início** também mostra o quadro **Estoque baixo**.

## Backup

O backup é uma cópia de segurança de tudo: vendas, fiado e produtos. Você não precisa fazer nada, porque o sistema faz sozinho uma vez por dia ao abrir e toda vez que o caixa é fechado. Ele guarda as 60 últimas cópias na pasta **dados\backups**, dentro da pasta do sistema.

Para fazer uma cópia na hora, vá em **Configurações**, aba **Backup**, e clique em **Fazer backup agora**.

Nunca apague nem mova a pasta **dados**. Se um dia precisar voltar um backup, chame o Gabriel.

## Se algo der errado

| O que aconteceu | O que fazer |
| --- | --- |
| Apareceu "O caixa está fechado" | Abra o caixa em **Caixa** → **Abrir caixa**. |
| Errei um item antes de receber | Tire o item com o **X** ou clique em **Limpar venda**. |
| Concluí uma venda errada | Em **Vendas**, clique na venda, depois em **Cancelar venda**, escreva o motivo e confirme. O estoque volta e, se foi fiado, a dívida sai. Só funciona com o caixa do dia ainda aberto e para Administrador. |
| Apareceu "Muitas tentativas. Aguarde…" | Senha errada 5 vezes. Espere 30 segundos e tente de novo. |
| Esqueci a senha | Chame o Gabriel para trocar. |
| Apareceu "Sua sessão expirou" | Entre de novo com usuário e senha. |
| Apareceu "Não consegui falar com o sistema" | Clique no ícone **CaixaEzz** da Área de Trabalho. Se continuar, chame o Gabriel. |
| Apareceu "Erro interno" | Anote o que estava fazendo e chame o Gabriel. |
| Acabou a luz ou o computador desligou | Ligue de novo e abra pelo ícone. As vendas já concluídas ficam salvas. |

## Para treinar sem medo

O sistema tem um **modo treino**, uma loja de mentira com vendas, clientes e fiado de exemplo. Nada do que você fizer ali mexe nos dados reais da loja.

1. Na pasta do sistema, dê dois cliques em **TREINAR**.
2. Entre com usuário **demo** e senha **demo**.
3. Pratique à vontade: abrir caixa, vender, fiado e fechar caixa.
4. Para sair, feche a janela preta que abriu junto.

O modo treino mostra **Loja Treino** no topo do menu, embaixo de CaixaEzz. Se aparecer esse nome, você está no treino, não na loja de verdade.
