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

1. Copia `config.example.js` para `config.js`
2. Cria uma API key gratuita em [themoviedb.org](https://www.themoviedb.org) → Settings → API → Create (tipo "Developer")
3. Cola a key em `config.js`
4. Serve a pasta com um servidor local, por exemplo:
   ```
   python3 -m http.server 8091
   ```
5. Abre `http://localhost:8091`

**Importante:** `config.js` está no `.gitignore` e nunca deve ser enviado para um repositório público — contém a tua API key pessoal.

### Ativar os comentários (opcional)

Os comentários precisam de uma base de dados partilhada — sem isto, a secção de comentários mostra uma mensagem a dizer que está por configurar, mas o resto do site funciona normalmente.

1. Cria conta grátis em [supabase.com](https://supabase.com) e cria um novo projeto
2. Vai a **SQL Editor** → New query → cola o conteúdo de `supabase-setup.sql` → Run (isto cria a tabela de comentários)
3. Vai a **Settings → API** e copia o "Project URL" e a chave "anon public"
4. Copia `supabase-config.example.js` para `supabase-config.js` e cola essas duas credenciais

## Publicar na Vercel

Como este site não tem build tools, o `config.js`/`supabase-config.js` (que contêm as tuas keys) ficam fora do git — por isso as "Environment Variables" da Vercel, sozinhas, **não fazem nada**: nada as lê. O `build.js` resolve isto, gerando esses ficheiros durante o deploy a partir das Environment Variables.

1. Liga o repositório à Vercel
2. Em **Settings → Environment Variables**, adiciona (nomes exatos, sem gralhas):
   - `TMDB_API_KEY`
   - `TMDB_BASE_URL` (opcional, tem valor por omissão)
   - `TMDB_IMAGE_URL` (opcional)
   - `TMDB_BACKDROP_URL` (opcional)
   - `SUPABASE_URL` e `SUPABASE_ANON_KEY` (opcionais, só se ativares comentários/listas partilhadas)
3. Confirma que o **Build Command** está definido como `node build.js` e o **Output Directory** como `.` (o `vercel.json` já trata disto automaticamente)
4. Faz deploy

## Estrutura do projeto

```
index.html                 Estrutura principal do site
style.css                   Estilos
script.js                   Toda a lógica (TMDb, contas, watchlist, estatísticas, comentários, player)
config.example.js           Modelo do ficheiro de configuração da TMDb (copiar para config.js)
supabase-config.example.js  Modelo do ficheiro de configuração do Supabase (copiar para supabase-config.js)
supabase-setup.sql          Script SQL para criar a tabela de comentários no Supabase
build.js                    Gera config.js/supabase-config.js a partir das Environment Variables (usado no deploy)
vercel.json                 Configuração de build/output para a Vercel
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
