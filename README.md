# Sabor & Brasa — Cardápio Digital (projeto demonstrativo)

Site demonstrativo de restaurante com cardápio digital, criado como peça de portfólio para mostrar como um restaurante pode receber pedidos pelo celular, sem aplicativo e sem cadastro.

> **Atenção:** a marca "Sabor & Brasa", os preços, os horários e o contato são fictícios. Nenhum pedido real é recebido por esta página. Num projeto real, basta trocar marca, fotos, cardápio e o número de WhatsApp.

## Funcionalidades

- Página inicial impactante com foto em tela cheia e chamada para o cardápio
- Seção de pratos em destaque
- Cardápio com 12 itens em 6 categorias (entradas, pratos principais, lanches, combos, bebidas e sobremesas)
- Busca instantânea por nome, descrição ou categoria (sem acento também funciona)
- Filtro por categoria e por **favoritos**: coração em cada item (`aria-pressed`), salvo no `localStorage` do navegador, com filtro "♥ Favoritos" e contagem
- Busca e filtro lembram a última escolha (`localStorage`, restaurados ao abrir; dado inválido é ignorado) e há botão para limpar os dois
- **Combo montável**: o cliente escolhe prato + bebida + sobremesa e vê soma dos itens separados, preço fechado com 15% de desconto e a economia antes de adicionar; o combo entra no carrinho como um item só (nome com as três escolhas) e aparece no total, na mensagem do WhatsApp e na tela de confirmação — inclusive no "peça de novo"
- Tempo estimado de preparo por item (`tempoPreparoMin` nos dados), exibido nos cartões, nas opções do combo e no carrinho, rotulado como estimativa demonstrativa; a mensagem do WhatsApp leva a maior estimativa do pedido
- Tema claro/escuro conforme o aparelho (`prefers-color-scheme`) com botão manual no topo que persiste a escolha no navegador; contraste conferido nos dois temas sem perder a identidade (creme + laranja da brasa)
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
- **Cardápio do dia + contagem do almoço**: prato do dia rotativo por dia da semana (item real do cardápio, com o preço do cardápio; domingo Combo Família, sábado Combo Casal), almoço demonstrativo das 11h às 15h nos dias de funcionamento (segunda é folga, coerente com os horários exibidos), contagem regressiva ao vivo até o fim do almoço e, fora do horário, indicação honesta do próximo almoço (sem urgência inventada); botão adiciona o prato do dia ao pedido. A contagem visual tem segundos; para leitores de tela, o aviso é em horas/minutos, sem anunciar a cada segundo
- **Pedido para grupos**: de 2 a 12 pessoas, prato e quantidade por pessoa, nome opcional (padrão “Pessoa 1”, “Pessoa 2”…), subtotal de cada pessoa, total do grupo e divisão igual transparente (quem fica “sem prato” entra na divisão, e isso é dito na página). O grupo entra no carrinho como um item só, com a divisão descrita no detalhe — e aparece igual na mensagem do WhatsApp, na tela de confirmação e no “peça de novo”, sem alterar o fluxo de pedido normal
- **Atendimento inicial com orçamento rápido**: 4 perguntas (quantas pessoas, ocasião, retirada ou entrega demonstrativa, faixa de gasto por pessoa) geram uma sugestão por pessoa montada só com preços reais do cardápio — prato, e bebida/sobremesa quando cabem na faixa (com os três itens, vale o preço fechado do combo montável, −15%) — com estimativa por pessoa e total. O resumo deixa claro que é estimativa demonstrativa: preço final, disponibilidade e taxa de entrega são confirmados pela casa. Botões para pedir a confirmação no WhatsApp (número fictício, mensagem já montada) ou adicionar a sugestão ao pedido
- **Internet fraca / offline**: `sw.js` guarda o essencial (página, estilo, script e fotos do cardápio) no aparelho depois da primeira visita com conexão. HTML/CSS/JS buscam primeiro a rede, com limite de espera de 3,5s, e usam a cópia salva se a rede estiver lenta ou fora — a cópia é atualizada quando a rede responde, então a página não fica presa numa versão velha; fotos vêm da cópia e atualizam em segundo plano. Cache versionado (`sabor-brasa-demo-v1`): ao publicar versão nova, aumente a versão em `sw.js` e as cópias antigas são apagadas sozinhas. O registro só acontece em `http`/`https` e falha em silêncio — em `file://` ou navegador sem suporte, a página funciona normalmente, sem cache. Sem internet, um aviso honesto explica que a página pode estar desatualizada e que o WhatsApp precisa de conexão
- Seções sobre a casa, horários de funcionamento e perguntas frequentes
- Layout responsivo, pensado primeiro para o celular
- Movimento cinematográfico: hero em camadas com título revelado palavra por palavra, parallax leve, revelação escalonada por rolagem, contadores do próprio catálogo, barra de progresso de leitura e microinterações nos botões e cartões (CSS + JS puro, só `transform`/`opacity`, desligado com `prefers-reduced-motion`)
- Acessibilidade: navegação por teclado com foco visível reforçado, foco preso no carrinho aberto (Tab circula, Esc fecha e o foco volta ao botão que abriu), `aria-expanded`/`aria-pressed` nos botões de estado, labels explícitos, textos alternativos, regiões anunciadas para leitores de tela e respeito a `prefers-reduced-motion`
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

Abrindo direto do arquivo (`file://`), tudo funciona, menos o cache offline: o `sw.js` só é registrado em `http`/`https` (inclui `localhost`), que é como a página roda publicada.

## Estrutura

```
demo-restaurante/
├── index.html      # página única do site
├── estilo.css      # identidade visual e responsivo
├── script.js       # cardápio, busca, filtros, carrinho, grupo e orçamento
├── sw.js           # cache do essencial para internet fraca/offline
└── imagens/        # fotos ilustrativas dos pratos
```

**Arquivos para publicar (todos, juntos):** `index.html`, `estilo.css`, `script.js`, `sw.js` e a pasta `imagens/` inteira. O `sw.js` precisa ficar na mesma pasta do `index.html` para o cache funcionar. Ao publicar uma versão nova, aumente `VERSAO_CACHE` em `sw.js` (ex.: `v1` → `v2`) para os aparelhos trocarem a cópia salva.

## Pagamento (demonstrativo)

A página tem uma etapa de pagamento no fechamento, com três opções:

- **Pix** — QR Code ilustrativo e código copia-e-cola fictício
- **Cartão de crédito** — formulário demonstrativo com máscara, conferência de formato e parcelas (use o cartão de teste `4242 4242 4242 4242`)
- **Pagar na entrega ou retirada**

É uma **simulação visual**: nenhum pagamento real é processado, nenhum dado de cartão é enviado para servidor ou armazenado, e a tela de confirmação deixa isso explícito.

Num projeto real, o pagamento entra por um **provedor/gateway reconhecido** (Pix e cartão): o cliente paga na página segura do provedor ou com os dados trafegando direto para ele — o site **nunca armazena número de cartão**. A confirmação do pagamento chega ao sistema por **webhook verificado** (assinatura conferida) do provedor, e só então o pedido/agendamento é dado como pago.

## Como adaptar para um restaurante real

1. Troque o nome, as fotos e os textos em `index.html`.
2. Edite os itens, categorias e preços na lista `CARDAPIO` em `script.js`. Ajuste também os horários (`HORARIOS_CASA`), o horário do almoço (`ALMOCO_INICIO`/`ALMOCO_FIM`) e a rotação do prato do dia (`PRATO_DO_DIA`) para os da casa real.
3. Substitua `WHATSAPP_DEMONSTRATIVO` pelo número real do restaurante, com código do país e DDD (ex.: `5511999999999`).
4. Publique em qualquer hospedagem estática (HTTPS, para o cache offline funcionar) todos os arquivos da lista acima — incluindo o `sw.js` — e compartilhe o link na bio e nos stories. A cada atualização publicada, aumente `VERSAO_CACHE` em `sw.js`.

## Segurança

- **Pagamento sem guardar cartão**: esta página nunca pede nem guarda número, validade ou CVV. O fluxo demonstrativo mostra Pix fictício e cartão apenas como simulação de parcelas; num projeto real, o cliente paga pelo Pix do negócio ou pelo link seguro da operadora de pagamento (ex.: PagBank ou InfinitePay), informa o cartão só na página da operadora e o dinheiro cai na conta cadastrada nela. Preço à vista, parcelas e taxa da operadora aparecem antes de confirmar.
- **Área do dono** (`#area-dono`, arquivos `seguranca.js` e `seguranca.css`): senha forte obrigatória (mínimo de 12 caracteres com maiúscula, minúscula, número e símbolo, sem senha comum, sequência óbvia ou nome do negócio), guardada só como hash com sal (PBKDF2) — nunca em texto puro. Verificação em duas etapas opcional com aplicativo autenticador (TOTP) e códigos de recuperação de uso único guardados como hash; o segredo do autenticador fica cifrado com a senha do dono. Sessão expira após 15 minutos de inatividade, tentativas erradas repetidas bloqueiam o acesso por alguns minutos, há registro de acessos e botão para desconectar de todos os aparelhos (trocar a senha também encerra as outras sessões).
- **Limite honesto da demonstração**: sem servidor, a credencial de teste e o registro ficam só neste navegador, e a redefinição de acesso demonstrativo apaga a senha de teste deste aparelho para ninguém ficar trancado fora da vitrine. Num projeto real de cliente, login, sessões, registro e recuperação rodam no servidor, com aviso ao dono em login novo — o desenho de segurança é o mesmo, com a proteção valendo em todos os aparelhos.
