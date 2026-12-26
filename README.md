# Papelería WJS

## Actualizaciones en la app de escritorio

La app de escritorio abre la versión publicada en GitHub Pages. Los cambios a las pantallas web que se suban a `main` aparecen en la app cuando GitHub Pages termina de publicar el sitio; no hay que reinstalarla para cambios de HTML, CSS o JavaScript.

## Instalador de Windows

El workflow `.github/workflows/desktop-release.yml` genera y publica una nueva versión del instalador NSIS de 64 bits en GitHub Releases cada vez que se suben cambios a `main`. Las instalaciones existentes consultan Releases al abrirse y descargan las actualizaciones del shell de Electron; el cambio se aplica al cerrar y abrir la app otra vez. Los cambios de la web también llegan por GitHub Pages sin reinstalar.

## Ejecutar y construir localmente

```powershell
npm ci
npm start
npm run dist:win
```

El instalador queda en `dist/`. `desktop-app.cmd` inicia la versión de desarrollo.

## Impresoras

En el menú **Configuración** puedes cambiar el logo del sistema, el logo del ticket y la impresora predeterminada de tickets. En escritorio se listan las impresoras de Windows. En web se puede guardar el nombre preferido, pero el navegador abre su diálogo y no permite enumerar impresoras. Reportes y currículums usan el diálogo de impresión del sistema.
