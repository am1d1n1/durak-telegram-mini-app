# Дурак — Telegram Mini App

1. @BotFather → /newbot (токен), затем /newapp (укажи URL https://твой-домен, short name, например `durak`).
2. Нужен HTTPS (для теста: `cloudflared tunnel --url http://localhost:3000`).
3. `npm i`, затем:
   BOT_TOKEN=... BOT_USERNAME=my_bot APP_SHORT=durak WEBAPP_URL=https://твой-домен node server.js
   (локально без Telegram: ALLOW_GUEST=1 node server.js → http://localhost:3000/?room=test в нескольких вкладках)
4. Добавь бота в группу, напиши /durak → «Открыть стол». Комната = чат, играют все, кто нажал.
