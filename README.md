# 🎄 El Taller Saboteado

Juego interactivo de posada estilo **Santa vs. Grinch** para jugar en vivo con una **Pantalla Principal (TV)** y **celulares como control**.

## 🚀 Cómo correrlo en local

```bash
npm install
npm run dev
```

## 🌐 Despliegue en Vercel

Este repositorio está listo para desplegarse en Vercel con configuración automática (`Vite` -> `dist/`). Cada `git push` a `main` actualiza automáticamente el juego en línea.

## 🎨 Personalización rápida

- **Stickers de tus amigos:** Guarda fotos recortadas (`.png` / `.jpg`) en `public/stickers/` y agrégalas en `AVATARS` dentro de `src/data/gameData.js`.
- **Chistes locales:** Edita o agrega frases en `PROMPTS` dentro de `src/data/gameData.js`.
