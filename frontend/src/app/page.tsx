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

  const categoriasValidas = ["A1", "A", "B", "C", "Reconocido"];
  const gruposCategorizados = grupos.filter(g => categoriasValidas.includes(g.categoria_grupo));
  const porcentajeCategorizados = grupos.length > 0 ? Math.round((gruposCategorizados.length / grupos.length) * 100) : 0;

  const conteoCategorias = {
    "A1": grupos.filter(g => g.categoria_grupo === "A1").length,
    "A": grupos.filter(g => g.categoria_grupo === "A").length,
    "B": grupos.filter(g => g.categoria_grupo === "B").length,
    "C": grupos.filter(g => g.categoria_grupo === "C").length,
    "Rec.": grupos.filter(g => g.categoria_grupo === "Reconocido").length, // Rec. para abreviar Reconocido en UI
  };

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
          title="Convocatorias Internas" 
          value={0} 
          icon={<Target className="text-primary" size={24} />} 
        />
      </div>

      {/* Mini Dashboard Categorización de Grupos */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Clasificación Minciencias</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Resumen de categorización de grupos de investigación</p>
          </div>
          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{porcentajeCategorizados}%</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Categorizados</p>
            </div>
            <div className="w-px h-10 bg-slate-200 dark:bg-slate-700"></div>
            <div className="text-center">
              <p className="text-2xl font-bold text-[var(--color-foreground)]">{gruposCategorizados.length}/{grupos.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Grupos</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          {Object.entries(conteoCategorias).map(([cat, count]) => {
            if (count === 0) return null;
            const percentage = gruposCategorizados.length > 0 ? (count / gruposCategorizados.length) * 100 : 0;
            return (
              <div key={cat} className="flex-1 min-w-[140px] bg-slate-50 dark:bg-slate-800/30 p-4 rounded-lg border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center relative overflow-hidden group">
                {/* Background bar proportional to its share of categorized groups */}
                <div 
                  className="absolute bottom-0 left-0 w-full bg-primary/10 dark:bg-primary/20 transition-all duration-1000 ease-out" 
                  style={{ height: `${percentage}%` }}
                ></div>
                <p className="text-3xl font-black text-[var(--color-foreground)] relative z-10 mb-1">{count}</p>
                <div className="flex items-center gap-1.5 relative z-10">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Cat. {cat}</p>
                </div>
              </div>
            )
          })}
        </div>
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
