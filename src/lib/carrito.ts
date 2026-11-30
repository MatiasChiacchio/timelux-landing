// Utilidades puras del carrito de consulta por WhatsApp.
// Incluye saneamiento de almacenamiento, cálculo de totales y armado del mensaje.

import { getWhatsAppLink } from "@/src/config/site";
import { formatearPrecio } from "@/src/lib/perfumes";
import type {
  ItemCarrito,
  PerfumeEnCarrito,
  ResumenCarrito,
} from "@/src/types/carrito";
import type { Perfume } from "@/src/types/perfume";

// Clave de persistencia en localStorage para conservar la selección del cliente.
export const CLAVE_STORAGE_CARRITO: string = "timelux_carrito_v1";

// Límite razonable por fragancia para mantener la consulta manejable.
export const CANTIDAD_MAXIMA_POR_ITEM: number = 20;

// Extrae solo los campos necesarios del perfume para persistir en el carrito.
export function extraerPerfumeEnCarrito(perfume: Perfume): PerfumeEnCarrito {
  return {
    id: perfume.id,
    nombre: perfume.nombre,
    marca: perfume.marca,
    precio: perfume.precio,
    mililitros: perfume.mililitros,
    imagenUrl: perfume.imagenUrl,
  };
}

// Limita una cantidad entera al rango válido [1, CANTIDAD_MAXIMA_POR_ITEM].
export function acotarCantidadCarrito(cantidad: number): number {
  const entero: number = Math.floor(cantidad);
  if (!Number.isFinite(entero) || entero < 1) {
    return 1;
  }
  return Math.min(entero, CANTIDAD_MAXIMA_POR_ITEM);
}

// Valida datos desconocidos (por ejemplo, leídos desde localStorage)
// y devuelve una lista limpia sin duplicados ni estructuras corruptas.
export function sanearItemsCarrito(valor: unknown): ItemCarrito[] {
  if (!Array.isArray(valor)) {
    return [];
  }

  const idsVistos = new Set<string>();
  const itemsLimpios: ItemCarrito[] = [];

  for (const entrada of valor) {
    if (typeof entrada !== "object" || entrada === null) {
      continue;
    }

    const candidato = entrada as Record<string, unknown>;
    const perfumeCrudo = candidato.perfume;
    const cantidadCruda = candidato.cantidad;

    if (typeof perfumeCrudo !== "object" || perfumeCrudo === null) {
      continue;
    }

    const p = perfumeCrudo as Record<string, unknown>;

    if (
      typeof p.id !== "string" ||
      p.id.trim().length === 0 ||
      typeof p.nombre !== "string" ||
      p.nombre.trim().length === 0 ||
      typeof p.marca !== "string" ||
      typeof p.imagenUrl !== "string" ||
      typeof p.precio !== "number" ||
      !Number.isFinite(p.precio) ||
      p.precio < 0 ||
      typeof p.mililitros !== "number" ||
      !Number.isFinite(p.mililitros) ||
      p.mililitros <= 0
    ) {
      continue;
    }

    if (
      typeof cantidadCruda !== "number" ||
      !Number.isFinite(cantidadCruda) ||
      cantidadCruda < 1
    ) {
      continue;
    }

    if (idsVistos.has(p.id)) {
      continue;
    }

    idsVistos.add(p.id);
    itemsLimpios.push({
      perfume: {
        id: p.id,
        nombre: p.nombre,
        marca: p.marca,
        precio: p.precio,
        mililitros: p.mililitros,
        imagenUrl: p.imagenUrl,
      },
      cantidad: acotarCantidadCarrito(cantidadCruda),
    });
  }

  return itemsLimpios;
}

// Calcula el total de unidades y el monto estimado referencial en ARS.
export function calcularResumenCarrito(items: ItemCarrito[]): ResumenCarrito {
  let totalUnidades: number = 0;
  let totalEstimado: number = 0;

  for (const item of items) {
    totalUnidades += item.cantidad;
    totalEstimado += item.perfume.precio * item.cantidad;
  }

  return {
    totalUnidades,
    totalEstimado,
  };
}

// Construye el mensaje estructurado en español para enviar la selección a WhatsApp.
export function construirMensajeCarritoWhatsApp(items: ItemCarrito[]): string {
  if (items.length === 0) {
    return "¡Hola Timelux! Quiero asesoramiento sobre sus fragancias y catálogo.";
  }

  const { totalUnidades, totalEstimado } = calcularResumenCarrito(items);
  const etiquetaUnidades: string =
    totalUnidades === 1 ? "1 unidad" : `${totalUnidades} unidades`;

  const lineasProductos: string = items
    .map((item: ItemCarrito) => {
      const marcaTexto: string = item.perfume.marca.trim() || "Timelux";
      const subtotal: string = formatearPrecio(
        item.perfume.precio * item.cantidad,
      );
      return `• ${item.cantidad}× ${item.perfume.nombre} — ${marcaTexto} (${item.perfume.mililitros} ml) · ${subtotal}`;
    })
    .join("\n");

  return [
    "¡Hola Timelux! Quiero consultar disponibilidad y precios por esta selección:",
    "",
    lineasProductos,
    "",
    `Total estimado (${etiquetaUnidades}): ${formatearPrecio(totalEstimado)}`,
    "",
    "¿Tienen stock y promos vigentes por transferencia o USDT?",
  ].join("\n");
}

// Genera el enlace seguro wa.me con el mensaje del carrito codificado.
export function enlaceWhatsAppCarrito(items: ItemCarrito[]): string {
  return getWhatsAppLink(construirMensajeCarritoWhatsApp(items));
}
