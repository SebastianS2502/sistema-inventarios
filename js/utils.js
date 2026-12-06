// Utilidades compartidas por las vistas de la app.

const IMGBB_KEY = "2a1a1f0088d82f019132d681104e8a77";
const MAX_BYTES = 1_000_000;

/** Atajo para document.getElementById. */
export const $ = (id) => document.getElementById(id);

/** Escapa texto para insertarlo de forma segura dentro de HTML. */
export function escaparHtml(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function tamanoAproxBytes(dataUrl) {
  const base64 = dataUrl.split(",")[1] || "";
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Comprime una imagen (máx. ~1 MB, JPEG calidad 0.8) y la sube a ImgBB.
 * @param {File|Blob} file
 * @returns {Promise<string>} URL pública de la imagen
 */
export async function comprimirYSubirImagen(file) {
  const bitmap = await createImageBitmap(file);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  function pintar(ancho, alto) {
    canvas.width = ancho;
    canvas.height = alto;
    ctx.fillStyle = "#ffffff"; // fondo blanco para PNG con transparencia
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
  }

  // Escalar para que el lado mayor no pase de 1600 px
  const MAX_DIM = 1600;
  const escala = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
  let ancho = Math.max(1, Math.round(bitmap.width * escala));
  let alto = Math.max(1, Math.round(bitmap.height * escala));

  pintar(ancho, alto);

  // Bajar calidad (0.8 → 0.3)
  let calidad = 0.8;
  let dataUrl = canvas.toDataURL("image/jpeg", calidad);

  while (tamanoAproxBytes(dataUrl) > MAX_BYTES && calidad > 0.3) {
    calidad = Math.max(0.3, calidad - 0.1);
    dataUrl = canvas.toDataURL("image/jpeg", calidad);
  }

  // Si aún pesa demasiado, reducir dimensiones y volver a dibujar desde el bitmap
  while (tamanoAproxBytes(dataUrl) > MAX_BYTES && Math.max(ancho, alto) > 400) {
    ancho = Math.max(1, Math.round(ancho * 0.8));
    alto = Math.max(1, Math.round(alto * 0.8));
    pintar(ancho, alto);
    dataUrl = canvas.toDataURL("image/jpeg", 0.7);
  }

  if (bitmap.close) bitmap.close();

  const base64 = dataUrl.split(",")[1];
  const formData = new FormData();
  formData.append("image", base64);

  const respuesta = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`, {
    method: "POST",
    body: formData
  });

  const datos = await respuesta.json();
  if (!respuesta.ok || !datos.success || !datos.data?.url) {
    throw new Error(datos?.error?.message || "ImgBB rechazó la imagen");
  }

  return datos.data.url;
}
