// js/cloudinary.js
// IMPORTANTE: Debes crear un "Upload Preset" sin firma en tu panel de Cloudinary
// Ve a Configuración > Upload > Add upload preset > Signing Mode: Unsigned
// Nómbralo "wjs_preset" (o cámbialo aquí)

const CLOUD_NAME = "fvgu3y66";
const UPLOAD_PRESET = "wjs_preset";

/**
 * Sube una imagen a Cloudinary
 * @param {File} archivo - Archivo de imagen a subir
 * @param {string} carpeta - Carpeta en Cloudinary (default: "papeleria")
 * @returns {Promise<string|null>} URL segura de la imagen o null si falla
 */
export async function subirImagen(archivo, carpeta = "papeleria") {
    if (!archivo) return null;

    const formData = new FormData();
    formData.append("file", archivo);
    formData.append("upload_preset", UPLOAD_PRESET);
    formData.append("folder", carpeta);

    try {
        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
            method: "POST",
            body: formData
        });

        if (!response.ok) throw new Error("Error al subir la imagen");

        const data = await response.json();
        return data.secure_url; // Retorna la URL de la imagen
    } catch (error) {
        console.error("Error Cloudinary:", error);
        return null;
    }
}

/**
 * Función opcional para comprimir imágenes antes de subirlas
 * @param {File} archivo - Archivo de imagen
 * @param {number} maxAncho - Ancho máximo en píxeles (default: 1200)
 * @returns {Promise<File>} Archivo comprimido
 */
export function comprimirImagen(archivo, maxAncho = 1200) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(archivo);
        reader.onload = (e) => {
            const img = new Image();
            img.src = e.target.result;
            img.onload = () => {
                const canvas = document.createElement("canvas");
                let ancho = img.width;
                let alto = img.height;

                if (ancho > maxAncho) {
                    alto = (maxAncho / ancho) * alto;
                    ancho = maxAncho;
                }

                canvas.width = ancho;
                canvas.height = alto;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, ancho, alto);

                canvas.toBlob((blob) => {
                    const nuevoArchivo = new File([blob], archivo.name, { type: "image/jpeg" });
                    resolve(nuevoArchivo);
                }, "image/jpeg", 0.85);
            };
        };
    });
}

/**
 * Genera URL optimizada de Cloudinary para mostrar imágenes
 * @param {string} publicId - ID público de la imagen en Cloudinary
 * @param {Object} opciones - Opciones de transformación
 * @returns {string} URL optimizada
 */
export function getImagenUrl(publicId, opciones = {}) {
    const { ancho, alto, crop = "fill", calidad = "auto", formato = "auto" } = opciones;
    let url = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/`;

    const transformaciones = [];
    if (ancho) transformaciones.push(`w_${ancho}`);
    if (alto) transformaciones.push(`h_${alto}`);
    if (crop) transformaciones.push(`c_${crop}`);
    if (calidad) transformaciones.push(`q_${calidad}`);
    if (formato) transformaciones.push(`f_${formato}`);

    if (transformaciones.length > 0) {
        url += transformaciones.join(",") + "/";
    }

    url += publicId;
    return url;
}

/**
 * Elimina una imagen de Cloudinary (requiere API firmada, no funciona con unsigned preset)
 * @param {string} publicId - ID público de la imagen
 * @returns {Promise<boolean>}
 */
export async function eliminarImagen(publicId) {
    // NOTA: Requiere firma de API (Signed uploads) - no funciona con preset unsigned
    console.warn("Eliminar imágenes requiere API firmada. Configura en Cloudinary Dashboard.");
    return false;
}
