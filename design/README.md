# Макеты

Действуют макеты из `design/app/`. Папки `design/html/` и `design/screens/` это первые наброски, по ним больше не делаем.

- `app/screens/*.png`: как выглядит экран
- `app/html/*.html`: точные размеры и SVG, можно открыть в браузере. Это образец, а не код для копирования
- `app/source/`: из чего собраны макеты. Пересобрать: `node build.mjs out`

Если картинка и `docs/DESIGN.md` расходятся, верен текст.

## Какой экран на каком этапе

| Этап | Экраны |
|---|---|
| 2. Игра с ботом | Home (без нижнего меню, «Создать стол», «Играть онлайн», «Другие игры» и блока открытого стола), NewTable (режим и число игроков), Attack, Throw, Defend, Cannot, Transfer, Six, Timer, YouFool, YouFool3, YouFool8, YouFoolSix, OtherFool, Draw |
| 3. Друзья по ссылке | Invite, Face, Lobby, Companies, CompaniesEmpty, Company, Profile (имя, аватар, звук, вибрация), Offline, Share. Нижнее меню |
| 3Б. Случайные люди | Online, Search, Phrases, OnlineEnd |
| 4. Приложение | Main, SignUp, Code, остальное в Profile |
| 5. Деньги | Decks, BackBuy, DecksBought, BlackTable, Backs |
| 6. Другие игры | Catalog, HomePoker, «Другие игры» в Home |

Раньше срока в коде уже есть: Home, Catalog, Companies, Company, Profile, Face, Decks, BackBuy, NewTable, Lobby. Данные в них примерные, а кнопки, которые ещё не работают, открывают окно «Пока недоступно».

Ещё не нарисовано: покупка для игрока без аккаунта, нет связи, ссылка не работает.

Сделано сразу в коде, без макета: размеры 360x640 и компьютер, окно выхода из партии.
