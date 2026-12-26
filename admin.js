/* ============================================
   ADMIN.JS - COMPLETO Y FUNCIONAL
   Panel Administrativo Impresiones WJS
   CON MENÚ OCULTABLE/EXPANDIBLE CORREGIDO
============================================ */

// ================= VARIABLES GLOBALES =================
let db;
let pedidosListener = null;
let pedidosPendientes = [];
let notificaciones = [];
let notificacionesNoLeidas = 0;
let productoSeleccionadoEtiqueta = null;

// ================= CONFIGURACIÓN FIREBASE =================
const firebaseConfig = {
    apiKey: "AIzaSyC9-5mcCjKBKqxoofErdVZvxu9EotmyBjQ",
    authDomain: "papeleriawjs-500ef.firebaseapp.com",
    databaseURL: "https://papeleriawjs-500ef-default-rtdb.firebaseio.com",
    projectId: "papeleriawjs-500ef",
    storageBucket: "papeleriawjs-500ef.firebasestorage.app",
    appId: "1:928945093419:web:7ec6866851f853bca1a36e"
};

// ================= FUNCIONES DEL MENÚ =================

/* =======================
   TOGGLE MENU - OCULTAR/EXPANDIR (VERSIÓN ÚNICA Y CORRECTA)
======================= */
function toggleMenu() {
    const sidebar = document.getElementById("sidebar");
    const menuBtn = document.getElementById("menuToggleBtn");
    
    console.log("toggleMenu llamado - sidebar:", sidebar);
    
    if (!sidebar) {
        console.log("Sidebar no encontrado");
        return;
    }

    if (window.innerWidth <= 768) {
        sidebar.classList.toggle("active");
        const overlay = document.getElementById("overlay");
        if (overlay) overlay.classList.toggle("active", sidebar.classList.contains("active"));
        if (menuBtn) menuBtn.setAttribute('aria-expanded', sidebar.classList.contains('active') ? 'true' : 'false');
        return;
    }
    
    // Alternar la clase 'hidden' en el sidebar
    sidebar.classList.toggle("hidden");
    
    // Cambiar el ícono del botón
    if (menuBtn) {
        const icon = menuBtn.querySelector("i");
        if (sidebar.classList.contains("hidden")) {
            if (icon) {
                icon.classList.remove("fa-bars");
                icon.classList.add("fa-arrow-right");
            }
            menuBtn.title = "Expandir menú";
            console.log("Menú ocultado");
        } else {
            if (icon) {
                icon.classList.remove("fa-arrow-right");
                icon.classList.add("fa-bars");
            }
            menuBtn.title = "Ocultar menú";
            console.log("Menú expandido");
        }
    }
    
    // Guardar estado en localStorage
    const isHidden = sidebar.classList.contains("hidden");
    localStorage.setItem('menuOculto', isHidden);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
}

/* =======================
   INICIALIZAR ESTADO DEL MENÚ
======================= */
function inicializarMenu() {
    const sidebar = document.getElementById("sidebar");
    const menuBtn = document.getElementById("menuToggleBtn");
    
    console.log("inicializarMenu llamado - sidebar:", sidebar);
    
    if (!sidebar) return;
    
    // Recuperar preferencia guardada
    const preferenciaMenu = localStorage.getItem('menuOculto');
    const menuOculto = preferenciaMenu === null ? window.innerWidth > 768 : preferenciaMenu === 'true';
    
    if (menuOculto) {
        sidebar.classList.add("hidden");
        if (menuBtn) {
            const icon = menuBtn.querySelector("i");
            if (icon) {
                icon.classList.remove("fa-bars");
                icon.classList.add("fa-arrow-right");
            }
            menuBtn.title = "Expandir menú";
        }
        console.log("Menú inicializado como OCULTO");
    } else {
        sidebar.classList.remove("hidden");
        if (menuBtn) {
            const icon = menuBtn.querySelector("i");
            if (icon) {
                icon.classList.remove("fa-arrow-right");
                icon.classList.add("fa-bars");
            }
            menuBtn.title = "Ocultar menú";
        }
        console.log("Menú inicializado como EXPANDIDO");
    }
}

/* =======================
   CERRAR MENÚ EN MÓVIL
======================= */
function cerrarMenuMovil() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");
    
    if (window.innerWidth <= 768) {
        if (sidebar) sidebar.classList.remove("active");
        if (overlay) overlay.classList.remove("active");
    }
}

/* =======================
   SALIR
======================= */
function salir() {
    sessionStorage.clear();
    localStorage.clear();
    location.href = "index.html";
}

/* =======================
   GENERAR ID ÚNICO
======================= */
function generarIdProducto() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${timestamp}${random}`;
}

/* =======================
   ACTUALIZAR FECHA
======================= */
function actualizarFecha() {
    const fechaElement = document.getElementById('fechaActual');
    if (fechaElement) {
        const refrescar = () => {
            const ahora = new Date();
            const fechaTexto = document.getElementById('fechaTexto');
            const horaTexto = document.getElementById('horaActual');
            const opcionesFecha = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            const fecha = window.innerWidth <= 420
                ? ahora.toLocaleDateString('es-DO', { day: '2-digit', month: 'short' })
                : ahora.toLocaleDateString('es-DO', opcionesFecha);
            const hora = ahora.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (fechaTexto && horaTexto) {
                fechaTexto.textContent = fecha;
                horaTexto.textContent = hora;
            } else {
                fechaElement.textContent = fecha + ' · ' + hora;
            }
        };
        refrescar();
        if (!window.wjsRelojIntervalo) window.wjsRelojIntervalo = setInterval(refrescar, 1_000);
    }
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
}

async function cargarResumenDashboard() {
    const stats = document.getElementById('dashboardStats');
    const orders = document.getElementById('dashboardOrders');
    try {
        await iniciarFirebase();
        const { ref, get } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js');
        const paths = ['inventario', 'ventas', 'pedidosPendientes', 'curriculums', 'usuarios/clientes'];
        const snaps = await Promise.all(paths.map(path => get(ref(db, path))));
        const values = snaps.map(s => s.exists() ? s.val() : {});
        const count = v => Object.keys(v || {}).length;
        const today = new Date().toDateString();
        const todaysSales = Object.values(values[1]).filter(v => {
            const d = v.fecha || v.fechaVenta || v.timestamp;
            return d && new Date(d).toDateString() === today;
        });
        const salesTotal = todaysSales.reduce((sum, v) => sum + Number(v.total || v.totalVenta || v.monto || 0), 0);
        const openOrders = Object.entries(values[2]).filter(([, v]) => !['completado','entregado'].includes(v.estado));
        stats.innerHTML = [
            ['fa-boxes-stacked','Inventario',count(values[0]),'productos registrados','blue'],
            ['fa-cash-register','Ventas de hoy',todaysSales.length,`RD$ ${salesTotal.toLocaleString('es-DO',{minimumFractionDigits:2})}`,'cyan'],
            ['fa-clipboard-list','Pedidos pendientes',openOrders.length,'por atender','amber'],
            ['fa-file-lines','Currículums',count(values[3]),'guardados en el sistema','violet'],
            ['fa-users','Clientes',count(values[4]),'registrados','green']
        ].map(([icon,title,value,detail,color]) => `<article class="dashboard-stat ${color}"><span class="stat-icon"><i class="fa-solid ${icon}"></i></span><div><small>${title}</small><strong>${value}</strong><span>${detail}</span></div></article>`).join('');
        const latest = openOrders.slice(0,5);
        orders.innerHTML = latest.length ? latest.map(([id,o]) => `<div class="order-row"><span class="order-dot"></span><div><b>${escapeHtml(o.cliente?.nombre || o.clienteNombre || 'Cliente')}</b><small>Pedido #${escapeHtml(id.slice(0,8))} · ${escapeHtml(o.estado || 'pendiente')}</small></div><span class="order-amount">RD$ ${Number(o.total || 0).toLocaleString('es-DO',{minimumFractionDigits:2})}</span></div>`).join('') : '<div class="dashboard-empty"><i class="fa-regular fa-circle-check"></i><span>No hay pedidos pendientes</span></div>';
    } catch (error) {
        stats.innerHTML = '<div class="dashboard-error">No se pudo cargar el resumen. Revisa la conexión con Firebase.</div>';
        orders.textContent = error.message;
    }
}

async function abrirCentroWhatsApp() {
    document.getElementById('waModal')?.classList.remove('hidden');
    try {
        await iniciarFirebase();
        const { ref, get } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js');
        const snap = await get(ref(db, 'usuarios/clientes'));
        const select = document.getElementById('waCliente');
        select.innerHTML = '<option value="">Seleccionar cliente…</option>';
        if (snap.exists()) Object.entries(snap.val()).forEach(([id,u]) => {
            const phone = u.whatsapp || u.telefono || u.celular || '';
            const option = document.createElement('option');
            option.value = id; option.dataset.phone = phone; option.textContent = `${u.nombre || id}${phone ? ` · ${phone}` : ''}`;
            select.appendChild(option);
        });
    } catch (e) { document.getElementById('waEstado').textContent = 'No se pudieron cargar los clientes. Puedes escribir el número manualmente.'; }
}

function cerrarCentroWhatsApp() { document.getElementById('waModal')?.classList.add('hidden'); }
function seleccionarClienteWhatsApp() {
    const option = document.getElementById('waCliente').selectedOptions[0];
    if (option?.dataset.phone) document.getElementById('waTelefono').value = option.dataset.phone;
}
function enviarWhatsApp() {
    const numero = document.getElementById('waTelefono').value.replace(/\D/g, '');
    const mensaje = document.getElementById('waMensaje').value.trim();
    if (numero.length < 10) return alert('Escribe el número con código de país, por ejemplo 18095551234.');
    if (!mensaje) return alert('Escribe el mensaje antes de continuar.');
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
}

/* =======================
   INICIAR FIREBASE
======================= */
async function iniciarFirebase() {
    if (!window.firebaseApp) {
        try {
            const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js");
            const { getDatabase } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
            
            window.firebaseApp = initializeApp(firebaseConfig);
            db = getDatabase(window.firebaseApp);
            console.log('Firebase inicializado correctamente');
            return db;
        } catch (error) {
            console.error('Error al inicializar Firebase:', error);
            mostrarMensaje('Error al conectar con Firebase', 'error');
        }
    }
    return db;
}

/* =======================
   MANEJO DE IMÁGENES POR LINK
======================= */
function prepararCargaImagen() {
    const input = document.getElementById('imagenProducto');
    const preview = document.getElementById('previewImagen');
    const previewContainer = document.getElementById('previewContainer');

    if (input) {
        const newInput = input.cloneNode(true);
        input.parentNode.replaceChild(newInput, input);
        newInput.id = 'imagenProducto';

        newInput.addEventListener('input', function() {
            const url = newInput.value.trim();
            
            if (url) {
                if (url.startsWith('http://') || url.startsWith('https://')) {
                    if (preview) {
                        preview.src = url;
                        if (previewContainer) previewContainer.style.display = 'block';
                    }
                } else {
                    if (previewContainer) previewContainer.style.display = 'none';
                    mostrarMensaje('URL inválida (debe comenzar con http:// o https://)', 'warning');
                }
            } else {
                if (previewContainer) previewContainer.style.display = 'none';
                if (preview) preview.src = '';
            }
        });
    }
}

/* =======================
   ELIMINAR IMAGEN PREVISUALIZADA
======================= */
function eliminarImagenPrevisualizacion() {
    const input = document.getElementById('imagenProducto');
    const previewContainer = document.getElementById('previewContainer');
    const preview = document.getElementById('previewImagen');
    
    if (input) input.value = '';
    if (previewContainer) previewContainer.style.display = 'none';
    if (preview) preview.src = '';
}

/* =======================
   CARGAR SECCIONES
======================= */
async function cargar(seccion) {
    const content = document.getElementById("content");
    if (!content) return;
    document.querySelectorAll('.menu > a[onclick^="cargar("]').forEach(a => a.classList.toggle('active', a.getAttribute('onclick') === `cargar('${seccion}')`));
    if (window.innerWidth <= 768) cerrarMenuMovil();

    switch (seccion) {
        case "inicio":
            content.innerHTML = `
                <div class="home-hero"><div><span class="home-eyebrow">PAPELERÍA WJS · PANEL DE CONTROL</span><h1>Hola, ${escapeHtml(sessionStorage.getItem('nombreUsuario') || 'equipo')} 👋</h1><p>Este es el resumen de tu operación de hoy.</p></div><div class="home-date"><i class="fa-regular fa-calendar"></i> ${new Date().toLocaleDateString('es-DO', { weekday:'long', day:'numeric', month:'long' })}</div></div>
                <div class="dashboard-stats" id="dashboardStats"><div class="dashboard-stat loading">Cargando resumen…</div></div>
                <div class="dashboard-lower"><section class="dashboard-panel"><div class="dashboard-panel-head"><div><span class="home-eyebrow">ACCESO RÁPIDO</span><h2>¿Qué necesitas hacer?</h2></div></div><div class="quick-actions"><button onclick="cargar('ventas')"><i class="fa-solid fa-cash-register"></i><span><b>Registrar venta</b><small>Ir al punto de venta</small></span><i class="fa-solid fa-arrow-right"></i></button><button onclick="cargar('inventario')"><i class="fa-solid fa-boxes-stacked"></i><span><b>Ver inventario</b><small>Productos y existencias</small></span><i class="fa-solid fa-arrow-right"></i></button><button onclick="cargar('crearCV')"><i class="fa-solid fa-file-circle-plus"></i><span><b>Crear currículum</b><small>Preparar un CV para un cliente</small></span><i class="fa-solid fa-arrow-right"></i></button><button onclick="abrirCentroWhatsApp()"><i class="fa-brands fa-whatsapp"></i><span><b>WhatsApp</b><small>Preparar un mensaje</small></span><i class="fa-solid fa-arrow-right"></i></button></div></section><section class="dashboard-panel dashboard-orders"><div class="dashboard-panel-head"><div><span class="home-eyebrow">OPERACIÓN</span><h2>Pedidos pendientes</h2></div><button class="dashboard-link" onclick="cargar('pedidos')">Ver pedidos <i class="fa-solid fa-arrow-right"></i></button></div><div id="dashboardOrders">Cargando pedidos…</div></section></div>
            `;
            cargarResumenDashboard();
            break;

        case "inventario":
            content.innerHTML = `
                <div class="inventario-container">
                    <h1><i class="fa-solid fa-boxes"></i> Gestión de Inventario</h1>
                    
                    <div class="form-inventario">
                        <h3><i class="fa-solid fa-plus-circle"></i> Agregar Nuevo Producto</h3>
                        <div class="form-grid">
                            <div>
                                <label>ID Producto (Automático)</label>
                                <input type="text" id="idProducto" placeholder="Se generará automáticamente" readonly>
                            </div>
                            <input type="text" id="nombreProducto" placeholder="Nombre del Producto *" required>
                            <input type="number" id="stockProducto" placeholder="Stock *" min="0" required>
                            <input type="number" id="precioCompra" placeholder="Precio de Compra *" step="0.01" min="0" required>
                            <input type="number" id="precioVenta" placeholder="Precio de Venta *" step="0.01" min="0" required>
                            
                            <div class="imagen-container">
                                <label>Imagen del producto</label>
                                <input type="file" id="archivoImagenProducto" accept="image/*" onchange="subirImagenProducto(this.files[0])">
                                <input type="url" id="imagenProducto" placeholder="La URL de Cloudinary aparecerá aquí" aria-label="URL de imagen Cloudinary">
                                <div id="previewContainer" style="display: none; margin-top: 10px;">
                                    <img id="previewImagen" style="max-width: 100px; max-height: 100px; border-radius: 8px; border: 2px solid #7f00ff;">
                                    <button type="button" onclick="eliminarImagenPrevisualizacion()" style="margin-left: 10px; padding: 5px 10px; background: #dc3545; color: white; border: none; border-radius: 5px; cursor: pointer;">✖ Eliminar</button>
                                </div>
                                <small style="color: #666; display: block; margin-top: 5px;">La imagen se sube y optimiza en Cloudinary.</small>
                            </div>
                            
                            <select id="categoriaProducto">
                                <option value="">Seleccionar Categoría</option>
                                <option value="papeleria">Papelería</option>
                                <option value="impresiones">Impresiones</option>
                                <option value="toner">Tóner y Tinta</option>
                                <option value="oficina">Oficina</option>
                                <option value="electronica">Electrónica</option>
                                <option value="otros">Otros</option>
                            </select>
                            
                            <textarea id="descripcionProducto" placeholder="Descripción (Opcional)" rows="2"></textarea>
                        </div>
                        <button class="btn-agregar" onclick="agregarProducto()">
                            <i class="fa-solid fa-plus"></i> Agregar Producto
                        </button>
                        <div id="mensajeError" style="color: red; margin-top: 10px; display: none;"></div>
                    </div>
                    
                    <div class="tabla-wrapper">
                        <table class="tabla-inventario">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Imagen</th>
                                    <th>Producto</th>
                                    <th>Categoría</th>
                                    <th>Stock</th>
                                    <th>Precio Compra</th>
                                    <th>Precio Venta</th>
                                    <th>Ganancia/Unidad</th>
                                    <th>Valor Total</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="tablaInventario">
                                <tr><td colspan="10">Cargando inventario...</td</tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
            
            setTimeout(() => {
                document.getElementById('idProducto').value = generarIdProducto();
                prepararCargaImagen();
                cargarInventario();
            }, 100);
            break;

        case "ventas":
            content.innerHTML = `
                <iframe 
                    src="ventas.html?nocache=${Date.now()}" 
                    style="width:100%; height:90vh; border:none;">
                </iframe>
            `;
            break;

        case "pedidos":
            content.innerHTML = `
                <iframe 
                    src="pedidos.html?nocache=${Date.now()}" 
                    style="width:100%; height:90vh; border:none;">
                </iframe>
            `;
            break;

        case "reportes":
            content.innerHTML = `
                <iframe 
                    src="reportes.html?nocache=${Date.now()}" 
                    style="width:100%; height:90vh; border:none;">
                </iframe>
            `;
            break;

        case "usuarios":
            content.innerHTML = `
                <iframe 
                    src="crear-usuario.html?nocache=${Date.now()}" 
                    style="width:100%; height:90vh; border:none;">
                </iframe>
            `;
            break;

        case "configuracion":
            content.innerHTML = '<section id="configuracionRoot" class="configuracion-root"><div class="config-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando configuración…</div></section>';
            if (typeof window.renderConfiguracionPanel === 'function') window.renderConfiguracionPanel();
            break;

        case "crearCV":
            content.innerHTML = `<iframe class="module-frame" src="curriculum.html?mode=crear&v=${Date.now()}" title="Crear currículum"></iframe>`;
            break;

        case "guardadosCV":
            content.innerHTML = `<iframe class="module-frame" src="curriculum.html?mode=guardados&v=${Date.now()}" title="Currículums guardados"></iframe>`;
            break;

        case "sitioPublico":
            content.innerHTML = `<iframe class="module-frame" src="index.html?admin=1&v=${Date.now()}" title="Página pública de Papelería WJS"></iframe>`;
            break;

        case "servicios":
            content.innerHTML = `
                <section class="servicios-page">
                    <header class="servicios-hero">
                        <span class="servicios-kicker">ACCESOS OFICIALES</span>
                        <h1><i class="fa-solid fa-building-columns"></i> Servicios públicos</h1>
                        <p>Abre portales oficiales para consultar certificados y realizar tus trámites.</p>
                    </header>
                    <div class="servicios-grid">
                        <article class="servicio-card">
                            <div class="servicio-brand"><img src="ICONOS/educacion.png" alt="Ministerio de Educación"></div>
                            <span class="servicio-tag">EDUCACIÓN</span>
                            <h2>Certificados de estudios</h2>
                            <p>Consulta la certificación provisional y los certificados de nivel básico y medio.</p>
                            <button type="button" onclick="abrirServicio('basico')">Abrir portal <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card">
                            <div class="servicio-brand"><img src="ICONOS/infotep.png" alt="INFOTEP"></div>
                            <span class="servicio-tag">FORMACIÓN TÉCNICA</span>
                            <h2>Certificados INFOTEP</h2>
                            <p>Busca y consulta certificados emitidos por el Instituto Nacional de Formación Técnico Profesional.</p>
                            <button type="button" onclick="abrirServicio('infotep')">Abrir portal <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card">
                            <div class="servicio-brand"><img src="ICONOS/justicia.png" alt="Ministerio Público"></div>
                            <span class="servicio-tag">MINISTERIO PÚBLICO</span>
                            <h2>Certificado de buena conducta</h2>
                            <p>Accede al portal de certificación de no antecedentes penales del Ministerio Público.</p>
                            <button type="button" onclick="abrirServicio('conducta')">Abrir portal <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                    </div>
                    <p class="servicios-help"><i class="fa-solid fa-circle-info"></i> Los portales se abren en una pestaña nueva y pueden solicitar datos directamente en el sitio oficial.</p>
                </section>
            `;
            break;

        case "cuentas":
            content.innerHTML = `
                <section class="servicios-page cuentas-page">
                    <header class="servicios-hero">
                        <span class="servicios-kicker">REGISTRO Y ACCESO</span>
                        <h1><i class="fa-solid fa-user-plus"></i> Cuentas digitales</h1>
                        <p>Elige una plataforma para crear una cuenta o acceder a sus opciones oficiales.</p>
                    </header>
                    <div class="servicios-grid cuentas-grid">
                        <article class="servicio-card cuenta-google">
                            <div class="servicio-brand"><i class="fa-brands fa-google"></i></div>
                            <span class="servicio-tag">CORREO Y SERVICIOS</span>
                            <h2>Cuenta Google</h2>
                            <p>Acceso a Gmail, YouTube, Drive y otros servicios de Google.</p>
                            <button type="button" onclick="abrirCuenta('google')">Crear cuenta <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card cuenta-apple">
                            <div class="servicio-brand"><i class="fa-brands fa-apple"></i></div>
                            <span class="servicio-tag">APPLE</span>
                            <h2>Cuenta Apple</h2>
                            <p>Administra tu cuenta Apple para iCloud, App Store y dispositivos.</p>
                            <button type="button" onclick="abrirCuenta('apple')">Abrir Apple Account <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card cuenta-facebook">
                            <div class="servicio-brand"><i class="fa-brands fa-facebook-f"></i></div>
                            <span class="servicio-tag">RED SOCIAL</span>
                            <h2>Facebook</h2>
                            <p>Abre la página oficial para registrarte o entrar a tu cuenta.</p>
                            <button type="button" onclick="abrirCuenta('facebook')">Crear cuenta <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card cuenta-instagram">
                            <div class="servicio-brand"><i class="fa-brands fa-instagram"></i></div>
                            <span class="servicio-tag">RED SOCIAL</span>
                            <h2>Instagram</h2>
                            <p>Abre Instagram para crear una cuenta o iniciar sesión.</p>
                            <button type="button" onclick="abrirCuenta('instagram')">Abrir Instagram <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                        <article class="servicio-card cuenta-tiktok">
                            <div class="servicio-brand"><i class="fa-brands fa-tiktok"></i></div>
                            <span class="servicio-tag">VIDEOS Y CREADORES</span>
                            <h2>TikTok</h2>
                            <p>Regístrate o accede a TikTok desde su página oficial.</p>
                            <button type="button" onclick="abrirCuenta('tiktok')">Crear cuenta <i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                        </article>
                    </div>
                    <p class="servicios-help"><i class="fa-solid fa-shield-halved"></i> El registro se completa en el sitio de cada plataforma. WJS no solicita ni guarda contraseñas.</p>
                </section>
            `;
            break;
    }

    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.remove("active");
}

// ================= FUNCIONES DE INVENTARIO =================

/* =======================
   AGREGAR PRODUCTO
======================= */
async function agregarProducto() {
    await iniciarFirebase();
    
    try {
        const { ref, push } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        const nombre = document.getElementById('nombreProducto')?.value?.trim();
        const stock = parseInt(document.getElementById('stockProducto')?.value);
        const precioCompra = parseFloat(document.getElementById('precioCompra')?.value);
        const precioVenta = parseFloat(document.getElementById('precioVenta')?.value);
        const categoria = document.getElementById('categoriaProducto')?.value;
        const descripcion = document.getElementById('descripcionProducto')?.value;
        const imagenUrl = document.getElementById('imagenProducto')?.value?.trim();
        if (imagenUrl && !imagenUrl.includes('res.cloudinary.com')) {
            mostrarError('Sube la imagen del producto con el selector para guardarla en Cloudinary.');
            return;
        }
        
        if (!nombre || isNaN(stock) || stock < 0 || 
            isNaN(precioCompra) || precioCompra < 0 || 
            isNaN(precioVenta) || precioVenta < 0) {
            mostrarError('Por favor complete todos los campos obligatorios (*) correctamente');
            return;
        }
        
        const idProducto = document.getElementById('idProducto')?.value || generarIdProducto();
        const gananciaUnidad = precioVenta - precioCompra;
        const valorTotal = precioCompra * stock;
        
        const producto = {
            id: idProducto,
            nombre,
            stock,
            precioCompra,
            precioVenta,
            gananciaUnidad,
            valorTotal,
            categoria: categoria || '',
            descripcion: descripcion || '',
            imagenUrl: (imagenUrl && (imagenUrl.startsWith('http://') || imagenUrl.startsWith('https://'))) ? imagenUrl : null,
            fechaCreacion: new Date().toISOString(),
            creadoPor: sessionStorage.getItem('nombreUsuario') || 'Admin',
            estado: 'activo'
        };
        
        await push(ref(db, 'inventario'), producto);
        
        limpiarFormulario();
        await cargarInventario();
        mostrarError('✅ Producto agregado exitosamente', 'success');
        
        setTimeout(() => {
            const idInput = document.getElementById('idProducto');
            if (idInput) idInput.value = generarIdProducto();
        }, 100);
        
    } catch (error) {
        console.error('Error al agregar producto:', error);
        mostrarError('❌ Error al agregar producto: ' + error.message);
    }
}

async function subirImagenProducto(archivo) {
    if (!archivo) return;
    const campo = document.getElementById('imagenProducto');
    const preview = document.getElementById('previewImagen');
    const caja = document.getElementById('previewContainer');
    if (!archivo.type.startsWith('image/')) return mostrarError('Selecciona un archivo de imagen.');
    if (archivo.size > 10 * 1024 * 1024) return mostrarError('La imagen debe pesar menos de 10 MB.');
    try {
        mostrarError('Subiendo imagen a Cloudinary…', 'success');
        const datos = new FormData();
        datos.append('file', archivo);
        datos.append('upload_preset', 'wjs_preset');
        datos.append('folder', 'papeleria/productos');
        const respuesta = await fetch('https://api.cloudinary.com/v1_1/fvgu3y66/image/upload', { method: 'POST', body: datos });
        if (!respuesta.ok) throw new Error('Cloudinary rechazó la imagen. Revisa el preset wjs_preset.');
        const imagen = await respuesta.json();
        campo.value = imagen.secure_url;
        preview.src = imagen.secure_url;
        caja.style.display = 'block';
        mostrarError('Imagen lista en Cloudinary.', 'success');
    } catch (error) {
        mostrarError(error.message);
    }
}

/* =======================
   LIMPIAR FORMULARIO
======================= */
function limpiarFormulario() {
    const nombre = document.getElementById('nombreProducto');
    const stock = document.getElementById('stockProducto');
    const precioCompra = document.getElementById('precioCompra');
    const precioVenta = document.getElementById('precioVenta');
    const categoria = document.getElementById('categoriaProducto');
    const descripcion = document.getElementById('descripcionProducto');
    const imagen = document.getElementById('imagenProducto');
    const previewContainer = document.getElementById('previewContainer');
    const preview = document.getElementById('previewImagen');
    
    if (nombre) nombre.value = '';
    if (stock) stock.value = '';
    if (precioCompra) precioCompra.value = '';
    if (precioVenta) precioVenta.value = '';
    if (categoria) categoria.value = '';
    if (descripcion) descripcion.value = '';
    if (imagen) imagen.value = '';
    if (previewContainer) previewContainer.style.display = 'none';
    if (preview) preview.src = '';
}

/* =======================
   MOSTRAR ERROR
======================= */
function mostrarError(mensaje, tipo = 'error') {
    const elemento = document.getElementById('mensajeError');
    if (elemento) {
        elemento.textContent = mensaje;
        elemento.style.color = tipo === 'success' ? '#28a745' : '#dc3545';
        elemento.style.display = 'block';
        elemento.style.padding = '12px';
        elemento.style.borderRadius = '8px';
        elemento.style.backgroundColor = tipo === 'success' ? '#d4edda' : '#f8d7da';
        elemento.style.border = tipo === 'success' ? '1px solid #c3e6cb' : '1px solid #f5c6cb';
        elemento.style.marginTop = '15px';
        
        setTimeout(() => {
            elemento.style.display = 'none';
        }, 4000);
    } else {
        alert(mensaje);
    }
}

/* =======================
   MOSTRAR MENSAJE FLOTANTE
======================= */
function mostrarMensaje(mensaje, tipo = 'info') {
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = `mensaje-flotante mensaje-${tipo}`;
    
    let icono = 'fa-info-circle';
    if (tipo === 'success') icono = 'fa-check-circle';
    if (tipo === 'error') icono = 'fa-exclamation-circle';
    if (tipo === 'warning') icono = 'fa-exclamation-triangle';
    
    mensajeDiv.innerHTML = `
        <i class="fa-solid ${icono}"></i>
        <span>${mensaje}</span>
    `;
    
    mensajeDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${tipo === 'success' ? '#4caf50' : tipo === 'error' ? '#f44336' : tipo === 'warning' ? '#ff9800' : '#2196f3'};
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideInRight 0.3s;
    `;
    
    document.body.appendChild(mensajeDiv);
    
    setTimeout(() => {
        mensajeDiv.style.animation = 'slideOutRight 0.3s';
        setTimeout(() => mensajeDiv.remove(), 300);
    }, 3000);
}

/* =======================
   CARGAR INVENTARIO
======================= */
async function cargarInventario() {
    await iniciarFirebase();
    
    try {
        const { ref, get } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        const snapshot = await get(ref(db, 'inventario'));
        const tbody = document.getElementById('tablaInventario');
        
        if (!tbody) return;
        
        if (!snapshot.exists()) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 40px;">No hay productos en el inventario</td</tr>';
            return;
        }
        
        let html = '';
        const productos = snapshot.val();
        let totalValorInventario = 0;
        
        for (const key in productos) {
            const p = productos[key];
            
            const imagenSrc = p.imagenUrl && (p.imagenUrl.startsWith('http://') || p.imagenUrl.startsWith('https://')) 
                ? p.imagenUrl 
                : 'https://via.placeholder.com/100x100?text=Sin+Imagen';
            
            const valorTotal = p.precioCompra * p.stock;
            totalValorInventario += valorTotal;
            
            let stockClass = 'stock-alto';
            if (p.stock <= 5) stockClass = 'stock-bajo';
            else if (p.stock <= 10) stockClass = 'stock-medio';
            
            html += `
                <tr>
                    <td><span class="id-producto">${p.id || 'N/A'}</span></td>
                    <td>
                        <img src="${imagenSrc}" 
                             alt="${p.nombre || 'Producto'}" 
                             class="img-producto"
                             style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px;"
                             onerror="this.src='https://via.placeholder.com/100x100?text=Error'">
                    </td>
                    <td>
                        <strong>${p.nombre || 'Sin nombre'}</strong>
                        ${p.descripcion ? `<br><small style="color:#666;">${p.descripcion}</small>` : ''}
                    </td>
                    <td>${p.categoria || 'Sin categoría'}</td>
                    <td>
                        <span class="stock-badge ${stockClass}">
                            ${p.stock || 0} unidades
                        </span>
                    </td>
                    <td>$${(p.precioCompra || 0).toFixed(2)}</td>
                    <td>$${(p.precioVenta || 0).toFixed(2)}</td>
                    <td class="ganancia">$${(p.gananciaUnidad || 0).toFixed(2)}</td>
                    <td>$${valorTotal.toFixed(2)}</td>
                    <td>
                        <div class="acciones-btn">
                            <button class="btn-editar" onclick="editarProducto('${key}', '${p.id}')" title="Editar">
                                <i class="fa-solid fa-edit"></i>
                            </button>
                            <button class="btn-etiqueta" onclick="abrirModalEtiquetas('${key}', '${p.id}')" title="Generar Etiquetas">
                                <i class="fa-solid fa-tag"></i>
                            </button>
                            <button class="btn-eliminar" onclick="eliminarProducto('${key}', '${p.id}')" title="Eliminar">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }
        
        html += `
            <tr style="background: linear-gradient(45deg, #f8f9fa, #e9ecef); font-weight: bold;">
                <td colspan="8" style="text-align: right; font-size: 16px;">Valor Total del Inventario:</td>
                <td style="font-size: 16px; color: #7f00ff;">$${totalValorInventario.toFixed(2)}</td>
                <td></td>
            </tr>
        `;
        
        tbody.innerHTML = html;
    } catch (error) {
        console.error('Error al cargar inventario:', error);
        const tbody = document.getElementById('tablaInventario');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="10" style="color: #dc3545; text-align: center; padding: 40px;">Error al cargar inventario. Verifique su conexión.</td></tr>';
        }
    }
}

/* =======================
   ELIMINAR PRODUCTO
======================= */
async function eliminarProducto(key, idProducto) {
    if (!confirm('¿Está seguro de eliminar este producto?')) return;
    
    await iniciarFirebase();
    
    try {
        const { ref, remove } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        await remove(ref(db, `inventario/${key}`));
        
        await cargarInventario();
        mostrarError('✅ Producto eliminado exitosamente', 'success');
    } catch (error) {
        console.error('Error al eliminar:', error);
        mostrarError('❌ Error al eliminar producto');
    }
}

/* =======================
   EDITAR PRODUCTO
======================= */
async function editarProducto(key, idProducto) {
    await iniciarFirebase();
    
    try {
        const { ref, get } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        const snapshot = await get(ref(db, `inventario/${key}`));
        if (!snapshot.exists()) {
            mostrarError('Producto no encontrado');
            return;
        }
        
        const producto = snapshot.val();
        
        const idInput = document.getElementById('idProducto');
        const nombreInput = document.getElementById('nombreProducto');
        const stockInput = document.getElementById('stockProducto');
        const precioCompraInput = document.getElementById('precioCompra');
        const precioVentaInput = document.getElementById('precioVenta');
        const categoriaSelect = document.getElementById('categoriaProducto');
        const descripcionTextarea = document.getElementById('descripcionProducto');
        const imagenInput = document.getElementById('imagenProducto');
        const preview = document.getElementById('previewImagen');
        const previewContainer = document.getElementById('previewContainer');
        
        if (idInput) idInput.value = producto.id || '';
        if (nombreInput) nombreInput.value = producto.nombre || '';
        if (stockInput) stockInput.value = producto.stock || 0;
        if (precioCompraInput) precioCompraInput.value = producto.precioCompra || 0;
        if (precioVentaInput) precioVentaInput.value = producto.precioVenta || 0;
        if (categoriaSelect) categoriaSelect.value = producto.categoria || '';
        if (descripcionTextarea) descripcionTextarea.value = producto.descripcion || '';
        
        const imagenUrl = producto.imagenUrl || '';
        if (imagenInput && imagenUrl) {
            imagenInput.value = imagenUrl;
            if (preview && previewContainer && imagenUrl && imagenUrl !== 'https://via.placeholder.com/100x100?text=Sin+Imagen') {
                preview.src = imagenUrl;
                previewContainer.style.display = 'block';
            }
        }
        
        const boton = document.querySelector('.btn-agregar');
        if (boton) {
            boton.innerHTML = '<i class="fa-solid fa-save"></i> Actualizar Producto';
            boton.onclick = async function() {
                await actualizarProducto(key, idProducto);
            };
        }
        
        const form = document.querySelector('.form-inventario');
        if (form) form.scrollIntoView({behavior: 'smooth'});
        
        mostrarError('📝 Modo edición: Edite los campos y haga clic en Actualizar', 'success');
        
    } catch (error) {
        console.error('Error al cargar para editar:', error);
        mostrarError('❌ Error al cargar producto para editar');
    }
}

/* =======================
   ACTUALIZAR PRODUCTO
======================= */
async function actualizarProducto(key, idProducto) {
    await iniciarFirebase();
    
    try {
        const { ref, update } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        const nombre = document.getElementById('nombreProducto')?.value?.trim();
        const stock = parseInt(document.getElementById('stockProducto')?.value);
        const precioCompra = parseFloat(document.getElementById('precioCompra')?.value);
        const precioVenta = parseFloat(document.getElementById('precioVenta')?.value);
        const categoria = document.getElementById('categoriaProducto')?.value;
        const descripcion = document.getElementById('descripcionProducto')?.value;
        const imagenUrl = document.getElementById('imagenProducto')?.value?.trim();
        
        if (!nombre || isNaN(stock) || stock < 0 || 
            isNaN(precioCompra) || precioCompra < 0 || 
            isNaN(precioVenta) || precioVenta < 0) {
            mostrarError('Por favor complete todos los campos obligatorios (*) correctamente');
            return;
        }
        
        const gananciaUnidad = precioVenta - precioCompra;
        const valorTotal = precioCompra * stock;
        
        const productoActualizado = {
            nombre,
            stock,
            precioCompra,
            precioVenta,
            gananciaUnidad,
            valorTotal,
            categoria: categoria || '',
            descripcion: descripcion || '',
            imagenUrl: (imagenUrl && (imagenUrl.startsWith('http://') || imagenUrl.startsWith('https://'))) ? imagenUrl : null,
            fechaActualizado: new Date().toISOString(),
            actualizadoPor: sessionStorage.getItem('nombreUsuario') || 'Admin'
        };
        
        await update(ref(db, `inventario/${key}`), productoActualizado);
        
        const boton = document.querySelector('.btn-agregar');
        if (boton) {
            boton.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar Producto';
            boton.onclick = agregarProducto;
        }
        
        limpiarFormulario();
        
        const idInput = document.getElementById('idProducto');
        if (idInput) idInput.value = generarIdProducto();
        
        await cargarInventario();
        mostrarError('✅ Producto actualizado exitosamente', 'success');
    } catch (error) {
        console.error('Error al actualizar:', error);
        mostrarError('❌ Error al actualizar producto');
    }
}

// ================= FUNCIONES PARA ETIQUETAS =================

/* =======================
   ABRIR MODAL DE ETIQUETAS
======================= */
async function abrirModalEtiquetas(key, idProducto) {
    await iniciarFirebase();
    
    try {
        const { ref, get } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        const snapshot = await get(ref(db, `inventario/${key}`));
        if (!snapshot.exists()) {
            mostrarError('Producto no encontrado');
            return;
        }
        
        productoSeleccionadoEtiqueta = snapshot.val();
        productoSeleccionadoEtiqueta.firebaseKey = key;
        
        const imagenUrl = (productoSeleccionadoEtiqueta.imagenUrl && 
                          (productoSeleccionadoEtiqueta.imagenUrl.startsWith('http://') || 
                           productoSeleccionadoEtiqueta.imagenUrl.startsWith('https://'))) 
            ? productoSeleccionadoEtiqueta.imagenUrl 
            : 'https://via.placeholder.com/100x100?text=Sin+Imagen';
        
        const productoInfo = document.getElementById('productoEtiquetaInfo');
        if (productoInfo) {
            productoInfo.innerHTML = `
                <div style="display: flex; gap: 15px; align-items: center; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 12px;">
                    <img src="${imagenUrl}" 
                         alt="${productoSeleccionadoEtiqueta.nombre || 'Producto'}" 
                         style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; border: 2px solid #7f00ff;"
                         onerror="this.src='https://via.placeholder.com/100x100?text=Sin+Imagen'">
                    <div>
                        <h4 style="margin: 0 0 5px 0; color: #16213e; font-size: 18px;">${productoSeleccionadoEtiqueta.nombre || 'Producto'}</h4>
                        <p style="margin: 0; color: #666; font-size: 13px;">
                            <span style="background: #f0f0f0; padding: 4px 8px; border-radius: 4px; font-family: monospace;">${productoSeleccionadoEtiqueta.id || 'N/A'}</span>
                        </p>
                        <p style="margin: 8px 0 0 0; font-weight: bold; color: #4caf50; font-size: 16px;">
                            Precio: $${(productoSeleccionadoEtiqueta.precioVenta || 0).toFixed(2)}
                        </p>
                    </div>
                </div>
            `;
        }
        
        const cantidadInput = document.getElementById('cantidadEtiquetas');
        if (cantidadInput) cantidadInput.value = 1;
        
        const incluirNombre = document.getElementById('incluirNombre');
        const incluirId = document.getElementById('incluirId');
        const incluirPrecio = document.getElementById('incluirPrecio');
        const incluirLogo = document.getElementById('incluirLogo');
        
        if (incluirNombre) incluirNombre.checked = true;
        if (incluirId) incluirId.checked = true;
        if (incluirPrecio) incluirPrecio.checked = true;
        if (incluirLogo) incluirLogo.checked = true;
        
        const modal = document.getElementById('modalEtiquetas');
        const overlay = document.getElementById('overlay');
        
        if (modal) {
            modal.classList.remove('hidden');
            if (overlay) overlay.classList.add('active');
        }
        
    } catch (error) {
        console.error('Error al abrir modal de etiquetas:', error);
        mostrarError('❌ Error al cargar producto para etiquetas');
    }
}

/* =======================
   CERRAR MODAL DE ETIQUETAS
======================= */
function cerrarModalEtiquetas() {
    const modal = document.getElementById('modalEtiquetas');
    const overlay = document.getElementById('overlay');
    
    if (modal) modal.classList.add('hidden');
    if (overlay) overlay.classList.remove('active');
    productoSeleccionadoEtiqueta = null;
}

/* =======================
   GENERAR ETIQUETAS PDF
======================= */
async function generarEtiquetas() {
    if (!productoSeleccionadoEtiqueta) {
        mostrarError('No hay producto seleccionado');
        return;
    }
    
    const cantidadInput = document.getElementById('cantidadEtiquetas');
    const cantidad = parseInt(cantidadInput?.value) || 1;
    
    if (cantidad < 1 || cantidad > 100) {
        mostrarError('La cantidad debe ser entre 1 y 100');
        return;
    }
    
    const incluirNombre = document.getElementById('incluirNombre')?.checked || false;
    const incluirId = document.getElementById('incluirId')?.checked || false;
    const incluirPrecio = document.getElementById('incluirPrecio')?.checked || false;
    const incluirLogo = document.getElementById('incluirLogo')?.checked || false;
    
    try {
        if (typeof window.jspdf === 'undefined') {
            await loadJsPDF();
        }
        
        const { jsPDF } = window.jspdf;
        
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        
        const marginLeft = 5;
        const marginTop = 5;
        const labelWidth = 50;
        const labelHeight = 30;
        const labelsPerRow = 3;
        const labelsPerColumn = 9;
        
        let currentLabel = 0;
        
        for (let i = 0; i < cantidad; i++) {
            const row = Math.floor(currentLabel / labelsPerRow);
            const col = currentLabel % labelsPerRow;
            
            const x = marginLeft + (col * (labelWidth + marginLeft));
            const y = marginTop + (row * (labelHeight + marginTop / 2));
            
            if (row >= labelsPerColumn) {
                doc.addPage();
                currentLabel = 0;
                const newRow = Math.floor(currentLabel / labelsPerRow);
                const newCol = currentLabel % labelsPerRow;
                const newX = marginLeft + (newCol * (labelWidth + marginLeft));
                const newY = marginTop + (newRow * (labelHeight + marginTop / 2));
                
                await dibujarEtiqueta(doc, newX, newY, labelWidth, labelHeight, 
                              incluirNombre, incluirId, incluirPrecio, incluirLogo);
            } else {
                await dibujarEtiqueta(doc, x, y, labelWidth, labelHeight, 
                              incluirNombre, incluirId, incluirPrecio, incluirLogo);
            }
            
            currentLabel++;
        }
        
        const nombreArchivo = `etiquetas_${productoSeleccionadoEtiqueta.nombre || 'producto'}_${Date.now()}.pdf`
            .replace(/[^a-z0-9_.-]/gi, '_')
            .toLowerCase();
        
        doc.save(nombreArchivo);
        cerrarModalEtiquetas();
        mostrarError(`✅ ${cantidad} etiqueta(s) generada(s) exitosamente`, 'success');
        
    } catch (error) {
        console.error('Error generando etiquetas:', error);
        mostrarError('❌ Error al generar etiquetas: ' + error.message);
    }
}

/* =======================
   DIBUJAR ETIQUETA INDIVIDUAL
======================= */
async function dibujarEtiqueta(doc, x, y, width, height, 
                              incluirNombre, incluirId, incluirPrecio, incluirLogo) {
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    doc.rect(x, y, width, height);
    
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.1);
    doc.line(x, y + height - 8, x + width, y + height - 8);
    
    let yOffset = y + 5;
    
    if (incluirLogo) {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(127, 0, 255);
        doc.text('WJS', x + width / 2, yOffset, { align: 'center' });
        
        doc.setFontSize(6);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('Impresiones', x + width / 2, yOffset + 3, { align: 'center' });
        
        yOffset += 7;
    }
    
    if (incluirNombre) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        
        let nombre = productoSeleccionadoEtiqueta.nombre || 'Producto';
        
        if (nombre.length > 18) {
            nombre = nombre.substring(0, 16) + '...';
        }
        
        doc.text(nombre, x + width / 2, yOffset, { align: 'center' });
        yOffset += 5;
    }
    
    if (incluirId) {
        doc.setFontSize(6);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        
        let id = productoSeleccionadoEtiqueta.id || 'N/A';
        
        if (id.length > 20) {
            id = id.substring(0, 18) + '...';
        }
        
        doc.text(id, x + width / 2, yOffset, { align: 'center' });
        yOffset += 2;
    }
    
    try {
        if (typeof JsBarcode !== 'undefined') {
            const canvas = document.createElement('canvas');
            canvas.width = 150;
            canvas.height = 40;
            
            JsBarcode(canvas, productoSeleccionadoEtiqueta.id || '000000', {
                format: "CODE128",
                width: 1.2,
                height: 25,
                displayValue: false,
                fontSize: 0,
                margin: 0,
                background: "transparent"
            });
            
            const barcodeData = canvas.toDataURL('image/png');
            
            const barcodeWidth = 38;
            const barcodeHeight = 10;
            const barcodeX = x + (width - barcodeWidth) / 2;
            const barcodeY = y + 16;
            
            doc.addImage(barcodeData, 'PNG', barcodeX, barcodeY, barcodeWidth, barcodeHeight);
            yOffset += 8;
        }
    } catch (e) {
        console.warn('Error generando código de barras:', e);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(productoSeleccionadoEtiqueta.id || 'N/A', x + width / 2, y + 22, { align: 'center' });
        yOffset += 4;
    }
    
    if (incluirPrecio) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(76, 175, 80);
        
        const precio = productoSeleccionadoEtiqueta.precioVenta || 0;
        const precioFormateado = `RD$ ${precio.toFixed(2)}`;
        
        doc.text(precioFormateado, x + width - 4, y + height - 3, { align: 'right' });
    }
    
    if (productoSeleccionadoEtiqueta.stock !== undefined) {
        doc.setFontSize(5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(150, 150, 150);
        doc.text(`Stock: ${productoSeleccionadoEtiqueta.stock}`, x + 3, y + height - 3);
    }
}

/* =======================
   CARGAR JSPDF
======================= */
async function loadJsPDF() {
    return new Promise((resolve, reject) => {
        if (window.jspdf) {
            resolve(window.jspdf);
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => {
            if (typeof JsBarcode === 'undefined') {
                const barcodeScript = document.createElement('script');
                barcodeScript.src = 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js';
                barcodeScript.onload = () => resolve(window.jspdf);
                barcodeScript.onerror = reject;
                document.head.appendChild(barcodeScript);
            } else {
                resolve(window.jspdf);
            }
        };
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// ================= FUNCIONES DE NOTIFICACIONES =================

/* =======================
   INICIAR ESCUCHA DE PEDIDOS
======================= */
async function iniciarEscuchaPedidos() {
    await iniciarFirebase();
    
    try {
        const { ref, onValue } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js");
        
        if (pedidosListener) {
            pedidosListener();
        }
        
        const pedidosRef = ref(db, 'pedidosPendientes');
        
        pedidosListener = onValue(pedidosRef, (snapshot) => {
            pedidosPendientes = [];
            
            if (snapshot.exists()) {
                const pedidosData = snapshot.val();
                
                for (const key in pedidosData) {
                    const pedido = pedidosData[key];
                    if (pedido.estado !== 'completado' && pedido.estado !== 'entregado') {
                        pedidosPendientes.push({
                            firebaseKey: key,
                            id: key,
                            ...pedido
                        });
                    }
                }
            }
            
            actualizarBadgePedidos();
            generarNotificacionesPedidos();
            
            const resumenPedidos = document.getElementById('resumenPedidos');
            if (resumenPedidos) {
                resumenPedidos.textContent = `${pedidosPendientes.length} pedidos pendientes`;
            }
        });
    } catch (error) {
        console.error('Error al iniciar escucha de pedidos:', error);
    }
}

/* =======================
   ACTUALIZAR BADGE DE PEDIDOS
======================= */
function actualizarBadgePedidos() {
    const badge = document.getElementById('pedidosBadge');
    if (badge) {
        const cantidad = pedidosPendientes.length;
        badge.textContent = cantidad;
        badge.style.display = cantidad > 0 ? 'inline-block' : 'none';
    }
}

/* =======================
   GENERAR NOTIFICACIONES DE PEDIDOS
======================= */
function generarNotificacionesPedidos() {
    try {
        const notificacionesGuardadas = JSON.parse(localStorage.getItem('notificacionesLeidas') || '[]');
        const nuevasNotificaciones = [];
        
        pedidosPendientes.forEach(pedido => {
            const notificacionId = `pedido_${pedido.firebaseKey}`;
            
            if (!notificacionesGuardadas.includes(notificacionId)) {
                let titulo = 'Nuevo pedido';
                let mensaje = '';
                
                if (pedido.estado === 'recibido') {
                    titulo = '🆕 Pedido Recibido';
                    mensaje = `Nuevo pedido #${pedido.firebaseKey?.substring(0, 6) || 'N/A'} de ${pedido.cliente?.nombre || 'Cliente'}`;
                } else if (pedido.estado === 'proceso') {
                    titulo = '⚙️ Pedido en Proceso';
                    mensaje = `El pedido #${pedido.firebaseKey?.substring(0, 6) || 'N/A'} está siendo procesado`;
                } else if (pedido.estado === 'disponible') {
                    titulo = '✅ Pedido Disponible';
                    mensaje = `El pedido #${pedido.firebaseKey?.substring(0, 6) || 'N/A'} está listo para entrega`;
                }
                
                nuevasNotificaciones.push({
                    id: notificacionId,
                    titulo: titulo,
                    mensaje: mensaje,
                    tiempo: new Date().toISOString(),
                    leida: false,
                    pedidoId: pedido.firebaseKey
                });
            }
        });
        
        if (nuevasNotificaciones.length > 0) {
            notificaciones = [...nuevasNotificaciones, ...notificaciones].slice(0, 20);
            notificacionesNoLeidas = notificaciones.filter(n => !n.leida).length;
            actualizarBadgeNotificaciones();
            mostrarNotificacionToast(nuevasNotificaciones[0]);
        }
    } catch (error) {
        console.error('Error generando notificaciones:', error);
    }
}

/* =======================
   MOSTRAR NOTIFICACIÓN TOAST
======================= */
function mostrarNotificacionToast(notificacion) {
    const toast = document.createElement('div');
    toast.className = 'notificacion-toast';
    toast.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fa-solid fa-bell" style="color: #7f00ff; font-size: 20px;"></i>
            <div style="flex: 1;">
                <strong style="display: block; margin-bottom: 3px;">${notificacion.titulo}</strong>
                <span style="font-size: 12px; color: #666;">${notificacion.mensaje}</span>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; cursor: pointer; padding: 5px;">
                <i class="fa-solid fa-times" style="color: #999; font-size: 16px;"></i>
            </button>
        </div>
    `;
    
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: white;
        padding: 15px 20px;
        border-radius: 12px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: slideInRight 0.3s;
        border-left: 4px solid #7f00ff;
        max-width: 350px;
        width: calc(100% - 40px);
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

/* =======================
   ACTUALIZAR BADGE DE NOTIFICACIONES
======================= */
function actualizarBadgeNotificaciones() {
    const badge = document.getElementById('notificacionBadge');
    if (badge) {
        badge.textContent = notificacionesNoLeidas;
        badge.style.display = notificacionesNoLeidas > 0 ? 'flex' : 'none';
    }
}

/* =======================
   TOGGLE NOTIFICACIONES
======================= */
function toggleNotificaciones() {
    const panel = document.getElementById('notificacionesPanel');
    const overlay = document.getElementById('overlay');
    
    if (panel) {
        panel.classList.toggle('hidden');
        if (overlay) overlay.classList.toggle('active');
        
        if (!panel.classList.contains('hidden')) {
            renderizarNotificaciones();
        }
    }
}

/* =======================
   RENDERIZAR NOTIFICACIONES
======================= */
function renderizarNotificaciones() {
    const lista = document.getElementById('notificacionesLista');
    if (!lista) return;
    
    if (notificaciones.length === 0) {
        lista.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: #999;">
                <i class="fa-regular fa-bell-slash" style="font-size: 48px; margin-bottom: 15px; color: #ddd;"></i>
                <p style="margin: 0; font-size: 16px;">No hay notificaciones nuevas</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    notificaciones.slice(0, 10).forEach(notif => {
        const tiempo = calcularTiempoRelativo(notif.tiempo);
        const claseNuevo = !notif.leida ? 'nuevo' : '';
        
        html += `
            <div class="notificacion-item ${claseNuevo}" data-id="${notif.id}" style="border-bottom: 1px solid #f0f0f0; padding: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 5px;">
                    <strong style="color: ${!notif.leida ? '#7f00ff' : '#666'};">${notif.titulo}</strong>
                    <span style="font-size: 11px; color: #999;">${tiempo}</span>
                </div>
                <div style="font-size: 13px; color: #666; margin-bottom: 10px;">${notif.mensaje}</div>
                ${notif.pedidoId ? `
                    <button onclick="cargarPedidoYNotificacion('${notif.pedidoId}')" 
                            style="background: none; border: 1px solid #7f00ff; color: #7f00ff; padding: 5px 12px; border-radius: 20px; font-size: 11px; cursor: pointer; transition: all 0.3s;">
                        Ver pedido
                    </button>
                    <button onclick="prepararWhatsAppPedido('${notif.pedidoId}')" style="background:#e9f9ef;border:1px solid #c5efd3;color:#168349;padding:5px 12px;border-radius:20px;font-size:11px;cursor:pointer;margin-left:5px"><i class="fa-brands fa-whatsapp"></i> Avisar al cliente</button>
                ` : ''}
            </div>
        `;
    });
    
    lista.innerHTML = html;
}

/* =======================
   CALCULAR TIEMPO RELATIVO
======================= */
function calcularTiempoRelativo(fechaISO) {
    try {
        const fecha = new Date(fechaISO);
        const ahora = new Date();
        const diferencia = Math.floor((ahora - fecha) / 1000);
        
        if (diferencia < 60) return 'hace un momento';
        if (diferencia < 3600) return `hace ${Math.floor(diferencia / 60)} min`;
        if (diferencia < 86400) return `hace ${Math.floor(diferencia / 3600)} h`;
        if (diferencia < 2592000) return `hace ${Math.floor(diferencia / 86400)} d`;
        return fecha.toLocaleDateString('es-DO');
    } catch (e) {
        return 'fecha desconocida';
    }
}

/* =======================
   MARCAR TODAS LEÍDAS
======================= */
function marcarTodasLeidas() {
    notificaciones.forEach(n => n.leida = true);
    notificacionesNoLeidas = 0;
    actualizarBadgeNotificaciones();
    
    const leidas = notificaciones.map(n => n.id);
    localStorage.setItem('notificacionesLeidas', JSON.stringify(leidas));
    
    renderizarNotificaciones();
    mostrarMensaje('Todas las notificaciones marcadas como leídas', 'success');
}

/* =======================
   CARGAR PEDIDO DESDE NOTIFICACIÓN
======================= */
function cargarPedidoYNotificacion(pedidoId) {
    cargar('pedidos');
    
    setTimeout(() => {
        const notificacion = notificaciones.find(n => n.pedidoId === pedidoId);
        if (notificacion) {
            notificacion.leida = true;
            actualizarBadgeNotificaciones();
            renderizarNotificaciones();
        }
        
        toggleNotificaciones();
    }, 500);
}

function prepararWhatsAppPedido(pedidoId) {
    const pedido = pedidosPendientes.find(p => p.firebaseKey === pedidoId);
    if (!pedido) return alert('No se encontró el pedido.');
    abrirCentroWhatsApp();
    const cliente = pedido.cliente || {};
    const numero = cliente.whatsapp || cliente.telefono || pedido.whatsapp || pedido.telefono || '';
    if (numero) document.getElementById('waTelefono').value = numero;
    const nombre = cliente.nombre || pedido.clienteNombre || 'cliente';
    document.getElementById('waMensaje').value = `Hola ${nombre}, te escribimos de Impresiones WJS sobre tu pedido #${String(pedidoId).slice(0,8)}. Su estado actual es: ${pedido.estado || 'pendiente'}.`;
}

/* =======================
   CERRAR TODOS LOS MODALES
======================= */
function cerrarTodosModales() {
    cerrarModalEtiquetas();
    
    const notificacionesPanel = document.getElementById('notificacionesPanel');
    if (notificacionesPanel) notificacionesPanel.classList.add('hidden');
    
    const overlay = document.getElementById('overlay');
    if (overlay) overlay.classList.remove('active');
}

// ================= SERVICIOS EXTERNOS =================

const urls = {
    basico: "https://certificado.ministeriodeeducacion.gob.do/",
    infotep: "https://servicios.infotep.gob.do/Certificados/",
    conducta: "https://portal.servicios.pgr.gob.do/certificadonoantecedentespenales/visualizarcnap/",
    google: "https://accounts.google.com/signup",
    apple: "https://appleid.apple.com/account",
    facebook: "https://www.facebook.com/r.php",
    instagram: "https://www.instagram.com/accounts/emailsignup/",
    tiktok: "https://www.tiktok.com/signup"
};

function abrirServicio(tipo) {
    const url = urls[tipo];
    if (!url) {
        mostrarMensaje('No encontramos la dirección de este servicio.', 'error');
        return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
}

function abrirCuenta(tipo) {
    const url = urls[tipo];
    if (!url) {
        mostrarMensaje('No encontramos la dirección de esta plataforma.', 'error');
        return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
}

function abrirIframe(tipo) {
    const url = urls[tipo];
    const cards = document.querySelector(".cards");
    const visor = document.getElementById("visor");
    const frame = document.getElementById("frame");
    
    if (cards) cards.style.display = "none";
    if (visor) visor.classList.remove("hidden");
    if (frame) frame.src = url;
}

function volverServicios() {
    cerrarIframe();
}

function volverCuentas() {
    cerrarIframe();
}

function cerrarIframe() {
    const frame = document.getElementById("frame");
    const visor = document.getElementById("visor");
    const cards = document.querySelector(".cards");
    
    if (frame) frame.src = "";
    if (visor) visor.classList.add("hidden");
    if (cards) cards.style.display = "grid";
}

// ================= INICIALIZACIÓN =================
window.onload = async function() {
    console.log('Inicializando panel administrativo...');
    
    // 🟢 IMPORTANTE: Inicializar el menú PRIMERO
    inicializarMenu();
    
    actualizarFecha();
    setInterval(actualizarFecha, 60000);
    
    const nombre = sessionStorage.getItem('nombreUsuario') || 'Usuario';
    const rol = sessionStorage.getItem('rolUsuario') || 'Administrador';
    
    const nombreElement = document.getElementById('nombreUsuario');
    const rolElement = document.getElementById('rolUsuario');
    const avatarImg = document.getElementById('avatarImg');
    const bienvenida = document.getElementById('bienvenida');
    
    if (nombreElement) nombreElement.textContent = nombre;
    if (rolElement) rolElement.textContent = rol;
    if (bienvenida) bienvenida.innerHTML = `Bienvenido <span style="color:#7f00ff">${nombre}</span> 👋`;
    
    if (avatarImg) {
        avatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(nombre)}&background=7f00ff&color=fff&size=100`;
        avatarImg.onerror = function() {
            this.src = 'https://ui-avatars.com/api/?name=Usuario&background=7f00ff&color=fff&size=100';
        };
    }
    
    await iniciarFirebase();
    await iniciarEscuchaPedidos();
    
    if (typeof cargar === 'function') {
        cargar('inicio');
    }
    
    console.log('Panel administrativo inicializado correctamente');
};

// ================= EXPORTAR FUNCIONES GLOBALES =================
window.toggleMenu = toggleMenu;
window.salir = salir;
window.cargar = cargar;
window.generarIdProducto = generarIdProducto;
window.agregarProducto = agregarProducto;
window.cargarInventario = cargarInventario;
window.eliminarProducto = eliminarProducto;
window.editarProducto = editarProducto;
window.abrirModalEtiquetas = abrirModalEtiquetas;
window.cerrarModalEtiquetas = cerrarModalEtiquetas;
window.generarEtiquetas = generarEtiquetas;
window.abrirServicio = abrirServicio;
window.abrirCuenta = abrirCuenta;
window.volverServicios = volverServicios;
window.volverCuentas = volverCuentas;
window.toggleNotificaciones = toggleNotificaciones;
window.marcarTodasLeidas = marcarTodasLeidas;
window.cargarPedidoYNotificacion = cargarPedidoYNotificacion;
window.cerrarTodosModales = cerrarTodosModales;
window.mostrarError = mostrarError;
window.mostrarMensaje = mostrarMensaje;
window.eliminarImagenPrevisualizacion = eliminarImagenPrevisualizacion;
