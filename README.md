# Noctua

Чтение своих заметок (Obsidian, Notion, Google Docs) как живой газеты.
Адрес: https://noctuamag.sansart.me

## Запуск на маке

```sh
bun install
bun run dev      # http://localhost:3001 (3000 занят другим проектом)
```

Продакшн: `bun run build && bun run start`. Деплой — Dokploy собирает `main` по `Dockerfile`.
