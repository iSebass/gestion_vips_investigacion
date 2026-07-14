import { api } from '@/lib/api';
import { MetricCard } from '@/components/MetricCard';
import { DataTable } from '@/components/DataTable';
import { Building2, Users, FileText, Target } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export default async function DashboardPage() {
  // Try to fetch data, but handle errors gracefully if backend is offline
  let grupos: any[] = [];
  let investigadores: any[] = [];
  let productos: any[] = [];
  let error = null;

  try {
    const [g, i, p] = await Promise.all([
      api.getGrupos().catch(() => []),
      api.getInvestigadores().catch(() => []),
      api.getProductos().catch(() => [])
    ]);
    grupos = g;
    investigadores = i;
    productos = p;
  } catch (err) {
    error = "No se pudo conectar con el servidor backend (FastAPI).";
  }

  const investigadoresActivos = investigadores.filter(i => i.activo).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-bold tracking-tight text-[var(--color-foreground)] mb-2">Panel de Control</h2>
        <p className="text-slate-500 dark:text-slate-400">Resumen general de la investigación en VIPS.</p>
      </header>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-xl flex items-center gap-3">
          <span className="text-xl">⚠️</span>
          <p>{error} Asegúrate de que `main.py` esté corriendo en el puerto 8000.</p>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          title="Grupos Registrados" 
          value={grupos.length} 
          icon={<Building2 className="text-primary" size={24} />} 
          trend="Estable" 
          trendUp={true} 
        />
        <MetricCard 
          title="Investigadores Activos" 
          value={investigadoresActivos} 
          icon={<Users className="text-primary" size={24} />} 
          trend="+5 este mes" 
          trendUp={true} 
        />
        <MetricCard 
          title="Productos Científicos" 
          value={productos.length} 
          icon={<FileText className="text-primary" size={24} />} 
        />
        <MetricCard 
          title="Convocatorias" 
          value={0} 
          icon={<Target className="text-primary" size={24} />} 
        />
      </div>

      {/* Quick Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="flex justify-between items-end mb-4">
            <h3 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Últimos Grupos</h3>
            <a href="/grupos" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">Ver todos</a>
          </div>
          <DataTable 
            data={grupos.slice(0, 5)} 
            columns={[
              { header: 'Código', accessor: 'codigo_minciencias' },
              { header: 'Nombre', accessor: 'nombre_grupo' },
              { header: 'Categoría', accessor: 'categoria_grupo' }
            ]}
          />
        </div>

        <div>
          <div className="flex justify-between items-end mb-4">
            <h3 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Producción Reciente</h3>
            <a href="/productos" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">Ver toda</a>
          </div>
          <DataTable 
            data={productos.slice(0, 5)} 
            columns={[
              { header: 'Título', accessor: (p) => <span className="line-clamp-1" title={p.titulo}>{p.titulo}</span> },
              { header: 'Tipología', accessor: (p) => (
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary">
                  {p.tipologia}
                </Badge>
              )}
            ]}
          />
        </div>
      </div>
    </div>
  );
}
