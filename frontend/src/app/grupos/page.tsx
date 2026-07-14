import { api } from '@/lib/api';
import { GruposClient } from './GruposClient';
import { Suspense } from 'react';

export default async function GruposPage() {
  let grupos: any[] = [];
  let error = null;

  try {
    grupos = await api.getGrupos();
  } catch (err) {
    error = "No se pudo cargar la lista de grupos.";
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {error ? (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl">
          {error}
        </div>
      ) : (
        <Suspense fallback={<div className="text-slate-500">Cargando grupos...</div>}>
          <GruposClient initialData={grupos} />
        </Suspense>
      )}
    </div>
  );
}
