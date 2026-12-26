# Papelería WJS

## Actualizaciones en la app de escritorio

La app de escritorio abre la versión publicada en GitHub Pages. Los cambios a las pantallas web que se suban a `main` aparecen en la app cuando GitHub Pages termina de publicar el sitio; no hay que reinstalarla para cambios de HTML, CSS o JavaScript.

## Instalador de Windows

El workflow `.github/workflows/desktop-release.yml` genera y publica el instalador NSIS de 64 bits en GitHub Releases. Para publicar una actualización del shell de Electron, cambia `version` en `package.json`, crea y sube una etiqueta que coincida, por ejemplo:

```powershell
git tag v1.0.1
git push origin v1.0.1
```

Las instalaciones existentes revisan GitHub Releases al abrirse y descargan la actualización del shell. La app se actualiza al cerrarla y abrirla otra vez.

## Ejecutar y construir localmente

```powershell
npm ci
npm start
npm run dist:win
```

El instalador queda en `dist/`. `desktop-app.cmd` inicia la versión de desarrollo.

## Impresoras

En el punto de venta, la app de escritorio carga las impresoras instaladas en Windows y guarda la preferencia del ticket. Reportes y currículums usan el diálogo de impresión del sistema.
