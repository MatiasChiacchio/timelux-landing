'use client';

// Panel lateral deslizable (drawer) del carrito de consulta por WhatsApp.
// Client Component accesible: cierre con Escape, bloqueo de scroll y retorno de foco.

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useCarrito } from "@/src/context/CarritoContext";
import {
  CANTIDAD_MAXIMA_POR_ITEM,
  enlaceWhatsAppCarrito,
} from "@/src/lib/carrito";
import { formatearPrecio } from "@/src/lib/perfumes";
import type { ItemCarrito } from "@/src/types/carrito";

// Panel lateral Warm Ivory donde el cliente revisa su selección y la envía a WhatsApp.
export default function DrawerCarrito(): React.JSX.Element | null {
  const {
    items,
    abierto,
    totalUnidades,
    totalEstimado,
    actualizarCantidad,
    eliminarPerfume,
    vaciarCarrito,
    cerrarCarrito,
  } = useCarrito();

  const botonCerrarRef = useRef<HTMLButtonElement>(null);

  // Gestiona cierre con Escape, bloqueo de scroll y restauración de foco al cerrar.
  useEffect(() => {
    if (!abierto) {
      return;
    }

    const elementoPrevio: HTMLElement | null =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const overflowPrevio: string = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botonCerrarRef.current?.focus();

    function manejarTecla(evento: KeyboardEvent): void {
      if (evento.key === "Escape") {
        cerrarCarrito();
      }
    }

    document.addEventListener("keydown", manejarTecla);

    return (): void => {
      document.body.style.overflow = overflowPrevio;
      document.removeEventListener("keydown", manejarTecla);
      elementoPrevio?.focus();
    };
  }, [abierto, cerrarCarrito]);

  if (!abierto) {
    return null;
  }

  const enlaceWhatsApp: string = enlaceWhatsAppCarrito(items);
  const etiquetaUnidades: string =
    totalUnidades === 1 ? "1 unidad" : `${totalUnidades} unidades`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-carrito"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Fondo translúcido para cerrar al tocar fuera */}
      <div
        aria-hidden="true"
        onClick={cerrarCarrito}
        className="fixed inset-0 bg-[#141416]/45 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none"
      />

      {/* Panel lateral derecho Warm Ivory */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#a6caeb]/45 bg-[#fffff4] shadow-2xl">
        {/* Cabecera fija del drawer */}
        <header className="flex items-center justify-between border-b border-[#a6caeb]/35 px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1e3a5f]">
              Consulta personalizada
            </p>
            <h2
              id="titulo-carrito"
              className="mt-0.5 font-serif text-2xl font-semibold text-[#141416]"
            >
              Tu selección
            </h2>
            {totalUnidades > 0 ? (
              <p className="text-xs font-medium text-[#5e626e]">
                {etiquetaUnidades} para consultar
              </p>
            ) : null}
          </div>

          <button
            ref={botonCerrarRef}
            type="button"
            onClick={cerrarCarrito}
            aria-label="Cerrar carrito de consulta"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#a6caeb]/45 bg-white/95 text-[#141416] shadow-sm transition-colors duration-200 hover:border-[#c40a0a]/40 hover:text-[#c40a0a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffff4]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {/* Cuerpo desplazable: estado vacío o lista de fragancias */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#a6caeb]/35 bg-white/90 px-6 py-12 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#a6caeb]/40 bg-[#a6caeb]/15 text-[#1e3a5f]">
                <ShoppingBag size={24} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-[#141416]">
                Tu selección está vacía
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#5e626e]">
                Agregá los perfumes que quieras consultar y envianos toda la
                lista junta por WhatsApp.
              </p>
              <Link
                href="/perfumes"
                onClick={cerrarCarrito}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#c40a0a] px-6 py-2.5 text-sm font-semibold text-[#fffff4] transition-colors duration-200 hover:bg-[#a30808] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5" aria-label="Perfumes en tu selección">
              {items.map((item: ItemCarrito) => {
                const { perfume, cantidad } = item;
                const subtotal: number = perfume.precio * cantidad;
                const alcanzoMaximo: boolean =
                  cantidad >= CANTIDAD_MAXIMA_POR_ITEM;

                return (
                  <li
                    key={perfume.id}
                    className="rounded-2xl border border-[#a6caeb]/35 bg-white/95 p-3.5 shadow-sm transition-colors duration-200 hover:border-[#a6caeb]/60"
                  >
                    <div className="flex gap-3.5">
                      {/* Miniatura del frasco */}
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#a6caeb]/30 bg-white p-1">
                        <Image
                          src={perfume.imagenUrl}
                          alt={`Frasco de ${perfume.nombre} de ${perfume.marca}`}
                          fill
                          sizes="64px"
                          className="object-contain p-1"
                        />
                      </div>

                      {/* Datos principales y botón eliminar */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f]">
                              {perfume.marca || "Timelux"}
                            </p>
                            <h3 className="line-clamp-2 font-serif text-base font-semibold leading-snug text-[#141416]">
                              {perfume.nombre}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={(): void => eliminarPerfume(perfume.id)}
                            aria-label={`Quitar ${perfume.nombre} del carrito`}
                            className="-mr-1.5 -mt-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#5e626e] transition-colors duration-200 hover:bg-[#c40a0a]/10 hover:text-[#c40a0a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f]"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>

                        <p className="mt-0.5 text-xs text-[#5e626e]">
                          {perfume.mililitros} ml ·{" "}
                          {formatearPrecio(perfume.precio)} c/u
                        </p>

                        {/* Controles de cantidad y subtotal */}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div
                            role="group"
                            aria-label={`Cantidad de ${perfume.nombre}`}
                            className="inline-flex items-center rounded-full border border-[#a6caeb]/50 bg-[#fffff4]"
                          >
                            <button
                              type="button"
                              onClick={(): void =>
                                actualizarCantidad(perfume.id, cantidad - 1)
                              }
                              aria-label={
                                cantidad === 1
                                  ? `Quitar ${perfume.nombre} del carrito`
                                  : `Disminuir cantidad de ${perfume.nombre}`
                              }
                              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-l-full text-[#141416] transition-colors duration-200 hover:bg-[#a6caeb]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e3a5f]"
                            >
                              <Minus size={14} aria-hidden="true" />
                            </button>

                            <span
                              aria-live="polite"
                              className="min-w-[24px] px-1 text-center text-sm font-semibold tabular-nums text-[#141416]"
                            >
                              {cantidad}
                            </span>

                            <button
                              type="button"
                              disabled={alcanzoMaximo}
                              onClick={(): void =>
                                actualizarCantidad(perfume.id, cantidad + 1)
                              }
                              aria-label={`Aumentar cantidad de ${perfume.nombre}`}
                              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-r-full text-[#141416] transition-colors duration-200 hover:bg-[#a6caeb]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e3a5f] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus size={14} aria-hidden="true" />
                            </button>
                          </div>

                          <p className="text-base font-bold tracking-tight text-[#141416]">
                            {formatearPrecio(subtotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Pie fijo con total estimado y CTA principal hacia WhatsApp */}
        {items.length > 0 ? (
          <footer className="border-t border-[#a6caeb]/35 bg-white/95 px-5 py-4 backdrop-blur-md sm:px-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[#5e626e]">
                Total estimado ({etiquetaUnidades})
              </span>
              <span className="text-2xl font-bold tracking-tight text-[#141416]">
                {formatearPrecio(totalEstimado)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5e626e]">
              Valores referenciales en ARS · Confirmación final y promos por
              WhatsApp
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <a
                href={enlaceWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#c40a0a] px-6 py-3 text-sm font-semibold text-[#fffff4] shadow-md transition-all duration-300 hover:bg-[#a30808] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-95"
              >
                <MessageCircle size={18} aria-hidden="true" />
                Consultar selección por WhatsApp
              </a>

              <button
                type="button"
                onClick={vaciarCarrito}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full border border-[#a6caeb]/60 bg-white/90 px-5 py-2 text-xs font-semibold text-[#1e3a5f] transition-colors duration-200 hover:border-[#c40a0a]/40 hover:bg-[#c40a0a]/5 hover:text-[#c40a0a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
                Vaciar carrito
              </button>
            </div>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
