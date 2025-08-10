
# Johnny Dashboard (Discord Music Bot)

Малък Discord музикален бот на **Node.js 18+** с `discord-player v6` и YouTube екстрактор.

## Команди
- `!play <линк или име>` – пуска музика (поддържа YouTube линкове и търсене)
- `!skip` – прескача текущата песен
- `!pause` / `!resume`
- `!stop` – спира и излиза
- `!queue` – показва опашката

## Локално стартиране
1. Създай `.env` по пример от `.env.example` и сложи `DISCORD_TOKEN`.
2. Инсталирай зависимости:
   ```bash
   npm install
   ```
3. Стартирай:
   ```bash
   npm start
   ```

## Деплой в Railway
- Създай нов проект -> **Deploy from GitHub repo** (или качи ZIP).
- Задай env var `DISCORD_TOKEN` в Settings на услугата.
- Railway автоматично ще стартира `npm start`.
