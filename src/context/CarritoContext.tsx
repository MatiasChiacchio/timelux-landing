'use client';

// Contexto global del carrito de consulta por WhatsApp.
// Usa useSyncExternalStore para hidratar desde localStorage sin desajustes SSR.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  acotarCantidadCarrito,
  CANTIDAD_MAXIMA_POR_ITEM,
  CLAVE_STORAGE_CARRITO,
  calcularResumenCarrito,
  extraerPerfumeEnCarrito,
  sanearItemsCarrito,
} from "@/src/lib/carrito";
import type {
  EstadoCarritoContexto,
  ItemCarrito,
} from "@/src/types/carrito";
import type { Perfume } from "@/src/types/perfume";

const ITEMS_VACIOS: ItemCarrito[] = [];

// Store externo mínimo en memoria sincronizado con localStorage.
let itemsEnMemoria: ItemCarrito[] = ITEMS_VACIOS;
let storeHidratado: boolean = false;
const suscriptores = new Set<() => void>();

function emitirCambioStore(): void {
  for (const listener of suscriptores) {
    listener();
  }
}

function suscribirStore(listener: () => void): () => void {
  suscriptores.add(listener);
  return (): void => {
    suscriptores.delete(listener);
  };
}

function obtenerSnapshotCliente(): ItemCarrito[] {
  return itemsEnMemoria;
}

function obtenerSnapshotServidor(): ItemCarrito[] {
  return ITEMS_VACIOS;
}

function leerItemsDesdeStorage(): ItemCarrito[] {
  try {
    const crudo: string | null = window.localStorage.getItem(
      CLAVE_STORAGE_CARRITO,
    );
    if (!crudo) {
      return ITEMS_VACIOS;
    }
    const parsed: unknown = JSON.parse(crudo);
    return sanearItemsCarrito(parsed);
  } catch {
    return ITEMS_VACIOS;
  }
}

function guardarItemsEnStorage(items: ItemCarrito[]): void {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(CLAVE_STORAGE_CARRITO);
      return;
    }
    window.localStorage.setItem(CLAVE_STORAGE_CARRITO, JSON.stringify(items));
  } catch {
    // Si localStorage no está disponible (modo privado estricto o cuota),
    // el carrito continúa funcionando normalmente en memoria.
  }
}

function actualizarItemsStore(
  actualizador: (previos: ItemCarrito[]) => ItemCarrito[],
): void {
  const siguientes: ItemCarrito[] = actualizador(itemsEnMemoria);
  itemsEnMemoria = siguientes;
  if (storeHidratado) {
    guardarItemsEnStorage(siguientes);
  }
  emitirCambioStore();
}

const CarritoContext = createContext<EstadoCarritoContexto | null>(null);

// Proveedor global que envuelve la aplicación desde app/layout.tsx.
export function CarritoProvider({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  const items: ItemCarrito[] = useSyncExternalStore(
    suscribirStore,
    obtenerSnapshotCliente,
    obtenerSnapshotServidor,
  );
  const [abierto, setAbierto] = useState<boolean>(false);
  const [anuncioAccesible, setAnuncioAccesible] = useState<string>("");

  // Hidrata el carrito desde localStorage al montar y escucha cambios en otras pestañas.
  useEffect(() => {
    storeHidratado = true;
    const iniciales: ItemCarrito[] = leerItemsDesdeStorage();
    itemsEnMemoria = iniciales;
    emitirCambioStore();

    function manejarCambioStorage(evento: StorageEvent): void {
      if (evento.key !== CLAVE_STORAGE_CARRITO) {
        return;
      }
      itemsEnMemoria = leerItemsDesdeStorage();
      emitirCambioStore();
    }

    window.addEventListener("storage", manejarCambioStorage);
    return (): void => {
      window.removeEventListener("storage", manejarCambioStorage);
    };
  }, []);

  const agregarPerfume = useCallback(
    (perfume: Perfume, cantidad: number = 1): void => {
      const incremento: number = acotarCantidadCarrito(cantidad);
      let alcanzoLimite: boolean = false;

      actualizarItemsStore((previos: ItemCarrito[]) => {
        const indiceExistente: number = previos.findIndex(
          (item: ItemCarrito) => item.perfume.id === perfume.id,
        );

        if (indiceExistente === -1) {
          return [
            ...previos,
            {
              perfume: extraerPerfumeEnCarrito(perfume),
              cantidad: incremento,
            },
          ];
        }

        return previos.map((item: ItemCarrito, indice: number) => {
          if (indice !== indiceExistente) {
            return item;
          }
          const nuevaCantidad: number = Math.min(
            item.cantidad + incremento,
            CANTIDAD_MAXIMA_POR_ITEM,
          );
          if (nuevaCantidad === item.cantidad) {
            alcanzoLimite = true;
          }
          return {
            ...item,
            cantidad: nuevaCantidad,
          };
        });
      });

      setAnuncioAccesible(
        alcanzoLimite
          ? `${perfume.nombre} alcanzó el máximo permitido en el carrito.`
          : `${perfume.nombre} agregado al carrito de consulta.`,
      );
    },
    [],
  );

  const actualizarCantidad = useCallback(
    (perfumeId: string, cantidad: number): void => {
      if (cantidad <= 0) {
        actualizarItemsStore((previos: ItemCarrito[]) =>
          previos.filter(
            (item: ItemCarrito) => item.perfume.id !== perfumeId,
          ),
        );
        setAnuncioAccesible("Perfume quitado del carrito.");
        return;
      }

      const cantidadAcotada: number = acotarCantidadCarrito(cantidad);
      actualizarItemsStore((previos: ItemCarrito[]) =>
        previos.map((item: ItemCarrito) =>
          item.perfume.id === perfumeId
            ? { ...item, cantidad: cantidadAcotada }
            : item,
        ),
      );
    },
    [],
  );

  const eliminarPerfume = useCallback((perfumeId: string): void => {
    let nombreEliminado: string = "";
    actualizarItemsStore((previos: ItemCarrito[]) =>
      previos.filter((item: ItemCarrito) => {
        if (item.perfume.id === perfumeId) {
          nombreEliminado = item.perfume.nombre;
          return false;
        }
        return true;
      }),
    );

    if (nombreEliminado) {
      setAnuncioAccesible(`${nombreEliminado} quitado del carrito.`);
    }
  }, []);

  const vaciarCarrito = useCallback((): void => {
    actualizarItemsStore(() => ITEMS_VACIOS);
    setAnuncioAccesible("Se vació el carrito de consulta.");
  }, []);

  const obtenerCantidad = useCallback(
    (perfumeId: string): number => {
      const encontrado: ItemCarrito | undefined = items.find(
        (item: ItemCarrito) => item.perfume.id === perfumeId,
      );
      return encontrado ? encontrado.cantidad : 0;
    },
    [items],
  );

  const abrirCarrito = useCallback((): void => setAbierto(true), []);
  const cerrarCarrito = useCallback((): void => setAbierto(false), []);
  const alternarCarrito = useCallback(
    (): void => setAbierto((previo: boolean) => !previo),
    [],
  );

  const resumen = useMemo(() => calcularResumenCarrito(items), [items]);

  const valorContexto: EstadoCarritoContexto = useMemo(
    () => ({
      items,
      abierto,
      totalUnidades: resumen.totalUnidades,
      totalEstimado: resumen.totalEstimado,
      agregarPerfume,
      actualizarCantidad,
      eliminarPerfume,
      vaciarCarrito,
      obtenerCantidad,
      abrirCarrito,
      cerrarCarrito,
      alternarCarrito,
    }),
    [
      items,
      abierto,
      resumen.totalUnidades,
      resumen.totalEstimado,
      agregarPerfume,
      actualizarCantidad,
      eliminarPerfume,
      vaciarCarrito,
      obtenerCantidad,
      abrirCarrito,
      cerrarCarrito,
      alternarCarrito,
    ],
  );

  return (
    <CarritoContext.Provider value={valorContexto}>
      {children}
      {/* Región viva para lectores de pantalla al modificar la selección */}
      <div role="status" aria-live="polite" className="sr-only">
        {anuncioAccesible}
      </div>
    </CarritoContext.Provider>
  );
}

// Hook seguro para consumir el carrito desde cualquier Client Component.
export function useCarrito(): EstadoCarritoContexto {
  const contexto = useContext(CarritoContext);
  if (!contexto) {
    throw new Error("useCarrito debe usarse dentro de un CarritoProvider.");
  }
  return contexto;
}
