// Modelo de datos del carrito de consulta por WhatsApp en Timelux.
// Define los tipos estrictos para ítems, resumen y contexto global.

import type { Perfume } from "@/src/types/perfume";

// Subconjunto liviano de Perfume almacenado en el carrito y en localStorage.
export type PerfumeEnCarrito = Pick<
  Perfume,
  "id" | "nombre" | "marca" | "precio" | "mililitros" | "imagenUrl"
>;

// Ítem individual dentro del carrito de consulta.
export interface ItemCarrito {
  perfume: PerfumeEnCarrito;
  cantidad: number;
}

// Totales calculados del carrito para mostrar en la interfaz y en WhatsApp.
export interface ResumenCarrito {
  totalUnidades: number;
  totalEstimado: number;
}

// Contrato público del contexto global del carrito.
export interface EstadoCarritoContexto {
  items: ItemCarrito[];
  abierto: boolean;
  totalUnidades: number;
  totalEstimado: number;
  agregarPerfume: (perfume: Perfume, cantidad?: number) => void;
  actualizarCantidad: (perfumeId: string, cantidad: number) => void;
  eliminarPerfume: (perfumeId: string) => void;
  vaciarCarrito: () => void;
  obtenerCantidad: (perfumeId: string) => number;
  abrirCarrito: () => void;
  cerrarCarrito: () => void;
  alternarCarrito: () => void;
}
