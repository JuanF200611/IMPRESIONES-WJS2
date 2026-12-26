// js/app-curriculum.js

// 1. Configuración de Firebase
var firebaseConfig = { 
    apiKey: "AIzaSyC9-5mcCjKBKqxoofErdVZvxu9EotmyBjQ", 
    authDomain: "papeleriawjs-500ef.firebaseapp.com", 
    databaseURL: "https://papeleriawjs-500ef-default-rtdb.firebaseio.com", 
    projectId: "papeleriawjs-500ef", 
    storageBucket: "papeleriawjs-500ef.firebasestorage.app", 
    messagingSenderId: "928945093419", 
    appId: "1:928945093419:web:7ec6866851f853bca1a36e" 
};
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
var database = firebase.database();

const GROQ_API_KEY = ""; 
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

var fotoBase64 = null;
var plantillaActual = plantillas[0]; 
var cvGeneradoHTML = '';
var anexosBase64 = { cedulaFrente: null, cedulaAtras: null, certificados: [] };
var cvEditandoId = null; 
var todosLosCvs = []; 
var listenerCurriculums = null;

document.getElementById('cv-plantilla-nombre').value = plantillaActual.nombre;
agregarExperiencia(); agregarEducacion(); agregarCurso(); agregarReferencia();

// ==========================================
// NAVEGACIÓN
// ==========================================
function cambiarVista(v) {
    document.querySelectorAll('.vista').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.submenu button').forEach(el => el.classList.remove('active'));
    document.getElementById('vista-' + v).classList.add('active');
    document.getElementById('tab-' + v).classList.add('active');
    if(v === 'guardados') cargarGuardados();
}

function cerrarModal() {
    document.getElementById('modalGaleria').classList.remove('show');
    document.getElementById('modalDocs').classList.remove('show');
}
function abrirModalDocs() { document.getElementById('modalDocs').classList.add('show'); }

async function inicializarVinculoCliente() {
    const select = document.getElementById('cv-cliente-link');
    if (!select) return;
    try {
        const snapshot = await database.ref('usuarios/clientes').once('value');
        if (!snapshot.exists()) return;
        snapshot.forEach(child => {
            const cliente = child.val() || {};
            const option = document.createElement('option');
            option.value = child.key;
            option.textContent = `${cliente.nombre || child.key}${cliente.cedula ? ` · ${cliente.cedula}` : ''}`;
            option.dataset.nombre = cliente.nombre || '';
            option.dataset.cedula = cliente.cedula || cliente.identificacion || '';
            select.appendChild(option);
        });
    } catch (error) { console.warn('No se cargó la lista de clientes para vincular:', error); }
}

function vincularClienteSeleccionado() {
    const option = document.getElementById('cv-cliente-link')?.selectedOptions[0];
    if (!option?.value) return;
    const idInput = document.getElementById('cv-id');
    const nombreInput = document.getElementById('cv-nombre');
    if (option.dataset.cedula && !idInput.value) idInput.value = option.dataset.cedula;
    if (option.dataset.nombre && !nombreInput.value) nombreInput.value = option.dataset.nombre;
    generarPreview();
}

// ==========================================
// MANEJO DE DOCUMENTOS (CÉDULA Y CERTIFICADOS)
// ==========================================

function cargarAnexo(event, key, previewId) {
    var file = event.target.files[0];
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function(ev) {
        anexosBase64[key] = ev.target.result;

        var img = document.getElementById(previewId);
        img.src = ev.target.result;
        img.style.display = 'block';

        var boxId = 'box-' + previewId.replace('preview-', '');
        var box = document.getElementById(boxId);
        if (box) box.classList.add('has-img');

        generarPreview();
    };
    reader.readAsDataURL(file);
}

function eliminarAnexo(event, key, previewId, btnId, boxId, iconId, textId) {
    if (event) event.stopPropagation();

    anexosBase64[key] = null;

    var img = document.getElementById(previewId);
    if (img) { img.src = ''; img.style.display = 'none'; }

    var btn = document.getElementById(btnId);
    if (btn) btn.style.display = 'none';

    var box = document.getElementById(boxId);
    if (box) box.classList.remove('has-img');

    var icon = document.getElementById(iconId);
    if (icon) icon.style.display = 'block';

    var text = document.getElementById(textId);
    if (text) text.style.display = 'block';

    var inputId = 'doc-' + (key === 'cedulaFrente' ? 'cedula-frente' : 'cedula-atras');
    var input = document.getElementById(inputId);
    if (input) input.value = '';

    generarPreview();
}

function cargarCertificados(event) {
    var files = event.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(function(file) {
        var reader = new FileReader();
        reader.onload = (function(f) {
            return function(ev) {
                var url = ev.target.result;
                anexosBase64.certificados.push(url);
                agregarPreviewCertificado(url);
                generarPreview();
            };
        })(file);
        reader.readAsDataURL(file);
    });

    event.target.value = '';
}

function agregarPreviewCertificado(url) {
    var previewDiv = document.getElementById('preview-certificados');
    var wrapper = document.createElement('div');
    wrapper.className = 'cert-preview-wrapper';
    wrapper.dataset.url = url;
    wrapper.innerHTML = `
        <img src="${url}">
        <button type="button" onclick="eliminarCertificado(this)">✕</button>
    `;
    previewDiv.appendChild(wrapper);
}

function eliminarCertificado(boton) {
    var wrapper = boton.parentElement;
    var url = wrapper.dataset.url;

    var index = anexosBase64.certificados.indexOf(url);
    if (index > -1) anexosBase64.certificados.splice(index, 1);

    wrapper.remove();

    var input = document.getElementById('doc-certificados');
    if (input) input.value = '';

    generarPreview();
}

// ==========================================
// INTELIGENCIA ARTIFICIAL
// ==========================================
async function procesarConIA() {
    const texto = document.getElementById('import-texto').value.trim();
    if (!texto) return alert("Pega el texto primero.");
    if (!GROQ_API_KEY) return alert("La extracción con IA necesita una clave configurada en un servicio seguro. Puedes completar el currículum manualmente mientras se conecta ese servicio.");
    const statusSpan = document.getElementById('ia-status');
    const btnIA = document.getElementById('btn-ia');
    statusSpan.textContent = "⏳ La IA está ordenando los datos..."; statusSpan.style.color = "#0033A0"; btnIA.disabled = true;

    const prompt = `
Eres un asistente experto en recursos humanos. Recibirás un texto desordenado de un currículum. 
Tu tarea es extraer la información y devolver ÚNICAMENTE un objeto JSON válido con esta estructura exacta (sin explicaciones, sin markdown, solo el JSON):

{
  "nombre": "Nombre completo de la persona",
  "cedula": "Número de cédula o pasaporte",
  "telefono": "Número de teléfono",
  "email": "Correo electrónico",
  "direccion": "Dirección completa",
  "estadoCivil": "Soltero/Casado/etc",
  "fechaNacimiento": "Fecha de nacimiento",
  "lugarNacimiento": "Lugar de nacimiento",
  "nacionalidad": "Nacionalidad",
  "profesion": "Profesión o título",
  "perfil": "Un párrafo de perfil profesional genérico",
  "habilidades": "Habilidad1, Habilidad2",
  "experiencias": [ { "puesto": "Cargo", "empresa": "Empresa", "fecha": "Año-Año", "desc": "Funciones" } ],
  "educacion": [ { "titulo": "Título (Bachiller, Universitario)", "institucion": "Institución", "fecha": "Año" } ],
  "cursos": [ { "titulo": "Nombre del Curso (Técnico, Diplomado, etc.)", "institucion": "Institución" } ],
  "referencias": [ { "nombre": "Nombre", "tel": "Teléfono" } ]
}

REGLA ESTRICTA: 
- En "educacion" pon SOLO grados académicos formales (Bachiller, Licenciatura, Ingeniería).
- En "cursos" pon cursos cortos, técnicos, diplomados o talleres (Ej: Excel, Inglés Básico, Reparación de PC).

Texto del currículum:
"""
${texto}
"""
`;

    try {
        const response = await fetch(GROQ_URL, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${GROQ_API_KEY}` }, body: JSON.stringify({ model: "openai/gpt-oss-20b", messages: [{ role: "user", content: prompt }], temperature: 0.1, max_tokens: 2500, response_format: { type: "json_object" } }) });
        if (!response.ok) throw new Error("Error en la API");
        const data = await response.json();
        const datos = JSON.parse(data.choices[0].message.content);

        document.getElementById('cv-nombre').value = datos.nombre || '';
        document.getElementById('cv-id').value = datos.cedula || '';
        document.getElementById('cv-cedula-extra').value = datos.cedula || '';
        document.getElementById('cv-tel').value = datos.telefono || '';
        document.getElementById('cv-email').value = datos.email || '';
        document.getElementById('cv-dir').value = datos.direccion || '';
        document.getElementById('cv-estado-civil').value = datos.estadoCivil || '';
        document.getElementById('cv-fecha-nac').value = datos.fechaNacimiento || '';
        document.getElementById('cv-lugar-nac').value = datos.lugarNacimiento || '';
        document.getElementById('cv-nacionalidad').value = datos.nacionalidad || '';
        document.getElementById('cv-profesion').value = datos.profesion || '';
        document.getElementById('cv-perfil').value = datos.perfil || '';
        document.getElementById('cv-habilidades').value = datos.habilidades || '';

        document.getElementById('contenedor-experiencias').innerHTML = '';
        document.getElementById('contenedor-educacion').innerHTML = '';
        document.getElementById('contenedor-cursos').innerHTML = '';
        document.getElementById('contenedor-referencias').innerHTML = '';

        if (datos.experiencias && datos.experiencias.length > 0) datos.experiencias.forEach(exp => agregarExperiencia(exp)); else agregarExperiencia();
        if (datos.educacion && datos.educacion.length > 0) datos.educacion.forEach(edu => agregarEducacion(edu)); else agregarEducacion();
        if (datos.cursos && datos.cursos.length > 0) datos.cursos.forEach(cur => agregarCurso(cur)); else agregarCurso();
        if (datos.referencias && datos.referencias.length > 0) datos.referencias.forEach(ref => agregarReferencia(ref)); else agregarReferencia();

        statusSpan.textContent = "✅ ¡Datos ordenados con éxito!"; statusSpan.style.color = "green"; generarPreview();
    } catch (error) {
        console.error(error); statusSpan.textContent = "❌ Error al procesar."; statusSpan.style.color = "red";
    } finally { btnIA.disabled = false; }
}

// ==========================================
// GENERADOR DE VISTA PREVIA (CON OCULTAMIENTO DE VACÍOS)
// ==========================================

// ✅ Corrección 1: Función robusta para etiquetas condicionales
function reemplazarCondicionales(html, tag, valor) {
    var texto = (valor === null || valor === undefined) ? '' : String(valor);
    var tieneContenido = texto.trim() !== '' && texto.trim() !== 'undefined';

    var regexBloque = new RegExp('{{#' + tag + '}}[\\s\\S]*?{{\\/' + tag + '}}', 'g');
    var regexAbrir = new RegExp('{{#' + tag + '}}', 'g');
    var regexCerrar = new RegExp('{{\\/' + tag + '}}', 'g');

    if (tieneContenido) {
        return html.replace(regexAbrir, '').replace(regexCerrar, '');
    } else {
        return html.replace(regexBloque, '');
    }
}

function generarPreview() {
    var nombre = document.getElementById('cv-nombre').value || 'NOMBRE APELLIDO';
    var profesion = document.getElementById('cv-profesion').value || '';
    var tel = document.getElementById('cv-tel').value || '';
    var email = document.getElementById('cv-email').value || '';
    var dir = document.getElementById('cv-dir').value || '';
    var perfil = document.getElementById('cv-perfil').value || '';
    var hab = document.getElementById('cv-habilidades').value.split(',').map(h => h.trim()).filter(h => h !== '');

    var tipoDoc = document.getElementById('cv-tipo-doc') ? document.getElementById('cv-tipo-doc').value : 'Cédula';
    var cedulaExtra = document.getElementById('cv-cedula-extra').value;
    var estadoCivil = document.getElementById('cv-estado-civil').value;
    var fechaNac = document.getElementById('cv-fecha-nac').value;
    var lugarNac = document.getElementById('cv-lugar-nac').value;
    var nacionalidad = document.getElementById('cv-nacionalidad').value;

    var htmlDatosPersonales = '';
    if(cedulaExtra) htmlDatosPersonales += `<p style="margin-bottom:5px;"><b>${tipoDoc}:</b> ${cedulaExtra}</p>`;
    if(estadoCivil) htmlDatosPersonales += `<p style="margin-bottom:5px;"><b>Estado Civil:</b> ${estadoCivil}</p>`;
    if(fechaNac) htmlDatosPersonales += `<p style="margin-bottom:5px;"><b>Fecha de Nacimiento:</b> ${fechaNac}</p>`;
    if(lugarNac) htmlDatosPersonales += `<p style="margin-bottom:5px;"><b>Lugar de Nacimiento:</b> ${lugarNac}</p>`;
    if(nacionalidad) htmlDatosPersonales += `<p style="margin-bottom:5px;"><b>Nacionalidad:</b> ${nacionalidad}</p>`;

    var htmlExps = '';
    document.querySelectorAll('.box-dinamico .exp-puesto').forEach((input, index) => {
        if(input.value.trim() === '') return;
        var empresa = document.querySelectorAll('.box-dinamico .exp-empresa')[index].value;
        var fecha = document.querySelectorAll('.box-dinamico .exp-fecha')[index]?.value || '';
        var desc = document.querySelectorAll('.box-dinamico .exp-desc')[index].value;
        var empresaFecha = empresa + (fecha ? ` (${fecha})` : '');
        htmlExps += `<div style="margin-bottom: 12px;"><div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px;"><h4 style="font-size: 15px; margin: 0; color: #0033A0;">${input.value}</h4><span style="font-size: 13px; color: #666;">${empresaFecha}</span></div><p style="font-size: 14px; line-height: 1.4; margin: 0;">${desc}</p></div>`;
    });

    var htmlEdus = '';
    document.querySelectorAll('.box-dinamico .edu-titulo').forEach((input, index) => {
        if(input.value.trim() === '') return;
        var inst = document.querySelectorAll('.box-dinamico .edu-inst')[index].value;
        var fecha = document.querySelectorAll('.box-dinamico .edu-fecha')[index]?.value || '';
        htmlEdus += `<div style="margin-bottom: 8px;"><p style="font-size: 14px; font-weight: bold; margin-bottom: 2px;">${input.value}</p><p style="font-size: 13px; font-style: italic;">${inst}${fecha ? ` (${fecha})` : ''}</p></div>`;
    });

    var htmlCursos = '';
    document.querySelectorAll('.box-dinamico .curso-titulo').forEach((input, index) => {
        if(input.value.trim() === '') return;
        var inst = document.querySelectorAll('.box-dinamico .curso-inst')[index].value;
        htmlCursos += `<div style="margin-bottom: 8px;"><p style="font-size: 14px; font-weight: bold; margin-bottom: 2px;">${input.value}</p><p style="font-size: 13px; font-style: italic;">${inst}</p></div>`;
    });

    var htmlRefs = '';
    document.querySelectorAll('.box-dinamico .ref-nombre').forEach((input, index) => {
        if(input.value.trim() === '') return;
        var telRef = document.querySelectorAll('.box-dinamico .ref-tel')[index].value;
        htmlRefs += `<div style="margin-bottom: 8px;"><p style="font-size: 13px; font-weight: bold; margin-bottom: 2px;">${input.value}</p><p style="font-size: 12px; color: #666;">${telRef}</p></div>`;
    });

    var htmlHabilidades = hab.map(h => `<li>${h}</li>`).join('');

    // ✅ Corrección 2: Aplicar condicionales PRIMERO, luego reemplazos simples
    var hayContacto = (tel.trim() !== '' || email.trim() !== '' || dir.trim() !== '');

    var htmlFinal = plantillaActual.html;

    htmlFinal = reemplazarCondicionales(htmlFinal, 'contacto', hayContacto ? 'si' : '');
    htmlFinal = reemplazarCondicionales(htmlFinal, 'experiencias', htmlExps);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'educacion', htmlEdus);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'cursos', htmlCursos);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'referencias', htmlRefs);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'habilidades', htmlHabilidades);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'datosPersonales', htmlDatosPersonales);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'perfil', perfil);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'tel', tel);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'email', email);
    htmlFinal = reemplazarCondicionales(htmlFinal, 'dir', dir);

    htmlFinal = htmlFinal
        .replace(/{{nombre}}/g, nombre)
        .replace(/{{profesion}}/g, profesion)
        .replace(/{{tel}}/g, tel)
        .replace(/{{email}}/g, email)
        .replace(/{{dir}}/g, dir)
        .replace(/{{perfil}}/g, perfil)
        .replace(/{{habilidades}}/g, htmlHabilidades)
        .replace(/{{experiencias}}/g, htmlExps)
        .replace(/{{educacion}}/g, htmlEdus)
        .replace(/{{cursos}}/g, htmlCursos)
        .replace(/{{referencias}}/g, htmlRefs)
        .replace(/{{datosPersonales}}/g, htmlDatosPersonales);

    // Foto
    if(fotoBase64) {
        htmlFinal = htmlFinal.replace(/{{#foto}}/g, '').replace(/{{\/foto}}/g, '').replace(/{{foto}}/g, fotoBase64);
    } else {
        htmlFinal = htmlFinal.replace(/{{#foto}}[\s\S]*?{{\/foto}}/g, '');
    }

    // Limpieza final por seguridad (elimina cualquier etiqueta condicional huérfana)
    htmlFinal = htmlFinal.replace(/{{#[a-zA-Z]+}}/g, '').replace(/{{\/[a-zA-Z]+}}/g, '');

    cvGeneradoHTML = htmlFinal; 
    document.getElementById('hoja-cv').innerHTML = htmlFinal;

    var anexosHtml = '';
    if(anexosBase64.cedulaFrente || anexosBase64.cedulaAtras) {
        anexosHtml += `<div class="hoja-anexo"><div style="display:flex; gap:20px; width:100%; justify-content:center; align-items:center;">${anexosBase64.cedulaFrente ? `<img src="${anexosBase64.cedulaFrente}" style="max-width:48%; max-height:450px; object-fit:contain;">` : ''}${anexosBase64.cedulaAtras ? `<img src="${anexosBase64.cedulaAtras}" style="max-width:48%; max-height:450px; object-fit:contain;">` : ''}</div></div>`;
    }
    if(anexosBase64.certificados.length > 0) {
        anexosBase64.certificados.forEach(cert => {
            anexosHtml += `<div class="hoja-anexo-full"><img src="${cert}" style="max-width:100%; max-height:100%; object-fit:contain;"></div>`;
        });
    }
    
    document.getElementById('contenedor-anexos-preview').innerHTML = anexosHtml;
    document.getElementById('cv-preview-container').style.display = 'flex';
}

// ==========================================
// AGREGAR CAMPOS DINÁMICOS
// ==========================================
function agregarExperiencia(data = {}) {
    var div = document.createElement('div'); div.className = 'box-dinamico';
    div.innerHTML = `<button class="btn-danger" style="position:absolute; top:10px; right:10px;" onclick="this.parentElement.remove(); generarPreview();">X</button>
        <div class="grid-2"><div class="form-group"><label>Puesto</label><input type="text" class="exp-puesto" value="${data.puesto || ''}" onkeyup="generarPreview()"></div><div class="form-group"><label>Empresa</label><input type="text" class="exp-empresa" value="${data.empresa || ''}" onkeyup="generarPreview()"></div></div>
        <div class="form-group"><label>Fechas (Opcional)</label><input type="text" class="exp-fecha" value="${data.fecha || ''}" placeholder="Ej: 2020-2023" onkeyup="generarPreview()"></div>
        <div class="form-group"><label>Funciones</label><textarea class="exp-desc" onkeyup="generarPreview()">${data.desc || ''}</textarea></div>`;
    document.getElementById('contenedor-experiencias').appendChild(div);
}
function agregarEducacion(data = {}) {
    var div = document.createElement('div'); div.className = 'box-dinamico';
    div.innerHTML = `<button class="btn-danger" style="position:absolute; top:10px; right:10px;" onclick="this.parentElement.remove(); generarPreview();">X</button>
        <div class="grid-2"><div class="form-group"><label>Título / Grado</label><input type="text" class="edu-titulo" value="${data.titulo || ''}" onkeyup="generarPreview()"></div><div class="form-group"><label>Institución</label><input type="text" class="edu-inst" value="${data.institucion || ''}" onkeyup="generarPreview()"></div></div>
        <div class="form-group"><label>Año (Opcional)</label><input type="text" class="edu-fecha" value="${data.fecha || ''}" placeholder="Ej: 2020" onkeyup="generarPreview()"></div>`;
    document.getElementById('contenedor-educacion').appendChild(div);
}
function agregarCurso(data = {}) {
    var div = document.createElement('div'); div.className = 'box-dinamico';
    div.innerHTML = `<button class="btn-danger" style="position:absolute; top:10px; right:10px;" onclick="this.parentElement.remove(); generarPreview();">X</button>
        <div class="grid-2"><div class="form-group"><label>Nombre del Curso</label><input type="text" class="curso-titulo" value="${data.titulo || ''}" onkeyup="generarPreview()"></div><div class="form-group"><label>Institución</label><input type="text" class="curso-inst" value="${data.institucion || ''}" onkeyup="generarPreview()"></div></div>`;
    document.getElementById('contenedor-cursos').appendChild(div);
}
function agregarReferencia(data = {}) {
    var div = document.createElement('div'); div.className = 'box-dinamico';
    div.innerHTML = `<button class="btn-danger" style="position:absolute; top:10px; right:10px;" onclick="this.parentElement.remove(); generarPreview();">X</button>
        <div class="grid-2"><div class="form-group"><label>Nombre</label><input type="text" class="ref-nombre" value="${data.nombre || ''}" onkeyup="generarPreview()"></div><div class="form-group"><label>Teléfono / Ocupación</label><input type="text" class="ref-tel" value="${data.tel || ''}" onkeyup="generarPreview()"></div></div>`;
    document.getElementById('contenedor-referencias').appendChild(div);
}

function previewImg(e, idImg, idIcon) {
    var file = e.target.files[0];
    if (file) {
        var reader = new FileReader();
        reader.onload = function(ev) {
            fotoBase64 = ev.target.result;
            var img = document.getElementById(idImg); img.src = fotoBase64; img.style.display = 'block';
            document.getElementById(idIcon).style.display = 'none'; document.getElementById('text-foto').style.display = 'none';
            document.getElementById('upload-foto-box').classList.add('has-img'); generarPreview();
        };
        reader.readAsDataURL(file);
    }
}
function eliminarFoto(event) {
    event.stopPropagation(); fotoBase64 = null;
    document.getElementById('cv-foto-preview').src = ''; document.getElementById('cv-foto-preview').style.display = 'none';
    document.getElementById('icon-foto').style.display = 'block'; document.getElementById('text-foto').style.display = 'block';
    document.getElementById('upload-foto-box').classList.remove('has-img'); document.getElementById('cv-foto').value = ''; generarPreview();
}

// ==========================================
// GALERÍA
// ==========================================
function generarMiniatura(htmlPlantilla) {
    var e = htmlPlantilla.replace(/{{nombre}}/g, 'JUAN PÉREZ').replace(/{{profesion}}/g, 'Ingeniero').replace(/{{tel}}/g, '(809) 555-1234').replace(/{{email}}/g, 'juan@ejemplo.com').replace(/{{dir}}/g, 'Av. Principal #123').replace(/{{perfil}}/g, 'Profesional altamente motivado...')
        .replace(/{{habilidades}}/g, '<li>Trabajo en equipo</li>').replace(/{{experiencias}}/g, '<div style="margin-bottom:10px;"><p style="font-size:12px; font-weight:bold; margin:0;">Desarrollador Web</p><p style="font-size:10px; color:#666; margin:0;">Tech Solutions (2020-2023)</p></div>')
        .replace(/{{educacion}}/g, '<div style="margin-bottom:10px;"><p style="font-size:12px; font-weight:bold; margin:0;">Ingeniería en Sistemas</p><p style="font-size:10px; color:#666; margin:0;">Universidad O&M</p></div>')
        .replace(/{{cursos}}/g, '<div style="margin-bottom:10px;"><p style="font-size:12px; font-weight:bold; margin:0;">Curso de Excel</p><p style="font-size:10px; color:#666; margin:0;">INFOTEP</p></div>')
        .replace(/{{referencias}}/g, '<div style="margin-bottom:5px;"><p style="font-size:10px; font-weight:bold; margin:0;">Juan Pérez</p><p style="font-size:9px; color:#666; margin:0;">Cel: (809) 000-0000</p></div>')
        .replace(/{{datosPersonales}}/g, '<p>Cédula: 000-0000000-0</p>');
    
    if(e.includes('{{#foto}}')) { var img = 'https://cdn-icons-png.flaticon.com/512/149/149071.png'; e = e.replace(/{{#foto}}/g, '').replace(/{{\/foto}}/g, '').replace(/{{foto}}/g, img); }
    else e = e.replace(/{{#foto}}[\s\S]*?{{\/foto}}/g, '');

    e = reemplazarCondicionales(e, 'contacto', 'si');
    e = reemplazarCondicionales(e, 'tel', '(809) 555-1234');
    e = reemplazarCondicionales(e, 'email', 'juan@ejemplo.com');
    e = reemplazarCondicionales(e, 'dir', 'Av. Principal #123');

    // Limpieza por seguridad
    e = e.replace(/{{#[a-zA-Z]+}}/g, '').replace(/{{\/[a-zA-Z]+}}/g, '');

    return e;
}

function abrirGaleria() {
    document.getElementById('modalGaleria').classList.add('show');
    filtrarGaleria('profesional', document.querySelector('.tabs-galeria button'));
}

function filtrarGaleria(tipo, boton) {
    document.querySelectorAll('.tabs-galeria button').forEach(b => b.classList.remove('active'));
    if(boton) boton.classList.add('active');
    
    var contenedor = document.getElementById('galeria-contenedor'); contenedor.innerHTML = '';
    plantillas.filter(p => tipo === 'todos' || p.tipo === tipo).forEach(p => {
        var miniHTML = generarMiniatura(p.html);
        contenedor.innerHTML += `
            <div class="plantilla-item" onclick="seleccionarPlantilla('${p.id}')">
                <div class="preview-container"><div class="preview-mini">${miniHTML}</div></div>
                <div class="info"><h3>${p.nombre}</h3><p>${p.tipo}</p></div>
            </div>`;
    });
}

function seleccionarPlantilla(id) {
    plantillaActual = plantillas.find(p => p.id === id);
    document.getElementById('cv-plantilla-nombre').value = plantillaActual.nombre;
    cerrarModal(); generarPreview();
}

// ==========================================
// GUARDAR (SIN DESCARGAR)
// ==========================================
async function guardarCV() {
    var cedula = document.getElementById('cv-id').value;
    if (!cedula) return alert("Debes ingresar la cédula o ID.");

    var datosFormulario = {
        cedula: cedula, nombre: document.getElementById('cv-nombre').value,
        profesion: document.getElementById('cv-profesion').value, tel: document.getElementById('cv-tel').value,
        email: document.getElementById('cv-email').value, dir: document.getElementById('cv-dir').value,
        perfil: document.getElementById('cv-perfil').value, habilidades: document.getElementById('cv-habilidades').value,
        cedulaExtra: document.getElementById('cv-cedula-extra').value, 
        tipoDoc: document.getElementById('cv-tipo-doc') ? document.getElementById('cv-tipo-doc').value : 'Cédula',
        estadoCivil: document.getElementById('cv-estado-civil').value,
        fechaNac: document.getElementById('cv-fecha-nac').value, lugarNac: document.getElementById('cv-lugar-nac').value,
        nacionalidad: document.getElementById('cv-nacionalidad').value, experiencias: [], educacion: [], cursos: [], referencias: []
    };

    document.querySelectorAll('.box-dinamico .exp-puesto').forEach((input, i) => {
        if(input.value) datosFormulario.experiencias.push({ puesto: input.value, empresa: document.querySelectorAll('.box-dinamico .exp-empresa')[i].value, fecha: document.querySelectorAll('.box-dinamico .exp-fecha')[i].value, desc: document.querySelectorAll('.box-dinamico .exp-desc')[i].value });
    });
    document.querySelectorAll('.box-dinamico .edu-titulo').forEach((input, i) => {
        if(input.value) datosFormulario.educacion.push({ titulo: input.value, institucion: document.querySelectorAll('.box-dinamico .edu-inst')[i].value, fecha: document.querySelectorAll('.box-dinamico .edu-fecha')[i].value });
    });
    document.querySelectorAll('.box-dinamico .curso-titulo').forEach((input, i) => {
        if(input.value) datosFormulario.cursos.push({ titulo: input.value, institucion: document.querySelectorAll('.box-dinamico .curso-inst')[i].value });
    });
    document.querySelectorAll('.box-dinamico .ref-nombre').forEach((input, i) => {
        if(input.value) datosFormulario.referencias.push({ nombre: input.value, tel: document.querySelectorAll('.box-dinamico .ref-tel')[i].value });
    });

    const btnGuardar = document.querySelector('[onclick="guardarCV()"]');
    if (btnGuardar) { btnGuardar.disabled = true; btnGuardar.dataset.labelOriginal = btnGuardar.textContent; btnGuardar.textContent = 'Guardando…'; }
    try {
    // Las fotos y anexos van a Cloudinary para mantener liviana la base de datos.
    fotoBase64 = await subirImagenCV(fotoBase64, 'papeleria/curriculums/fotos');
    anexosBase64 = {
        ...anexosBase64,
        cedulaFrente: await subirImagenCV(anexosBase64.cedulaFrente, 'papeleria/curriculums/cedulas'),
        cedulaAtras: await subirImagenCV(anexosBase64.cedulaAtras, 'papeleria/curriculums/cedulas'),
        certificados: await Promise.all((anexosBase64.certificados || []).map(url => subirImagenCV(url, 'papeleria/curriculums/certificados')))
    };
    generarPreview();

    var dataGuardar = { 
        cedula: cedula, nombre: datosFormulario.nombre, tipo: plantillaActual.tipo, plantillaNombre: plantillaActual.nombre, plantillaId: plantillaActual.id,
        clienteId: document.getElementById('cv-cliente-link')?.value || null,
        clienteNombre: document.getElementById('cv-cliente-link')?.selectedOptions[0]?.dataset.nombre || null,
        html: cvGeneradoHTML, foto: fotoBase64, anexos: anexosBase64, datosFormulario: datosFormulario, fecha: Date.now() 
    };

    var ref = cvEditandoId ? database.ref('curriculums/' + cvEditandoId) : database.ref('curriculums/' + cedula);
    
    await ref.set(dataGuardar);
        alert("Currículum guardado exitosamente.");
        cvEditandoId = null;
        cambiarVista('guardados');
    } catch (err) {
        alert("No se pudo guardar el currículum: " + err.message);
    } finally {
        if (btnGuardar) { btnGuardar.disabled = false; btnGuardar.textContent = btnGuardar.dataset.labelOriginal || 'Guardar'; }
    }
}

async function subirImagenCV(valor, carpeta) {
    if (!valor || !valor.startsWith('data:')) return valor || null;
    const respuesta = await fetch(valor);
    const archivo = await respuesta.blob();
    const datos = new FormData();
    datos.append('file', archivo, `curriculum-${Date.now()}.jpg`);
    datos.append('upload_preset', 'wjs_preset');
    datos.append('folder', carpeta);
    const subida = await fetch('https://api.cloudinary.com/v1_1/fvgu3y66/image/upload', { method: 'POST', body: datos });
    if (!subida.ok) throw new Error('Falló la subida de una imagen del currículum. Verifica el preset de Cloudinary.');
    return (await subida.json()).secure_url;
}

// ==========================================
// CARGAR, EDITAR, ELIMINAR
// ==========================================
function cargarGuardados() {
    var tbody = document.getElementById('tbody-guardados'); tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Cargando...</td></tr>';
    
    const curriculumsRef = database.ref('curriculums');
    if (listenerCurriculums) curriculumsRef.off('value', listenerCurriculums);
    listenerCurriculums = snap => {
        tbody.innerHTML = ''; todosLosCvs = [];
        
        if (!snap.exists()) { 
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No hay CVs guardados.</td></tr>'; 
            return; 
        }
        
        snap.forEach(child => { var c = child.val(); c.id = child.key; todosLosCvs.push(c); });
        
        todosLosCvs.sort((a,b) => b.fecha - a.fecha);
        renderTablaCvs(todosLosCvs);
    };
    curriculumsRef.on('value', listenerCurriculums, error => {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#b42318">No se pudieron cargar los currículums: ${error.message}</td></tr>`;
    });
}

function renderTablaCvs(lista) {
    var tbody = document.getElementById('tbody-guardados'); tbody.innerHTML = '';
    
    if(lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No se encontraron resultados.</td></tr>';
        return;
    }

    lista.forEach(c => {
        var fecha = new Date(c.fecha).toLocaleDateString();
        var fotoHTML = c.foto ? `<img src="${c.foto}" class="img-tabla-cv">` : `<div class="img-tabla-cv" style="display:flex;align-items:center;justify-content:center;background:#eee;"><i class="fa-solid fa-user" style="color:#999;"></i></div>`;
        
        tbody.innerHTML += `
            <tr>
                <td>${fotoHTML}</td>
                <td>${fecha}</td>
                <td>${c.cedula}</td>
                <td><b>${c.nombre}</b></td>
                <td>${c.plantillaNombre}</td>
                <td>
                    <button class="btn-success" onclick="editarCV('${c.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-primary" onclick="descargarPDFGuardado('${c.id}')" title="Descargar PDF" style="padding:5px 10px; font-size:12px;"><i class="fa-solid fa-file-pdf"></i></button>
                    <button class="btn-primary" onclick="imprimirCVGuardado('${c.id}')" title="Imprimir currículum" style="padding:5px 10px; font-size:12px;"><i class="fa-solid fa-print"></i></button>
                    <button class="btn-danger" onclick="eliminarCV('${c.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
    });
}

function filtrarTabla() {
    var texto = document.getElementById('buscador-cv').value.toLowerCase();
    var filtrados = todosLosCvs.filter(c => 
        c.cedula.toLowerCase().includes(texto) || 
        c.nombre.toLowerCase().includes(texto)
    );
    renderTablaCvs(filtrados);
}

function verCVGuardado(id) {
    database.ref('curriculums/' + id).once('value').then(snap => {
        var c = snap.val(); 
        document.getElementById('hoja-cv').innerHTML = c.html; 
        anexosBase64 = c.anexos || { cedulaFrente: null, cedulaAtras: null, certificados: [] };
        
        var anexosHtml = '';
        if(anexosBase64.cedulaFrente || anexosBase64.cedulaAtras) anexosHtml += `<div class="hoja-anexo"><div style="display:flex; gap:20px; width:100%; justify-content:center; align-items:center;">${anexosBase64.cedulaFrente ? `<img src="${anexosBase64.cedulaFrente}" style="max-width:48%; max-height:450px; object-fit:contain;">` : ''}${anexosBase64.cedulaAtras ? `<img src="${anexosBase64.cedulaAtras}" style="max-width:48%; max-height:450px; object-fit:contain;">` : ''}</div></div>`;
        if(anexosBase64.certificados && anexosBase64.certificados.length > 0) {
            anexosBase64.certificados.forEach(cert => { anexosHtml += `<div class="hoja-anexo-full"><img src="${cert}" style="max-width:100%; max-height:100%; object-fit:contain;"></div>`; });
        }
        
        document.getElementById('contenedor-anexos-preview').innerHTML = anexosHtml;
        document.getElementById('cv-preview-container').style.display = 'flex'; 
        cambiarVista('crear');
    });
}

function editarCV(id) {
    database.ref('curriculums/' + id).once('value').then(snap => {
        var c = snap.val();
        
        if (!c.datosFormulario) return alert("Este currículum fue guardado con una versión anterior y no se puede editar. Por favor, crea uno nuevo.");

        var d = c.datosFormulario;
        
        document.getElementById('cv-id').value = d.cedula || '';
        const clienteLink = document.getElementById('cv-cliente-link');
        if (clienteLink) clienteLink.value = c.clienteId || '';
        document.getElementById('cv-nombre').value = d.nombre || '';
        document.getElementById('cv-profesion').value = d.profesion || '';
        document.getElementById('cv-tel').value = d.tel || '';
        document.getElementById('cv-email').value = d.email || '';
        document.getElementById('cv-dir').value = d.dir || '';
        document.getElementById('cv-perfil').value = d.perfil || '';
        document.getElementById('cv-habilidades').value = d.habilidades || '';
        document.getElementById('cv-cedula-extra').value = d.cedulaExtra || '';
        if (document.getElementById('cv-tipo-doc')) {
            document.getElementById('cv-tipo-doc').value = d.tipoDoc || 'Cédula';
        }
        document.getElementById('cv-estado-civil').value = d.estadoCivil || '';
        document.getElementById('cv-fecha-nac').value = d.fechaNac || '';
        document.getElementById('cv-lugar-nac').value = d.lugarNac || '';
        document.getElementById('cv-nacionalidad').value = d.nacionalidad || '';

        document.getElementById('contenedor-experiencias').innerHTML = '';
        if(d.experiencias) d.experiencias.forEach(exp => agregarExperiencia(exp)); else agregarExperiencia();
        
        document.getElementById('contenedor-educacion').innerHTML = '';
        if(d.educacion) d.educacion.forEach(edu => agregarEducacion(edu)); else agregarEducacion();
        
        document.getElementById('contenedor-cursos').innerHTML = '';
        if(d.cursos) d.cursos.forEach(cur => agregarCurso(cur)); else agregarCurso();
        
        document.getElementById('contenedor-referencias').innerHTML = '';
        if(d.referencias) d.referencias.forEach(ref => agregarReferencia(ref)); else agregarReferencia();

        plantillaActual = plantillas.find(p => p.id === c.plantillaId) || plantillas[0];
        document.getElementById('cv-plantilla-nombre').value = plantillaActual.nombre;

        fotoBase64 = c.foto || null;
        if(fotoBase64) {
            document.getElementById('cv-foto-preview').src = fotoBase64; 
            document.getElementById('cv-foto-preview').style.display = 'block';
            document.getElementById('icon-foto').style.display = 'none'; document.getElementById('text-foto').style.display = 'none';
            document.getElementById('upload-foto-box').classList.add('has-img');
        } else {
            document.getElementById('cv-foto-preview').style.display = 'none';
            document.getElementById('icon-foto').style.display = 'block'; document.getElementById('text-foto').style.display = 'block';
            document.getElementById('upload-foto-box').classList.remove('has-img');
        }

        anexosBase64 = c.anexos || { cedulaFrente: null, cedulaAtras: null, certificados: [] };

        ['cedulaFrente', 'cedulaAtras'].forEach(function(key) {
            var previewId = 'preview-' + (key === 'cedulaFrente' ? 'cedula-frente' : 'cedula-atras');
            var boxId     = 'box-' + (key === 'cedulaFrente' ? 'cedula-frente' : 'cedula-atras');
            var imgEl     = document.getElementById(previewId);
            var boxEl     = document.getElementById(boxId);

            if (anexosBase64[key]) {
                imgEl.src = anexosBase64[key];
                imgEl.style.display = 'block';
                if (boxEl) boxEl.classList.add('has-img');
            } else {
                imgEl.src = '';
                imgEl.style.display = 'none';
                if (boxEl) boxEl.classList.remove('has-img');
            }
        });

        document.getElementById('preview-certificados').innerHTML = '';
        (anexosBase64.certificados || []).forEach(function(url) {
            agregarPreviewCertificado(url);
        });

        cvEditandoId = id; 
        generarPreview();
        cambiarVista('crear');
        alert("Estás en modo edición. Cambia lo que necesites y presiona 'Guardar' para actualizar.");
    });
}

function eliminarCV(id) {
    if (confirm("¿Estás seguro de eliminar este currículum? Esta acción no se puede deshacer.")) {
        database.ref('curriculums/' + id).remove()
        .then(() => alert("Currículum eliminado."))
        .catch(err => alert("Error al eliminar: " + err.message));
    }
}

// ==========================================
// DESCARGAR PDF (TODAS LAS HOJAS) E IMPRIMIR
// ==========================================
async function generarPDFDesdeDB(c) {
    var tempDiv = document.createElement('div');
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '0';
    tempDiv.style.width = '816px'; 
    tempDiv.style.background = 'white';
    tempDiv.style.padding = '0';
    tempDiv.style.margin = '0';
    tempDiv.innerHTML = c.html;
    document.body.appendChild(tempDiv);

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'in', 'letter');
    
    try {
        const canvas = await html2canvas(tempDiv, { scale: 2, useCORS: true, logging: false });
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        const imgWidth = 8.5;
        const pageHeight = 11;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 0;

        // Primera página
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        // ✅ Corrección 3: usar > 0.1 (no >= 0) para evitar hoja en blanco al final
        while (heightLeft > 0.1) {
            position = -(imgHeight - heightLeft);
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
    } catch(e) {
        console.error(e);
        alert("Error al generar PDF del CV.");
    } finally {
        document.body.removeChild(tempDiv);
    }

    // ====== ANEXO: CÉDULA (solo si existe al menos una imagen) ======
    if (c.anexos && (c.anexos.cedulaFrente || c.anexos.cedulaAtras)) {
        var tempAnexo = document.createElement('div');
        tempAnexo.style.position = 'fixed';
        tempAnexo.style.left = '-9999px';
        tempAnexo.style.top = '0';
        tempAnexo.style.width = '816px'; 
        tempAnexo.style.height = '1056px';
        tempAnexo.style.background = 'white';
        tempAnexo.style.padding = '40px';
        tempAnexo.style.display = 'flex';
        tempAnexo.style.gap = '20px';
        tempAnexo.style.alignItems = 'center';
        tempAnexo.style.justifyContent = 'center';
        
        if(c.anexos.cedulaFrente) tempAnexo.innerHTML += `<img src="${c.anexos.cedulaFrente}" style="max-width:48%; max-height:450px; object-fit:contain;">`;
        if(c.anexos.cedulaAtras) tempAnexo.innerHTML += `<img src="${c.anexos.cedulaAtras}" style="max-width:48%; max-height:450px; object-fit:contain;">`;
        
        document.body.appendChild(tempAnexo);
        try {
            const canvasAnexo = await html2canvas(tempAnexo, { scale: 2, useCORS: true, logging: false });
            const imgDataAnexo = canvasAnexo.toDataURL('image/jpeg', 1.0);
            pdf.addPage();
            pdf.addImage(imgDataAnexo, 'JPEG', 0, 0, 8.5, 11);
        } catch(e) {
            console.error(e);
        } finally {
            document.body.removeChild(tempAnexo);
        }
    }

    // ====== ANEXO: CERTIFICADOS (solo si hay al menos uno) ======
    if (c.anexos && c.anexos.certificados && c.anexos.certificados.length > 0) {
        for (const cert of c.anexos.certificados) {
            var tempCert = document.createElement('div');
            tempCert.style.position = 'fixed';
            tempCert.style.left = '-9999px';
            tempCert.style.top = '0';
            tempCert.style.width = '816px'; 
            tempCert.style.height = '1056px';
            tempCert.style.background = 'white';
            tempCert.style.padding = '40px';
            tempCert.style.display = 'flex';
            tempCert.style.alignItems = 'center';
            tempCert.style.justifyContent = 'center';
            tempCert.innerHTML = `<img src="${cert}" style="max-width:100%; max-height:100%; object-fit:contain;">`;
            
            document.body.appendChild(tempCert);
            try {
                const canvasCert = await html2canvas(tempCert, { scale: 2, useCORS: true, logging: false });
                const imgDataCert = canvasCert.toDataURL('image/jpeg', 1.0);
                pdf.addPage();
                pdf.addImage(imgDataCert, 'JPEG', 0, 0, 8.5, 11);
            } catch(e) {
                console.error(e);
            } finally {
                document.body.removeChild(tempCert);
            }
        }
    }

    const nombreArchivo = c.nombre ? c.nombre.replace(/[^a-z0-9]/gi, '_') : 'Curriculo';
    pdf.save(`${nombreArchivo}.pdf`);
}

function descargarPDFGuardado(id) {
    database.ref('curriculums/' + id).once('value').then(snap => {
        var c = snap.val();
        generarPDFDesdeDB(c);
    });
}

function imprimirCVGuardado(id) {
    const c = todosLosCvs.find(item => item.id === id);
    if (!c) return alert('No se encontró el currículum seleccionado.');
    if (!window.wjsPrinter) return alert('La ventana de impresión no está disponible.');
    const anexos = [];
    if (c.anexos?.cedulaFrente) anexos.push(`<section class="anexo"><h2>Cédula · Frente</h2><img src="${c.anexos.cedulaFrente}" alt="Cédula, frente"></section>`);
    if (c.anexos?.cedulaAtras) anexos.push(`<section class="anexo"><h2>Cédula · Reverso</h2><img src="${c.anexos.cedulaAtras}" alt="Cédula, reverso"></section>`);
    (c.anexos?.certificados || []).forEach((url, index) => anexos.push(`<section class="anexo"><h2>Certificado ${index + 1}</h2><img src="${url}" alt="Certificado ${index + 1}"></section>`));
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Currículum · ${c.nombre || ''}</title><style>@page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;color:#172334;font-family:Arial,sans-serif}.cv{width:100%;min-height:250mm}.cv img{max-width:100%;height:auto}.anexo{page-break-before:always;min-height:250mm;display:flex;flex-direction:column;align-items:center;justify-content:center}.anexo h2{font-size:18px;margin:0 0 18px}.anexo img{max-width:100%;max-height:245mm;object-fit:contain}</style></head><body><main class="cv">${c.html || '<h1>Currículum</h1>'}</main>${anexos.join('')}</body></html>`;
    window.wjsPrinter.print('curriculum', html, `Currículum ${c.nombre || ''}`);
}
