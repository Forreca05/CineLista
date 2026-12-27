# CineLista

Site para descobrir filmes e séries, criar a tua watchlist, marcar o que já viste, avaliar e acompanhar as tuas estatísticas — frontend em HTML/CSS/JavaScript puro (sem frameworks), com um pequeno backend em Serverless Functions só para esconder a API key da TMDb.

Dados de filmes e séries fornecidos pela [TMDb (The Movie Database)](https://www.themoviedb.org).

## Segurança da API key

A key da TMDb **nunca chega ao browser**. O frontend chama `/api/tmdb?path=...` (uma função serverless), que por sua vez chama a TMDb com a key — a key só existe no servidor, nunca é enviada ao cliente, nem aparece no separador Network do browser. Isto é diferente de simplesmente "esconder a key do GitHub": aqui ela fica escondida de toda a gente, incluindo visitantes do site.

## Funcionalidades

- **Descobrir** — hero em destaque que roda sozinho entre vários títulos (com dots e pausa ao passar o rato), filas de populares/mais bem avaliados/tendências, filtro por género e ordenação, pesquisa com sugestões em tempo real, roleta "Não sabes o que ver?"
- **Contas** — email e palavra-passe, com a lista sincronizada entre dispositivos (Supabase). As contas antigas, só do navegador, passam para a nova ao registar
- **Memórias** — os filmes que não queres esquecer: escolhes a cena, escreves a frase que fica em legenda e arrumas por secções tuas ("Menace", "Chorei"...). Dá para rever uma ao calhas, guardar como imagem e partilhar uma secção por link
- **Top 10** — os teus rankings de filmes, séries ou do que quiseres: arrastas para ordenar, guardas como imagem ou partilhas por link
- **A Minha Lista** — watchlist (por ver), "a ver" e histórico de vistos, com avaliação em estrelas (por série inteira ou por episódio) e notas pessoais
- **Perfil** — diário cronológico do que foi visto, recap do ano, conquistas/badges e recomendações a partir dos géneros mais bem avaliados
- **Séries** — acompanhamento de visionamento por episódio e por temporada, com calendário de próximos episódios (até um ano para trás/frente) das séries na watchlist
- **Estatísticas** — total visto, tempo visto, avaliação média, géneros favoritos, distribuição de avaliações, atividade por ano, conquistas/badges de gamificação
- **Ficha de filme/série** — sinopse, elenco (com página do ator), trailer, onde assistir (streaming/aluguer/compra em Portugal), recomendações semelhantes
- **Notas de vários sites** — IMDb, Rotten Tomatoes, Metacritic e TMDb lado a lado em cada ficha
- **Comentários** — públicos, para quem tem conta; cada pessoa pode apagar os seus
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
   OMDB_API_KEY=a_tua_key_da_omdb
   ```
3. Precisas de [Node.js](https://nodejs.org) instalado (só isso — o projeto não tem dependências, `npm install` não tem nada para instalar)
4. Corre o servidor de desenvolvimento (serve o site **e** as rotas `/api`, ao contrário de um simples `python -m http.server`):
   ```
   npm run dev
   ```
5. Abre `http://localhost:8091`

`.env.local` está no `.gitignore` — nunca é enviado para o GitHub.

### Contas, memórias e comentários (Supabase)

1. No [Supabase](https://supabase.com), abre o projeto (ou cria um) e em **SQL Editor** cola o `supabase-setup.sql` todo e carrega em **Run**. As tabelas começam todas por `cinelista_`, por isso podem viver num projeto com outros sites
2. Em **Authentication → Sign In / Providers → Email**, desliga **Confirm email**. O email incluído no Supabase só chega a membros da equipa do projeto, por isso com a confirmação ligada ninguém consegue acabar o registo. Sem ela, os emails não são verificados
3. Se usares outro projeto, põe o URL e a chave pública em `js/config.js`. Nunca a `service_role` nem uma secret key

**Recuperar a palavra-passe** precisa de um serviço de email: configura SMTP em **Authentication → Emails**, junta o endereço do site a **URL Configuration → Redirect URLs** e põe `passwordReset: true` em `js/config.js`.

Com `url` e `key` vazios o site funciona na mesma, mas as contas ficam só no navegador, sem comentários nem partilha.

## Publicar na Vercel

1. Liga o repositório à Vercel (a pasta `api/` é detetada automaticamente como Serverless Functions, sem configuração extra)
2. Em **Settings → Environment Variables**, adiciona `TMDB_API_KEY` com a tua key (ambientes Production e Preview). Para as notas do IMDb, Rotten Tomatoes e Metacritic, adiciona também `OMDB_API_KEY`, com uma key grátis de [omdbapi.com](https://www.omdbapi.com/apikey.aspx) (1000 pedidos por dia); sem ela aparece só a nota da TMDb
3. Faz deploy

Não precisas de Build Command, Output Directory, nem mais nenhuma variável — a key fica só no servidor, nunca no código enviado ao browser.

O `vercel.json` só define cabeçalhos de segurança de resposta (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) — não mexe em build nem routing, por isso não é preciso nada extra por causa dele.

## Estrutura do projeto

```
index.html                  Estrutura principal do site
css/                        Estilos, divididos por assunto (base, header, hero, cartões, modal, cada vista...)
js/                         Toda a lógica, dividida por assunto (TMDb via proxy, contas, watchlist,
                             estatísticas, comentários...) — scripts clássicos carregados por
                             ordem fixa em index.html, não módulos ES; ver o comentário lá para o porquê
api/tmdb.js                 Serverless function: recebe pedidos do frontend, junta a API key, chama a TMDb
api/ratings.js              Serverless function: notas do IMDb, Rotten Tomatoes e Metacritic (OMDb)
api/status.js               Serverless function: diz ao frontend se a key está configurada (sem a revelar)
api/_tmdbProxy.js           Lógica partilhada entre api/tmdb.js e o dev-server.js local
dev-server.js               Servidor de desenvolvimento local (serve o site + as rotas /api, sem dependências)
package.json                Metadados do projeto e scripts (`npm run dev`)
.env.local.example          Modelo do ficheiro com a API key da TMDb (copiar para .env.local)
js/config.js                Projeto Supabase usado pelas contas (só a chave pública)
js/cloud.js                 Sincronização da conta entre dispositivos
js/memories.js              Memórias e secções
js/tops.js                  Top 10
supabase-setup.sql          Tabelas e regras de acesso no Supabase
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

Este produto usa a API da TMDb mas não é endossado ou certificado pela TMDb.
