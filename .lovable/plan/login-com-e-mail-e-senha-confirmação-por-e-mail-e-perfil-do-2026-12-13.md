# Login com e-mail e senha, confirmação por e-mail e perfil do cliente

## O que o cliente vai ver
- Um botão "Entrar" no topo da loja.
- Uma página para **entrar** (e-mail e senha) e **criar conta** (nome, e-mail e senha).
- Depois de criar a conta, aparece "Confirme seu e-mail": o cliente recebe um e-mail com um link e só consegue entrar depois de clicar nele.
- "Esqueci minha senha": envia um e-mail com um link para uma página de nova senha.
- Uma página "Minha conta" com nome, telefone e endereço salvo, que dá para editar, e a lista dos pedidos feitos.
- No checkout, quem estiver logado já vê nome, telefone e endereço preenchidos. Comprar sem conta continua possível.

## E-mails
- No começo, os e-mails de confirmação e de nova senha saem com o modelo padrão, que já funciona.
- Opcional: e-mails com a cara da Unnixa, enviados pelo seu próprio domínio. Para isso é preciso ter um domínio, por exemplo unnixa.com.br.

## Detalhes técnicos
- Ligar o login por e-mail e senha no Lovable Cloud, mantendo a confirmação de e-mail obrigatória (sem confirmação automática).
- Criar a tabela `profiles` (user_id, full_name, phone, endereço com CEP, rua, número, complemento, bairro, cidade e estado). RLS só para o dono, com `(select auth.uid())`, e um gatilho que cria o perfil no cadastro usando o nome informado.
- Adicionar `user_id` (pode ficar vazio) e um índice na tabela `orders`. O `createOrder` grava esse valor quando há sessão. A lista "Meus pedidos" é carregada por uma server function autenticada que filtra pelo usuário.
- Rotas: `/entrar` (entrar e criar conta, com `emailRedirectTo` apontando para a origem do site), `/redefinir-senha` (pública, chama `updateUser({ password })`) e `/conta` (protegida).
- Pré-preencher o formulário de endereço no BagPanel a partir do perfil.
- Testes: um pedido de usuário logado fica ligado a ele, e um pedido sem conta continua funcionando.

## Ideias opcionais
- Entrar com Google.
- E-mails personalizados com a marca (precisa de domínio próprio).
