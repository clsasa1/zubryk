# Зубрик

Дзве гульні з адной асновай: беларуская і руская мова, узроўні з 2 да 6 класа. Хуткі правільны адказ дае больш ачкоў.

```bash
npm install
npm run dev
```

## Сборка

```bash
npm run build
```

В сборке нет сторонних скриптов: `https://grok.com/grok-app-builder/extensions.js` выключен по умолчанию
(включается только явно: `VITE_GROK_EXTENSIONS=1 npm run build`). `npm run check:dist` (запускается в `build`)
падает, если ссылка попала в `.vercel/output`.
