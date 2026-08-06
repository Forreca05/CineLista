# CineLista

Site para descobrir filmes e séries, criar a tua watchlist, marcar o que já viste, avaliar e acompanhar as tuas estatísticas — construído em HTML/CSS/JavaScript puro, sem frameworks nem build tools.

Dados de filmes e séries fornecidos pela [TMDb (The Movie Database)](https://www.themoviedb.org). Streaming legal de clássicos de domínio público via [Internet Archive](https://archive.org).

## Funcionalidades

- **Descobrir** — filme/série em destaque, filas de populares/mais bem avaliados/tendências, filtro por género e ordenação, pesquisa com sugestões em tempo real, roleta "Não sabes o que ver?"
- **Contas** — registo e login guardados localmente no navegador (sem servidor)
- **A Minha Lista** — watchlist (por ver) e histórico de vistos, com avaliação em estrelas e notas pessoais
- **Estatísticas** — total visto, tempo visto, avaliação média, géneros favoritos, distribuição de avaliações, atividade por ano, conquistas/badges de gamificação
- **Ficha de filme/série** — sinopse, elenco (com página do ator), trailer, onde assistir (streaming/aluguer/compra em Portugal), recomendações semelhantes
- **Clássicos Grátis** — filmes de domínio público reproduzíveis diretamente no site, 100% legal
- **Comentários** — reviews públicas por filme/série, partilhadas entre todos os visitantes (base de dados Supabase)
- **Listas Curadas** — seleções temáticas feitas à mão (Cinema Português, Terror, Família, Ficção Científica, Cult Classics)
- **Quiz "Adivinha o Filme"** — jogo de trivia com posters de filmes populares
- **Listas partilháveis** — gera um link para partilhares a tua watchlist com qualquer pessoa (base de dados Supabase)
- **Exportar/Importar dados** — backup da tua watchlist e histórico em JSON
- **PWA** — instalável como aplicação, com ícone e ecrã inicial próprios
- Tema escuro inspirado na [Letterboxd](https://letterboxd.com)

## Como correr localmente

1. Cria uma API key gratuita em [themoviedb.org](https://www.themoviedb.org) → Settings → API → Create (tipo "Developer")
2. Cola a key em `config.js` (já existe no repositório, com um valor de exemplo)
3. Serve a pasta com um servidor local, por exemplo:
   ```
   python3 -m http.server 8091
   ```
4. Abre `http://localhost:8091`

**Nota sobre `config.js` estar no repositório:** ao contrário de outras keys de API, a key "Developer" da TMDb não é um segredo sensível — fica sempre visível no separador Network do browser de qualquer visitante do site, e não tem faturação associada (só rate-limit). Por isso, para um site sem servidor/build como este, é mais simples e igualmente seguro tê-la diretamente no código. Se preferires trocar de key no futuro, edita `config.js` e faz commit da alteração.

### Ativar os comentários (opcional)

Os comentários e as listas partilháveis precisam de uma base de dados partilhada — sem isto, essas secções mostram uma mensagem a dizer que estão por configurar, mas o resto do site funciona normalmente.

1. Cria conta grátis em [supabase.com](https://supabase.com) e cria um novo projeto
2. Vai a **SQL Editor** → New query → cola o conteúdo de `supabase-setup.sql` → Run (isto cria as tabelas)
3. Vai a **Settings → API** e copia o "Project URL" e a chave "anon public"
4. Copia `supabase-config.example.js` para `supabase-config.js` e cola essas duas credenciais

Ao contrário da key da TMDb, a `supabase-config.js` fica no `.gitignore` — é opcional e cada pessoa que copiar o repositório pode ligar a sua própria base de dados.

## Publicar na Vercel

Como o site é puramente estático (HTML/CSS/JS, sem build), publicar é o mais simples possível: liga o repositório à Vercel e faz deploy. Não precisas de configurar Build Command, Output Directory nem Environment Variables — o `config.js` já vai no repositório com a tua key, tal como todos os outros ficheiros.

## Estrutura do projeto

```
index.html                 Estrutura principal do site
style.css                   Estilos
script.js                   Toda a lógica (TMDb, contas, watchlist, estatísticas, comentários, player)
config.js                   Configuração da TMDb (incluída no repositório, ver nota acima)
supabase-config.example.js  Modelo do ficheiro de configuração do Supabase (copiar para supabase-config.js, opcional)
supabase-setup.sql          Script SQL para criar as tabelas no Supabase
manifest.json               Manifesto da PWA
sw.js                       Service worker (cache offline)
icon.svg                    Ícone da aplicação
privacidade.html            Política de privacidade
robots.txt / sitemap.xml    SEO básico
```

## Monetização (opcional)

O site já está preparado com espaço reservado para Google AdSense e banner de consentimento de cookies (obrigatório na UE). Consulta os comentários em `index.html` junto ao `<head>` e à secção do hero.

**Nota:** adicionar anúncios torna o uso da API da TMDb "comercial" — nesse caso é preciso pedir uma licença comercial à TMDb em vez da key gratuita "Developer".

## Aviso legal

Este produto usa a API da TMDb mas não é endossado ou certificado pela TMDb. Os "Clássicos Grátis" são exclusivamente filmes de domínio público (direitos de autor expirados), disponibilizados legalmente através do Internet Archive.
