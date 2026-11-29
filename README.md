# Ater Construções — Website e PWA

Site institucional responsivo em HTML, CSS e JavaScript, com base inicial para instalação como aplicação (PWA).

## Funcionalidades nesta versão
- Layout responsivo para telemóvel, tablet e computador.
- Navegação móvel acessível e animações de entrada discretas.
- Manifesto PWA e ícone próprio.
- Service worker com cache da estrutura principal e página offline.
- Instalação suportada nos navegadores compatíveis.

## Instalar
- Android/Chrome: abrir o site e usar o menu do navegador ou o botão **Instalar app** quando aparecer.
- iPhone/iPad: abrir no Safari, tocar em **Partilhar** e escolher **Adicionar ao ecrã principal**.
- Computador: usar o ícone de instalação na barra de endereço quando o navegador o disponibilizar.

A instalação e o modo offline devem ser testados após a publicação em HTTPS. O primeiro carregamento requer ligação à Internet.

## Antes de divulgar
1. Definir o email oficial em `CONTACT_EMAIL` no `script.js`.
2. Substituir os cartões demonstrativos do portfólio por fotografias e descrições reais.
3. Adicionar telefone, WhatsApp, morada, zona de intervenção e redes sociais oficiais.
4. Confirmar textos, serviços e identidade visual com a empresa.

## Próxima etapa: painel administrativo
O painel de gestão não deve ser implementado como uma página HTML com uma palavra-passe fixa no JavaScript. Isso não seria seguro. É necessário integrar autenticação e base de dados num backend (por exemplo, Supabase ou Firebase) antes de guardar pedidos, imagens, clientes ou dados de obras.

## Publicação
GitHub Pages: **Settings → Pages → Deploy from a branch → main → /(root)**.
O formulário atual ainda não envia dados para um servidor; requer configuração do email ou integração backend.
