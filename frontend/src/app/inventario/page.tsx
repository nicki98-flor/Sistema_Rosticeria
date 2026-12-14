'use client';

import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import {
  CategoriaDTO,
  createInventoryAdjustment,
  createInventoryProduct,
  fetchCategoriesWithProducts,
  fetchInventoryProducts,
  fetchInventorySummary,
  InventorySummaryDTO,
  ProductoDTO,
  saveProductRecipe,
} from '@/lib/api';
import { Archive, Boxes } from 'lucide-react';

type Tab = 'resumen' | 'productos' | 'recetas';

export default function InventoryPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('resumen');
  const [summary, setSummary] = useState<InventorySummaryDTO | null>(null);
  const [products, setProducts] = useState<ProductoDTO[]>([]);
  const [categories, setCategories] = useState<CategoriaDTO[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recipeProduct, setRecipeProduct] = useState('');
  const [recipeIngredient, setRecipeIngredient] = useState('');
  const [recipeQty, setRecipeQty] = useState('');
  const [recipeUnit, setRecipeUnit] = useState('');
  const [recipeLines, setRecipeLines] = useState<
    Array<{ id_insumo: number; cantidad: number; unidad_medida: string }>
  >([]);
  const [newItem, setNewItem] = useState({
    id_categoria: '',
    nombre: '',
    unidad_medida: '',
    stock_minimo: '',
    costo_referencia: '',
  });
  const [adjustment, setAdjustment] = useState({
    id_producto: '',
    tipo_movimiento: 'AJUSTE_ENTRADA' as 'AJUSTE_ENTRADA' | 'AJUSTE_SALIDA',
    cantidad: '',
    motivo: '',
  });

  const load = useCallback(async () => {
    setError('');
    try {
      const [stock, items, categoryList] = await Promise.all([
        fetchInventorySummary(),
        fetchInventoryProducts(),
        fetchCategoriesWithProducts(),
      ]);
      setSummary(stock);
      setProducts(items);
      setCategories(categoryList);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo cargar inventario. Compruebe si la migración aditiva está aplicada y la API disponible.',
      );
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function action(task: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await task();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo completar la operación.');
    } finally {
      setBusy(false);
    }
  }

  const input =
    'w-full rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] px-3 py-2 text-sm text-[#4B2118] outline-none focus:border-[#C91019]';
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'resumen', label: 'Resumen' },
    { key: 'productos', label: 'Productos e insumos' },
    { key: 'recetas', label: 'Recetas' },
  ];

  return (
    <AuthGuard>
      <div className="app-shell min-h-screen bg-[#FFF1DF] text-[#4B2118]">
        <Header
          mobileMenuOpen={mobileOpen}
          onToggleMobileMenu={() => setMobileOpen(!mobileOpen)}
        />
        <div className="flex min-h-[calc(100vh-4rem)]">
          <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
          <main className="mx-auto min-w-0 w-full max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
            <header className="flex items-center gap-3 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#FFE5AE] text-[#C91019]">
                <Archive />
              </span>
              <div>
                <h1 className="text-2xl font-black">Inventario</h1>
                <p className="text-sm text-[#785044]">
                  Existencias, ajustes de stock, insumos y recetas del sistema.
                </p>
              </div>
            </header>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
              >
                {error}
              </div>
            )}

            <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-2">
              {tabs.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold ${
                    tab === item.key
                      ? 'bg-[#C91019] text-white'
                      : 'text-[#4B2118] hover:bg-[#FFE5AE]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {!summary && !error ? (
              <p className="rounded-xl bg-[#FFF8EF] p-6 text-sm text-[#785044]">
                Cargando datos de inventario…
              </p>
            ) : null}

            {tab === 'resumen' && summary && (
              <>
                <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    ['Productos', summary.total],
                    ['Stock bajo', summary.bajo],
                    ['Agotados', summary.agotado],
                    ['Sin configuración', summary.sin_configuracion],
                  ].map(([label, value]) => (
                    <article
                      key={String(label)}
                      className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4"
                    >
                      <p className="text-xs font-bold uppercase text-[#785044]">{label}</p>
                      <p className="mt-2 text-2xl font-black">{value}</p>
                    </article>
                  ))}
                </section>

                <InventoryTable products={summary.productos} />

                <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
                  <h2 className="mb-3 font-black">Movimientos recientes</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-xs uppercase text-[#785044]">
                          <th className="p-2">Fecha</th>
                          <th>Insumo/producto</th>
                          <th>Tipo</th>
                          <th>Cantidad</th>
                          <th>Motivo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.movimientos.map((movement) => (
                          <tr key={movement.id_movimiento} className="border-b border-[#FFE5AE]">
                            <td className="p-2">
                              {new Date(movement.fecha_movimiento).toLocaleString()}
                            </td>
                            <td>{movement.producto?.nombre || '—'}</td>
                            <td>{movement.tipo_movimiento}</td>
                            <td>
                              {movement.cantidad} {movement.unidad_medida || ''}
                            </td>
                            <td>{movement.motivo || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!summary.movimientos.length && (
                      <p className="p-4 text-sm text-[#785044]">Sin movimientos registrados.</p>
                    )}
                  </div>
                </section>
              </>
            )}

            {tab === 'productos' && (
              <div className="space-y-4">
                <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
                  <h2 className="mb-3 font-black">Registrar producto o insumo</h2>
                  <form
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void action(() =>
                        createInventoryProduct({
                          id_categoria: Number(newItem.id_categoria),
                          nombre: newItem.nombre.trim(),
                          precio_venta: 0,
                          costo_referencia: Number(newItem.costo_referencia || 0),
                          stock_minimo: Number(newItem.stock_minimo || 0),
                          controla_stock: true,
                          tipo_producto: 'INSUMO',
                          unidad_medida: newItem.unidad_medida.trim(),
                          stock_configurado: false,
                        }),
                      );
                      setNewItem({
                        id_categoria: '',
                        nombre: '',
                        unidad_medida: '',
                        stock_minimo: '',
                        costo_referencia: '',
                      });
                    }}
                  >
                    <input
                      className={input}
                      required
                      maxLength={120}
                      placeholder="Nombre del insumo"
                      value={newItem.nombre}
                      onChange={(e) => setNewItem({ ...newItem, nombre: e.target.value })}
                    />
                    <select
                      className={input}
                      required
                      value={newItem.id_categoria}
                      onChange={(e) => setNewItem({ ...newItem, id_categoria: e.target.value })}
                    >
                      <option value="">Categoría existente</option>
                      {categories.map((category) => (
                        <option key={category.id_categoria} value={category.id_categoria}>
                          {category.nombre}
                        </option>
                      ))}
                    </select>
                    <input
                      className={input}
                      required
                      maxLength={32}
                      placeholder="Unidad (kg, unidad…)"
                      value={newItem.unidad_medida}
                      onChange={(e) =>
                        setNewItem({ ...newItem, unidad_medida: e.target.value })
                      }
                    />
                    <input
                      className={input}
                      type="number"
                      min="0"
                      step="0.001"
                      placeholder="Stock mínimo"
                      value={newItem.stock_minimo}
                      onChange={(e) =>
                        setNewItem({ ...newItem, stock_minimo: e.target.value })
                      }
                    />
                    <input
                      className={input}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Costo referencia Bs"
                      value={newItem.costo_referencia}
                      onChange={(e) =>
                        setNewItem({ ...newItem, costo_referencia: e.target.value })
                      }
                    />
                    <button
                      disabled={busy || !categories.length}
                      className="rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Registrar sin inventar stock
                    </button>
                  </form>
                  <p className="mt-2 text-xs text-[#785044]">
                    El nuevo insumo queda como stock sin configurar. Registre un conteo inicial en
                    Ajuste de existencias.
                  </p>
                </section>

                <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
                  <h2 className="mb-3 font-black">Ajuste de existencias</h2>
                  <form
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const product = products.find(
                        (p) => String(p.id_producto) === adjustment.id_producto,
                      );
                      if (!product) {
                        setError('Seleccione un producto o insumo.');
                        return;
                      }
                      void action(() =>
                        createInventoryAdjustment({
                          id_producto: product.id_producto,
                          tipo_movimiento: adjustment.tipo_movimiento,
                          cantidad: Number(adjustment.cantidad),
                          unidad_medida: product.unidad_medida || 'unidad',
                          motivo: adjustment.motivo.trim(),
                        }),
                      );
                      setAdjustment({ ...adjustment, cantidad: '', motivo: '' });
                    }}
                  >
                    <select
                      className={input}
                      required
                      value={adjustment.id_producto}
                      onChange={(e) =>
                        setAdjustment({ ...adjustment, id_producto: e.target.value })
                      }
                    >
                      <option value="">Producto / insumo</option>
                      {products
                        .filter((p) => p.controla_stock)
                        .map((p) => (
                          <option key={p.id_producto} value={p.id_producto}>
                            {p.nombre}
                          </option>
                        ))}
                    </select>
                    <select
                      className={input}
                      value={adjustment.tipo_movimiento}
                      onChange={(e) =>
                        setAdjustment({
                          ...adjustment,
                          tipo_movimiento: e.target.value as
                            | 'AJUSTE_ENTRADA'
                            | 'AJUSTE_SALIDA',
                        })
                      }
                    >
                      <option value="AJUSTE_ENTRADA">Conteo inicial / ajuste de entrada</option>
                      <option value="AJUSTE_SALIDA">Merma / ajuste de salida</option>
                    </select>
                    <input
                      className={input}
                      required
                      type="number"
                      min="0.001"
                      step="0.001"
                      placeholder="Cantidad"
                      value={adjustment.cantidad}
                      onChange={(e) =>
                        setAdjustment({ ...adjustment, cantidad: e.target.value })
                      }
                    />
                    <input
                      className={input}
                      required
                      maxLength={255}
                      placeholder="Motivo obligatorio"
                      value={adjustment.motivo}
                      onChange={(e) => setAdjustment({ ...adjustment, motivo: e.target.value })}
                    />
                    <button
                      disabled={busy}
                      className="rounded-xl border border-[#EFC9A5] bg-[#FFE5AE] px-4 py-2 text-sm font-bold"
                    >
                      Registrar movimiento
                    </button>
                  </form>
                </section>

                <InventoryTable products={products} />
              </div>
            )}

            {tab === 'recetas' && (
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
                  <h2 className="mb-3 font-black">Configurar receta (nueva versión)</h2>
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!recipeLines.length) {
                        setError('Agregue al menos un insumo a la receta.');
                        return;
                      }
                      void action(() => saveProductRecipe(Number(recipeProduct), recipeLines));
                    }}
                  >
                    <select
                      required
                      className={input}
                      value={recipeProduct}
                      onChange={(e) => {
                        setRecipeProduct(e.target.value);
                        setRecipeLines([]);
                      }}
                    >
                      <option value="">Producto preparado</option>
                      {products
                        .filter((p) => p.tipo_producto !== 'INSUMO')
                        .map((p) => (
                          <option key={p.id_producto} value={p.id_producto}>
                            {p.nombre}
                          </option>
                        ))}
                    </select>
                    <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                      <select
                        className={input}
                        value={recipeIngredient}
                        onChange={(e) => {
                          setRecipeIngredient(e.target.value);
                          const found = products.find(
                            (p) => String(p.id_producto) === e.target.value,
                          );
                          setRecipeUnit(found?.unidad_medida || '');
                        }}
                      >
                        <option value="">Insumo</option>
                        {products
                          .filter((p) => p.tipo_producto === 'INSUMO')
                          .map((p) => (
                            <option key={p.id_producto} value={p.id_producto}>
                              {p.nombre} {p.unidad_medida ? `(${p.unidad_medida})` : ''}
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min="0.001"
                        step="0.001"
                        className={input}
                        placeholder="Cantidad"
                        value={recipeQty}
                        onChange={(e) => setRecipeQty(e.target.value)}
                      />
                    </div>
                    <input
                      className={input}
                      placeholder="Unidad configurada del insumo"
                      value={recipeUnit}
                      onChange={(e) => setRecipeUnit(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const id = Number(recipeIngredient);
                        const quantity = Number(recipeQty);
                        if (!id || quantity <= 0 || !recipeUnit.trim()) {
                          setError('Seleccione un insumo e indique cantidad y unidad.');
                          return;
                        }
                        setError('');
                        setRecipeLines((lines) => [
                          ...lines,
                          {
                            id_insumo: id,
                            cantidad: quantity,
                            unidad_medida: recipeUnit.trim(),
                          },
                        ]);
                        setRecipeIngredient('');
                        setRecipeQty('');
                        setRecipeUnit('');
                      }}
                      className="rounded-xl border border-[#EFC9A5] bg-[#FFE5AE] px-4 py-2 text-sm font-bold"
                    >
                      Agregar componente
                    </button>
                    {recipeLines.length > 0 && (
                      <ul className="space-y-1 rounded-xl bg-[#FFF1DF] p-3 text-sm">
                        {recipeLines.map((line, index) => (
                          <li
                            key={`${line.id_insumo}-${index}`}
                            className="flex justify-between gap-2"
                          >
                            {products.find((p) => p.id_producto === line.id_insumo)?.nombre ||
                              'Insumo'}{' '}
                            · {line.cantidad} {line.unidad_medida}
                            <button
                              type="button"
                              onClick={() =>
                                setRecipeLines((items) => items.filter((_, i) => i !== index))
                              }
                              className="font-bold text-[#C91019]"
                            >
                              Quitar
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      disabled={busy || !recipeProduct || recipeLines.length === 0}
                      className="rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Guardar versión de receta
                    </button>
                    <p className="text-xs text-[#785044]">
                      Cada guardado crea una versión nueva y conserva la anterior.
                    </p>
                  </form>
                </section>
                <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
                  <h2 className="mb-2 font-black">Estado de configuración</h2>
                  <p className="text-sm text-[#785044]">
                    La disponibilidad de combos se calcula usando el insumo limitante de la receta
                    activa, solo cuando todos los insumos tienen conteos confirmados.
                  </p>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}

function InventoryTable({ products }: { products: ProductoDTO[] }) {
  const stockProducts = products.filter((p) => p.tipo_producto === 'INSUMO' || p.controla_stock);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5">
      <div className="mb-3 flex items-center gap-2">
        <Boxes className="h-5 w-5 text-[#C91019]" />
        <h2 className="font-black">Existencias</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#785044]">
              <th className="p-2">Producto / insumo</th>
              <th>Tipo</th>
              <th>Disponible</th>
              <th>Mínimo</th>
              <th>Unidad</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {stockProducts.map((product) => {
              const configured = product.stock_configurado && product.controla_stock;
              const qty = Number(product.stock_actual);
              const state = !configured
                ? 'Sin configuración'
                : qty === 0
                  ? 'Agotado'
                  : qty <= Number(product.stock_minimo)
                    ? 'Stock bajo'
                    : 'Disponible';
              return (
                <tr key={product.id_producto} className="border-b border-[#FFE5AE]">
                  <td className="p-2 font-semibold">{product.nombre}</td>
                  <td>{product.tipo_producto === 'INSUMO' ? 'Insumo' : 'Producto'}</td>
                  <td>{configured ? qty : '—'}</td>
                  <td>{configured ? product.stock_minimo : '—'}</td>
                  <td>{product.unidad_medida || '—'}</td>
                  <td>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-bold ${
                        state === 'Disponible'
                          ? 'bg-green-50 text-green-800'
                          : state === 'Stock bajo'
                            ? 'bg-amber-50 text-amber-900'
                            : state === 'Agotado'
                              ? 'bg-red-50 text-red-800'
                              : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {state}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!stockProducts.length && (
          <p className="p-4 text-sm text-[#785044]">
            No hay productos con control de existencias.
          </p>
        )}
      </div>
    </section>
  );
}
