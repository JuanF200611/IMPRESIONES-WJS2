// js/plantillas.js - Plantillas de Currículum para Impreciones WJS
// Copiado y adaptado de Papelería WJS

const plantillas = [
    {
        id: "profesional-1",
        nombre: "Ejecutivo Profesional",
        tipo: "profesional",
        html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 0; size: letter; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 12px; line-height: 1.5; color: #333; }
        .hoja { width: 8.5in; min-height: 11in; padding: 0.8in 0.7in; background: white; }
        .header { text-align: center; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid #0033A0; position: relative; }
        {{#foto}}
        .foto-perfil { width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 4px solid #0033A0; margin-bottom: 15px; box-shadow: 0 4px 15px rgba(0,51,160,0.3); }
        {{/foto}}
        .nombre { font-size: 28px; font-weight: 700; color: #0033A0; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
        .profesion { font-size: 16px; color: #00AEEF; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; }
        {{#contacto}}
        .contacto-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 15px; font-size: 11px; }
        .contacto-item { display: flex; align-items: center; justify-content: center; gap: 5px; color: #555; }
        .contacto-item i { color: #0033A0; }
        {{/contacto}}
        .section { margin-bottom: 22px; }
        .section-title { font-size: 13px; font-weight: 700; color: #0033A0; text-transform: uppercase; letter-spacing: 1px; border-bottom: 2px solid #00AEEF; padding-bottom: 5px; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
        .section-title i { color: #00AEEF; }
        {{#perfil}}
        .perfil-text { text-align: justify; line-height: 1.6; color: #444; font-size: 12px; }
        {{/perfil}}
        {{#datosPersonales}}
        .datos-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 11px; }
        .dato-item { display: flex; gap: 8px; }
        .dato-label { font-weight: 600; color: #0033A0; min-width: 100px; }
        .dato-valor { color: #444; }
        {{/datosPersonales}}
        .experiencia-item, .educacion-item, .curso-item, .referencia-item { margin-bottom: 14px; padding-left: 12px; border-left: 3px solid #00AEEF; }
        .item-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; flex-wrap: wrap; gap: 5px; }
        .item-titulo { font-size: 13px; font-weight: 700; color: #0033A0; }
        .item-empresa { font-size: 12px; font-weight: 600; color: #00AEEF; }
        .item-fecha { font-size: 11px; color: #888; background: #f0f4f8; padding: 2px 8px; border-radius: 10px; }
        .item-desc { font-size: 11px; color: #555; line-height: 1.5; margin-top: 4px; }
        {{#habilidades}}
        .habilidades-lista { display: flex; flex-wrap: wrap; gap: 8px; }
        .habilidad-tag { background: #e8f0fe; color: #0033A0; padding: 4px 12px; border-radius: 15px; font-size: 11px; font-weight: 500; }
        {{/habilidades}}
        .referencia-item { border-left-color: #E6007E; }
        .referencia-item .item-titulo { color: #E6007E; }
        .referencia-item .item-empresa { color: #E6007E; }
        @media print { .hoja { padding: 0.5in; } }
    </style>
</head>
<body>
    <div class="hoja">
        <header class="header">
            {{#foto}}<img src="{{foto}}" class="foto-perfil" alt="Foto de perfil">{{/foto}}
            <div class="nombre">{{nombre}}</div>
            <div class="profesion">{{profesion}}</div>
            {{#contacto}}
            <div class="contacto-grid">
                {{#tel}}<div class="contacto-item"><i class="fa-solid fa-phone"></i>{{tel}}</div>{{/tel}}
                {{#email}}<div class="contacto-item"><i class="fa-solid fa-envelope"></i>{{email}}</div>{{/email}}
                {{#dir}}<div class="contacto-item"><i class="fa-solid fa-location-dot"></i>{{dir}}</div>{{/dir}}
            </div>
            {{/contacto}}
        </header>

        {{#perfil}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-user"></i> Perfil Profesional</h3>
            <p class="perfil-text">{{perfil}}</p>
        </section>
        {{/perfil}}

        {{#datosPersonales}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-id-card"></i> Datos Personales</h3>
            <div class="datos-grid">{{datosPersonales}}</div>
        </section>
        {{/datosPersonales}}

        {{#experiencias}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-briefcase"></i> Experiencia Laboral</h3>
            {{experiencias}}
        </section>
        {{/experiencias}}

        {{#educacion}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-graduation-cap"></i> Educación</h3>
            {{educacion}}
        </section>
        {{/educacion}}

        {{#cursos}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-certificate"></i> Cursos y Capacitaciones</h3>
            {{cursos}}
        </section>
        {{/cursos}}

        {{#habilidades}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-tools"></i> Habilidades</h3>
            <div class="habilidades-lista">{{habilidades}}</div>
        </section>
        {{/habilidades}}

        {{#referencias}}
        <section class="section">
            <h3 class="section-title"><i class="fa-solid fa-address-book"></i> Referencias</h3>
            {{referencias}}
        </section>
        {{/referencias}}
    </div>
</body>
</html>
        `
    },
    {
        id: "profesional-2",
        nombre: "Moderna Lateral",
        tipo: "profesional",
        html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 0; size: letter; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; font-size: 11px; line-height: 1.5; color: #2d2d2d; }
        .hoja { width: 8.5in; min-height: 11in; display: grid; grid-template-columns: 280px 1fr; background: white; }
        .sidebar { background: linear-gradient(180deg, #0033A0 0%, #001a5c 100%); color: white; padding: 40px 25px; position: relative; }
        {{#foto}}
        .foto-perfil { width: 160px; height: 160px; border-radius: 50%; object-fit: cover; border: 5px solid rgba(255,255,255,0.3); margin: 0 auto 25px; display: block; box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
        {{/foto}}
        .nombre { font-size: 22px; font-weight: 700; text-align: center; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
        .profesion { font-size: 13px; text-align: center; color: #00AEEF; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 30px; }
        .sidebar-section { margin-bottom: 30px; }
        .sidebar-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #00AEEF; border-bottom: 1px solid rgba(0,174,239,0.3); padding-bottom: 8px; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
        .contacto-item { display: flex; gap: 10px; margin-bottom: 12px; font-size: 11px; align-items: flex-start; }
        .contacto-icon { color: #00AEEF; font-size: 14px; margin-top: 2px; min-width: 20px; }
        .main-content { padding: 40px 45px; }
        .section { margin-bottom: 28px; }
        .section-title { font-size: 14px; font-weight: 700; color: #0033A0; text-transform: uppercase; letter-spacing: 1px; border-bottom: 3px solid #00AEEF; padding-bottom: 8px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; }
        .section-title i { color: #00AEEF; }
        {{#perfil}}
        .perfil-text { text-align: justify; line-height: 1.7; color: #333; font-size: 12px; margin-bottom: 20px; }
        {{/perfil}}
        {{#datosPersonales}}
        .datos-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 20px; }
        .dato-item { font-size: 11px; }
        .dato-label { font-weight: 600; color: #0033A0; display: block; }
        .dato-valor { color: #444; }
        {{/datosPersonales}}
        .item { margin-bottom: 20px; padding-left: 15px; border-left: 3px solid #00AEEF; }
        .item-header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; }
        .item-titulo { font-size: 13px; font-weight: 700; color: #0033A0; }
        .item-sub { font-size: 12px; font-weight: 500; color: #00AEEF; }
        .item-fecha { font-size: 10px; color: #888; background: #f0f4f8; padding: 3px 10px; border-radius: 12px; }
        .item-desc { font-size: 11px; color: #444; line-height: 1.6; }
        {{#habilidades}}
        .habilidades-lista { display: flex; flex-wrap: wrap; gap: 8px; }
        .habilidad-tag { background: #0033A0; color: white; padding: 5px 14px; border-radius: 20px; font-size: 11px; font-weight: 500; }
        {{/habilidades}}
        .referencia-item { border-left-color: #E6007E; }
        @media print { .hoja { grid-template-columns: 260px 1fr; } .sidebar { padding: 30px 20px; } .main-content { padding: 30px 35px; } }
    </style>
</head>
<body>
    <div class="hoja">
        <aside class="sidebar">
            {{#foto}}<img src="{{foto}}" class="foto-perfil" alt="Foto de perfil">{{/foto}}
            <div class="nombre">{{nombre}}</div>
            <div class="profesion">{{profesion}}</div>

            <div class="sidebar-section">
                <h4 class="sidebar-title"><i class="fa-solid fa-phone"></i> Contacto</h4>
                {{#tel}}<div class="contacto-item"><i class="fa-solid fa-phone contacto-icon"></i>{{tel}}</div>{{/tel}}
                {{#email}}<div class="contacto-item"><i class="fa-solid fa-envelope contacto-icon"></i>{{email}}</div>{{/email}}
                {{#dir}}<div class="contacto-item"><i class="fa-solid fa-location-dot contacto-icon"></i>{{dir}}</div>{{/dir}}
            </div>

            {{#datosPersonales}}
            <div class="sidebar-section">
                <h4 class="sidebar-title"><i class="fa-solid fa-id-card"></i> Datos Personales</h4>
                <div class="datos-grid">{{datosPersonales}}</div>
            </div>
            {{/datosPersonales}}

            {{#habilidades}}
            <div class="sidebar-section">
                <h4 class="sidebar-title"><i class="fa-solid fa-tools"></i> Habilidades</h4>
                <div class="habilidades-lista">{{habilidades}}</div>
            </div>
            {{/habilidades}}

            {{#referencias}}
            <div class="sidebar-section">
                <h4 class="sidebar-title"><i class="fa-solid fa-address-book"></i> Referencias</h4>
                {{referencias}}
            </div>
            {{/referencias}}
        </aside>

        <main class="main-content">
            {{#perfil}}
            <section class="section">
                <h3 class="section-title"><i class="fa-solid fa-user"></i> Perfil Profesional</h3>
                <p class="perfil-text">{{perfil}}</p>
            </section>
            {{/perfil}}

            {{#experiencias}}
            <section class="section">
                <h3 class="section-title"><i class="fa-solid fa-briefcase"></i> Experiencia Laboral</h3>
                {{experiencias}}
            </section>
            {{/experiencias}}

            {{#educacion}}
            <section class="section">
                <h3 class="section-title"><i class="fa-solid fa-graduation-cap"></i> Educación</h3>
                {{educacion}}
            </section>
            {{/educacion}}

            {{#cursos}}
            <section class="section">
                <h3 class="section-title"><i class="fa-solid fa-certificate"></i> Cursos y Capacitaciones</h3>
                {{cursos}}
            </section>
            {{/cursos}}
        </main>
    </div>
</body>
</html>
        `
    },
    {
        id: "basico-1",
        nombre: "Clásica Simple",
        tipo: "basico",
        html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 0; size: letter; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Times New Roman', serif; font-size: 12px; line-height: 1.6; color: #000; }
        .hoja { width: 8.5in; min-height: 11in; padding: 1in 1in; background: white; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 20px; }
        {{#foto}}
        .foto-perfil { width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 2px solid #000; margin-bottom: 15px; }
        {{/foto}}
        .nombre { font-size: 26px; font-weight: bold; text-transform: uppercase; margin-bottom: 8px; }
        .profesion { font-size: 14px; font-style: italic; margin-bottom: 15px; }
        .contacto { font-size: 11px; color: #333; }
        .contacto span { margin: 0 15px; }
        .section { margin-bottom: 25px; }
        .section-title { font-size: 14px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #000; padding-bottom: 5px; margin-bottom: 15px; }
        {{#perfil}}
        .perfil-text { text-align: justify; text-indent: 2em; margin-bottom: 20px; }
        {{/perfil}}
        {{#datosPersonales}}
        .datos-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 11px; margin-bottom: 20px; }
        .dato-item { display: flex; }
        .dato-label { font-weight: bold; min-width: 100px; }
        {{/datosPersonales}}
        .item { margin-bottom: 18px; }
        .item-header { display: flex; justify-content: space-between; margin-bottom: 5px; }
        .item-titulo { font-weight: bold; font-size: 13px; }
        .item-empresa { font-style: italic; font-size: 12px; }
        .item-fecha { font-size: 11px; color: #666; }
        .item-desc { font-size: 11px; text-align: justify; text-indent: 1.5em; }
        {{#habilidades}}
        .habilidades-lista { display: flex; flex-wrap: wrap; gap: 5px; }
        .habilidad-tag { border: 1px solid #ccc; padding: 3px 10px; border-radius: 10px; font-size: 11px; }
        {{/habilidades}}
        @media print { .hoja { padding: 0.8in; } }
    </style>
</head>
<body>
    <div class="hoja">
        <header class="header">
            {{#foto}}<img src="{{foto}}" class="foto-perfil" alt="Foto">{{/foto}}
            <div class="nombre">{{nombre}}</div>
            <div class="profesion">{{profesion}}</div>
            <div class="contacto">
                {{#tel}}<span><i class="fa-solid fa-phone"></i> {{tel}}</span>{{/tel}}
                {{#email}}<span><i class="fa-solid fa-envelope"></i> {{email}}</span>{{/email}}
                {{#dir}}<span><i class="fa-solid fa-location-dot"></i> {{dir}}</span>{{/dir}}
            </div>
        </header>

        {{#perfil}}
        <section class="section">
            <h3 class="section-title">Perfil Profesional</h3>
            <p class="perfil-text">{{perfil}}</p>
        </section>
        {{/perfil}}

        {{#datosPersonales}}
        <section class="section">
            <h3 class="section-title">Datos Personales</h3>
            <div class="datos-grid">{{datosPersonales}}</div>
        </section>
        {{/datosPersonales}}

        {{#experiencias}}
        <section class="section">
            <h3 class="section-title">Experiencia Laboral</h3>
            {{experiencias}}
        </section>
        {{/experiencias}}

        {{#educacion}}
        <section class="section">
            <h3 class="section-title">Educación</h3>
            {{educacion}}
        </section>
        {{/educacion}}

        {{#cursos}}
        <section class="section">
            <h3 class="section-title">Cursos y Capacitaciones</h3>
            {{cursos}}
        </section>
        {{/cursos}}

        {{#habilidades}}
        <section class="section">
            <h3 class="section-title">Habilidades</h3>
            <div class="habilidades-lista">{{habilidades}}</div>
        </section>
        {{/habilidades}}

        {{#referencias}}
        <section class="section">
            <h3 class="section-title">Referencias</h3>
            {{referencias}}
        </section>
        {{/referencias}}
    </div>
</body>
</html>
        `
    },
    {
        id: "basico-2",
        nombre: "Minimalista",
        tipo: "basico",
        html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 0; size: letter; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; line-height: 1.55; color: #222; }
        .hoja { width: 8.5in; min-height: 11in; padding: 0.7in 0.8in; background: white; }
        .header { display: flex; gap: 30px; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 1px solid #e0e0e0; align-items: flex-start; }
        {{#foto}}
        .foto-perfil { width: 110px; height: 110px; border-radius: 4px; object-fit: cover; flex-shrink: 0; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        {{/foto}}
        .header-info { flex: 1; }
        .nombre { font-size: 24px; font-weight: 300; letter-spacing: -0.5px; color: #111; margin-bottom: 4px; }
        .profesion { font-size: 13px; font-weight: 500; color: #0033A0; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 12px; }
        .contacto { display: flex; flex-wrap: wrap; gap: 20px; font-size: 10px; color: #666; }
        .contacto-item { display: flex; align-items: center; gap: 5px; }
        .section { margin-bottom: 22px; }
        .section-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; color: #0033A0; border-bottom: 1px solid #e0e0e0; padding-bottom: 6px; margin-bottom: 14px; }
        {{#perfil}}
        .perfil-text { text-align: justify; color: #333; font-size: 11px; line-height: 1.7; }
        {{/perfil}}
        {{#datosPersonales}}
        .datos-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; font-size: 10px; margin-bottom: 18px; }
        .dato-label { font-weight: 600; color: #0033A0; display: block; }
        .dato-valor { color: #444; }
        {{/datosPersonales}}
        .item { margin-bottom: 16px; }
        .item-header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; margin-bottom: 5px; }
        .item-titulo { font-weight: 600; font-size: 12px; color: #111; }
        .item-sub { font-size: 11px; color: #555; font-weight: 400; }
        .item-fecha { font-size: 10px; color: #888; }
        .item-desc { font-size: 10.5px; color: #444; line-height: 1.6; }
        {{#habilidades}}
        .habilidades-lista { display: flex; flex-wrap: wrap; gap: 6px; }
        .habilidad-tag { background: #f5f5f5; color: #333; padding: 4px 12px; border-radius: 3px; font-size: 10px; font-weight: 500; border: 1px solid #e0e0e0; }
        {{/habilidades}}
        @media print { .hoja { padding: 0.6in 0.7in; } }
    </style>
</head>
<body>
    <div class="hoja">
        <header class="header">
            {{#foto}}<img src="{{foto}}" class="foto-perfil" alt="Foto">{{/foto}}
            <div class="header-info">
                <div class="nombre">{{nombre}}</div>
                <div class="profesion">{{profesion}}</div>
                <div class="contacto">
                    {{#tel}}<span class="contacto-item"><i class="fa-solid fa-phone"></i>{{tel}}</span>{{/tel}}
                    {{#email}}<span class="contacto-item"><i class="fa-solid fa-envelope"></i>{{email}</span>{{/email}}
                    {{#dir}}<span class="contacto-item"><i class="fa-solid fa-location-dot"></i>{{dir}</span>{{/dir}}
                </div>
            </div>
        </header>

        {{#perfil}}
        <section class="section">
            <h3 class="section-title">Perfil</h3>
            <p class="perfil-text">{{perfil}}</p>
        </section>
        {{/perfil}}

        {{#datosPersonales}}
        <section class="section">
            <h3 class="section-title">Datos Personales</h3>
            <div class="datos-grid">{{datosPersonales}}</div>
        </section>
        {{/datosPersonales}}

        {{#experiencias}}
        <section class="section">
            <h3 class="section-title">Experiencia</h3>
            {{experiencias}}
        </section>
        {{/experiencias}}

        {{#educacion}}
        <section class="section">
            <h3 class="section-title">Educación</h3>
            {{educacion}}
        </section>
        {{/educacion}}

        {{#cursos}}
        <section class="section">
            <h3 class="section-title">Cursos</h3>
            {{cursos}}
        </section>
        {{/cursos}}

        {{#habilidades}}
        <section class="section">
            <h3 class="section-title">Habilidades</h3>
            <div class="habilidades-lista">{{habilidades}}</div>
        </section>
        {{/habilidades}}

        {{#referencias}}
        <section class="section">
            <h3 class="section-title">Referencias</h3>
            {{referencias}}
        </section>
        {{/referencias}}
    </div>
</body>
</html>
        `
    }
];

// Exportar para uso en módulos (ES Modules)
export { plantillas };

// Exportar para uso en módulos (CommonJS - Node.js)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = plantillas;
}

// Hacer disponible globalmente también (para scripts no-módulo)
if (typeof window !== 'undefined') {
    window.plantillas = plantillas;
}