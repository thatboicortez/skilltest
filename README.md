# Misflip

Нужен Node.js 24 или новее. Команды запускать в папке `C:\dev\durak`.

| Команда | Что делает |
|---|---|
| `npm install` | ставит пакеты, нужно один раз |
| `npm run dev` | открывает игру в браузере на этом компьютере: http://localhost:5173 |
| `npm run dev:phone` | то же, и ещё с телефона в той же сети Wi-Fi: адрес из строки Network |
| `npm test` | тесты |
| `npm run test:e2e` | игра в настоящем браузере на трёх размерах экрана, нужен Chrome |
| `npm run check` | типы, линтер и тесты вместе |
| `npm run game` | партия ботов текстом. Можно выбрать: `npm run game -- --players=4 --mode=transfer --seed=2` |
| `npm run sim` | большой прогон: 200 000 партий с проверкой после каждого хода, занимает около 9 минут. Быстрый вариант: `npm run sim -- --games=100` |
| `npm run build` | сборка в `apps/app/dist` |
| `npm run format` | выравнивает оформление кода |

- `packages/engine`: правила игры
- `apps/app`: игра. Сейчас открывается в браузере, на этапе 4 станет приложением
- Посмотреть редкий момент партии (только при `npm run dev`): http://localhost:5173/?scene=six, список в `apps/app/src/dev/scenes.ts`
- Повторить партию: `?seed=5`, ускорить ботов: `?speed=3`
- Название игры: `apps/app/src/config.ts`
- Тексты: `apps/app/src/locales/ru.ts`
