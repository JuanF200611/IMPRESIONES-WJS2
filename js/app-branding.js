import { db, ref, onValue } from '../firebase-config.js';

const systemLogoDefault = new URL('../ICONOS/LOGO.JPG', import.meta.url).href;
const logoTargets = () => document.querySelectorAll('[data-wjs-system-logo]');
window.aplicarLogoSistema = url => logoTargets().forEach(image => { image.src = url || systemLogoDefault; });

onValue(ref(db, 'configuracion/logoSistema'), snapshot => {
  const value = snapshot.exists() ? snapshot.val() : null;
  const url = value?.url || value || systemLogoDefault;
  window.aplicarLogoSistema(url);
}, error => console.warn('No se pudo leer el logo del sistema:', error));
