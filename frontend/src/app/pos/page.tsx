'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AuthGuard } from '@/components/AuthGuard';
import {
  fetchCategoriesWithProducts,
  fetchActiveShift,
  registerSale,
  checkBackendHealth,
  CategoriaDTO,
  ProductoDTO,
  TurnoCajaDTO,
  CreateSaleResponse,
  UsuarioDTO,
  formatBolivianos,
  registerLogoutEvent,
} from '@/lib/api';
import { clearSession, getSessionUser } from '@/lib/auth';
import { getProductImage } from '@/lib/productImages';
import { buildCatalogDisplay, CatalogProduct, catalogTextMatches, normalizeCatalogText } from '@/lib/catalogGroups';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Search,
  DollarSign,
  QrCode,
  Printer,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Store,
  Layers,
  ArrowLeft,
  X,
  User,
  LogOut,
  Pencil,
} from 'lucide-react';

interface CartItem {
  lineId: string;
  producto: ProductoDTO;
  cantidad: number;
  presa?: string;
  acompanamiento?: string;
}

function variantMatchesSide(productName: string, side: string) {
  const normalized = normalizeCatalogText(productName);
  return normalized.includes('mixto') ? side === 'mixto' : normalized.includes(side);
}

export default function POSPage() {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [categories, setCategories] = useState<CategoriaDTO[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'QR'>('EFECTIVO');
  const [montoRecibido, setMontoRecibido] = useState<string>('');
  const [observacion, setObservacion] = useState<string>('');
  const [activeShift, setActiveShift] = useState<TurnoCajaDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingSale, setProcessingSale] = useState<boolean>(false);
  const [saleResult, setSaleResult] = useState<CreateSaleResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [comboModalOpen, setComboModalOpen] = useState(false);
  const [selectedPresa, setSelectedPresa] = useState('');
  const [selectedAcompanamiento, setSelectedAcompanamiento] = useState('');
  const [comboQuantity, setComboQuantity] = useState(1);
  const [editingComboId, setEditingComboId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UsuarioDTO | null>(null);
  const saleLock = useRef(false);

  // Vista en tablets y celulares: 'catalogo' o 'ticket'
  const [activeTab, setActiveTab] = useState<'catalogo' | 'ticket'>('catalogo');

  useEffect(() => {
    startTransition(() => {
      const user = getSessionUser();
      if (user) {
        setCurrentUser(user);
      }
    });

    let isMounted = true;
    Promise.all([
      checkBackendHealth(),
      fetchCategoriesWithProducts(),
      fetchActiveShift(),
    ])
      .then(([, catData, shift]) => {
        if (isMounted) {
          setCategories(catData);
          setActiveShift(shift);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Error al conectar con el servidor.';
          setErrorMessage(msg);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Aplanar todos los productos con el nombre de su categoría
  const allProducts: (ProductoDTO & { categoriaNombre: string })[] = categories.flatMap(
    (cat) =>
      (cat.productos || []).map((p) => ({
        ...p,
        categoriaNombre: cat.nombre,
      })),
  );

  // Filtrado de productos por categoría y búsqueda en tiempo real
  const comboVariants = allProducts.filter((p) => normalizeCatalogText(p.categoriaNombre) === 'porcion simple');
  const simplePieces = ['pierna', 'pecho', 'ala', 'entrepierna'].filter((piece) => comboVariants.some((p) => normalizeCatalogText(p.nombre).includes(piece)));
  const comboCardProducts = buildCatalogDisplay(allProducts as CatalogProduct[]);
  const filteredProducts = comboCardProducts.filter((p) => {
    const matchesCategory =
      selectedCategory === 'todas' ||
      p.categoriaNombre.toLowerCase() === selectedCategory.toLowerCase();

    const matchesSearch =
      searchQuery.trim() === '' ||
      catalogTextMatches(p.nombre, searchQuery) ||
      catalogTextMatches(p.categoriaNombre, searchQuery) ||
      catalogTextMatches(p.descripcion || '', searchQuery) ||
      (p.esComboSimple && /pierna|pecho|pechuga|ala|entrepierna|arroz|fideo|mixto/.test(normalizeCatalogText(searchQuery)));

    return matchesCategory && matchesSearch;
  });

  // Operaciones del Carrito
  const addToCart = (product: ProductoDTO) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.producto.id_producto === product.id_producto && !i.presa);
      if (existing) return prev.map((i) => i.lineId === existing.lineId ? { ...i, cantidad: i.cantidad + 1 } : i);
      return [...prev, { lineId: crypto.randomUUID(), producto: product, cantidad: 1 }];
    });
  };

  const selectedComboVariant = comboVariants.find((product) => {
    const name = normalizeCatalogText(product.nombre);
    const side = normalizeCatalogText(selectedAcompanamiento);
    return selectedPresa && side && name.includes(selectedPresa) && variantMatchesSide(product.nombre, side);
  });

  const confirmCombo = () => {
    if (!selectedComboVariant || comboQuantity < 1) return;
    setCart((previous) => {
      const remaining = previous.filter((item) => item.lineId !== editingComboId);
      return [...remaining, { lineId: editingComboId || crypto.randomUUID(), producto: selectedComboVariant, cantidad: comboQuantity, presa: selectedPresa, acompanamiento: selectedAcompanamiento }];
    });
    setComboModalOpen(false); setComboQuantity(1); setEditingComboId(null);
  };

  const editCombo = (item: CartItem) => {
    const normalized = normalizeCatalogText(item.producto.nombre);
    setSelectedPresa(item.presa || simplePieces.find((piece) => normalized.includes(piece)) || '');
    setSelectedAcompanamiento(item.acompanamiento || (normalized.includes('mixto') ? 'mixto' : normalized.includes('fideo') ? 'fideo' : 'arroz'));
    setComboQuantity(item.cantidad); setEditingComboId(item.lineId); setComboModalOpen(true);
  };

  const updateQuantity = (lineId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.lineId === lineId) {
            const newQty = i.cantidad + delta;
            return newQty > 0 ? { ...i, cantidad: newQty } : null;
          }
          return i;
        })
        .filter(Boolean) as CartItem[],
    );
  };

  const removeFromCart = (lineId: string) => {
    setCart((prev) => prev.filter((i) => i.lineId !== lineId));
  };

  const clearCart = () => {
    setCart([]);
    setMontoRecibido('');
    setObservacion('');
    setErrorMessage('');
  };

  // Cálculos monetarios
  const subtotalVenta = cart.reduce((acc, item) => {
    return acc + Number(item.producto.precio_venta) * item.cantidad;
  }, 0);

  const totalVenta = subtotalVenta;

  const cambioCalculado =
    metodoPago === 'EFECTIVO' && montoRecibido
      ? Math.max(0, Number(montoRecibido) - totalVenta)
      : 0;

  const totalItemsCount = cart.reduce((acc, item) => acc + item.cantidad, 0);

  // Cobrar y emitir venta
  const handleCheckout = async () => {
    if (saleLock.current || processingSale || cart.length === 0) return;

    if (metodoPago === 'EFECTIVO' && (!montoRecibido || !Number.isFinite(Number(montoRecibido)))) {
      setErrorMessage('Ingresa el monto recibido en efectivo para continuar.');
      return;
    }

    if (metodoPago === 'EFECTIVO' && montoRecibido && Number(montoRecibido) < totalVenta) {
      setErrorMessage('El monto recibido en efectivo es menor al total de la venta.');
      return;
    }

    saleLock.current = true;
    setProcessingSale(true);
    setErrorMessage('');

    try {
      const payload = {
        metodo_pago: metodoPago,
        items: cart.map((i) => ({
          id_producto: i.producto.id_producto,
          cantidad: i.cantidad,
          presa: i.presa,
          acompanamiento: i.acompanamiento,
        })),
        monto_recibido:
          metodoPago === 'EFECTIVO' && montoRecibido ? Number(montoRecibido) : totalVenta,
        observacion: observacion.trim() || undefined,
        id_turno_caja: activeShift?.id_turno_caja,
      };

      const result = await registerSale(payload);
      if (!result?.success || !result.venta?.id_venta || !result.venta.numero_comprobante) {
        throw new Error('El servidor no confirmó el registro de la venta. El ticket se conservó para reintentar.');
      }

      // Mostrar comprobante térmico exitoso
      setSaleResult(result);

      // Limpiar carrito ÚNICAMENTE tras confirmación exitosa de la venta en base de datos
      setCart([]);
      setMontoRecibido('');
      setObservacion('');

      // Si estábamos en pestaña de ticket en móvil, regresar a catálogo tras el cobro
      setActiveTab('catalogo');

      // Disparar ventana de impresión térmica de manera limpia
      setTimeout(() => {
        window.print();
      }, 400);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al procesar la venta en el servidor';
      setErrorMessage(msg);
    } finally {
      saleLock.current = false;
      setProcessingSale(false);
    }
  };

  const handleLogout = async () => {
    try { await registerLogoutEvent(); } catch { /* La sesión local debe cerrarse aunque el servidor no responda. */ }
    clearSession();
    router.push('/login');
  };

  if (loading) {
    return <AuthGuard><main className="grid min-h-[100dvh] place-items-center bg-[#FFF1DF] text-[#4B2118]"><div className="flex items-center gap-3 text-sm font-semibold text-[#785044]"><RefreshCw className="h-5 w-5 animate-spin text-[#C91019]"/>Verificando turno de caja…</div></main></AuthGuard>;
  }

  if (!activeShift) {
    return <AuthGuard><main className="grid min-h-[100dvh] place-items-center bg-[#FFF1DF] p-4 text-[#4B2118]"><section className="w-full max-w-lg rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-7 text-center shadow-lg"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FFE5AE] text-[#C91019]"><AlertCircle className="h-7 w-7"/></div><h1 className="mt-4 text-2xl font-black">Caja cerrada</h1><p className="mt-2 text-sm leading-6 text-[#785044]">Para iniciar ventas y emitir tickets, primero abre un turno desde Control de Caja. El acceso al POS no abre ni administra la caja.</p><div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row"><Link href="/caja" className="rounded-xl bg-[#C91019] px-5 py-3 text-sm font-black text-white hover:bg-[#632015]">Ir a Control de Caja</Link><Link href="/" className="rounded-xl border border-[#EFC9A5] px-5 py-3 text-sm font-bold">Volver al inicio</Link></div></section></main></AuthGuard>;
  }

  return (
    <AuthGuard>
      <div className="app-shell min-h-screen bg-[#FFF1DF] text-[#4B2118] flex flex-col font-sans selection:bg-[#E21B19] selection:text-[#C91019]">
        {/* ===================================================================== */}
        {/* HEADER SUPERIOR DEL POS */}
        {/* ===================================================================== */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b-4 border-[#FFBE25] bg-gradient-to-r from-[#632015] via-[#54170F] to-[#42130F] px-3 py-2.5 text-white shadow-md no-print sm:px-4">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Link
              href="/"
              className="flex items-center space-x-1 text-xs font-bold text-white hover:text-[#E21B19] bg-black/20 hover:bg-black/35 px-2.5 py-1.5 rounded-xl transition"
              title="Volver al Panel de Inicio"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Inicio</span>
            </Link>

            <Link
              href="/catalogo"
              className="flex items-center space-x-1 text-xs font-bold text-white hover:text-[#E21B19] bg-black/20 hover:bg-black/35 px-2.5 py-1.5 rounded-xl transition"
              title="Ver Catálogo"
            >
              <Layers className="w-4 h-4" />
              <span className="hidden sm:inline">Catálogo</span>
            </Link>

            <Link href="/" className="flex items-center space-x-2">
              <div className="relative w-8 h-8 sm:w-9 sm:h-9 flex-shrink-0">
                <Image
                  src="/logo-broaster.png"
                  alt="Broaster Express"
                  fill
                  sizes="36px"
                  className="object-contain drop-shadow"
                  priority
                  unoptimized
                />
              </div>
              <div className="hidden xs:block">
                <h1 className="text-base sm:text-lg font-black italic uppercase leading-none tracking-tight">
                  Broaster <span className="text-[#FFBE25]">Express</span>
                </h1>
                <span className="text-[10px] text-white/90 font-semibold tracking-wider uppercase flex items-center gap-1">
                  <Store className="w-3 h-3 text-[#FFBE25]" />
                  Punto de Venta (POS)
                </span>
              </div>
            </Link>
          </div>

          {/* Estado de Caja y Usuario */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {activeShift ? (
              <div className="flex items-center space-x-1.5 bg-black/20 border border-white/20 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#48C982] animate-pulse"></span>
                <span className="hidden sm:inline">Caja #{activeShift.id_turno_caja} Abierta</span>
                <Link href="/caja" className="rounded-full bg-[#FFF8EF]/15 px-2 py-1 text-[10px] font-black uppercase hover:bg-[#FFF8EF]/25">Control de Caja</Link>
              </div>
            ) : (
              <Link
                href="/caja"
                className="flex items-center space-x-1.5 rounded-full border border-[#FFD96B] bg-gradient-to-b from-[#FFBE25] to-[#F36A13] px-3 py-1 text-xs font-black text-[#4B2118] shadow"
              >
                <AlertCircle className="w-3.5 h-3.5 text-[#C91019]" />
                <span className="hidden xs:inline">Abrir Turno</span>
                <span className="xs:hidden">Caja</span>
              </Link>
            )}

            {/* Colaborador autenticado */}
            <div className="flex items-center space-x-1.5 bg-black/20 px-2.5 py-1 rounded-xl border border-white/10 text-xs text-white">
              <User className="w-3.5 h-3.5 text-[#FFBE25]" />
              <span className="font-bold hidden md:inline truncate max-w-[120px]">
                {currentUser ? currentUser.nombre_completo : 'Cajero'}
              </span>
              <span className="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase text-[#FFBE25]">
                {currentUser?.rol || 'CAJERO'}
              </span>
            </div>

            {/* Botón Cerrar Sesión */}
            <button
              onClick={handleLogout}
              title="Cerrar Sesión"
              className="flex items-center space-x-1 text-white hover:text-[#E21B19] bg-black/20 hover:bg-black/35 border border-white/20 px-2.5 py-1 rounded-xl text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* ===================================================================== */}
        {/* BARRA DE PESTAÑAS RESPONSIVA EN MÓVIL Y TABLET (< lg) */}
        {/* Permite alternar fácilmente entre Catálogo y Ticket sin comprimirlos */}
        {/* ===================================================================== */}
        <div className="lg:hidden flex items-center bg-[#FFF8EF] border-b border-[#EFC9A5] p-2 no-print sticky top-[53px] z-20 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('catalogo')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'catalogo'
                ? 'bg-gradient-to-r from-[#C91019] to-[#E21B19] text-white shadow-sm'
                : 'text-slate-600 hover:bg-[#FFF1DF]'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Menú y Catálogo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ticket')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 relative ${
              activeTab === 'ticket'
                ? 'bg-gradient-to-r from-[#C91019] to-[#E21B19] text-white shadow-sm'
                : 'text-slate-600 hover:bg-[#FFF1DF]'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Ticket de Venta</span>
            {totalItemsCount > 0 && (
              <span className="ml-1 bg-[#E21B19] text-[#4B2118] text-[10px] font-black px-1.5 py-0.2 rounded-full">
                {totalItemsCount}
              </span>
            )}
          </button>
        </div>

        {/* ===================================================================== */}
        {/* INTERFAZ DEL POS: 2 COLUMNAS (Catálogo con Fotos + Ticket de Venta) */}
        {/* En móvil se muestran por pestañas; en escritorio (lg:) ambas en paralelo */}
        {/* ===================================================================== */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden no-print">
          {/* =================================================================== */}
          {/* COLUMNA IZQUIERDA: CATÁLOGO CON IMÁGENES Y BUSCADOR */}
          {/* =================================================================== */}
          <div
            className={`flex-1 flex-col overflow-y-auto p-3 sm:p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-[#EFC9A5] ${
              activeTab === 'catalogo' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Barra de Búsqueda y Filtro de Categorías */}
            <div className="space-y-3 mb-4">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar pollo broaster, hamburguesa, bebida, guarnición..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#FFF8EF] border border-[#EFC9A5] focus:border-[#C91019] rounded-2xl pl-11 pr-4 py-2.5 sm:py-3 text-sm text-[#4B2118] placeholder-slate-400 outline-none transition shadow-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#4B2118]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Categorías (Pills Horizontales) */}
              <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
                <button
                  onClick={() => setSelectedCategory('todas')}
                  className={`px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center space-x-1.5 shadow-sm ${
                    selectedCategory === 'todas'
                      ? 'bg-gradient-to-r from-[#FFBE25] to-[#F36A13] text-[#4B2118] shadow-[#F36A13]/20'
                      : 'bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFF1DF] border border-[#EFC9A5]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Todo el Menú ({allProducts.length})</span>
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id_categoria}
                    onClick={() => setSelectedCategory(cat.nombre)}
                    className={`px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center space-x-1.5 shadow-sm ${
                      selectedCategory.toLowerCase() === cat.nombre.toLowerCase()
                        ? 'bg-gradient-to-r from-[#FFBE25] to-[#F36A13] text-[#4B2118] shadow-[#F36A13]/20'
                        : 'bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFF1DF] border border-[#EFC9A5]'
                    }`}
                  >
                    <span>{cat.nombre}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        selectedCategory.toLowerCase() === cat.nombre.toLowerCase()
                          ? 'bg-[#FFF8EF]/20 text-white'
                          : 'bg-[#FFF1DF] text-slate-600'
                      }`}
                    >
                      {cat.productos?.length || 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Grilla de Tarjetas de Productos con Fotografías */}
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-slate-400">
                <RefreshCw className="w-8 h-8 text-[#C91019] animate-spin mb-3" />
                <p className="text-sm font-semibold text-[#4B2118]">
                  Cargando catálogo oficial de Broaster Express...
                </p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-[#FFF8EF] rounded-3xl border border-[#EFC9A5]">
                <Search className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-base font-bold text-[#4B2118]">No se encontraron productos</p>
                <p className="text-xs text-slate-500 mt-1">
                  Intenta con otro término de búsqueda o selecciona otra categoría del menú.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {filteredProducts.map((p) => {
                  const inCart = cart.find((i) => i.producto.id_producto === p.id_producto);
                  const imageSrc = getProductImage(p.nombre, p.categoriaNombre);
                  const exhausted = !p.esComboSimple && p.controla_stock && Number(p.stock_actual) <= 0;

                  return (
                    <div
                      key={p.id_producto}
                      className={`group relative bg-[#FFF8EF] border rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between transition-all duration-200 shadow-sm hover:shadow-md ${
                        inCart
                          ? 'border-[#F36A13] ring-2 ring-[#F36A13]/20'
                          : 'border-[#EFC9A5] hover:border-[#F36A13]/55'
                      }`}
                    >
                      {/* Badge de cantidad si ya está en el ticket */}
                      {inCart && (
                        <span className="absolute top-2 right-2 z-10 bg-[#C91019] text-white font-black text-xs w-6 h-6 rounded-full flex items-center justify-center shadow border-2 border-white">
                          {inCart.cantidad}
                        </span>
                      )}

                      {/* Imagen representativa gastronómica */}
                      <div className="relative w-full h-24 sm:h-32 rounded-xl overflow-hidden mb-2 bg-[#FFF1DF] border border-[#EFC9A5]">
                        <Image
                          src={imageSrc}
                          alt={p.nombre}
                          fill
                          sizes="(max-width: 640px) 160px, 220px"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          unoptimized
                        />
                      </div>

                      {/* Información del Producto */}
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#C91019] tracking-wider block truncate">
                          {p.categoriaNombre}
                        </span>
                        <h3 className="font-bold text-[#4B2118] text-xs sm:text-sm line-clamp-2 leading-tight">
                          {p.nombre}
                        </h3>
                        {p.descripcion && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                            {p.descripcion}
                          </p>
                        )}
                        {p.esComboSimple ? <span className="mt-1 inline-flex rounded-full border border-[#EFC9A5] bg-[#FFE5AE] px-2 py-0.5 text-[10px] font-semibold text-[#785044]">Stock pendiente de receta</span> : p.controla_stock ? <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${exhausted ? 'border-red-200 bg-red-50 text-red-800' : Number(p.stock_actual) <= Number(p.stock_minimo) ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-green-200 bg-green-50 text-green-800'}`}>{exhausted ? 'Agotado' : `Existencia: ${Number(p.stock_actual)}`}</span> : null}
                      </div>

                      {/* Pie de la tarjeta: Precio y Botón Agregar */}
                      <div className="mt-2.5 pt-2 border-t border-[#EFC9A5] flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block leading-none">Precio</span>
                          <span className="text-[#C91019] font-black text-xs sm:text-sm">
                            {formatBolivianos(p.precio_venta)}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={exhausted}
                          onClick={() => {
                            if (p.esComboSimple) {
                              const firstPiece = simplePieces[0] || '';
                              setSelectedPresa(firstPiece);
                              setSelectedAcompanamiento(['arroz', 'fideo', 'mixto'].find((side) => comboVariants.some((variant) => normalizeCatalogText(variant.nombre).includes(firstPiece) && variantMatchesSide(variant.nombre, side))) || '');
                              setComboQuantity(1);
                              setComboModalOpen(true);
                            } else addToCart(p);
                          }}
                          className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition shadow-sm disabled:cursor-not-allowed disabled:opacity-45 ${
                            inCart
                              ? 'bg-[#16A34A] text-white'
                              : 'bg-gradient-to-r from-[#FFBE25] to-[#F36A13] text-[#4B2118] hover:brightness-105'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{p.esComboSimple ? 'Configurar' : inCart ? 'Añadir' : 'Pedir'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* =================================================================== */}
          {/* COLUMNA DERECHA: TICKET DE VENTA Y COBRO (PANEL LATERAL BLANCO) */}
          {/* =================================================================== */}
          <div
            className={`min-w-0 w-full lg:w-96 xl:w-[420px] bg-[#FFF8EF] flex flex-col justify-between p-4 sm:p-5 shadow-lg border-l border-[#EFC9A5] ${
              activeTab === 'ticket' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Cabecera del Carrito */}
              <div className="flex items-center justify-between pb-3 border-b border-[#EFC9A5]">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-[#FFF1DF] border border-[#EFC9A5] flex items-center justify-center text-[#C91019]">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase text-[#4B2118]">
                      Ticket de Venta
                    </h2>
                    <span className="text-[11px] text-slate-500">
                      {totalItemsCount} productos en orden
                    </span>
                  </div>
                </div>

                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg transition"
                  >
                    Vaciar
                  </button>
                )}
              </div>

              {/* Mensaje de error si la venta falla */}
              {errorMessage && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-800 flex items-start space-x-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span className="leading-tight">{errorMessage}</span>
                </div>
              )}

              {/* Lista de Items en el Ticket */}
              <div className="min-h-[72px] flex-1 overflow-y-auto py-2 space-y-2 sm:min-h-0 sm:py-3 sm:space-y-2.5 scrollbar-thin">
                {cart.length === 0 ? (
                  <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center p-6 text-slate-400">
                    <div className="w-16 h-16 rounded-full bg-[#FFF1DF] flex items-center justify-center text-slate-300 mb-3 border border-[#EFC9A5]">
                      <ShoppingCart className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-[#4B2118]">Ticket Vacío</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      Haz clic en los productos para armar la orden del cliente.
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.lineId}
                      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 rounded-2xl border border-[#EFC9A5] bg-[#FFF1DF] p-2 shadow-sm"
                    >
                      <div className="min-w-0 text-center">
                        <h4 className="line-clamp-2 text-xs font-bold text-[#4B2118]">
                          {item.producto.nombre}
                          {item.presa && <span className="block text-[11px] text-slate-600">{item.presa === 'pecho' ? 'Pechuga' : item.presa} · {item.acompanamiento}</span>}
                        </h4>
                      </div>

                      {/* Controles de Cantidad */}
                      <div className="flex items-center gap-1">
                        {item.presa && <button type="button" onClick={() => editCombo(item)} title="Editar presa y acompañamiento" className="rounded-lg p-1 text-[#C91019] hover:bg-[#FFF8EF]"><Pencil className="h-3.5 w-3.5"/></button>}
                        <div className="flex items-center bg-[#FFF8EF] rounded-xl border border-[#EFC9A5]">
                          <button
                            onClick={() => updateQuantity(item.lineId, -1)}
                            className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-black hover:bg-slate-100 rounded-l-xl transition"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center font-bold text-xs text-[#4B2118]">
                            {item.cantidad}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.lineId, 1)}
                            className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-black hover:bg-slate-100 rounded-r-xl transition"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <span className="min-w-[4.5rem] whitespace-nowrap text-right font-black text-[#C91019] text-xs sm:text-sm">
                        {formatBolivianos(Number(item.producto.precio_venta) * item.cantidad)}
                      </span>

                      <button
                        onClick={() => removeFromCart(item.lineId)}
                        className="text-slate-400 hover:text-red-600 p-1 transition"
                        title="Eliminar producto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* =================================================================== */}
            {/* SECCIÓN INFERIOR: MÉTODOS DE PAGO Y BOTÓN DE COBRO */}
            {/* =================================================================== */}
            <div className="mt-2 space-y-2 border-t border-[#EFC9A5] pt-2 sm:mt-3 sm:space-y-3 sm:pt-3">
              {/* Métodos de pago disponibles en el sistema */}
              <div>
                <label className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block sm:mb-1.5">
                  Método de Pago
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ['EFECTIVO', 'Efectivo', DollarSign], ['QR', 'Pago QR', QrCode],
                  ] as const).map(([method, label, Icon]) => <button key={method} type="button" onClick={() => setMetodoPago(method)} className={`flex items-center justify-center space-x-2 rounded-2xl border px-3 py-2 sm:py-2.5 text-xs font-bold transition ${metodoPago === method ? 'border-[#F36A13] bg-gradient-to-r from-[#FFBE25] to-[#F36A13] text-[#4B2118] shadow-md shadow-[#F36A13]/25' : 'border-[#EFC9A5] bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFE5AE]'}`}><Icon className="w-4 h-4"/><span>{label}</span></button>)}
                </div>
              </div>

              {/* Si el método es QR, mostrar aviso */}
              {metodoPago === 'QR' && (
                <div className="bg-[#FFF1DF] border border-[#EFC9A5] p-2.5 rounded-2xl text-center space-y-1">
                  <span className="text-xs font-bold text-[#C91019] flex items-center justify-center gap-1">
                    <QrCode className="w-4 h-4" />
                    Cobro QR en Mostrador
                  </span>
                  <p className="text-[11px] text-slate-500">
                    El cliente escanea el código QR oficial de Broaster Express. Monto exacto: {formatBolivianos(totalVenta)}.
                  </p>
                </div>
              )}

              {/* Calculadora de Efectivo y Cambio (si método es EFECTIVO) */}
              {metodoPago === 'EFECTIVO' && cart.length > 0 && (
                <div className="bg-[#FFF1DF] rounded-2xl p-2 sm:p-3 border border-[#EFC9A5] space-y-1.5 sm:space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-bold">Monto recibido (Bs):</span>
                    <input
                      type="number"
                      step="0.5"
                      value={montoRecibido}
                      onChange={(e) => setMontoRecibido(e.target.value)}
                      placeholder={String(totalVenta)}
                      className="w-28 bg-[#FFF8EF] border border-[#EFC9A5] rounded-xl px-2.5 py-1 text-right font-black text-[#C91019] text-sm outline-none focus:border-[#C91019]"
                    />
                  </div>

                  {/* Atajos de billetes frecuentes en Bolivia */}
                  <div className="grid grid-cols-5 gap-1">
                    {[20, 50, 100, 200].map((billete) => (
                      <button
                        key={billete}
                        type="button"
                        onClick={() => setMontoRecibido(String(billete))}
                        className="min-w-0 px-1 py-0.5 sm:py-1 bg-[#FFF8EF] hover:bg-[#FFE5AE] text-[#4B2118] border border-[#EFC9A5] text-[10px] font-bold rounded-lg transition"
                      >
                        Bs {billete}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setMontoRecibido(String(totalVenta))}
                      className="min-w-0 px-1 py-0.5 sm:py-1 bg-gradient-to-r from-[#FFBE25] to-[#F36A13] hover:brightness-105 text-[#4B2118] text-[10px] font-bold rounded-lg transition"
                    >
                      Exacto
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[#EFC9A5]">
                    <span className="text-slate-600 font-bold">Cambio a entregar:</span>
                    <span
                      className={`font-black text-sm ${
                        cambioCalculado >= 0 ? 'text-[#16A34A]' : 'text-red-600'
                      }`}
                    >
                      {formatBolivianos(cambioCalculado)}
                    </span>
                  </div>
                </div>
              )}

              {/* Observación (opcional) */}
              <div>
                <input
                  type="text"
                  placeholder="Nota (ej: Para llevar, presa bien tostada)..."
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl px-3 py-1.5 sm:py-2 text-xs text-[#4B2118] placeholder-slate-400 outline-none focus:border-[#C91019]"
                />
              </div>

              {/* Total General a Pagar */}
              <div className="min-w-0 bg-[#FFF1DF] rounded-2xl p-2.5 sm:p-3 border border-[#EFC9A5] flex items-center justify-between gap-2 shadow-sm">
                <span className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Total a Pagar
                </span>
                <span className="shrink-0 text-xl sm:text-2xl font-black text-[#C91019]">
                  {formatBolivianos(totalVenta)}
                </span>
              </div>

              {/* Botón Principal: COBRAR E IMPRIMIR COMPROBANTE */}
              <button
                type="button"
                disabled={cart.length === 0 || processingSale}
                onClick={handleCheckout}
                className={`w-full min-w-0 py-2.5 sm:py-4 px-3 sm:px-4 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 text-center leading-tight shadow-lg transition-all transform active:scale-98 ${
                  cart.length === 0 || processingSale
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-[#C91019] hover:bg-[#632015] text-white shadow-[#C91019]/30 hover:-translate-y-0.5'
                }`}
              >
                {processingSale ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Registrando Venta en Servidor...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-[#FFBE25]" />
                    <span>COBRAR E IMPRIMIR COMPROBANTE</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* BARRA FLOTANTE EN MÓVIL: ACCESO DIRECTO AL TICKET / COBRO */}
        {/* ===================================================================== */}
        {cart.length > 0 && activeTab === 'catalogo' && (
          <div className="lg:hidden fixed bottom-4 left-4 right-4 z-20 no-print">
            <button
              onClick={() => setActiveTab('ticket')}
              className="w-full bg-[#C91019] text-white py-3.5 px-4 rounded-2xl shadow-2xl flex items-center justify-between font-black border-2 border-[#E21B19] active:scale-98 transition transform"
            >
              <div className="flex items-center space-x-2">
                <ShoppingCart className="w-5 h-5 text-[#E21B19]" />
                <span className="text-xs uppercase">Ver Ticket ({totalItemsCount} items)</span>
              </div>
              <span className="text-base text-[#E21B19]">
                {formatBolivianos(totalVenta)} →
              </span>
            </button>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODAL Y COMPROBANTE DE VENTA TÉRMICO FORMATEADO PARA IMPRESIÓN */}
        {/* Nota: NO colocar 'no-print' en el contenedor raíz para no ocultar */}
        {/* el ticket durante window.print() */}
        {/* ===================================================================== */}
        {saleResult && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-4 backdrop-blur-sm">
            <div className="bg-[#FFF8EF] border border-[#EFC9A5] rounded-3xl max-w-sm w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6 text-center shadow-2xl relative animate-in fade-in zoom-in-95">
              <div className="w-14 h-14 bg-emerald-50 text-[#16A34A] rounded-full flex items-center justify-center mx-auto mb-3 border border-emerald-200 no-print">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <h3 className="text-xl font-black text-[#4B2118] uppercase italic no-print">
                ¡Venta Registrada!
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 no-print">
                Comprobante Nº{' '}
                <span className="font-mono font-bold text-[#C91019]">
                  {saleResult.venta.numero_comprobante}
                </span>
              </p>

              {/* Contenedor del Ticket Térmico con clase 'thermal-ticket-container' */}
              <div className="thermal-ticket-container bg-[#FFF1DF] text-[#4B2118] rounded-2xl p-4 my-4 text-left font-mono text-xs shadow-inner space-y-2 border border-[#EFC9A5]">
                {/* Encabezado del Ticket con Logo */}
                <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
                  <div className="relative w-12 h-12 mx-auto mb-1">
                    <Image
                      src="/logo-broaster.png"
                      alt="Broaster Express"
                      fill
                      sizes="48px"
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                  <p className="font-black text-sm uppercase tracking-wider text-[#C91019]">
                    BROASTER EXPRESS
                  </p>
                  <p className="text-[10px] text-slate-600">Rosticería y Comidas Rápidas</p>
                  <p className="text-[10px] text-slate-500">Sucursal Central</p>
                  <p className="text-[11px] font-bold text-[#4B2118] pt-1">
                    COMPROBANTE: {saleResult.venta.numero_comprobante}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {new Date(saleResult.venta.fecha_venta).toLocaleString('es-BO', {
                      dateStyle: 'short',
                      timeStyle: 'medium',
                    })}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    Atendido por:{' '}
                    <strong className="text-[#4B2118]">
                      {saleResult.venta.usuario?.nombre_completo ||
                        currentUser?.nombre_completo ||
                        'Cajero de Turno'}
                    </strong>
                  </p>
                </div>

                {/* Tabla de Productos y Precios Unitarios */}
                <div className="py-2 border-b border-dashed border-slate-300 space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-600 uppercase border-b pb-1">
                    <span>Cant / Producto</span>
                    <span>P.Unit</span>
                    <span>Subtotal</span>
                  </div>
                  {saleResult.venta.detalles?.map((d, idx: number) => {
                    const nombreProd =
                      d.producto?.nombre || `Item #${d.id_producto}`;
                    const precioUnit =
                      d.precio_unitario ||
                      (d.subtotal && d.cantidad ? d.subtotal / d.cantidad : 0);
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-[11px] py-0.5"
                      >
                        <div className="truncate pr-1 flex-1">
                          <span className="font-bold">{d.cantidad}x </span>
                          <span>{nombreProd}</span>
                        </div>
                        <span className="text-[10px] text-slate-600 w-14 text-right">
                          {formatBolivianos(precioUnit)}
                        </span>
                        <span className="font-bold text-[#4B2118] w-16 text-right">
                          {formatBolivianos(d.subtotal)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Totales y Pago */}
                <div className="pt-1 text-xs space-y-1">
                  <div className="flex justify-between font-black text-sm text-[#4B2118]">
                    <span>TOTAL PAGADO:</span>
                    <span className="text-[#C91019]">
                      {formatBolivianos(
                        saleResult.calculo_pago?.total || saleResult.venta.total,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>MÉTODO DE PAGO:</span>
                    <span className="font-bold uppercase text-[#4B2118]">
                      {saleResult.calculo_pago?.metodo_pago || saleResult.venta.metodo_pago}
                    </span>
                  </div>

                  {(saleResult.calculo_pago?.metodo_pago === 'EFECTIVO' ||
                    saleResult.venta.metodo_pago === 'EFECTIVO') && (
                    <>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>PAGÓ CON:</span>
                        <span>
                          {formatBolivianos(
                            saleResult.calculo_pago?.monto_recibido || saleResult.venta.total,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-700">
                        <span>CAMBIO DEVUELTO:</span>
                        <span>
                          {formatBolivianos(saleResult.calculo_pago?.cambio || 0)}
                        </span>
                      </div>
                    </>
                  )}

                  {saleResult.venta.observacion && (
                    <div className="text-[10px] text-slate-500 pt-1 italic">
                      Obs: {saleResult.venta.observacion}
                    </div>
                  )}
                </div>

                {/* Mensaje de Agradecimiento */}
                <div className="text-center pt-3 border-t border-dashed border-slate-300 space-y-0.5">
                  <p className="text-[11px] font-bold text-[#C91019]">
                    ¡GRACIAS POR SU PREFERENCIA!
                  </p>
                  <p className="text-[10px] text-slate-500">
                    El auténtico sabor crujiente de Broaster Express
                  </p>
                  <p className="text-[9px] text-slate-400">
                    ¡Que disfrute su comida! Vuelva pronto
                  </p>
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="space-y-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-3 bg-[#C91019] hover:bg-[#632015] text-white font-black rounded-xl text-xs uppercase flex items-center justify-center space-x-2 transition shadow-lg shadow-[#C91019]/30 transform active:scale-98"
                >
                  <Printer className="w-4 h-4 text-[#E21B19]" />
                  <span>IMPRIMIR COMPROBANTE</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSaleResult(null)}
                  className="w-full py-2.5 bg-[#FFF1DF] hover:bg-[#EFC9A5] text-[#4B2118] border border-[#EFC9A5] font-bold rounded-xl text-xs transition"
                >
                  Continuar con Nueva Venta
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODAL DE APERTURA DE CAJA */}
        {/* ===================================================================== */}
        {comboModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm no-print" role="dialog" aria-modal="true" aria-labelledby="combo-title">
            <div className="w-full max-w-lg rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-2xl sm:p-7">
              <h2 id="combo-title" className="text-xl font-black uppercase text-[#4B2118]">Configurar Combo Simple</h2>
              <p className="mt-1 text-sm text-slate-500">Las opciones disponibles y sus precios provienen de los productos activos del catálogo.</p>
              <div className="mt-5 space-y-4">
                <fieldset><legend className="mb-2 text-xs font-black uppercase text-slate-600">Seleccionar presa</legend><div className="flex flex-wrap gap-2">{simplePieces.map((piece) => <button key={piece} type="button" onClick={() => { setSelectedPresa(piece); setSelectedAcompanamiento(['arroz', 'fideo', 'mixto'].find((side) => comboVariants.some((variant) => normalizeCatalogText(variant.nombre).includes(piece) && variantMatchesSide(variant.nombre, side))) || ''); }} className={`rounded-xl border px-3 py-2 text-sm font-bold capitalize ${selectedPresa === piece ? 'border-[#C91019] bg-[#C91019] text-white' : 'border-[#EFC9A5] bg-[#FFF1DF]'}`}>{piece === 'pecho' ? 'Pechuga' : piece}</button>)}</div></fieldset>
                <fieldset><legend className="mb-2 text-xs font-black uppercase text-slate-600">Acompañamiento</legend><div className="grid grid-cols-3 gap-2">{['arroz', 'fideo', 'mixto'].map((side) => { const available = comboVariants.some((variant) => normalizeCatalogText(variant.nombre).includes(selectedPresa) && variantMatchesSide(variant.nombre, side)); return <button key={side} disabled={!available} type="button" onClick={() => setSelectedAcompanamiento(side)} className={`rounded-xl border px-2 py-2 text-sm font-bold capitalize disabled:cursor-not-allowed disabled:opacity-35 ${selectedAcompanamiento === side ? 'border-[#C91019] bg-[#C91019] text-white' : 'border-[#EFC9A5] bg-[#FFF1DF]'}`}>{side}</button>; })}</div></fieldset>
                <div className="flex items-center justify-between rounded-xl bg-[#FFF1DF] p-3"><span className="text-sm font-bold">Cantidad</span><div className="flex items-center gap-3"><button type="button" onClick={() => setComboQuantity(Math.max(1, comboQuantity - 1))} className="rounded-lg border border-[#EFC9A5] bg-[#FFF8EF] p-2" aria-label="Reducir cantidad"><Minus className="h-4 w-4"/></button><span className="min-w-5 text-center font-black">{comboQuantity}</span><button type="button" onClick={() => setComboQuantity(comboQuantity + 1)} className="rounded-lg border border-[#EFC9A5] bg-[#FFF8EF] p-2" aria-label="Aumentar cantidad"><Plus className="h-4 w-4"/></button></div></div>
                {selectedComboVariant ? <div className="flex items-center justify-between border-t border-[#EFC9A5] pt-3"><span className="text-sm text-slate-600">{selectedComboVariant.nombre}</span><span className="font-black text-[#C91019]">{formatBolivianos(selectedComboVariant.precio_venta)} c/u</span></div> : <p className="text-sm font-semibold text-amber-700">Esta combinación no está configurada como producto activo.</p>}
              </div>
              <div className="mt-5 flex gap-2"><button type="button" onClick={() => { setComboModalOpen(false); setEditingComboId(null); }} className="flex-1 rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-4 py-3 text-sm font-bold">Cancelar</button><button type="button" disabled={!selectedComboVariant} onClick={confirmCombo} className="flex-1 rounded-xl bg-[#C91019] px-4 py-3 text-sm font-black text-white disabled:opacity-50">{editingComboId ? 'Guardar cambios' : 'Agregar'} {selectedComboVariant ? formatBolivianos(Number(selectedComboVariant.precio_venta) * comboQuantity) : ''}</button></div>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
