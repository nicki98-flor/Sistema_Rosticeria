export interface HealthResponse {
  status: 'ok' | 'degraded' | 'error';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  database: {
    status: string;
    latencyMs: string;
  };
}

export interface ProductoDTO {
  id_producto: number;
  id_categoria: number;
  nombre: string;
  descripcion: string | null;
  precio_venta: number | string;
  costo_referencia: number | string;
  stock_actual: number | string;
  stock_minimo: number | string;
  controla_stock: boolean;
  unidad_medida?: string | null;
  stock_configurado?: boolean;
  tipo_producto?: 'PRODUCTO' | 'INSUMO';
  activo: boolean;
}

export interface CategoriaDTO {
  id_categoria: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  productos?: ProductoDTO[];
}

export interface UsuarioDTO {
  id_usuario: number;
  nombres: string;
  apellidos: string;
  nombre_completo: string;
  correo: string;
  rol: string;
  id_rol?: number;
  activo: boolean;
  intentos_fallidos?: number;
  bloqueado_hasta?: string | null;
  fecha_creacion?: string;
}

export interface LoginResponse {
  success: boolean;
  mensaje: string;
  token: string;
  usuario: UsuarioDTO;
}

export interface TurnoCajaDTO {
  id_turno_caja: number;
  id_usuario_apertura: number;
  id_usuario_cierre?: number | null;
  fecha_apertura: string;
  fecha_cierre?: string | null;
  monto_inicial: number;
  monto_esperado?: number | null;
  monto_contado?: number | null;
  diferencia?: number | null;
  estado: string;
  observacion_apertura?: string;
  usuario_apertura?: UsuarioDTO;
  usuario_cierre?: UsuarioDTO | null;
}

export interface ShiftSummaryResponse {
  activo: boolean;
  turno: TurnoCajaDTO | null;
  resumen: {
    monto_inicial: number;
    total_ingresos_efectivo: number;
    total_egresos_efectivo: number;
    saldo_efectivo_estimado: number;
    ventas_efectivo?: number;
    ventas_qr?: number;
    ventas_transferencia?: number;
    ventas_tarjeta?: number;
    total_ventas?: number;
    efectivo_esperado?: number;
    total_movimientos: number;
  } | null;
  movimientos?: unknown[];
}

export interface MovimientoCajaDTO {
  id_movimiento_caja: number;
  id_turno_caja: number;
  id_usuario: number;
  id_venta?: number | null;
  tipo_movimiento: string;
  metodo_pago?: 'EFECTIVO' | 'QR';
  concepto: string;
  monto: number | string;
  fecha_movimiento: string;
  observacion?: string | null;
  usuario?: UsuarioDTO;
}

export async function createCashMovement(payload: { id_turno_caja: number; tipo_movimiento: 'INGRESO' | 'EGRESO'; metodo_pago: 'EFECTIVO' | 'QR'; concepto: string; monto: number; observacion?: string }): Promise<MovimientoCajaDTO> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/movimientos-caja`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'No se pudo registrar el movimiento.');
  return data;
}

export async function fetchCashMovements(idTurno: number): Promise<MovimientoCajaDTO[]> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/movimientos-caja/turno/${idTurno}`, { cache: 'no-store' });
  const data = await parseApiJson<MovimientoCajaDTO[] & { message?: string | string[] }>(response, 'Movimientos de caja');
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudieron cargar los movimientos.');
  return data;
}

export async function fetchRecentCashSales(limit = 100): Promise<VentaDTO[]> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/caja/cobros?limit=${limit}`, { cache: 'no-store' });
  const data = await parseApiJson<VentaDTO[] & { message?: string | string[] }>(response, 'Historial de cobros');
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudo cargar el historial de cobros.');
  return data;
}

export interface SalesReportDTO {
  rango: { desde: string; hasta: string };
  cantidad_ventas: number;
  ingresos_totales: number;
  metodos_pago: Array<{ metodo: string; monto: number }>;
  productos: Array<{ producto: string; cantidad: number; ingresos: number }>;
  ventas: VentaDTO[];
}

export async function fetchSalesReport(desde: string, hasta: string): Promise<SalesReportDTO> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/ventas/reporte?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}`, { cache: 'no-store' });
  const body = await response.text();
  if (!body.trim()) throw new Error(`El reporte de ventas respondió vacío (HTTP ${response.status}).`);
  let data: { message?: string | string[] } & Partial<SalesReportDTO>;
  try { data = JSON.parse(body); } catch { throw new Error('La API devolvió datos no válidos para el reporte de ventas.'); }
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudo cargar el reporte de ventas.');
  return data as SalesReportDTO;
}

export async function fetchCashHistory(): Promise<TurnoCajaDTO[]> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/caja/historial`, { cache: 'no-store' });
  const data = await parseApiJson<TurnoCajaDTO[] & { message?: string | string[] }>(response, 'Historial de caja');
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudo cargar el historial de caja.');
  return data;
}

export async function fetchShiftSummary(): Promise<ShiftSummaryResponse> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/caja/resumen`, { cache: 'no-store' });
  const data = await parseApiJson<ShiftSummaryResponse & { message?: string | string[] }>(response, 'Resumen de caja');
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudo consultar el arqueo.');
  return data;
}

export async function closeCashShift(monto_contado: number, observacion_cierre?: string): Promise<TurnoCajaDTO> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/caja/cerrar`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ monto_contado, observacion_cierre }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'No se pudo cerrar la caja.');
  return data;
}

export interface CreateSaleItem {
  id_producto: number;
  cantidad: number;
}

export interface CreateSalePayload {
  metodo_pago: 'EFECTIVO' | 'QR';
  items: CreateSaleItem[];
  monto_recibido?: number;
  observacion?: string;
  id_turno_caja?: number;
}

export interface VentaDTO {
  id_venta: number;
  numero_comprobante: string;
  id_usuario: number;
  id_turno_caja: number;
  fecha_venta: string;
  metodo_pago: string;
  estado_pago: string;
  estado_venta: string;
  subtotal: number;
  total: number;
  observacion?: string;
  usuario?: UsuarioDTO;
  detalles: Array<{
    id_detalle_venta: number;
    id_producto: number;
    cantidad: number;
    precio_unitario: number;
    subtotal: number;
    producto?: ProductoDTO;
    nombre_producto?: string;
  }>;
}

export interface CreateSaleResponse {
  success: boolean;
  mensaje: string;
  venta: VentaDTO;
  calculo_pago: {
    total: number;
    monto_recibido: number;
    cambio: number;
    metodo_pago: string;
  };
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
)
  .trim()
  .replace(/\/+$/, '');

async function parseApiJson<T>(response: Response, context: string): Promise<T> {
  const body = await response.text();
  if (!body.trim()) throw new Error(`${context}: respuesta vacía de la API (HTTP ${response.status}).`);
  try {
    return JSON.parse(body) as T;
  } catch {
    if (response.status === 404) {
      throw new Error(
        `${context}: ruta no encontrada (HTTP 404) en ${API_BASE_URL}. Verifica que el backend actualizado esté corriendo en esa URL.`,
      );
    }
    throw new Error(`${context}: la API devolvió una respuesta no válida (HTTP ${response.status}).`);
  }
}

function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('broaster_token') : null;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}

/**
 * Consulta el endpoint de salud del backend NestJS
 */
export async function checkBackendHealth(): Promise<HealthResponse> {
  const url = `${API_BASE_URL}/api/v1/health`;
  try {
    const response = await apiFetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    return {
      status: 'error',
      service: 'Broaster Express API',
      version: '1.0.0',
      environment: 'desconocido',
      timestamp: new Date().toISOString(),
      database: {
        status: `No disponible (${(error as Error).message})`,
        latencyMs: 'N/A',
      },
    };
  }
}

/**
 * Obtiene las categorías y productos reales desde la base de datos PostgreSQL
 */
export async function fetchCategoriesWithProducts(): Promise<CategoriaDTO[]> {
  const url = `${API_BASE_URL}/api/v1/productos/categorias`;
  try {
    const response = await apiFetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}`);
    }

    return await response.json();
  } catch {
    return [];
  }
}

/**
 * Reto CAPTCHA generado y validado localmente por el backend NestJS.
 */
export interface CaptchaChallengeResponse {
  id: string;
  imagen: string;
  expira_en: number;
}

/**
 * Solicita un reto CAPTCHA local (sin Cloudflare ni servicios externos).
 */
export async function fetchCaptchaChallenge(): Promise<CaptchaChallengeResponse> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/auth/captcha`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  const data = await parseApiJson<CaptchaChallengeResponse & { message?: string | string[] }>(
    response,
    'Verificación de seguridad',
  );
  if (!response.ok) {
    throw new Error(
      Array.isArray(data.message)
        ? data.message.join('. ')
        : data.message || 'No se pudo cargar la verificación de seguridad.',
    );
  }
  return data;
}

/**
 * Autenticación de usuario con CAPTCHA local validado por el backend.
 */
export async function loginUser(
  correo: string,
  password: string,
  captcha_id: string,
  captcha_respuesta: string,
): Promise<LoginResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/login`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ correo, password, captcha_id, captcha_respuesta }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al iniciar sesión');
  }

  return data;
}

export async function registerLogoutEvent(): Promise<void> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3000);
  try {
    const response = await apiFetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('No se pudo registrar la salida.');
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Lista todos los usuarios registrados en el sistema
 */
export async function fetchUsers(): Promise<UsuarioDTO[]> {
  const url = `${API_BASE_URL}/api/v1/auth/usuarios`;
  const response = await apiFetch(url, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Error al cargar la lista de usuarios');
  }

  return await response.json();
}

/**
 * Crea un nuevo colaborador en la base de datos
 */
export async function createUser(payload: {
  nombres: string;
  apellidos: string;
  correo: string;
  password: string;
  id_rol: number;
}): Promise<UsuarioDTO> {
  const url = `${API_BASE_URL}/api/v1/auth/usuarios`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message || 'Error al registrar el usuario';
    throw new Error(errorMsg);
  }
  return data;
}

/**
 * Registra un nuevo usuario en el sistema con credenciales seguras
 */
export async function registerUser(payload: {
  nombres: string;
  apellidos: string;
  correo: string;
  password: string;
  id_rol?: number;
}): Promise<UsuarioDTO> {
  const url = `${API_BASE_URL}/api/v1/auth/register`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message || 'Error al registrar el usuario';
    throw new Error(errorMsg);
  }
  return data;
}

/**
 * Activa o desactiva un usuario
 */
export async function toggleUserStatus(id_usuario: number): Promise<{ activo: boolean; message?: string }> {
  const url = `${API_BASE_URL}/api/v1/auth/usuarios/${id_usuario}/toggle`;
  const response = await apiFetch(url, {
    method: 'PATCH',
    headers: { Accept: 'application/json' },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al modificar estado de usuario');
  }
  return data;
}

/**
 * Consulta el turno de caja abierto
 */
export async function fetchActiveShift(): Promise<TurnoCajaDTO | null> {
  const url = `${API_BASE_URL}/api/v1/caja/turno-activo`;
  const response = await apiFetch(url, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) return null;
  const body = await response.text();
  // Nest/Express puede representar el turno inexistente con una respuesta 200 sin cuerpo.
  if (!body.trim() && response.ok) return null;
  let data: { message?: string | string[] } | TurnoCajaDTO | null;
  try { data = body.trim() ? JSON.parse(body) : null; }
  catch { throw new Error(`No se pudo leer el turno activo (HTTP ${response.status}).`); }
  if (!response.ok) {
    const errorData = data as { message?: string | string[] } | null;
    const errorMsg = Array.isArray(errorData?.message) ? errorData.message.join('. ') : errorData?.message || `No se pudo consultar el turno de caja (HTTP ${response.status}).`;
    throw new Error(errorMsg);
  }
  return data as TurnoCajaDTO | null;
}

/**
 * Abre un nuevo turno de caja
 */
export async function openCashShift(monto_inicial: number, observacion_apertura?: string): Promise<TurnoCajaDTO> {
  const url = `${API_BASE_URL}/api/v1/caja/abrir`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ monto_inicial, observacion_apertura }),
  });

  const data = await parseApiJson<TurnoCajaDTO & { message?: string | string[] }>(response, 'Apertura de caja');
  if (!response.ok) {
    throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || 'Error al abrir turno de caja');
  }
  return data;
}

/**
 * Registra una venta en el Punto de Venta (POS)
 */
export async function registerSale(payload: CreateSalePayload): Promise<CreateSaleResponse> {
  const url = `${API_BASE_URL}/api/v1/ventas`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al registrar la venta');
  }
  return data;
}

/**
 * Consulta las últimas ventas registradas
 */
export async function fetchRecentSales(limit: number = 20): Promise<VentaDTO[]> {
  const url = `${API_BASE_URL}/api/v1/ventas?limit=${limit}`;
  try {
    const response = await apiFetch(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

/**
 * Formateador oficial de moneda boliviana: "Bs 17.00"
 */
export function formatBolivianos(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return isNaN(num) ? 'Bs 0.00' : `Bs ${num.toFixed(2)}`;
}

export interface SolicitarRecuperacionResponse {
  success: boolean;
  mensaje: string;
  smtp_configurado: boolean;
  aviso_smtp?: string;
}

export interface VerificarTokenAdminResponse {
  valido: boolean;
  mensaje?: string;
  solicitud?: {
    id_recuperacion: number;
    fecha_creacion: string;
    fecha_expiracion: string;
    usuario: {
      id_usuario: number;
      nombre_completo: string;
      correo: string;
      rol: string;
    };
  };
}

export interface AutorizarRecuperacionResponse {
  success: boolean;
  mensaje: string;
  usuario?: {
    id_usuario: number;
    nombre_completo: string;
    correo: string;
    rol: string;
  };
  token_restablecimiento?: string;
  enlace_restablecimiento?: string;
  correo_enviado?: boolean;
}

export interface RestablecerPasswordResponse {
  success: boolean;
  mensaje: string;
}

export interface SolicitudRecuperacionItem {
  id_recuperacion: number;
  id_usuario: number;
  colaborador: string;
  correo: string;
  rol: string;
  estado: string;
  fecha_creacion: string;
  fecha_expiracion: string;
  fecha_uso?: string | null;
}

export type EventoAccesoTipo = 'LOGIN' | 'LOGOUT' | 'LOGIN_FALLIDO' | 'CUENTA_BLOQUEADA';

export interface LogAccesoDTO {
  id_log: number;
  id_usuario: number | null;
  usuario_nombre: string | null;
  usuario_rol: string | null;
  correo_intentado: string | null;
  evento: EventoAccesoTipo;
  direccion_ip: string | null;
  navegador: string | null;
  fecha_evento: string;
}

/**
 * Paso 1: Solicitar recuperación de contraseña (notifica al administrador)
 */
export async function solicitarRecuperacionPassword(correo: string): Promise<SolicitarRecuperacionResponse> {
  const url = `${API_BASE_URL}/api/v1/recuperacion-password/solicitar`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ correo }),
  });

  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message || 'Error al procesar la solicitud de recuperación';
    throw new Error(errorMsg);
  }
  return data;
}

/**
 * Paso 2A: Verificar token de autorización que el administrador recibió en su correo
 */
export async function verificarTokenAdminRecuperacion(token: string): Promise<VerificarTokenAdminResponse> {
  const url = `${API_BASE_URL}/api/v1/recuperacion-password/verificar-admin/${encodeURIComponent(token)}`;
  const response = await apiFetch(url, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  const data = await response.json();
  if (!response.ok) {
    return { valido: false, mensaje: data.message || 'Token no válido o expirado' };
  }
  return data;
}

/**
 * Paso 2B: El administrador autoriza el restablecimiento
 */
export async function autorizarRecuperacionPassword(token_admin: string): Promise<AutorizarRecuperacionResponse> {
  const url = `${API_BASE_URL}/api/v1/recuperacion-password/autorizar`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ token_admin }),
  });

  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message || 'Error al autorizar la recuperación';
    throw new Error(errorMsg);
  }
  return data;
}

export async function autorizarSolicitudRecuperacion(id_recuperacion: number): Promise<AutorizarRecuperacionResponse> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/recuperacion-password/solicitudes/${id_recuperacion}/autorizar`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudo autorizar la solicitud.';
    throw new Error(errorMsg);
  }
  return data;
}

/**
 * Paso 3: El usuario establece su nueva contraseña utilizando el token autorizado
 */
export async function restablecerPassword(token: string, nueva_password: string): Promise<RestablecerPasswordResponse> {
  const url = `${API_BASE_URL}/api/v1/recuperacion-password/restablecer`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ token, nueva_password }),
  });

  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message || 'Error al restablecer la contraseña';
    throw new Error(errorMsg);
  }
  return data;
}

/**
 * Listar solicitudes de recuperación para auditoría
 */
export async function fetchSolicitudesRecuperacion(): Promise<SolicitudRecuperacionItem[]> {
  const url = `${API_BASE_URL}/api/v1/recuperacion-password/solicitudes`;
  const response = await apiFetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
  const data = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(data.message) ? data.message.join('. ') : data.message || 'No se pudieron cargar las solicitudes de recuperación.';
    throw new Error(errorMsg);
  }
  return data;
}

export interface InventorySummaryDTO {
  total: number; bajo: number; agotado: number; sin_configuracion: number;
  productos: ProductoDTO[]; movimientos: Array<{ id_movimiento: number; tipo_movimiento: string; cantidad: number | string; unidad_medida?: string | null; fecha_movimiento: string; motivo?: string; producto?: ProductoDTO }>;
}
export interface RecipeDTO { id_receta: number; id_producto: number; version: number; detalles: Array<{ id_insumo: number; cantidad: number | string; unidad_medida: string; insumo?: ProductoDTO }> }
export interface AvailabilityDTO { id_producto: number; cantidad: number | null; unidad_medida: string | null; estado: 'DISPONIBLE' | 'BAJO' | 'AGOTADO' | 'SIN_CONFIGURACION'; origen: string }

async function inventoryRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/${path}`, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `No se pudo completar la operación (${response.status}).`);
  return data as T;
}
export const fetchInventorySummary = () => inventoryRequest<InventorySummaryDTO>('inventario/resumen', { cache: 'no-store' });
export const fetchInventoryAvailability = () => inventoryRequest<AvailabilityDTO[]>('inventario/disponibilidad', { cache: 'no-store' });
export const fetchInventoryProducts = () => inventoryRequest<ProductoDTO[]>('productos?activos=false', { cache: 'no-store' });
export const saveCatalogProduct = (id: number | null, payload: Partial<ProductoDTO> & { id_categoria: number; nombre: string; precio_venta: number }) => inventoryRequest<ProductoDTO>(id === null ? 'productos' : `productos/${id}`, { method: id === null ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
export const toggleCatalogProduct = (id: number) => inventoryRequest<ProductoDTO>(`productos/${id}/toggle`, { method: 'PATCH' });
export const createInventoryProduct = (payload: { id_categoria: number; nombre: string; descripcion?: string; precio_venta: number; costo_referencia: number; stock_minimo: number; controla_stock: boolean; tipo_producto: 'PRODUCTO' | 'INSUMO'; unidad_medida: string; stock_configurado: false }) => inventoryRequest<ProductoDTO>('productos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
export const fetchRecipes = () => inventoryRequest<RecipeDTO[]>('inventario/recetas', { cache: 'no-store' });
export const saveProductRecipe = (id: number, items: Array<{ id_insumo: number; cantidad: number; unidad_medida: string }>) => inventoryRequest<RecipeDTO>(`inventario/productos/${id}/receta`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
export async function fetchAccessLogs(
  limit: number = 100,
  evento?: EventoAccesoTipo,
): Promise<LogAccesoDTO[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (evento) params.set('evento', evento);
  const response = await apiFetch(`${API_BASE_URL}/api/v1/logs-acceso?${params.toString()}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  const data = await parseApiJson<LogAccesoDTO[] & { message?: string | string[] }>(
    response,
    'Logs de acceso',
  );
  if (!response.ok) {
    throw new Error(
      Array.isArray(data.message)
        ? data.message.join('. ')
        : data.message || 'No se pudo cargar el log de accesos.',
    );
  }
  return data;
}

export const createInventoryAdjustment = (payload: { id_producto: number; tipo_movimiento: 'AJUSTE_ENTRADA' | 'AJUSTE_SALIDA'; cantidad: number; unidad_medida: string; motivo: string }) => inventoryRequest('movimiento-inventario', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
