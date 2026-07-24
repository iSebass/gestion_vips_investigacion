import { api } from '@/lib/api';
import { ReportesClient } from './ReportesClient';

export default async function ReportesPage() {
  let data = null;
  try {
    data = await api.getReportesDashboard();
  } catch (error) {
    console.error("Failed to fetch reportes dashboard", error);
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard Analítico</h1>
          <p className="text-slate-500 mt-1">Resumen general del estado de la investigación institucional.</p>
        </div>
      </div>
      
      <ReportesClient initialData={data} />
    </div>
  );
}
