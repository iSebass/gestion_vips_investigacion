import { api } from '@/lib/api';
import { ConvocatoriasClient } from './ConvocatoriasClient';
import { Suspense } from 'react';

export default async function ConvocatoriasPage() {
  let convocatorias: any[] = [];
  let error = null;

  try {
    convocatorias = await api.getConvocatorias();
  } catch (err) {
    error = "No se pudo cargar la lista de convocatorias.";
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Gestión Interna</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Proyectos de investigación y semilleros, y seguimiento de entregables.
          </p>
        </div>
      </div>

      {error ? (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl">
          {error}
        </div>
      ) : (
        <Suspense fallback={<div className="text-slate-500">Cargando convocatorias...</div>}>
          <ConvocatoriasClient initialData={convocatorias} />
        </Suspense>
      )}
    </div>
  );
}
