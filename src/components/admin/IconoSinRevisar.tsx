/**
 * Exclamación roja que marca en el panel la información que nadie ha revisado
 * todavía (la que se cargó de fuentes externas). Desaparece al pulsar «Aprobar».
 */
export function IconoSinRevisar({ texto = 'Sin revisar' }: { texto?: string }) {
  return (
    <span className="icono-sin-revisar" role="img" aria-label={texto} title={texto}>
      !
    </span>
  );
}
