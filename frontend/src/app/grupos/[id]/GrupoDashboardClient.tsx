"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { Users, FileText, ArrowLeft, Trophy, BarChart2, PieChart as PieChartIcon } from "lucide-react"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts"

interface InvestigadorTop {
  id: number
  nombres: string
  apellidos: string
  total_productos: int
}

interface TipologiaStats {
  tipologia: string
  cantidad: int
}

interface ProduccionAno {
  anio: string
  cantidad: int
}

interface DashboardData {
  grupo: any
  total_investigadores: number
  total_productos: number
  investigadores: any[]
  top_investigadores: InvestigadorTop[]
  estadisticas_tipologias: TipologiaStats[]
  produccion_por_ano: ProduccionAno[]
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function GrupoDashboardClient({ 
  data, 
  initialStart, 
  initialEnd 
}: { 
  data: DashboardData, 
  initialStart?: string, 
  initialEnd?: string 
}) {
  const router = useRouter()
  const pathname = usePathname()
  
  const { grupo, estadisticas_tipologias, top_investigadores, investigadores, produccion_por_ano } = data

  const [localSearch, setLocalSearch] = useState("")
  const [categoriaFilter, setCategoriaFilter] = useState("todas")
  const [estadoFilter, setEstadoFilter] = useState<"todos" | "activos" | "inactivos">("todos")
  
  const [startYear, setStartYear] = useState(initialStart || "")
  const [endYear, setEndYear] = useState(initialEnd || "")

  const handleApplyFilter = () => {
    const params = new URLSearchParams()
    if (startYear) params.append("start", startYear)
    if (endYear) params.append("end", endYear)
    router.push(`${pathname}?${params.toString()}`)
  }

  const allCategorias = useMemo(() => {
    const cats = new Set<string>()
    investigadores.forEach(inv => {
      const cat = inv.categoria_minciencias || 'No categorizado'
      cats.add(cat)
    })
    return Array.from(cats).sort()
  }, [investigadores])

  const filteredInvestigadores = useMemo(() => {
    return investigadores.filter((inv) => {
      if (localSearch) {
        const lower = localSearch.toLowerCase()
        const fullName = `${inv.nombres || ''} ${inv.apellidos || ''}`.toLowerCase()
        if (!fullName.includes(lower)) return false
      }
      if (categoriaFilter !== "todas") {
        const cat = inv.categoria_minciencias || "No categorizado"
        if (cat !== categoriaFilter) return false
      }
      
      const detalle = inv.grupos_detalle?.find((d: any) => d.grupo_id === grupo.id)
      const isActive = detalle ? detalle.estado_en_grupo : (inv.activo !== false);

      if (estadoFilter === "activos" && !isActive) return false
      if (estadoFilter === "inactivos" && isActive) return false
      
      return true
    })
  }, [investigadores, localSearch, categoriaFilter, estadoFilter, grupo.id])

  const conteoCategorias = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredInvestigadores.forEach(inv => {
      const cat = inv.categoria_minciencias || 'No categorizado'
      if (counts[cat] !== undefined) {
        counts[cat]++
      } else {
        counts[cat] = 1
      }
    })
    return counts
  }, [filteredInvestigadores])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-lg shadow-xl">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">{label}</p>
          <p className="text-sm text-blue-600 dark:text-blue-400 font-bold">
            {payload[0].value} productos
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header and Back Button */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/grupos" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-[var(--color-foreground)]">{grupo.nombre_grupo}</h1>
              {grupo.categoria_grupo && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-bold rounded-full text-sm">
                  Cat. {grupo.categoria_grupo}
                </span>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Código Minciencias: {grupo.codigo_minciencias}
              {grupo.facultades_nombres && grupo.facultades_nombres.length > 0 && (
                <span className="ml-4">
                  Facultades: {grupo.facultades_nombres.join(", ")}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Total Investigadores</p>
            <p className="text-4xl font-black text-[var(--color-foreground)]">{data.total_investigadores}</p>
          </div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Total Productos</p>
            <p className="text-4xl font-black text-[var(--color-foreground)]">{data.total_productos}</p>
          </div>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl mb-8 shadow-sm">
        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Ventana Temporal:</span>
        <div className="flex items-center gap-2">
          <input 
            type="number" 
            placeholder="Desde año" 
            value={startYear} 
            onChange={e => setStartYear(e.target.value)} 
            className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <span className="text-slate-400">-</span>
          <input 
            type="number" 
            placeholder="Hasta año" 
            value={endYear} 
            onChange={e => setEndYear(e.target.value)} 
            className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <button 
          onClick={handleApplyFilter}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors shadow-sm ml-auto sm:ml-0"
        >
          Aplicar Filtro
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Top 10 Investigadores */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-bold text-[var(--color-foreground)]">Top 10 Investigadores</h3>
          </div>
          <div className="h-[300px] w-full">
            {top_investigadores.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top_investigadores} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="apellidos" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fill: 'currentColor', fontSize: 12, className: 'text-slate-600 dark:text-slate-400' }}
                    width={120}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{fill: 'transparent'}} />
                  <Bar dataKey="total_productos" radius={[0, 4, 4, 0]} barSize={20}>
                    {top_investigadores.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">
                No hay producción registrada en este grupo.
              </div>
            )}
          </div>
        </div>

        {/* Tipologías Globales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <PieChartIcon className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-bold text-[var(--color-foreground)]">Producción por Tipología</h3>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
             {estadisticas_tipologias.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={estadisticas_tipologias}
                     cx="50%"
                     cy="50%"
                     innerRadius={60}
                     outerRadius={100}
                     paddingAngle={3}
                     dataKey="cantidad"
                     nameKey="tipologia"
                     label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                     labelLine={true}
                   >
                     {estadisticas_tipologias.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip 
                     contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                   />
                 </PieChart>
               </ResponsiveContainer>
             ) : (
                <div className="text-slate-500">
                  No hay productos clasificados.
                </div>
             )}
          </div>
        </div>

        {/* Fortalezas del Grupo (Radar) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-5 h-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
            </svg>
            <h3 className="text-lg font-bold text-[var(--color-foreground)]">Fortalezas del Grupo</h3>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
             {estadisticas_tipologias.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <RadarChart cx="50%" cy="50%" outerRadius={100} data={estadisticas_tipologias}>
                   <PolarGrid stroke="#e2e8f0" />
                   <PolarAngleAxis dataKey="tipologia" tick={{ fill: '#64748b', fontSize: 12 }} />
                   <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                   <Radar name="Productos" dataKey="cantidad" stroke="#8b5cf6" fill="#a78bfa" fillOpacity={0.6} />
                   <Tooltip 
                     contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                   />
                 </RadarChart>
               </ResponsiveContainer>
             ) : (
                <div className="text-slate-500">
                  No hay productos clasificados.
                </div>
             )}
          </div>
        </div>

        {/* Producción Histórica */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-bold text-[var(--color-foreground)]">Evolución Histórica</h3>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
            {produccion_por_ano && produccion_por_ano.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={produccion_por_ano} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="anio" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="cantidad" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
                <div className="text-slate-500 text-sm">
                  No hay fechas de registro disponibles.
                </div>
            )}
          </div>
        </div>
      </div>

      {/* Lista Completa de Miembros */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="text-lg font-bold text-[var(--color-foreground)] mb-1">Miembros del Grupo</h3>
          <p className="text-sm text-slate-500 mb-6">Listado de investigadores vinculados al grupo en el sistema.</p>

          {/* Tarjetas de Categoría del Grupo */}
          <div className="flex flex-wrap gap-3 mb-6">
             {Object.entries(conteoCategorias).map(([cat, count]) => {
               if (count === 0) return null;
               return (
                 <div key={cat} className="flex-1 min-w-[120px] bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-xl p-3 flex flex-col justify-center items-center text-center">
                   <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mb-1">{count}</p>
                   <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                     {cat === "No categorizado" ? cat : `Cat. ${cat}`}
                   </p>
                 </div>
               )
             })}
          </div>

          {/* Barra de Búsqueda y Filtro */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <div className="flex-1 relative min-w-[280px]">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input 
                type="text"
                placeholder="Buscar en el grupo..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800/80 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            
            <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
              <button 
                onClick={() => setEstadoFilter("todos")}
                className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${estadoFilter === 'todos' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Todos
              </button>
              <button 
                onClick={() => setEstadoFilter("activos")}
                className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${estadoFilter === 'activos' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Activos
              </button>
              <button 
                onClick={() => setEstadoFilter("inactivos")}
                className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${estadoFilter === 'inactivos' ? 'bg-white dark:bg-slate-700 shadow-sm text-rose-600 dark:text-rose-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Inactivos
              </button>
            </div>

            <div className="relative w-full sm:w-48">
              <select 
                value={categoriaFilter}
                onChange={(e) => setCategoriaFilter(e.target.value)}
                className="w-full appearance-none bg-slate-100 dark:bg-slate-800/80 border-none rounded-xl py-2 pl-4 pr-10 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer text-slate-700 dark:text-slate-200 transition-colors"
              >
                <option value="todas">Todas las categorías</option>
                {allCategorias.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInvestigadores.map(inv => {
            const detalle = inv.grupos_detalle?.find((d: any) => d.grupo_id === grupo.id)
            const isActive = detalle ? detalle.estado_en_grupo : (inv.activo !== false);
            const periodo = detalle ? [detalle.fecha_inicio, detalle.fecha_fin].filter(Boolean).join(" - ") : ""
            
            return (
            <Link href={`/investigadores/${inv.id}`} key={inv.id} className="block group">
              <div className={`p-4 rounded-xl border-l-4 transition-colors ${isActive ? 'border-l-emerald-500 border-t border-r border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50' : 'border-l-rose-500 border-t border-r border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 opacity-80 hover:opacity-100'}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {isActive ? 'Activo' : 'Inactivo'}
                    </span>
                    {periodo && (
                      <span className="text-[10px] ml-2 text-slate-500 font-medium whitespace-nowrap">({periodo})</span>
                    )}
                  </div>
                  {inv.categoria_minciencias && (
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded uppercase">
                      {inv.categoria_minciencias}
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {inv.nombres} {inv.apellidos}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">{inv.institucion || 'Sin institución asociada'}</p>
                </div>
              </div>
            </Link>
          )})}
          
          {filteredInvestigadores.length === 0 && (
            <div className="col-span-full py-8 text-center text-slate-500 bg-slate-50 dark:bg-slate-800/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
              No se encontraron investigadores en este grupo con los filtros actuales.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
