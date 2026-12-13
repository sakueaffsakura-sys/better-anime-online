# Better Anime Online

Crie o site "Better Anime" (versão web do app Android Better Anime), em português do Brasil, para assistir animes e filmes. Tudo responsivo (desktop e celular).

## Visual (seguir o site Better Anime clássico)
- Fundo azul-marinho bem escuro (#12131a / #161722) com textura diagonal sutil no cabeçalho; cards #1e1f2a; texto branco/cinza claro; cor de destaque azul royal #0b39c8 (botões "Assistir", "Filtrar", "Ver mais", barra "Calendário de lançamentos"); amarelo #f5c518 para botão "Visto"/favoritar; badges pequenas pretas "FULL HD", "LEG", "DUB", e vermelha "FINAL".
- Fonte Roboto. Logo em texto "BETTER" branco em cima e "ANIME" com o "A" azul embaixo, estilo bold.
- Cabeçalho: logo; menu Home, Lista ▾ (Animes, Filmes, Todos), Aplicativo (link https://play.google.com/store/apps/details?id=com.betteranime.ofc.com), Contato; à direita ícones redondos de busca, dado (anime aleatório) e conta (menu Login/Registrar ou Perfil/Sair).
- Rodapé: "Better Anime", © Better Anime 2026, links Home, Animes, Política de Privacidade (https://sakueaffsakura-sys.github.io/betteranimepainel/privacidade.html), Contato, e selo "Disponível no Google Play" com o link acima.

## Dados: API via proxy (somente GET, JSON, CORS liberado)
Base: https://rexhwwqjmblsmwfyfnwo.supabase.co/functions/v1/anime-api?path=<rota>&<params>
Rotas:
- path=/home → data.hero[] e data.carousels[] ({key,title,sub,items[]}). Itens: {id, titles{BR,JP,US}, audio, poster_src, poster_srcset, status, published_at, last_episode_at, most_liked}; carrossel "new-episodes" tem também season, number, created_at.
- path=/animes&page=N[&genre=Ação] e path=/animes/filmes&page=N[&genre=...] → data[] + meta{current_page,last_page,per_page,total,genres[]}.
- path=/animes/pesquisar&q=texto[&page=N] → data[] (mesmo formato).
- path=/animes/lancamentos → data.animes[] com next_air{date,time,is_new_season} (calendário semanal).
- path=/anime/{id} → data.hero{id,titles,synopsis,trailer,poster_src,backdrop_src,status,published_at,first_episode{id,season,number},age_rating,audio,genres[],score}, data.seasons[{number,title}], data.episodes[{id,title,audio,season,number,still_src,synopsis,created_at}], data.recommendations.items[], data.relations.items[], data.format ("tv"/"movie").
- path=/episode/{episodeId} → data{id,title,season,number,anime{id,titles,poster_src}, streams[{audio:"dublado"|"legendado", url, qualities[], is_offline, chapters[]}], nextEpisode{id,season,number,title}}.
Título exibido: titles.BR ?? titles.US ?? titles.JP. Use React Query com cache.

## Páginas
1. Home: faixa de banners do hero (cards verticais lado a lado que expandem no hover mostrando duração, gêneros, título, sinopse curta e botão ASSISTIR); barra azul "Calendário de lançamentos" que expande um calendário por dia da semana (de /animes/lancamentos); seção "Últimos Lançamentos" (carrossel new-episodes) em grade de cards horizontais com badges e "Episódio N", botão "Ver mais"; depois os outros carrosséis em linhas roláveis.
2. /animes, /filmes, /todos: título "Assistir Animes Online", campo "Pesquise por título...", selects Gêneros (de meta.genres, com busca), Idioma (Todos/Legendado/Dublado, filtrando pelo campo audio) e botão Filtrar; grade de pôsteres 6 colunas com badge FULL HD e título + nº de episódios; paginação numerada.
3. /anime/:id: layout como o clássico: à esquerda tipo/duração, título grande, ano e qualidade, botões favoritar/compartilhar, sinopse, chips de gêneros, lista de informações (título alternativo, episódios, estado, idioma, tipo, classificação); à direita pôster com contador. Abaixo: seletor de temporada, botão "Marcar todos como Visto", campo "Pesquisar..." e lista de episódios com botões "Visto" (amarelo) e "Assistir" (azul). Depois "Animes parecidos".
4. /assistir/:animeId/:episodeId: player de vídeo grande (usar hls.js; as URLs de stream são HLS mesmo terminando em .jpg; se o navegador tocar nativamente, usar nativo), seletor Dublado/Legendado, botões Anterior/Próximo episódio, lista de episódios ao lado. Se o vídeo não carregar, mostrar mensagem "Não foi possível reproduzir no navegador" com botão "Assistir no app".
5. /busca?q=: resultados em grade. 6. Botão dado: abre um anime aleatório da página 1 de /animes.

## Contas (Supabase existente, NÃO criar backend/Lovable Cloud novo)
Use @supabase/supabase-js com URL https://rexhwwqjmblsmwfyfnwo.supabase.co e chave publicável sb_publishable_cSHuHcGW0-zy9Wl4rA-15A_Nq4pNTkG (é pública). Login e cadastro por e-mail/senha e "Esqueceu sua senha?" (layout como o clássico: painel azul à esquerda "Não possui uma conta? Cadastre-se agora!" e formulário à direita). Tabelas existentes (RLS já configurado, não alterar esquema):
- user_library(user_id uuid pk, data jsonb, updated_at): data tem chaves favorites, history, watched, completed (arrays). Itens de histórico: {ref:{path:"/anime/ID",title,image}, season, episode, episodeId, episodeTitle, language, position(ms), duration(ms), time(epoch ms)}. Favoritos: {path,title,image}. Ao gravar, ler o registro atual e mesclar preservando campos desconhecidos (o app Android usa os mesmos dados).
- episode_comments(id, episode_key "/anime/ID:temporada:numero", user_id, author_name, author_avatar, body, created_at): comentários na página do player (só logados leem/escrevem).
- profiles(id, name, email, avatar_url).
Página /perfil com favoritos, "Continuar assistindo" (history) e botão sair.

Não incluir anúncios nem área VIP por enquanto.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4b280a1a-ac8f-49ab-8349-ed959b6a6303).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
