import { api } from '@/lib/api';
import { InvestigadoresClient } from './InvestigadoresClient';
import { Suspense } from 'react';

export default async function InvestigadoresPage() {
  let investigadores: any[] = [];
  let estadisticasTipologias: any[] = [];
  let error = null;

  try {
    const [invData, statsData] = await Promise.all([
      api.getInvestigadores(),
      api.getEstadisticasTipologias()
    ]);
    investigadores = invData;
    estadisticasTipologias = statsData;
  } catch (err) {
    error = "No se pudo cargar la lista de investigadores.";
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {error ? (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl">
          {error}
        </div>
      ) : (
        <Suspense fallback={<div className="text-slate-500">Cargando investigadores...</div>}>
          <InvestigadoresClient initialData={investigadores} estadisticasTipologias={estadisticasTipologias} />
        </Suspense>
      )}
    </div>
  );
}
