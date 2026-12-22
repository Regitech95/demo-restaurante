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
- Botão que monta a mensagem do pedido e abre o WhatsApp (número fictício nesta demonstração)
- Seções sobre a casa, horários de funcionamento e perguntas frequentes
- Layout responsivo, pensado primeiro para o celular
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

## Como adaptar para um restaurante real

1. Troque o nome, as fotos e os textos em `index.html`.
2. Edite os itens, categorias e preços na lista `CARDAPIO` em `script.js`.
3. Substitua `WHATSAPP_DEMONSTRATIVO` pelo número real do restaurante, com código do país e DDD (ex.: `5511999999999`).
4. Publique em qualquer hospedagem estática e compartilhe o link na bio e nos stories.
