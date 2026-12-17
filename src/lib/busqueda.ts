// Motor de búsqueda e indexación del catálogo de Timelux.
// Preprocesa cada fragancia una sola vez para filtrar letra por letra
// con prioridad por prefijo, soporte multipalabra y orden por relevancia.

import type { Perfume } from "@/src/types/perfume";

// Entrada preprocesada para evitar normalizaciones repetidas en cada tecla.
export interface PerfumeIndexado {
  perfume: Perfume;
  nombre: string;
  nombreCompacto: string;
  palabrasNombre: string[];
  marca: string;
  marcaCompacta: string;
  palabrasMarca: string[];
  notas: string;
  palabrasNotas: string[];
  descripcion: string;
  genero: string;
  tipo: string;
}

// Resultado de búsqueda acompañado de su puntaje de relevancia.
export interface ResultadoBusqueda {
  perfume: Perfume;
  puntaje: number;
}

// Normaliza texto: minúsculas, sin tildes y signos de puntuación como espacios.
export function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Versión compacta sin espacios para empatar variantes como "9pm" y "9 PM".
function compactarTexto(textoNormalizado: string): string {
  return textoNormalizado.replace(/\s+/g, "");
}

// Divide texto normalizado en palabras no vacías.
function extraerPalabras(textoNormalizado: string): string[] {
  return textoNormalizado.length > 0 ? textoNormalizado.split(" ") : [];
}

// Construye el índice de búsqueda una vez por lista de perfumes.
export function crearIndiceBusqueda(perfumes: Perfume[]): PerfumeIndexado[] {
  return perfumes.map((perfume: Perfume): PerfumeIndexado => {
    const nombre: string = normalizarTexto(perfume.nombre);
    const marca: string = normalizarTexto(perfume.marca);
    const notas: string = normalizarTexto(
      [
        ...perfume.notas.salida,
        ...perfume.notas.corazon,
        ...perfume.notas.fondo,
      ].join(" "),
    );
    const descripcion: string = normalizarTexto(perfume.descripcionCorta);
    const genero: string = normalizarTexto(perfume.genero);
    const tipo: string = perfume.tipo === "arabe" ? "arabe arabes" : "disenador";

    return {
      perfume,
      nombre,
      nombreCompacto: compactarTexto(nombre),
      palabrasNombre: extraerPalabras(nombre),
      marca,
      marcaCompacta: compactarTexto(marca),
      palabrasMarca: extraerPalabras(marca),
      notas,
      palabrasNotas: extraerPalabras(notas),
      descripcion,
      genero,
      tipo,
    };
  });
}

// Evalúa un token individual sobre un perfume indexado y devuelve su puntaje (0 si no coincide).
function puntuarToken(item: PerfumeIndexado, token: string): number {
  const largo: number = token.length;

  // 1. Coincidencias por inicio en nombre (máxima prioridad).
  if (item.nombre === token) {
    return 100;
  }
  if (item.nombre.startsWith(token) || item.nombreCompacto.startsWith(token)) {
    return 80;
  }
  if (item.palabrasNombre.some((palabra: string) => palabra.startsWith(token))) {
    return 65;
  }

  // 2. Coincidencias por inicio en marca.
  if (item.marca === token) {
    return 60;
  }
  if (item.marca.startsWith(token) || item.marcaCompacta.startsWith(token)) {
    return 50;
  }
  if (item.palabrasMarca.some((palabra: string) => palabra.startsWith(token))) {
    return 40;
  }

  // Con 1 sola letra, solo se filtran prefijos de nombre o marca para evitar ruido.
  if (largo === 1) {
    return 0;
  }

  // 3. Con 2+ letras, se incluyen prefijos de notas olfativas.
  if (item.palabrasNotas.some((palabra: string) => palabra.startsWith(token))) {
    return 28;
  }

  // Con 2 letras, se mantiene filtrado estricto por prefijo (sin subcadenas en medio de palabras).
  if (largo === 2) {
    return 0;
  }

  // 4. Con 3+ letras, se habilitan coincidencias parciales y campos secundarios.
  if (item.nombre.includes(token) || item.nombreCompacto.includes(token)) {
    return 24;
  }
  if (item.marca.includes(token) || item.marcaCompacta.includes(token)) {
    return 20;
  }
  if (item.notas.includes(token)) {
    return 15;
  }
  if (item.genero.startsWith(token) || item.tipo.includes(token)) {
    return 12;
  }
  if (item.descripcion.includes(token)) {
    return 6;
  }

  return 0;
}

// Calcula el puntaje total de un perfume para la consulta completa (todas las palabras deben coincidir).
export function puntuarPerfume(
  item: PerfumeIndexado,
  consultaNormalizada: string,
  tokens: string[],
): number {
  if (tokens.length === 0) {
    return 1;
  }

  let puntajeTotal: number = 0;

  for (const token of tokens) {
    const puntajeToken: number = puntuarToken(item, token);
    if (puntajeToken === 0) {
      return 0;
    }
    puntajeTotal += puntajeToken;
  }

  // Bonificación extra si la frase completa coincide al inicio del nombre o marca.
  const consultaCompacta: string = compactarTexto(consultaNormalizada);
  if (
    item.nombre.startsWith(consultaNormalizada) ||
    item.nombreCompacto.startsWith(consultaCompacta)
  ) {
    puntajeTotal += 40;
  } else if (
    item.marca.startsWith(consultaNormalizada) ||
    item.marcaCompacta.startsWith(consultaCompacta)
  ) {
    puntajeTotal += 25;
  }

  return puntajeTotal;
}

// Filtra y puntúa un índice de perfumes según una consulta de texto libre.
export function buscarPerfumes(
  indice: PerfumeIndexado[],
  consulta: string,
): ResultadoBusqueda[] {
  const normalizada: string = normalizarTexto(consulta);

  if (normalizada.length === 0) {
    return indice.map((item: PerfumeIndexado) => ({
      perfume: item.perfume,
      puntaje: 0,
    }));
  }

  const tokens: string[] = extraerPalabras(normalizada);
  const resultados: ResultadoBusqueda[] = [];

  for (const item of indice) {
    const puntaje: number = puntuarPerfume(item, normalizada, tokens);
    if (puntaje > 0) {
      resultados.push({ perfume: item.perfume, puntaje });
    }
  }

  return resultados;
}
