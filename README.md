# Ashbound

Um RPG de fantasia por turnos, feito para o navegador com **HTML, CSS e JavaScript puro** (sem frameworks, sem build step). Tem uma campanha com 3 capítulos, combate por turnos, progressão de nível/equipamento, uma vila/loja entre capítulos, e um modo assíncrono de **Desafiar um Amigo** via link compartilhável.

## Como jogar localmente

O jogo é 100% estático (HTML/CSS/JS), mas os navegadores bloqueiam alguns recursos (como `fetch`/módulos) quando um arquivo `index.html` é aberto diretamente com `file://`. Por isso, sirva a pasta com um servidor HTTP simples:

```bash
# Python 3 (já vem instalado na maioria dos sistemas)
cd Ashbound
python3 -m http.server 8000

# ou, com Node.js instalado:
npx serve .

# ou com PHP:
php -S localhost:8000
```

Depois abra **http://localhost:8000** no navegador (funciona bem em desktop e também no Safari/Chrome do celular, já que é mobile-first).

Não há dependências para instalar — não existe `package.json`, `npm install` nem bundler.

## Estrutura do projeto

```
Ashbound/
├── index.html          # Marcação de todas as telas do jogo
├── css/
│   └── style.css        # Tema visual (fantasia, responsivo, mobile-first)
└── js/
    ├── data.js           # TODO o conteúdo do jogo: classes, itens, inimigos, história
    ├── game.js            # Estado do herói, atributos, inventário, save/load
    ├── combat.js          # Motor de combate por turnos (usado na campanha e no desafio)
    ├── story.js           # Navegação pela história (nós de texto, escolhas, capítulos)
    ├── challenge.js        # Lógica do modo "Desafiar um Amigo" (link, ID, resultados)
    ├── ui.js               # Renderização de todas as telas / manipulação do DOM
    └── main.js             # Inicialização e conexão dos botões estáticos aos handlers
```

A separação foi pensada assim: **`data.js` é o único arquivo que você precisa editar para expandir o conteúdo do jogo** (novos capítulos, inimigos, itens). Os outros arquivos são o "motor" do jogo e não precisam mudar para isso.

## Como expandir a história / adicionar capítulos

Toda a história vive no objeto `STORY` em `js/data.js`, como uma lista de capítulos. Cada capítulo tem um `startNode` e um dicionário `nodes`, onde cada nó tem um `id` único e um `type`:

- **`type: 'text'`** — um trecho narrativo. Tem `image` (um emoji grande, usado como ilustração), `text` (pode usar `{name}` para inserir o nome do herói) e:
  - `next: 'id_do_proximo_no'` — se for uma cena linear (mostra um botão "Continuar"), **ou**
  - `choices: [{ label, next, flag }]` — se o jogador deve escolher (mostra um botão por escolha). O `flag` é opcional e fica salvo em `hero.flags` para uso futuro (ex: variar diálogos com base em escolhas anteriores).
- **`type: 'battle'`** — inicia um combate contra `ENEMIES[enemyId]`. Use `isBoss: true` para batalhas de chefe (desativa a fuga e ativa o ataque especial do inimigo, se houver um definido em `special`). Tem `next` apontando para o próximo nó após a vitória.
- **`type: 'end'`** — fim de capítulo. Mostra o texto final e leva o jogador para a vila. Use `nextChapter: <índice do próximo capítulo no array>` para encadear o próximo capítulo, ou `isFinal: true` no último capítulo para mostrar a tela de vitória.

### Exemplo: adicionando um Capítulo 4

```js
// dentro de STORY.chapters, adicione um novo objeto:
{
  id: 4,
  title: 'Capítulo 4: O Além das Montanhas',
  startNode: 'c4_intro',
  nodes: {
    c4_intro: { type: 'text', image: '🏔️', text: 'Uma nova ameaça surge no horizonte...', next: 'c4_battle1' },
    c4_battle1: { type: 'battle', enemyId: 'algum_inimigo_novo', next: 'c4_boss' },
    c4_boss: { type: 'battle', enemyId: 'chefe_novo', isBoss: true, next: 'c4_end' },
    c4_end: { type: 'end', text: 'E assim a jornada continua...', nextChapter: 3, isFinal: true }
  }
}
```

E não esqueça de:
1. Ajustar o `nextChapter`/`isFinal` do capítulo **anterior** (Capítulo 3) para apontar para o índice do novo capítulo em vez de `isFinal: true`.
2. Adicionar os novos inimigos em `ENEMIES` (veja abaixo).

### Adicionando um inimigo

Em `ENEMIES`, adicione uma entrada com `id`, `name`, `emoji`, `maxHp`, `atk`, `def`, `spd`, `crit` (% de chance de crítico), `xp` e `gold` (recompensas). Chefes podem ter `isBoss: true` e um ataque especial opcional:

```js
meu_chefe: {
  id: 'meu_chefe', name: 'O Devorador', emoji: '👹',
  maxHp: 180, atk: 22, def: 12, spd: 8, crit: 15,
  xp: 150, gold: 130, isBoss: true,
  special: { name: 'Fúria Cega', emoji: '💢', multiplier: 1.7, chance: 0.3 }
}
```

### Adicionando itens (poções / armas / armaduras)

Em `ITEMS`, adicione a entrada e depois inclua o `id` no array `SHOP_STOCK` para que apareça na loja da vila:

```js
w_espada_lendaria: { id: 'w_espada_lendaria', type: 'weapon', name: 'Espada Lendária', emoji: '🗡️', bonus: { atk: 15, crit: 8 }, cost: 250, desc: '+15 Ataque, +8% Crítico.' }
```

### Adicionando um novo chefe ao modo "Desafiar um Amigo"

Basta adicionar uma entrada em `CHALLENGE_BOSSES` apontando para um `bossId` já existente em `ENEMIES`, com o nível padronizado do herói para aquele desafio:

```js
{ bossId: 'meu_chefe', label: 'O Devorador', level: 12 }
```

## Como funciona o modo "Desafiar um Amigo"

Não há backend/servidor — tudo roda no navegador com `localStorage`. O fluxo é:

1. Você escolhe um chefe fixo e balanceado, sua classe e seu nome, e o jogo gera um **ID de desafio** único e um link (`?challenge=<chefe>.<id>`), que você compartilha via a API nativa de compartilhamento do navegador (ou copiando para a área de transferência).
2. Seu amigo abre o link — o jogo detecta o parâmetro `challenge` na URL e leva ele direto para a tela de aceitar o desafio, já travado no mesmo chefe.
3. Cada jogador enfrenta o chefe com um **herói de nível/atributos padronizados** (não usa o progresso da campanha principal — assim ninguém tem vantagem).
4. O tempo de batalha e o dano total causado são cronometrados e, ao final, salvos localmente no `localStorage` sob a chave do ID do desafio.
5. Como cada jogador está em um navegador/dispositivo diferente, os resultados **não se sincronizam sozinhos**. Por isso, a tela de "Resultado do Desafio" gera um pequeno **código de resultado** (texto em base64) que pode ser copiado/compartilhado; o outro jogador cola esse código no campo "Inserir resultado do amigo" para comparar os dois desempenhos e ver quem venceu (menor tempo até derrotar o chefe; se ninguém vencer, quem causou mais dano).

## Salvamento

O progresso da campanha principal (capítulo/cena atual, nível, inventário, equipamento, ouro) é salvo automaticamente no `localStorage` a cada mudança relevante (fim de batalha, compra na loja, avanço de cena). Atualmente há **1 slot de save**; para suportar múltiplos slots, a forma mais simples é trocar a constante `SAVE_KEY` em `js/game.js` por um valor dinâmico por slot (ex: `ashbound_save_slot1`) e adicionar uma tela de seleção de slot.

## Publicando no GitHub Pages

1. Faça commit e push de todos os arquivos (`index.html`, `css/`, `js/`) para o branch principal do seu repositório no GitHub.
2. No GitHub, vá em **Settings → Pages**.
3. Em **Source**, selecione o branch (ex: `main`) e a pasta `/ (root)`.
4. Salve. Em alguns minutos o GitHub vai publicar o site em uma URL como `https://<seu-usuario>.github.io/<nome-do-repositorio>/`.
5. Como o jogo não tem dependências nem build step, é isso — nenhuma configuração adicional é necessária. O modo "Desafiar um Amigo" funciona normalmente nessa URL, já que os links de desafio são gerados a partir da própria URL da página (`location.href`).

## Tecnologias

Apenas HTML5, CSS3 e JavaScript (ES6+) puro. Sem frameworks, sem bibliotecas externas, sem build step. A única dependência externa é opcional: as fontes do Google Fonts (Cinzel/MedievalSharp) usadas no visual — se estiverem indisponíveis, o CSS já cai para fontes serifadas do sistema como alternativa.
