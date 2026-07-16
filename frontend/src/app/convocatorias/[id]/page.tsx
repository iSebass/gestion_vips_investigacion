import { api } from '@/lib/api';
import { ConvocatoriaDetalleClient } from './ConvocatoriaDetalleClient';
import { Suspense } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default async function ConvocatoriaDetailPage(props: { params: Promise<{ id: string }> }) {
  let convocatoria = null;
  let error = null;

  try {
    const params = await props.params;
    convocatoria = await api.getConvocatoriaById(Number(params.id));
  } catch (err) {
    error = "No se pudo cargar la información de la convocatoria.";
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <Link href="/convocatorias" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        Volver a Convocatorias Internas
      </Link>
      
      {error || !convocatoria ? (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl">
          {error || "Convocatoria Interna no encontrada"}
        </div>
      ) : (
        <Suspense fallback={<div className="text-slate-500">Cargando detalles...</div>}>
          <ConvocatoriaDetalleClient convocatoria={convocatoria} />
        </Suspense>
      )}
    </div>
  );
}
