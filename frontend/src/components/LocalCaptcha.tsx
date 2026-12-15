'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchCaptchaChallenge } from '@/lib/api';

export interface LocalCaptchaValue {
  id: string;
  respuesta: string;
}

interface LocalCaptchaProps {
  /** Se invoca con el reto y la respuesta, o con null mientras está incompleto. */
  onChange: (value: LocalCaptchaValue | null) => void;
}

/**
 * CAPTCHA local: la imagen la genera el backend y la respuesta se valida allí.
 * No carga scripts ni servicios de terceros (sin Cloudflare).
 */
export function LocalCaptcha({ onChange }: LocalCaptchaProps) {
  const [challenge, setChallenge] = useState<{ id: string; imagen: string } | null>(null);
  const [respuesta, setRespuesta] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setError('');
    setRespuesta('');
    onChangeRef.current(null);
    try {
      const data = await fetchCaptchaChallenge();
      setChallenge({ id: data.id, imagen: data.imagen });
    } catch (err) {
      setChallenge(null);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la verificación de seguridad. Intenta nuevamente.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCaptchaChallenge()
      .then((data) => {
        if (!active) return;
        setChallenge({ id: data.id, imagen: data.imagen });
        setError('');
        setRespuesta('');
        onChangeRef.current(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setChallenge(null);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la verificación de seguridad. Intenta nuevamente.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAnswer = (value: string) => {
    const clean = value.toUpperCase().replace(/\s+/g, '');
    setRespuesta(clean);
    if (challenge && clean.length > 0) {
      onChangeRef.current({ id: challenge.id, respuesta: clean });
    } else {
      onChangeRef.current(null);
    }
  };

  return (
    <div className="rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-bold text-[#4B2118]">
          <ShieldCheck className="h-4 w-4 text-[#C91019]" />
          Verificación de seguridad
        </p>
        <button
          type="button"
          onClick={() => void loadChallenge()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#632015] transition hover:bg-[#FFE5AE] disabled:opacity-50"
          aria-label="Generar un código de verificación nuevo"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Cambiar código
        </button>
      </div>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <div className="flex h-[72px] w-full sm:w-[220px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#EFC9A5] bg-[#FFF8EF]">
          {loading ? (
            <RefreshCw className="h-5 w-5 animate-spin text-[#C91019]" aria-label="Cargando verificación" />
          ) : challenge ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={challenge.imagen}
              alt="Código de verificación de seguridad"
              width={220}
              height={72}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="px-2 text-center text-[11px] font-semibold text-red-700">
              Sin verificación
            </span>
          )}
        </div>

        <label className="min-w-0 flex-1 text-xs font-semibold text-[#4B2118]" htmlFor="captcha_respuesta">
          Escribe el código
          <input
            id="captcha_respuesta"
            name="captcha_respuesta"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={5}
            value={respuesta}
            onChange={(event) => handleAnswer(event.target.value)}
            placeholder="ABCDE"
            disabled={loading || !challenge}
            className="mt-1 w-full rounded-lg border border-[#EFC9A5] bg-[#FFF8EF] px-3 py-2 text-center text-sm font-black uppercase tracking-[.25em] text-[#4B2118] outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15 disabled:opacity-60"
          />
        </label>
      </div>

      {error ? (
        <div className="mt-2 flex items-center justify-between gap-2">
          <p role="alert" className="text-[11px] font-medium text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={() => void loadChallenge()}
            className="shrink-0 text-[11px] font-bold text-[#632015] underline"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-[#785044]">
          {loading
            ? 'Generando un código nuevo…'
            : 'Lee la imagen y escribe el código. No distingue mayúsculas de minúsculas.'}
        </p>
      )}
    </div>
  );
}
