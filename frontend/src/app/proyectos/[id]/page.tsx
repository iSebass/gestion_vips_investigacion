import { api } from '@/lib/api';
import { ProyectoDetailClient } from './ProyectoDetailClient';
import { Suspense } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default async function ProyectoDetailPage(props: { params: Promise<{ id: string }> }) {
  let proyecto = null;
  let error = null;

  try {
    const params = await props.params;
    proyecto = await api.getProyectoById(Number(params.id));
  } catch (err) {
    error = "No se pudo cargar la información del proyecto.";
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      {proyecto && (
        <Link href={`/convocatorias/${proyecto.convocatoria_id}`} className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
          <ChevronLeft className="mr-1 h-4 w-4" />
          Volver a Proyectos
        </Link>
      )}
      
      {error || !proyecto ? (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl">
          {error || "Proyecto no encontrado."}
        </div>
      ) : (
        <Suspense fallback={<div className="text-slate-500">Cargando detalles...</div>}>
          <ProyectoDetailClient initialData={proyecto} />
        </Suspense>
      )}
    </div>
  );
}
