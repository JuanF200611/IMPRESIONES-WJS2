import { db, ref, get, set, remove } from '../firebase-config.js';
import { subirImagen } from './cloudinary.js';

const defaults = {
  system: new URL('../ICONOS/LOGO.JPG', import.meta.url).href,
  receipt: new URL('../ICONOS/LOGO_TICKET.png', import.meta.url).href
};
const files = { logoSistema: null, logoTicket: null };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const cleanUrl = value => value?.url || value || '';

window.renderConfiguracionPanel = renderConfiguracionPanel;

async function renderConfiguracionPanel() {
  const root = document.getElementById('configuracionRoot');
  if (!root) return;
  root.innerHTML = `<div class="config-page"><header class="config-heading"><div><span>PERSONALIZA TU PAPELERÍA</span><h1><i class="fa-solid fa-sliders"></i> Configuración</h1><p>Administra los logos del sistema y la impresora de los tickets.</p></div><span class="config-cloud-badge"><i class="fa-solid fa-cloud"></i> Se guarda en la nube</span></header>
    <div class="config-logo-grid">
      <article class="config-card"><div class="config-card-heading"><span class="config-card-icon system"><i class="fa-solid fa-store"></i></span><div><h2>Logo del sistema</h2><p>Se muestra en la web, el login y los paneles.</p></div></div><div class="config-logo-preview system-preview"><img id="configLogoSistemaPreview" src="${defaults.system}" alt="Vista previa del logo del sistema"></div><label class="config-file-label" for="configLogoSistema"><i class="fa-solid fa-cloud-arrow-up"></i><span><b>Seleccionar imagen</b><small>PNG, JPG o WEBP · hasta 10 MB</small></span><input id="configLogoSistema" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="config-card-actions"><button type="button" class="config-reset" data-reset-logo="logoSistema">Restaurar original</button><button type="button" class="config-save" data-save-logo="logoSistema"><i class="fa-solid fa-check"></i> Guardar logo</button></div><p class="config-status" id="configStatusSistema" aria-live="polite"></p></article>
      <article class="config-card"><div class="config-card-heading"><span class="config-card-icon receipt"><i class="fa-solid fa-receipt"></i></span><div><h2>Logo para tickets</h2><p>Se imprimirá arriba del recibo en blanco y negro.</p></div></div><div class="config-logo-preview receipt-preview"><img id="configLogoTicketPreview" src="${defaults.receipt}" alt="Vista previa del logo del ticket"></div><label class="config-file-label" for="configLogoTicket"><i class="fa-solid fa-cloud-arrow-up"></i><span><b>Seleccionar imagen</b><small>PNG, JPG o WEBP · hasta 10 MB</small></span><input id="configLogoTicket" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="config-card-actions"><button type="button" class="config-reset" data-reset-logo="logoTicket">Restaurar original</button><button type="button" class="config-save" data-save-logo="logoTicket"><i class="fa-solid fa-check"></i> Guardar logo</button></div><p class="config-status" id="configStatusTicket" aria-live="polite"></p></article>
    </div>
    <article class="config-card config-printer-card"><div class="config-card-heading"><span class="config-card-icon printer"><i class="fa-solid fa-print"></i></span><div><h2>Impresora de tickets</h2><p>Define qué impresora se usa por defecto al preparar una venta.</p></div></div><div class="config-printer-form"><label class="config-printer-field" for="configTicketPrinter">Impresora preferida<span id="configPrinterControl"></span></label><div class="config-printer-note" id="configPrinterNote"></div><button type="button" class="config-save config-printer-save" id="configSavePrinter"><i class="fa-solid fa-check"></i> Guardar impresora</button></div><p class="config-status" id="configPrinterStatus" aria-live="polite"></p></article></div>`;

  files.logoSistema = null; files.logoTicket = null;
  let systemSnap, ticketSnap, printerSnap;
  try {
    [systemSnap, ticketSnap, printerSnap] = await Promise.all([
      get(ref(db, 'configuracion/logoSistema')),
      get(ref(db, 'configuracion/logoTicket')),
      get(ref(db, 'configuracion/impresionTicket'))
    ]);
  } catch (error) {
    root.innerHTML = `<div class="config-loading config-status error"><i class="fa-solid fa-triangle-exclamation"></i> No se pudo cargar la configuración: ${esc(error.message)}</div>`;
    return;
  }
  const systemUrl = cleanUrl(systemSnap.val()) || defaults.system;
  const ticketUrl = cleanUrl(ticketSnap.val()) || defaults.receipt;
  root.querySelector('#configLogoSistemaPreview').src = systemUrl;
  root.querySelector('#configLogoTicketPreview').src = ticketUrl;
  bindLogo('logoSistema', 'system');
  bindLogo('logoTicket', 'receipt');
  await bindPrinter(printerSnap.exists() ? printerSnap.val() : {});
}

function bindLogo(key, mode) {
  const input = document.getElementById(mode === 'system' ? 'configLogoSistema' : 'configLogoTicket');
  const preview = document.getElementById(mode === 'system' ? 'configLogoSistemaPreview' : 'configLogoTicketPreview');
  const status = document.getElementById(mode === 'system' ? 'configStatusSistema' : 'configStatusTicket');
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { status.textContent = 'Selecciona una imagen válida.'; status.className = 'config-status error'; input.value = ''; return; }
    if (file.size > 10 * 1024 * 1024) { status.textContent = 'La imagen debe pesar menos de 10 MB.'; status.className = 'config-status error'; input.value = ''; return; }
    files[key] = file;
    preview.src = URL.createObjectURL(file);
    status.textContent = 'Imagen lista para guardar.'; status.className = 'config-status';
  };
  document.querySelector(`[data-save-logo="${key}"]`).onclick = async event => {
    if (!files[key]) { status.textContent = 'Selecciona una imagen antes de guardar.'; status.className = 'config-status error'; return; }
    const button = event.currentTarget; button.disabled = true;
    status.textContent = 'Subiendo imagen…'; status.className = 'config-status';
    try {
      const url = await subirImagen(files[key], `papeleria/${key}`);
      if (!url) throw new Error('No se pudo subir la imagen. Revisa el preset de Cloudinary.');
      await set(ref(db, `configuracion/${key}`), { url, updatedAt: Date.now(), updatedBy: sessionStorage.getItem('nombreUsuario') || 'Admin' });
      preview.src = url; files[key] = null; input.value = '';
      if (key === 'logoSistema') window.aplicarLogoSistema?.(url);
      status.textContent = key === 'logoTicket' ? 'Logo guardado; aparecerá en blanco y negro en el ticket.' : 'Logo del sistema actualizado.';
      status.className = 'config-status success';
    } catch (error) { status.textContent = error.message; status.className = 'config-status error'; }
    finally { button.disabled = false; }
  };
  document.querySelector(`[data-reset-logo="${key}"]`).onclick = async event => {
    const button = event.currentTarget; button.disabled = true;
    try {
      await remove(ref(db, `configuracion/${key}`));
      files[key] = null; input.value = ''; preview.src = key === 'logoTicket' ? defaults.receipt : defaults.system;
      if (key === 'logoSistema') window.aplicarLogoSistema?.(defaults.system);
      status.textContent = 'Se restauró el logo original.'; status.className = 'config-status success';
    } catch (error) { status.textContent = error.message; status.className = 'config-status error'; }
    finally { button.disabled = false; }
  };
}

async function bindPrinter(saved) {
  const container = document.getElementById('configPrinterControl');
  const note = document.getElementById('configPrinterNote');
  const status = document.getElementById('configPrinterStatus');
  let printers = [];
  let printerError = '';
  if (window.wjsDesktop) {
    try { printers = await window.wjsDesktop.listPrinters(); }
    catch (error) { printerError = `No se pudo consultar Windows: ${error.message}`; }
  }
  if (window.wjsDesktop) {
    const selectedInstalled = printers.some(printer => printer.name === saved.printerName);
    const options = ['<option value="">Impresora predeterminada de Windows</option>'];
    if (saved.printerName && !selectedInstalled) options.push(`<option value="${esc(saved.printerName)}">${esc(saved.printerName)} · no encontrada en esta PC</option>`);
    printers.forEach(printer => options.push(`<option value="${esc(printer.name)}" ${printer.name === saved.printerName ? 'selected' : ''}>${esc(printer.displayName || printer.name)}${printer.isDefault ? ' · Predeterminada' : ''}</option>`));
    container.innerHTML = `<select id="configTicketPrinter">${options.join('')}</select>`;
    if (!selectedInstalled && saved.printerName) container.querySelector('select').value = '';
    note.innerHTML = printerError ? `<i class="fa-solid fa-triangle-exclamation"></i> ${esc(printerError)}` : printers.length ? `<i class="fa-solid fa-circle-check"></i> Se encontraron ${printers.length} impresora${printers.length === 1 ? '' : 's'} instalada${printers.length === 1 ? '' : 's'} en esta PC.` : '<i class="fa-solid fa-circle-info"></i> Windows no reportó impresoras instaladas. Confirma que estén agregadas en Configuración de Windows.';
  } else {
    container.innerHTML = `<input id="configTicketPrinter" type="text" maxlength="180" placeholder="Ej.: EPSON TM-T20III" value="${esc(saved.printerName || '')}">`;
    note.innerHTML = '<i class="fa-solid fa-circle-info"></i> El navegador no puede listar ni seleccionar impresoras. Este nombre se usará en la app de escritorio; al imprimir desde la web, el navegador abrirá su diálogo normal.';
  }
  document.getElementById('configSavePrinter').onclick = async event => {
    const button = event.currentTarget;
    const printerName = document.getElementById('configTicketPrinter').value.trim();
    if (window.wjsDesktop && printerName && !printers.some(printer => printer.name === printerName)) {
      status.textContent = 'Selecciona una impresora instalada en esta PC o usa la predeterminada de Windows.'; status.className = 'config-status error'; return;
    }
    button.disabled = true;
    try {
      const current = { ...saved, printerName, updatedAt: Date.now(), updatedBy: sessionStorage.getItem('nombreUsuario') || 'Admin' };
      await set(ref(db, 'configuracion/impresionTicket'), current);
      if (window.wjsDesktop) {
        const prefs = await window.wjsDesktop.getPrintSettings();
        await window.wjsDesktop.savePrintSettings({ ...prefs, recibo: { ...(prefs.recibo || {}), printer: printerName } });
      }
      status.textContent = printerName ? `Impresora guardada: ${printerName}` : 'Se usará la impresora predeterminada de Windows.';
      status.className = 'config-status success';
    } catch (error) { status.textContent = error.message; status.className = 'config-status error'; }
    finally { button.disabled = false; }
  };
}
