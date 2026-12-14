'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { AuthGuard } from '@/components/AuthGuard';
import {
  checkBackendHealth,
  fetchCategoriesWithProducts,
  HealthResponse,
  CategoriaDTO,
  formatBolivianos,
  fetchInventoryAvailability,
  AvailabilityDTO,
  fetchInventoryProducts,
  saveCatalogProduct,
  toggleCatalogProduct,
  createInventoryAdjustment,
  ProductoDTO,
} from '@/lib/api';
import { getUserRole } from '@/lib/auth';
import { getProductImage } from '@/lib/productImages';
import { buildCatalogDisplay, catalogTextMatches, normalizeCatalogText } from '@/lib/catalogGroups';
import {
  Layers,
  Flame,
  ShoppingCart,
  RefreshCw,
  ArrowRight,
  Search,
  Plus,
  Pencil,
  PackagePlus,
  Power,
} from 'lucide-react';

export default function CatalogoPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [categories, setCategories] = useState<CategoriaDTO[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [availability, setAvailability] = useState<AvailabilityDTO[]>([]);
  const [admin, setAdmin] = useState(false);
  const [managedProducts, setManagedProducts] = useState<ProductoDTO[]>([]);
  const [editor, setEditor] = useState<ProductoDTO | null | undefined>(undefined);
  const [form, setForm] = useState({ id_categoria: '', nombre: '', descripcion: '', precio_venta: '', costo_referencia: '', controla_stock: false, stock_minimo: '', unidad_medida: 'unidad' });
  const [adjusting, setAdjusting] = useState<ProductoDTO | null>(null);
  const [adjustment, setAdjustment] = useState({ tipo_movimiento: 'AJUSTE_ENTRADA' as 'AJUSTE_ENTRADA' | 'AJUSTE_SALIDA', cantidad: '', motivo: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [managementError, setManagementError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const canManage = getUserRole() === 'ADMINISTRADOR';
    setAdmin(canManage);
    checkBackendHealth().then((data) => {
      if (isMounted) setHealth(data);
    });

    fetchCategoriesWithProducts().then((catData) => {
      if (isMounted) {
        setCategories(catData);
        setLoadingData(false);
      }
    });
    fetchInventoryAvailability().then((data) => { if (isMounted) setAvailability(data); }).catch(() => { /* Existing catalog remains usable while inventory is unconfigured or awaiting its additive migration. */ });
    if (canManage) fetchInventoryProducts().then((items) => { if (isMounted) setManagedProducts(items); }).catch(() => { if (isMounted) setManagementError('No se pudieron cargar todos los productos.'); });

    return () => {
      isMounted = false;
    };
  }, []);

  async function reloadProducts() {
    const [items, cats] = await Promise.all([fetchInventoryProducts(), fetchCategoriesWithProducts()]);
    setManagedProducts(items);
    setCategories(cats);
    setAvailability(await fetchInventoryAvailability().catch(() => availability));
  }

  function openEditor(product: ProductoDTO | null) {
    setEditor(product);
    setForm(product ? { id_categoria: String(product.id_categoria), nombre: product.nombre, descripcion: product.descripcion || '', precio_venta: String(product.precio_venta), costo_referencia: String(product.costo_referencia || 0), controla_stock: product.controla_stock, stock_minimo: String(product.stock_minimo || 0), unidad_medida: product.unidad_medida || 'unidad' } : { id_categoria: String(categories[0]?.id_categoria || ''), nombre: '', descripcion: '', precio_venta: '', costo_referencia: '0', controla_stock: false, stock_minimo: '0', unidad_medida: 'unidad' });
    setManagementError(''); setNotice('');
  }

  async function submitProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setManagementError(''); setNotice('');
    try {
      await saveCatalogProduct(editor?.id_producto ?? null, { id_categoria: Number(form.id_categoria), nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), precio_venta: Number(form.precio_venta), costo_referencia: Number(form.costo_referencia || 0), controla_stock: form.controla_stock, stock_minimo: Number(form.stock_minimo || 0), unidad_medida: form.unidad_medida.trim(), tipo_producto: editor?.tipo_producto || 'PRODUCTO', ...(editor ? {} : { stock_configurado: false }) });
      await reloadProducts(); setEditor(undefined); setNotice(editor ? 'Producto actualizado.' : 'Producto creado. Si controla stock, registre el conteo inicial con “Ajustar stock”.');
    } catch (error) { setManagementError(error instanceof Error ? error.message : 'No se pudo guardar el producto.'); }
    finally { setBusy(false); }
  }

  async function submitAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!adjusting) return; setBusy(true); setManagementError(''); setNotice('');
    try {
      await createInventoryAdjustment({ id_producto: adjusting.id_producto, tipo_movimiento: adjustment.tipo_movimiento, cantidad: Number(adjustment.cantidad), unidad_medida: adjusting.unidad_medida || 'unidad', motivo: adjustment.motivo.trim() });
      await reloadProducts(); setAdjusting(null); setAdjustment({ tipo_movimiento: 'AJUSTE_ENTRADA', cantidad: '', motivo: '' }); setNotice('Movimiento de stock registrado.');
    } catch (error) { setManagementError(error instanceof Error ? error.message : 'No se pudo ajustar el stock.'); }
    finally { setBusy(false); }
  }

  const isBackendOk = health?.status === 'ok';

  const allProducts = categories.flatMap((cat) =>
    (cat.productos || []).map((p) => ({
      ...p,
      categoriaNombre: cat.nombre,
    })),
  );

  const normalizedQuery = normalizeCatalogText(searchQuery);
  const displayedProducts = buildCatalogDisplay(allProducts).filter((product) => {
    const matchesCategory = selectedCategory === 'todas' ||
      normalizeCatalogText(product.categoriaNombre) === normalizeCatalogText(selectedCategory);
    const matchesSearch = !normalizedQuery ||
      catalogTextMatches(product.nombre, searchQuery) ||
      catalogTextMatches(product.categoriaNombre, searchQuery) ||
      catalogTextMatches(product.descripcion || '', searchQuery) ||
      (product.esComboSimple && /pierna|pecho|pechuga|ala|entrepierna|arroz|fideo|mixto/.test(normalizedQuery));
    return matchesCategory && matchesSearch;
  });

  return (
    <AuthGuard>
      <div className="app-shell min-h-screen flex flex-col bg-[#FFF1DF] text-[#4B2118] font-sans selection:bg-[#E21B19] selection:text-[#C91019]">
        <Header
          backendConnected={isBackendOk}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        <div className="flex-1 flex">
          <Sidebar
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
            {/* Banner de Presentación del Catálogo */}
            <section className="relative overflow-hidden rounded-3xl border-2 border-[#F36A13]/70 bg-gradient-to-br from-[#632015] via-[#8B2618] to-[#C91019] p-6 text-white shadow-[0_14px_32px_rgb(99_32_21_/_20%)] sm:p-8 lg:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[24px] border-[#FFBE25]/20" />
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-3 text-center md:text-left">
                  <div className="inline-flex items-center space-x-1.5 rounded-full border border-[#FFBE25]/45 bg-black/20 px-3.5 py-1 text-xs font-black uppercase text-[#FFBE25]">
                    <Flame className="w-3.5 h-3.5 text-[#FFBE25]" />
                    <span>Catálogo Oficial de Rosticería</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black italic uppercase tracking-tight text-white drop-shadow-md">
                    Menú <span className="text-[#FFBE25]">Broaster Express</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-white/90 max-w-xl font-medium leading-relaxed">
                    Consulta interna de porciones individuales, porciones dobles, platos rápidos y bebidas registradas en la base de datos PostgreSQL.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3">
                    <Link
                      href="/pos"
                      className="inline-flex items-center space-x-2 rounded-2xl border border-[#FFD96B] bg-gradient-to-b from-[#FFBE25] to-[#F36A13] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#4B2118] shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 sm:text-sm"
                    >
                      <ShoppingCart className="w-4 h-4 text-[#632015]" />
                      <span>Hacer un Pedido (POS)</span>
                    </Link>

                    <Link
                      href="/"
                      className="inline-flex items-center space-x-2 bg-black/20 hover:bg-black/35 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-2xl transition border border-white/20"
                    >
                      <ArrowRight className="w-4 h-4 text-[#FFBE25]" />
                      <span>Volver al Inicio</span>
                    </Link>
                  </div>
                </div>

                <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex-shrink-0 drop-shadow-2xl">
                  <Image
                    src="/logo-broaster.png"
                    alt="Broaster Express"
                    fill
                    sizes="176px"
                    className="object-contain"
                    priority
                    unoptimized
                  />
                </div>
              </div>
            </section>

            {admin && <section className="space-y-4 rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-xl font-black text-[#4B2118]">Administrar catálogo</h2><p className="mt-1 text-sm text-[#785044]">Crea productos, actualiza precios y registra cada entrada o salida de existencias.</p></div>
                <button onClick={() => openEditor(null)} className="inline-flex items-center gap-2 rounded-xl bg-[#C91019] px-4 py-2.5 text-sm font-bold text-white"><Plus size={17}/> Añadir producto</button>
              </div>
              {managementError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{managementError}</p>}
              {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
              {editor !== undefined && <form onSubmit={submitProduct} className="grid gap-3 rounded-2xl border border-[#EFC9A5] bg-[#FFF1DF] p-4 sm:grid-cols-2 lg:grid-cols-4">
                <h3 className="sm:col-span-2 lg:col-span-4 font-bold">{editor ? `Editar: ${editor.nombre}` : 'Nuevo producto'}</h3>
                <input required maxLength={120} placeholder="Nombre del producto" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/>
                <select required value={form.id_categoria} onChange={e => setForm({ ...form, id_categoria: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"><option value="">Categoría</option>{categories.map(cat => <option key={cat.id_categoria} value={cat.id_categoria}>{cat.nombre}</option>)}</select>
                <input required type="number" min="0" step="0.01" placeholder="Precio de venta (Bs)" value={form.precio_venta} onChange={e => setForm({ ...form, precio_venta: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/>
                <input type="number" min="0" step="0.01" placeholder="Costo referencia (Bs)" value={form.costo_referencia} onChange={e => setForm({ ...form, costo_referencia: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/>
                <input maxLength={250} placeholder="Descripción (opcional)" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm sm:col-span-2"/>
                <label className="flex items-center gap-2 rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"><input type="checkbox" checked={form.controla_stock} onChange={e => setForm({ ...form, controla_stock: e.target.checked })}/> Controlar existencias</label>
                {form.controla_stock && <><input type="number" min="0" step="0.001" placeholder="Stock mínimo" value={form.stock_minimo} onChange={e => setForm({ ...form, stock_minimo: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/><input required maxLength={32} placeholder="Unidad (unidad, kg…)" value={form.unidad_medida} onChange={e => setForm({ ...form, unidad_medida: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/></>}
                <div className="flex gap-2 sm:col-span-2 lg:col-span-4"><button disabled={busy} className="rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Guardando…' : 'Guardar producto'}</button><button type="button" onClick={() => setEditor(undefined)} className="rounded-xl border border-[#EFC9A5] px-4 py-2 text-sm font-bold">Cancelar</button></div>
              </form>}
              {adjusting && <form onSubmit={submitAdjustment} className="grid gap-3 rounded-2xl border border-[#F36A13]/40 bg-[#FFF1DF] p-4 sm:grid-cols-2 lg:grid-cols-4"><h3 className="sm:col-span-2 lg:col-span-4 font-bold">Ajustar stock · {adjusting.nombre} <span className="font-normal text-[#785044]">(actual: {adjusting.stock_configurado ? `${adjusting.stock_actual} ${adjusting.unidad_medida || 'unidad'}` : 'sin conteo inicial'})</span></h3><select value={adjustment.tipo_movimiento} onChange={e => setAdjustment({ ...adjustment, tipo_movimiento: e.target.value as 'AJUSTE_ENTRADA' | 'AJUSTE_SALIDA' })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"><option value="AJUSTE_ENTRADA">Aumentar / conteo inicial</option><option value="AJUSTE_SALIDA">Disminuir / merma</option></select><input required type="number" min="0.001" step="0.001" placeholder={`Cantidad (${adjusting.unidad_medida || 'unidad'})`} value={adjustment.cantidad} onChange={e => setAdjustment({ ...adjustment, cantidad: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/><input required maxLength={255} placeholder="Motivo obligatorio" value={adjustment.motivo} onChange={e => setAdjustment({ ...adjustment, motivo: e.target.value })} className="rounded-xl border border-[#EFC9A5] bg-white px-3 py-2 text-sm"/><div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white">Registrar movimiento</button><button type="button" onClick={() => setAdjusting(null)} className="rounded-xl border border-[#EFC9A5] px-3 py-2 text-sm">Cancelar</button></div></form>}
              <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-[#EFC9A5] text-xs uppercase text-[#785044]"><th className="p-2">Producto</th><th>Categoría</th><th>Precio</th><th>Existencias</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{managedProducts.map(product => <tr key={product.id_producto} className="border-b border-[#FFE5AE]"><td className="p-2 font-bold">{product.nombre}</td><td>{categories.find(c => c.id_categoria === product.id_categoria)?.nombre || '—'}</td><td>{formatBolivianos(product.precio_venta)}</td><td>{product.controla_stock ? (product.stock_configurado ? `${product.stock_actual} ${product.unidad_medida || ''}` : 'Sin configurar') : 'No controlado'}</td><td>{product.activo ? 'Activo' : 'Inactivo'}</td><td><div className="flex gap-2"><button aria-label={`Editar ${product.nombre}`} onClick={() => openEditor(product)} className="inline-flex items-center gap-1 rounded-lg border border-[#EFC9A5] px-2 py-1 text-xs font-bold"><Pencil size={14}/>Editar</button>{product.controla_stock && <button onClick={() => { setAdjusting(product); setAdjustment({ tipo_movimiento: 'AJUSTE_ENTRADA', cantidad: '', motivo: '' }); }} className="inline-flex items-center gap-1 rounded-lg border border-[#EFC9A5] px-2 py-1 text-xs font-bold"><PackagePlus size={14}/>Ajustar stock</button>}<button disabled={busy} onClick={async () => { setBusy(true); setManagementError(''); try { await toggleCatalogProduct(product.id_producto); await reloadProducts(); setNotice(`Producto ${product.activo ? 'desactivado' : 'activado'}.`); } catch (error) { setManagementError(error instanceof Error ? error.message : 'No se pudo cambiar el estado.'); } finally { setBusy(false); } }} className="inline-flex items-center gap-1 rounded-lg border border-[#EFC9A5] px-2 py-1 text-xs font-bold"><Power size={14}/>{product.activo ? 'Desactivar' : 'Activar'}</button></div></td></tr>)}</tbody></table>{!managedProducts.length && <p className="p-3 text-sm text-[#785044]">No hay productos registrados.</p>}</div>
            </section>}

            {/* Listado con Imágenes de Productos */}
            <section className="bg-[#FFF8EF] rounded-3xl border border-[#EFC9A5] p-6 lg:p-8 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFC9A5]">
                <div className="flex items-center space-x-3">
                  <div className="rounded-2xl border border-[#F36A13]/30 bg-[#FFE5AE] p-3 text-[#C91019]">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-[#4B2118] uppercase tracking-tight">
                      Productos y Precios Registrados
                    </h2>
                    <p className="text-xs text-slate-500">
                      Disponibilidad y precios vigentes en el sistema
                    </p>
                  </div>
                </div>

                <span className="self-start rounded-xl border border-[#F36A13]/45 bg-[#FFF1DF] px-3.5 py-1.5 text-xs font-bold text-[#632015] sm:self-auto">
                  {displayedProducts.length} producto(s) en menú
                </span>
              </div>

              {/* Categorías */}
              <label className="flex items-center gap-3 rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-4 py-3 focus-within:border-[#C91019]/50">
                <Search className="h-4 w-4 shrink-0 text-[#C91019]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar producto o categoría..."
                  aria-label="Buscar productos por nombre o categoría"
                  className="w-full bg-transparent text-sm text-[#4B2118] outline-none placeholder:text-slate-400"
                />
              </label>

              <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-thin">
                <button
                  onClick={() => setSelectedCategory('todas')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap shadow-sm ${
                    selectedCategory === 'todas'
                      ? 'bg-gradient-to-r from-[#C91019] to-[#E21B19] text-white shadow-[#C91019]/20'
                      : 'bg-[#FFF1DF] text-[#4B2118] hover:bg-[#EFC9A5] border border-[#EFC9A5]'
                  }`}
                >
                  Todas las Categorías ({allProducts.length})
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id_categoria}
                    onClick={() => setSelectedCategory(cat.nombre)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap shadow-sm ${
                      selectedCategory.toLowerCase() === cat.nombre.toLowerCase()
                        ? 'bg-gradient-to-r from-[#C91019] to-[#E21B19] text-white shadow-[#C91019]/20'
                        : 'bg-[#FFF1DF] text-[#4B2118] hover:bg-[#EFC9A5] border border-[#EFC9A5]'
                    }`}
                  >
                    <span>{cat.nombre}</span>
                    <span
                      className={`text-[10px] ml-1.5 px-1.5 py-0.5 rounded-full ${
                        selectedCategory.toLowerCase() === cat.nombre.toLowerCase()
                          ? 'bg-[#FFF8EF]/20 text-white'
                          : 'bg-[#FFF8EF] text-slate-600'
                      }`}
                    >
                      {cat.productos?.length || 0}
                    </span>
                  </button>
                ))}
              </div>

              {/* Grilla de Productos */}
              {loadingData ? (
                <div className="py-12 text-center text-slate-400 text-sm flex flex-col items-center justify-center">
                  <RefreshCw className="w-8 h-8 text-[#C91019] animate-spin mb-3" />
                  <span>Cargando catálogo desde la base de datos...</span>
                </div>
              ) : displayedProducts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  {normalizedQuery
                    ? `No se encontraron productos para “${searchQuery.trim()}”.`
                    : 'No hay productos registrados en esta categoría.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {displayedProducts.map((prod) => {
                    const imageSrc = getProductImage(prod.nombre, prod.categoriaNombre);
                    const stock = Number(prod.stock_actual);
                    const minStock = Number(prod.stock_minimo);
                    const comboAvailability = availability.find((item) => item.id_producto === prod.id_producto);
                    const tracked = prod.controla_stock && prod.stock_configurado === true && !prod.esComboSimple;
                    const stockState = tracked ? (stock <= 0 ? 'Agotado' : stock <= minStock ? 'Stock bajo' : 'Disponible') : null;
                    const stockTone = stockState === 'Disponible' ? 'bg-green-50 text-green-800 border-green-200' : stockState === 'Stock bajo' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-red-50 text-red-800 border-red-200';

                    return (
                      <div
                        key={prod.id_producto}
                        className="bg-[#FFF8EF] hover:bg-[#FFF1DF]/30 rounded-2xl p-3.5 border border-[#EFC9A5] hover:border-[#C91019]/40 transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between group"
                      >
                        <div>
                          {/* Imagen del producto */}
                          <div className="relative w-full h-32 rounded-xl overflow-hidden mb-3 bg-[#FFF1DF] border border-[#EFC9A5]">
                            <Image
                              src={imageSrc}
                              alt={prod.nombre}
                              fill
                              sizes="(max-width: 640px) 160px, 200px"
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                              unoptimized
                            />
                          </div>

                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <span className="rounded-md border border-[#F36A13]/35 bg-[#FFE5AE] px-2 py-0.5 text-[10px] font-bold uppercase text-[#632015]">
                              {prod.categoriaNombre}
                            </span>
                          </div>

                          <h3 className="font-bold text-[#4B2118] text-sm leading-snug group-hover:text-[#C91019] transition">
                  {prod.nombre}
                          </h3>

                          {prod.descripcion && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {prod.descripcion}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                            {prod.esComboSimple && comboAvailability?.estado !== 'SIN_CONFIGURACION' && comboAvailability ? <><span className="font-semibold text-[#4B2118]">Disponibles: {comboAvailability.cantidad} {comboAvailability.unidad_medida || 'combos'}</span><span className={`rounded-full border px-2 py-0.5 font-bold ${comboAvailability.estado === 'DISPONIBLE' ? 'bg-green-50 text-green-800 border-green-200' : comboAvailability.estado === 'BAJO' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-red-50 text-red-800 border-red-200'}`}>{comboAvailability.estado === 'DISPONIBLE' ? 'Disponible' : comboAvailability.estado === 'BAJO' ? 'Stock bajo' : 'Agotado'}</span></> : tracked ? <><span className="font-semibold text-[#4B2118]">Disponibles: {stock} {prod.unidad_medida || 'unidades'}</span><span className="font-semibold text-[#785044]">Mínimo: {minStock} {prod.unidad_medida || 'unidades'}</span><span className={`rounded-full border px-2 py-0.5 font-bold ${stockTone}`}>{stockState}</span></> : <span className="rounded-full border border-[#EFC9A5] bg-[#FFE5AE] px-2 py-0.5 font-semibold text-[#785044]">{prod.esComboSimple ? 'Disponibilidad pendiente de receta' : prod.controla_stock ? 'Stock sin configurar' : 'Sin control de stock'}</span>}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#EFC9A5] flex items-center justify-between">
                          <span className="text-xs text-slate-500 font-semibold">{prod.esComboSimple ? 'Desde:' : 'Precio Venta:'}</span>
                          <span className="rounded-xl border border-[#F36A13]/30 bg-[#FFF1DF] px-2.5 py-1 text-base font-black text-[#C91019]">
                            {formatBolivianos(prod.precio_venta)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
