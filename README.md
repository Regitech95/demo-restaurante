# Sabor & Brasa — Cardápio Digital (projeto demonstrativo)

Site demonstrativo de restaurante com cardápio digital, criado como peça de portfólio para mostrar como um restaurante pode receber pedidos pelo celular, sem aplicativo e sem cadastro.

> **Atenção:** a marca "Sabor & Brasa", os preços, os horários e o contato são fictícios. Nenhum pedido real é recebido por esta página. Num projeto real, basta trocar marca, fotos, cardápio e o número de WhatsApp.

## Funcionalidades

- Página inicial impactante com foto em tela cheia e chamada para o cardápio
- Seção de pratos em destaque
- Cardápio com 12 itens em 6 categorias (entradas, pratos principais, lanches, combos, bebidas e sobremesas)
- Busca instantânea por nome, descrição ou categoria (sem acento também funciona)
- Filtro por categoria
- Carrinho de pedido com quantidades, subtotal por item e total formatado em reais
- Campo de nome e observações do pedido
- Horário de retirada no carrinho: opções a cada 30 minutos dentro dos horários fictícios exibidos na página (segunda é folga, então oferece os horários de terça), com validação antes do pagamento e do envio; o horário escolhido entra na mensagem do WhatsApp e na tela de confirmação
- Cupom do dia demonstrativo visível na página (código muda por dia da semana, ex.: `BRASA-TER10`, −10%): aplicado no carrinho com subtotal, desconto e total linha a linha — é demonstração de layout, não uma promoção real
- "Peça de novo": o último pedido (só os itens) fica salvo no `localStorage` do navegador do cliente; um botão recarrega os itens no carrinho e outro apaga o pedido salvo
- Barra fixa de pedido no celular (cardápio + ver pedido com quantidade e total), com respiro no fim da página para não cobrir conteúdo
- Prova social honesta: bloco rotulado como exemplo de layout, sem depoimento, nome ou nota inventados — mostra onde entrariam avaliações reais, com permissão
- Imagens fora do topo com carregamento preguiçoso (`loading="lazy"` + `decoding="async"`) e `preconnect` para as fontes
- Botão que monta a mensagem do pedido e abre o WhatsApp (número fictício nesta demonstração)
- Etapa de pagamento demonstrativa no fechamento do pedido: Pix, cartão de crédito com parcelas ou pagar na entrega/retirada, com tela de confirmação
- Seções sobre a casa, horários de funcionamento e perguntas frequentes
- Layout responsivo, pensado primeiro para o celular
- Movimento cinematográfico: hero em camadas com título revelado palavra por palavra, parallax leve, revelação escalonada por rolagem, contadores do próprio catálogo, barra de progresso de leitura e microinterações nos botões e cartões (CSS + JS puro, só `transform`/`opacity`, desligado com `prefers-reduced-motion`)
- Acessibilidade: navegação por teclado, foco visível, textos alternativos, regiões anunciadas para leitores de tela e respeito a `prefers-reduced-motion`
- SEO básico: título, descrição, Open Graph e dados estruturados de restaurante

## Tecnologias

- HTML5 semântico
- CSS3 (variáveis, grid, flexbox, animações suaves)
- JavaScript puro, sem dependências

## Como rodar

Não precisa instalar nada. Abra o arquivo `index.html` no navegador ou sirva a pasta com qualquer servidor estático:

```bash
python3 -m http.server 8000
# depois acesse http://localhost:8000
```

## Estrutura

```
demo-restaurante/
├── index.html      # página única do site
├── estilo.css      # identidade visual e responsivo
├── script.js       # cardápio, busca, filtros e carrinho
└── imagens/        # fotos ilustrativas dos pratos
```

## Pagamento (demonstrativo)

A página tem uma etapa de pagamento no fechamento, com três opções:

- **Pix** — QR Code ilustrativo e código copia-e-cola fictício
- **Cartão de crédito** — formulário demonstrativo com máscara, conferência de formato e parcelas (use o cartão de teste `4242 4242 4242 4242`)
- **Pagar na entrega ou retirada**

É uma **simulação visual**: nenhum pagamento real é processado, nenhum dado de cartão é enviado para servidor ou armazenado, e a tela de confirmação deixa isso explícito.

Num projeto real, o pagamento entra por um **provedor/gateway reconhecido** (Pix e cartão): o cliente paga na página segura do provedor ou com os dados trafegando direto para ele — o site **nunca armazena número de cartão**. A confirmação do pagamento chega ao sistema por **webhook verificado** (assinatura conferida) do provedor, e só então o pedido/agendamento é dado como pago.

## Como adaptar para um restaurante real

1. Troque o nome, as fotos e os textos em `index.html`.
2. Edite os itens, categorias e preços na lista `CARDAPIO` em `script.js`.
3. Substitua `WHATSAPP_DEMONSTRATIVO` pelo número real do restaurante, com código do país e DDD (ex.: `5511999999999`).
4. Publique em qualquer hospedagem estática e compartilhe o link na bio e nos stories.
