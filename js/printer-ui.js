(function () {
  const key = 'wjsPrintSettings';
  const defaults = {
    recibo: { printer: '', paper: '80mm', copies: 1 },
    reporte: { printer: '', paper: 'A4', copies: 1 },
    curriculum: { printer: '', paper: 'A4', copies: 1 }
  };
  const labels = { recibo: 'Ticket de venta', reporte: 'Reporte', curriculum: 'Currículum' };
  let settings = structuredClone(defaults);
  let printers = [];
  let printerStatus = '';
  let current = 'recibo';
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  async function load() {
    try {
      const saved = window.wjsDesktop ? await window.wjsDesktop.getPrintSettings() : JSON.parse(localStorage.getItem(key) || '{}');
      settings = Object.fromEntries(Object.keys(defaults).map((kind) => [kind, { ...defaults[kind], ...(saved?.[kind] || {}) }]));
      printers = window.wjsDesktop ? await window.wjsDesktop.listPrinters() : [];
      printerStatus = window.wjsDesktop && printers.length === 0 ? 'Windows no reportó impresoras instaladas.' : '';
    } catch (error) { printerStatus = error.message || 'No se pudieron consultar las impresoras instaladas.'; console.warn('No se pudieron cargar preferencias de impresión', error); }
  }
  async function save() {
    if (window.wjsDesktop) await window.wjsDesktop.savePrintSettings(settings);
    else localStorage.setItem(key, JSON.stringify(settings));
  }
  async function setSettings(kind, value) {
    if (!defaults[kind]) return;
    await load();
    settings[kind] = { ...settings[kind], ...value };
    await save();
  }
  function paperOptions(kind, selected) {
    const options = kind === 'recibo'
      ? [['80mm', 'Térmico 80 mm'], ['58mm', 'Térmico 58 mm'], ['A4', 'A4'], ['Letter', 'Carta']]
      : [['A4', 'A4'], ['Letter', 'Carta'], ['Legal', 'Legal']];
    return options.map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
  }
  function printerOptions(selected, kind) {
    if (kind !== 'recibo') return '<option value="">Elegir en el diálogo del sistema</option>';
    if (!window.wjsDesktop) return '<option value="">La selección se hará en el diálogo del navegador</option>';
    if (!printers.length) return '<option value="">No se detectaron impresoras en esta PC</option>';
    return '<option value="">Impresora predeterminada del sistema</option>' + printers.map((p) => {
      const name = p.name || p.displayName || '';
      return `<option value="${esc(name)}" ${selected === name ? 'selected' : ''}>${esc(name)}${p.isDefault ? ' · Predeterminada' : ''}</option>`;
    }).join('');
  }
  function modal() {
    let el = document.getElementById('wjsPrintModal');
    if (el) return el;
    el = document.createElement('div'); el.id = 'wjsPrintModal'; el.className = 'wjs-print-overlay';
    el.innerHTML = `<section class="wjs-print-dialog" role="dialog" aria-modal="true" aria-labelledby="wjsPrintTitle">
      <header><span class="wjs-print-icon"><i class="fa-solid fa-print"></i></span><div><h2 id="wjsPrintTitle">Configuración de impresión</h2><p id="wjsPrintSubtitle">Elige cómo imprimir este documento.</p></div><button type="button" class="wjs-print-close" aria-label="Cerrar">×</button></header>
      <label class="wjs-print-field">Tipo de documento<select id="wjsPrintKind"><option value="recibo">Ticket de venta</option><option value="reporte">Reporte</option><option value="curriculum">Currículum</option></select></label>
      <label class="wjs-print-field">Impresora<select id="wjsPrintDevice"></select></label>
      <div class="wjs-print-grid"><label class="wjs-print-field">Tamaño de hoja<select id="wjsPrintPaper"></select></label><label class="wjs-print-field">Copias<input id="wjsPrintCopies" type="number" min="1" max="99" value="1"></label></div>
      <p class="wjs-print-hint" id="wjsPrintHint"></p>
      <footer><button type="button" class="wjs-print-cancel">Cancelar</button><button type="button" class="wjs-print-submit"><i class="fa-solid fa-print"></i> Imprimir</button></footer>
    </section>`;
    document.body.appendChild(el);
    const close = () => el.classList.remove('is-open');
    el.querySelector('.wjs-print-close').onclick = close;
    el.querySelector('.wjs-print-cancel').onclick = close;
    el.addEventListener('click', (event) => { if (event.target === el) close(); });
    el.querySelector('#wjsPrintKind').onchange = (event) => { current = event.target.value; renderValues(); };
    return el;
  }
  function renderValues() {
    const el = modal(); const value = settings[current] || defaults[current];
    el.querySelector('#wjsPrintKind').value = current;
    const device = el.querySelector('#wjsPrintDevice');
    device.innerHTML = printerOptions(value.printer, current);
    device.disabled = current !== 'recibo' || !window.wjsDesktop;
    el.querySelector('#wjsPrintPaper').innerHTML = paperOptions(current, value.paper);
    el.querySelector('#wjsPrintCopies').value = value.copies || 1;
    el.querySelector('#wjsPrintHint').textContent = window.wjsDesktop
      ? current === 'recibo' ? (printerStatus || 'Se muestran las impresoras instaladas en esta PC. La impresora y preferencias se guardarán para tickets.') : 'Para reportes y currículums se abrirá el diálogo de impresión del sistema.'
      : 'Tu navegador abrirá su diálogo de impresión para elegir una impresora instalada.';
  }
  async function open(kind, html, title, configureOnly = false) {
    await load(); current = defaults[kind] ? kind : 'recibo';
    const el = modal(); renderValues(); el.classList.add('is-open');
    const submit = el.querySelector('.wjs-print-submit');
    submit.innerHTML = configureOnly ? '<i class="fa-solid fa-check"></i> Guardar configuración' : '<i class="fa-solid fa-print"></i> Imprimir';
    submit.onclick = async () => {
      const value = settings[current];
      if (current === 'recibo' && window.wjsDesktop) value.printer = el.querySelector('#wjsPrintDevice').value;
      else if (current !== 'recibo') value.printer = '';
      value.paper = el.querySelector('#wjsPrintPaper').value;
      value.copies = Math.max(1, Math.min(99, Number(el.querySelector('#wjsPrintCopies').value) || 1));
      submit.disabled = true;
      try {
        await save();
        if (configureOnly) { el.classList.remove('is-open'); return; }
        if (window.wjsDesktop) await window.wjsDesktop.printDocument({ html, title, ...value });
        else {
          const win = window.open('', '_blank', 'width=900,height=700');
          if (!win) throw new Error('Permite ventanas emergentes para imprimir.');
          win.document.open(); win.document.write(html); win.document.close();
          win.addEventListener('load', () => setTimeout(() => win.print(), 350), { once: true });
        }
        el.classList.remove('is-open');
      } catch (error) { alert(error.message || 'No se pudo iniciar la impresión.'); }
      finally { submit.disabled = false; }
    };
  }
  function openSettings(kind) { open(kind || 'recibo', '', 'Configuración de impresión', true); }
  function addSettingsButton() {
    if (document.getElementById('wjsPrinterSettingsButton')) return;
    const button = document.createElement('button'); button.id = 'wjsPrinterSettingsButton'; button.type = 'button';
    button.className = 'wjs-printer-settings-button'; button.title = 'Configurar impresoras'; button.innerHTML = '<i class="fa-solid fa-print"></i><span>Impresoras</span>';
    button.onclick = () => openSettings('recibo'); document.body.appendChild(button);
  }
  window.wjsPrinter = { print: open, openSettings, setSettings };
  if (!document.getElementById('wjsPrinterStyles')) {
    const style = document.createElement('style'); style.id = 'wjsPrinterStyles'; style.textContent = `
      .wjs-print-overlay{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(17,31,51,.56);backdrop-filter:blur(5px)}.wjs-print-overlay.is-open{display:flex}.wjs-print-dialog{width:min(100%,520px);border-radius:24px;background:#fff;box-shadow:0 24px 80px #10233d40;padding:26px;color:#1d2d43;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}.wjs-print-dialog header{display:flex;align-items:center;gap:14px;margin-bottom:24px}.wjs-print-dialog header h2{font-size:21px;margin:0 0 4px}.wjs-print-dialog header p{margin:0;color:#748196;font-size:13px}.wjs-print-icon{width:48px;height:48px;border-radius:16px;display:grid;place-items:center;background:#eaf5ff;color:#1776ba;font-size:19px}.wjs-print-close{margin-left:auto;border:0;background:#f3f6fa;color:#66758a;border-radius:12px;width:38px;height:38px;font-size:25px;cursor:pointer}.wjs-print-field{display:flex;flex-direction:column;gap:8px;margin:14px 0;color:#35445a;font-weight:650;font-size:13px}.wjs-print-field select,.wjs-print-field input{height:46px;border:1px solid #dce4ee;border-radius:12px;background:#fff;padding:0 13px;font-size:14px;color:#26364b;outline:none}.wjs-print-field select:focus,.wjs-print-field input:focus{border-color:#398bd2;box-shadow:0 0 0 3px #398bd21c}.wjs-print-grid{display:grid;grid-template-columns:1fr 120px;gap:14px}.wjs-print-hint{padding:12px 14px;border-radius:12px;background:#f3f8fd;color:#61758b;font-size:12px}.wjs-print-dialog footer{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}.wjs-print-dialog footer button{border:0;border-radius:12px;padding:12px 17px;font-size:14px;font-weight:700;cursor:pointer}.wjs-print-cancel{background:#f1f4f8;color:#526176}.wjs-print-submit{background:linear-gradient(135deg,#1778bb,#09a7a5);color:#fff;box-shadow:0 6px 16px #1888bc33}.wjs-print-submit:disabled{opacity:.65}.wjs-printer-settings-button{position:fixed;right:18px;bottom:18px;z-index:9990;display:flex;align-items:center;gap:9px;border:0;border-radius:16px;padding:12px 16px;background:#153e71;color:white;box-shadow:0 8px 22px #173b6530;font-weight:700;cursor:pointer}.wjs-printer-settings-button:hover{background:#087fa8}@media(max-width:480px){.wjs-print-dialog{padding:20px;border-radius:20px}.wjs-print-grid{grid-template-columns:1fr 92px}.wjs-printer-settings-button{right:12px;bottom:12px;padding:11px 13px}.wjs-printer-settings-button span{display:none}}`;
    document.head.appendChild(style);
  }
})();
