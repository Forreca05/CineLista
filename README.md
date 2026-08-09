# CineLista

Site para descobrir filmes e séries, criar a tua watchlist, marcar o que já viste, avaliar e acompanhar as tuas estatísticas — frontend em HTML/CSS/JavaScript puro (sem frameworks), com um pequeno backend em Serverless Functions só para esconder a API key da TMDb.

Dados de filmes e séries fornecidos pela [TMDb (The Movie Database)](https://www.themoviedb.org). Streaming legal de clássicos de domínio público via [Internet Archive](https://archive.org).

## Segurança da API key

A key da TMDb **nunca chega ao browser**. O frontend chama `/api/tmdb?path=...` (uma função serverless), que por sua vez chama a TMDb com a key — a key só existe no servidor, nunca é enviada ao cliente, nem aparece no separador Network do browser. Isto é diferente de simplesmente "esconder a key do GitHub": aqui ela fica escondida de toda a gente, incluindo visitantes do site.

## Funcionalidades

- **Descobrir** — hero em destaque que roda sozinho entre vários títulos (com dots e pausa ao passar o rato), filas de populares/mais bem avaliados/tendências, filtro por género e ordenação, pesquisa com sugestões em tempo real, roleta "Não sabes o que ver?"
- **Contas** — registo e login guardados localmente no navegador (sem servidor), com edição de perfil (renomear, mudar password, eliminar conta)
- **A Minha Lista** — watchlist (por ver), "a ver" e histórico de vistos, com avaliação em estrelas (por série inteira ou por episódio) e notas pessoais
- **Perfil** — diário cronológico do que foi visto, recap do ano, conquistas/badges e recomendações a partir dos géneros mais bem avaliados
- **Séries** — acompanhamento de visionamento por episódio e por temporada, com calendário de próximos episódios (até um ano para trás/frente) das séries na watchlist
- **Estatísticas** — total visto, tempo visto, avaliação média, géneros favoritos, distribuição de avaliações, atividade por ano, conquistas/badges de gamificação
- **Ficha de filme/série** — sinopse, elenco (com página do ator), trailer, onde assistir (streaming/aluguer/compra em Portugal), recomendações semelhantes
- **Clássicos Grátis** — filmes de domínio público reproduzíveis diretamente no site, 100% legal
- **Comentários** — reviews públicas por filme/série, partilhadas entre todos os visitantes (base de dados Supabase)
- **Listas Curadas** — seleções temáticas feitas à mão (Cinema Português, Terror, Família, Ficção Científica, Cult Classics)
- **Quiz "Adivinha o Filme"** — jogo de trivia com arte textless/cenas dos filmes (nunca o poster com o título escrito)
- **Listas partilháveis** — gera um link para partilhares a tua watchlist com qualquer pessoa (base de dados Supabase)
- **Exportar/Importar dados** — backup da tua watchlist e histórico em JSON
- **PWA** — instalável como aplicação, com ícone e ecrã inicial próprios
- **Tema claro/escuro** — alternável a qualquer momento, guarda a preferência
- A vista atual mantém-se ao recarregar a página, em vez de voltar sempre ao Descobrir

## Como correr localmente

1. Cria uma API key gratuita em [themoviedb.org](https://www.themoviedb.org) → Settings → API → Create (tipo "Developer")
2. Copia `.env.local.example` para `.env.local` e cola a key:
   ```
   TMDB_API_KEY=a_tua_key_aqui
   ```
3. Precisas de [Node.js](https://nodejs.org) instalado (só isso — o projeto não tem dependências, `npm install` não tem nada para instalar)
4. Corre o servidor de desenvolvimento (serve o site **e** as rotas `/api`, ao contrário de um simples `python -m http.server`):
   ```
   npm run dev
   ```
5. Abre `http://localhost:8091`

`.env.local` está no `.gitignore` — nunca é enviado para o GitHub.

### Ativar os comentários (opcional)

Os comentários e as listas partilháveis precisam de uma base de dados partilhada — sem isto, essas secções mostram uma mensagem a dizer que estão por configurar, mas o resto do site funciona normalmente. Ao contrário da key da TMDb, a key "anon" do Supabase é **suposta** ser pública no frontend (a proteção real é feita por Row Level Security no lado do Supabase), por isso não precisa de passar por nenhum proxy.

1. Cria conta grátis em [supabase.com](https://supabase.com) e cria um novo projeto
2. Vai a **SQL Editor** → New query → cola o conteúdo de `supabase-setup.sql` → Run (isto cria as tabelas)
3. Vai a **Settings → API** e copia o "Project URL" e a chave "anon public"
4. Copia `supabase-config.example.js` para `supabase-config.js` e cola essas duas credenciais

## Publicar na Vercel

1. Liga o repositório à Vercel (a pasta `api/` é detetada automaticamente como Serverless Functions, sem configuração extra)
2. Em **Settings → Environment Variables**, adiciona `TMDB_API_KEY` com a tua key (ambientes Production e Preview)
3. Faz deploy

Não precisas de Build Command, Output Directory, nem mais nenhuma variável — a key fica só no servidor, nunca no código enviado ao browser.

O `vercel.json` só define cabeçalhos de segurança de resposta (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) — não mexe em build nem routing, por isso não é preciso nada extra por causa dele.

## Estrutura do projeto

```
index.html                  Estrutura principal do site
css/                        Estilos, divididos por assunto (base, header, hero, cartões, modal, cada vista...)
js/                         Toda a lógica, dividida por assunto (TMDb via proxy, contas, watchlist,
                             estatísticas, comentários, player...) — scripts clássicos carregados por
                             ordem fixa em index.html, não módulos ES; ver o comentário lá para o porquê
api/tmdb.js                 Serverless function: recebe pedidos do frontend, junta a API key, chama a TMDb
api/status.js               Serverless function: diz ao frontend se a key está configurada (sem a revelar)
api/_tmdbProxy.js           Lógica partilhada entre api/tmdb.js e o dev-server.js local
dev-server.js               Servidor de desenvolvimento local (serve o site + as rotas /api, sem dependências)
package.json                Metadados do projeto e scripts (`npm run dev`)
.env.local.example          Modelo do ficheiro com a API key da TMDb (copiar para .env.local)
supabase-config.example.js  Modelo do ficheiro de configuração do Supabase (copiar para supabase-config.js, opcional)
supabase-setup.sql          Script SQL para criar as tabelas no Supabase
manifest.json               Manifesto da PWA
sw.js                       Service worker (cache offline)
icon.svg / icons/           Ícones da aplicação
privacidade.html            Política de privacidade
robots.txt / sitemap.xml    SEO básico
```

## Monetização (opcional)

O site já está preparado com espaço reservado para Google AdSense e banner de consentimento de cookies (obrigatório na UE). Consulta os comentários em `index.html` junto ao `<head>` e à secção do hero.

**Nota:** adicionar anúncios torna o uso da API da TMDb "comercial" — nesse caso é preciso pedir uma licença comercial à TMDb em vez da key gratuita "Developer".

## Aviso legal

Este produto usa a API da TMDb mas não é endossado ou certificado pela TMDb. Os "Clássicos Grátis" são exclusivamente filmes de domínio público (direitos de autor expirados), disponibilizados legalmente através do Internet Archive.
