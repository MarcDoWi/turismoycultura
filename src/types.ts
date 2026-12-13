export type CategoriaLugar =
  | 'patrimonio'
  | 'religioso'
  | 'naturaleza'
  | 'museo'
  | 'arqueologia'
  | 'gastronomia';

export interface Lugar {
  id: string;
  nombre: string;
  categoria: CategoriaLugar;
  /** [latitud, longitud]. Coordenadas aproximadas: revisar sobre el terreno. */
  coordenadas: [number, number];
  descripcion: string;
  /** Fotos del lugar, en orden. La primera es la principal. */
  fotos: FotoLugar[];
}

export interface FotoLugar {
  /** URL pública de la imagen (Supabase Storage). */
  url: string;
  /** Pie de foto opcional; si no hay, el texto alternativo es el nombre del lugar. */
  pie: string;
}

export interface Leyenda {
  titulo: string;
  texto: string;
}

export interface Fiesta {
  nombre: string;
  /** Cuándo se celebra, en texto legible ("2 de mayo", "Semana Santa"). */
  cuando: string;
  descripcion: string;
}

export interface Municipio {
  /** Clave primaria en la tabla municipios. */
  bdId: number;
  /** Slug, se usa en la URL: /caravaca */
  id: string;
  nombre: string;
  /** Una línea que resume el municipio, se muestra al pasar por el mapa. */
  sena: string;
  intro: string;
  centro: [number, number];
  zoom: number;
  historia: string[];
  leyendas: Leyenda[];
  fiestas: Fiesta[];
  /** Platos, dulces y vinos del municipio. */
  gastronomia: string[];
  lugares: Lugar[];
}
