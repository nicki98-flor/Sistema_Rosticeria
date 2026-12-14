import { UsuarioDTO } from './api';

const TOKEN_KEY = 'broaster_token';
const USER_KEY = 'broaster_user';
const COOKIE_NAME = 'broaster_auth';

/**
 * Valida si un token JWT ha expirado decodificando su payload
 */
function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function getTokenMaxAge(token: string): number {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return Math.max(0, Math.floor(Number(payload.exp) - Date.now() / 1000));
  } catch {
    return 0;
  }
}

/**
 * Guarda la sesión tanto en localStorage como en cookie para que
 * el middleware de Next.js y los componentes de cliente sincronicen perfectamente.
 */
export function setSession(token: string, user: UsuarioDTO): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    const maxAge = getTokenMaxAge(token);
    if (maxAge > 0) {
      document.cookie = `${COOKIE_NAME}=1; path=/; max-age=${maxAge}; SameSite=Lax`;
    } else {
      clearSession();
    }
  } catch (err) {
    console.error('Error al guardar la sesión:', err);
  }
}

/**
 * Elimina la sesión de localStorage y borra la cookie de autenticación.
 */
export function clearSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
  } catch (err) {
    console.error('Error al limpiar la sesión:', err);
  }
}

/**
 * Obtiene el usuario autenticado desde el almacenamiento local.
 */
export function getSessionUser(): UsuarioDTO | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UsuarioDTO;
  } catch {
    return null;
  }
}

/**
 * Obtiene el token JWT actual si no ha expirado.
 */
export function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    if (isTokenExpired(token)) {
      clearSession();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

/**
 * Obtiene el rol del usuario autenticado (e.g. 'ADMINISTRADOR', 'CAJERO').
 */
export function getUserRole(): string {
  const user = getSessionUser();
  if (!user || !user.rol) return 'CAJERO';
  return typeof user.rol === 'string' ? user.rol.toUpperCase() : 'CAJERO';
}

/**
 * Verifica si el usuario actual tiene permisos de Administrador.
 */
export function isUserAdmin(): boolean {
  return getUserRole() === 'ADMINISTRADOR';
}

/**
 * Verifica si hay una sesión válida activa en el navegador.
 */
export function isUserAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    
    if (!token || !user) {
      if (document.cookie.includes(`${COOKIE_NAME}=`)) {
        document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
      }
      return false;
    }

    if (isTokenExpired(token)) {
      clearSession();
      return false;
    }

    // Mantener la cookie sincronizada
    if (!document.cookie.includes(`${COOKIE_NAME}=1`)) {
      document.cookie = `${COOKIE_NAME}=1; path=/; max-age=${getTokenMaxAge(token)}; SameSite=Lax`;
    }

    return true;
  } catch {
    return false;
  }
}
