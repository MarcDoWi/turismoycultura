/*
 * Preparación de las fotos antes de subirlas a Storage, en el navegador:
 *   - Se reducen a un tamaño de pantalla: las fotos de móvil pesan varios MB y
 *     la web nunca las enseña tan grandes.
 *   - Se vuelven a codificar (WebP, o JPEG si el navegador no sabe hacer WebP).
 *     Así se quitan también los metadatos de la cámara, como la posición GPS
 *     de quien hizo la foto.
 */

/** Lado más largo de la foto subida, en píxeles. */
const LADO_MAXIMO = 1920;
/** El bucket rechaza archivos más grandes (ver la migración de fotos). */
export const TAMANO_MAXIMO = 5 * 1024 * 1024;
export const TIPOS_ADMITIDOS = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface ImagenPreparada {
  blob: Blob;
  extension: 'webp' | 'jpg';
}

const aBlob = (lienzo: HTMLCanvasElement, tipo: string, calidad: number) =>
  new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, tipo, calidad));

export async function prepararImagen(archivo: File): Promise<ImagenPreparada> {
  if (!(TIPOS_ADMITIDOS as readonly string[]).includes(archivo.type)) {
    throw new Error(`«${archivo.name}» no es una foto JPG, PNG o WebP.`);
  }

  let mapa: ImageBitmap;
  try {
    mapa = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`No se ha podido leer «${archivo.name}». ¿Está dañada?`);
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(mapa.width * escala);
  lienzo.height = Math.round(mapa.height * escala);
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no puede preparar la foto. Prueba con otro.');
  ctx.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  mapa.close();

  // Si el navegador no sabe hacer WebP, toBlob devuelve PNG: entonces, JPEG.
  let blob = await aBlob(lienzo, 'image/webp', 0.85);
  let extension: ImagenPreparada['extension'] = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await aBlob(lienzo, 'image/jpeg', 0.85);
    extension = 'jpg';
  }
  if (!blob) throw new Error(`No se ha podido preparar «${archivo.name}».`);
  if (blob.size > TAMANO_MAXIMO) {
    throw new Error(`«${archivo.name}» sigue pesando más de 5 MB después de reducirla.`);
  }
  return { blob, extension };
}
