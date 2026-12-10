# Réveillon 2027 – Lista de pratos – Igreja de Deus MPE

Site onde cada pessoa vê o cardápio do Réveillon e marca o prato que vai levar.
Front-end estático (HTML + CSS + JS, sem build) + **Supabase** (Postgres) para guardar as escolhas.

```
Navegador ──► js/app.js (tela) ──► js/api.js (repositório)
                                      ├─ Supabase  (quando js/config.js tem URL + chave)
                                      └─ Demo      (localStorage, quando não tem)
```

## Rodar localmente
```bash
npx serve        # ou qualquer servidor estático; abrir direto pelo file:// não funciona (ES modules)
```
Sem configurar nada (ou com `?demo` na URL), abre em **modo demo** (faixa amarela no topo): dados só no seu navegador.

## Colocar no ar
1. Crie um projeto grátis em supabase.com.
2. **SQL Editor > New query**: cole todo o `sql/schema.sql` e clique em **Run**.
   Ele é *idempotente*: pode rodar de novo sempre que o arquivo mudar, sem perder as escolhas.
3. **Project Settings > API**: copie a *Project URL* e a chave *anon / publishable* para `js/config.js`.
   (Essa chave é pública por design; quem protege os dados são as regras do SQL.)
4. Preencha `evento.quando` em `js/config.js` (ex.: `"Quinta, 31/12 · 20h · Templo Sede"`).
5. Publique a pasta no GitHub Pages, Netlify ou Vercel e mande o link no grupo.

## Administração (pelo painel do Supabase, Table Editor)
- **Ver tudo / exportar**: tabela `escolhas` (botão *Export to CSV*).
- **Apagar escolha errada ou spam**: delete a linha em `escolhas`.
- **Quantidade**: em `categorias`, `pede_quantidade = true` mostra o seletor "− 2 +" (hoje só Bebidas).
  A unidade vem de `itens.unidade` (ex.: `garrafa de 2L`) ou, se vazia, de `categorias.unidade`. Escreva no singular.
- **Mudar o cardápio**: edite `itens` (nome, ordem) e `categorias`. Não precisa publicar o site de novo.
  Apagar um item não apaga as escolhas: elas passam para "Outros pratos".

## Regras de segurança (resumo do `sql/schema.sql`)
| Quem | Pode |
|---|---|
| Visitante (chave anon) | Ler `categorias`, `itens`, `escolhas` |
| Visitante | Adicionar só via `adicionar_escolha()` (valida nome, prato, duplicado e limite de 400) |
| Visitante | Remover só via `remover_escolha(id, token)`: o token fica só no aparelho de quem escolheu |
| Ninguém via API | Ler `escolhas_tokens` |

## Limitações conhecidas
- Quem limpa o navegador ou troca de celular perde o direito de remover a própria escolha (fala com a organização).
- Não há login: alguém mal-intencionado pode adicionar nomes falsos (até o limite de 400). Para uma lista
  interna da igreja o trade-off vale; se virar problema, dá para adicionar Captcha (Cloudflare Turnstile).

## Prévia do link no WhatsApp (Open Graph)
- As tags `og:*` ficam no `<head>` do `index.html`. O robô do WhatsApp **não roda JavaScript** e exige
  **URL absoluta**: se o domínio mudar, troque a URL nas linhas `og:url`, `og:image` e `twitter:image`.
- A imagem é `assets/og-imagem.png` (1200×630, < 300 KB). O fonte dela é `ferramentas/og-imagem.html`.
  Para regerar (com o site rodando em http://localhost:8000):
  ```powershell
  & "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --hide-scrollbars `
    --window-size=1200,630 --virtual-time-budget=8000 `
    --screenshot="$PWD\assets\og-imagem.png" "http://localhost:8000/ferramentas/og-imagem.html"
  ```
  Depois aumente o `?v=` da imagem no `index.html` (o WhatsApp guarda a prévia em cache).
- Testar a prévia: https://developers.facebook.com/tools/debug/ (mesmo padrão usado pelo WhatsApp).
- `sql/`, `ferramentas/` e `README.md` não são publicados (`.vercelignore`).
