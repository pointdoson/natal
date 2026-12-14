# Loja contra reembolso (Espanha) + Painel + N1

Landing page em espanhol com formulário de pedido (pagamento na entrega), painel de controle de pedidos e envio automático dos pedidos para a API da N1. Sem Shopify/CartPanda.

## Estrutura

| Caminho | O que é |
|---|---|
| `index.html` | Landing page (loja) |
| `admin/index.html` | Painel de controle (`/admin`) |
| `api/order.js` | Recebe o pedido do formulário (valida telefone/CP espanhol, bloqueia Canárias/Ceuta/Melilla, detecta duplicados) |
| `api/admin.js` | API do painel (login, pedidos, configurações, envio N1, exportar CSV) |
| `api/config.js` | Configuração pública da loja (preços, textos, fotos) |
| `lib/n1.js` | Envio do pedido para a N1 usando a plantilla JSON configurável |
| `lib/settings.js` | Textos e valores padrão (tudo editável pelo painel) |
| `media/` | Fotos do produto |
| `dev-server.js` | Servidor para testar no seu PC |

## Testar no PC

```powershell
node dev-server.js
```

- Loja: http://localhost:3000
- Painel: http://localhost:3000/admin (senha local: `admin123`)

Os pedidos de teste ficam em `data/db.json` (essa pasta não vai para o GitHub).

## Publicar (GitHub + Vercel)

1. Crie um repositório no GitHub e envie esta pasta.
2. Na Vercel: **Add New → Project →** importe o repositório. Framework: **Other**. Não precisa de build.
3. Banco de dados: no projeto da Vercel vá em **Storage → Create / Connect → Upstash (Redis)** e conecte ao projeto (plano grátis). Isso cria as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` automaticamente.
4. Em **Settings → Environment Variables** adicione:
   - `ADMIN_PASSWORD` = uma senha forte (obrigatório)
   - `SESSION_SECRET` = uma frase longa aleatória
   - `N1_API_KEY` = API Key de parceiro da N1 (`pk_live_...`)
   - `N1_WEBHOOK_SECRET` = Webhook Secret da mesma chave
5. Faça **Redeploy**. Acesse `seudominio.com/admin`.
6. Conecte seu domínio em **Settings → Domains**.

## Conectar a N1 (API de parceiros)

Documentação oficial: https://n1global.app/ajuda/integracao-parceiros-api

**1. Criar a chave na N1:** Configurações → Settings → card **API Keys de Parceiros** → **Criar**. Em "Identificador do Parceiro" use algo curto (ex.: `navilux`). Copie a **API Key** e o **Webhook Secret** na hora (só aparecem uma vez) e coloque nas variáveis `N1_API_KEY` e `N1_WEBHOOK_SECRET` da Vercel.

**2. No painel da loja → Integración N1:**
- **Probar credenciales**: lê o catálogo da sua operação (não cria pedido). Confirma chave + secret e mostra os SKUs. O SKU de cada oferta (em *Producto y ofertas*) precisa ser um desses.
- **Crear pedido de prueba**: cria um pedido `TEST-...` real na N1 e cancela na sequência. Confira no painel da N1.
- Marque **Integración activa** e escolha quando enviar: ao marcar "Confirmado" (recomendado) ou automático.

**3. Status automáticos (callback):** na N1, no ícone de webhook da sua chave, cole `https://SEU-DOMINIO/api/n1-callback`, ative e use *Testar Callback*. Os pedidos mudam sozinhos para *En reparto / Entregado / Devuelto* e guardam o rastreio.

**Como funciona (conforme a documentação da N1):**
- Envio: `POST /api/webhooks/partner/orders` com `X-API-Key`, `X-Webhook-Timestamp` e `X-Webhook-Signature` = HMAC-SHA256 hex de `timestamp + "." + corpo`.
- Respostas tratadas: 201 criado, 409 já existia (não duplica), 400 campos inválidos (o detalhe aparece no pedido), 401 chave/assinatura, 429 limite.
- Cancelar no painel cancela na N1 (só antes do despacho ao armazém).
- Callbacks validados com `X-N1-Signature` (`sha256=`), janela de 5 min e deduplicação por `X-N1-Delivery-Id`.

**Atenção:** o esquema exato do JSON de entrada não é público; a N1 o entrega no "prompt de integração" (botão no painel de API Keys). O formato padrão aqui segue o pedido que a N1 documenta nos callbacks. Se o primeiro teste voltar **400**, a resposta diz em `details` quais campos ajustar no *Formato del pedido*.
## Antes de anunciar

- [ ] Em **Tienda y píxeles**: nome da loja, razão social, NIF, endereço e e-mail reais (aparecem no aviso legal e na política de privacidade — exigidos na Espanha).
- [ ] Confira preços, ofertas e SKUs.
- [ ] Confira as **Características** do produto com o fornecedor (os valores atuais são genéricos).
- [ ] IDs dos pixels Meta/TikTok.
- [ ] Opiniões: substitua os exemplos por opiniões reais de clientes assim que tiver.
- [ ] As fotos em `media/` vieram da página de referência; confirme com seu fornecedor/N1 que você pode usá-las, ou troque por fotos próprias.
