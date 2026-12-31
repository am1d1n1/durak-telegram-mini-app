# Дурак — Telegram Mini App

1. @BotFather → /newbot (токен), затем /newapp (укажи URL https://твой-домен, short name, например `durak`).
2. Нужен HTTPS (для теста: `cloudflared tunnel --url http://localhost:3000`).
3. `npm i`, затем:
   BOT_TOKEN=... BOT_USERNAME=my_bot APP_SHORT=durak WEBAPP_URL=https://твой-домен node server.js
   (локально без Telegram: ALLOW_GUEST=1 node server.js → http://localhost:3000/?room=test в нескольких вкладках)
4. Добавь бота в группу, напиши /durak → «Открыть стол». Комната = чат, играют все, кто нажал.

## Что нового (v2)
- 9 рубашек: 4 настоящие (CC0-набор) + 5 нарисованных (Арабеска, Соняшник, Космос, Лес, Неон), `assets/backs/`.
- Виды карт: Классика / Сепия / Ночь / Неон / Яркая, 11 вариантов туза пик (`assets/aces/`), веер или ровный ряд, три размера, 5 тем стола.
- Для компании: реакции-эмодзи и фразы над аватаром, ставки 🎯 «кто станет дураком», табло дураков комнаты, финал с подиумом, конфетти и титулами, звуки (синтез, без файлов).
- Сервер: `score`, `bets`, реакции с белым списком, рубашки 0–8.

## Discord Activity
Запуск и настройка: см. [INSTRUCTION.md](INSTRUCTION.md).
