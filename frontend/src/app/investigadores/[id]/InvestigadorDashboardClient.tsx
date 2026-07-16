"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { FileText, ArrowLeft, BarChart2, PieChart as PieChartIcon, ExternalLink, Calendar, MapPin, Search } from "lucide-react"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts"

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function InvestigadorDashboardClient({ 
  initialData, 
  yearStart, 
  yearEnd,
  investigadorId
}: { 
  initialData: any, 
  yearStart?: number, 
  yearEnd?: number,
  investigadorId: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  
  const { investigador, total_productos, estadisticas_tipologias, produccion_por_ano, productos } = initialData

  const [localStart, setLocalStart] = useState(yearStart?.toString() || "")
  const [localEnd, setLocalEnd] = useState(yearEnd?.toString() || "")
  const [searchTerm, setSearchTerm] = useState("")

  const handleApplyFilter = () => {
    const params = new URLSearchParams(searchParams.toString())
    if (localStart) params.set('year_start', localStart)
    else params.delete('year_start')
    
    if (localEnd) params.set('year_end', localEnd)
    else params.delete('year_end')
    
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleClearFilter = () => {
    setLocalStart("")
    setLocalEnd("")
    router.push(pathname)
  }

  const filteredProductos = useMemo(() => {
    if (!searchTerm) return productos;
    return productos.filter((p: any) => 
      p.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (p.tipologia && p.tipologia.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [productos, searchTerm]);

  // Spider chart data
  const spiderData = estadisticas_tipologias.map((t: any) => ({
    subject: t.nombre,
    A: t.cantidad,
    fullMark: Math.max(...estadisticas_tipologias.map((x: any) => x.cantidad)) + 2
  }))

  return (
    <div className="space-y-6">
      {/* HEADER & FILTERS */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-4">
          <Link 
            href="/investigadores" 
            className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white leading-tight">
              {investigador.nombres} {investigador.apellidos}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Perfil del Investigador</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/investigadores/${investigadorId}/editar`}>
            <button className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium transition-colors text-sm">
              Editar Perfil
            </button>
          </Link>
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <input 
              type="number" 
              placeholder="Año min" 
              className="w-24 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
              value={localStart}
              onChange={(e) => setLocalStart(e.target.value)}
            />
            <span className="text-slate-400">-</span>
            <input 
              type="number" 
              placeholder="Año max" 
              className="w-24 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
              value={localEnd}
              onChange={(e) => setLocalEnd(e.target.value)}
            />
            <button 
              onClick={handleApplyFilter}
              className="px-4 py-1.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              Filtrar
            </button>
            {(yearStart || yearEnd) && (
              <button 
                onClick={handleClearFilter}
                className="px-3 py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-sm font-medium transition-colors"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* OVERVIEW INFO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-1 md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-center">
          <div className="flex items-start gap-4 mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Afiliación</h3>
              <p className="text-slate-600 dark:text-slate-300">{investigador.institucion || "Sin institución registrada"}</p>
              <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                <span className="font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                  {investigador.categoria_minciencias || "Sin categoría"}
                </span>
                <span>•</span>
                <span>{investigador.tipo_vinculacion || "Sin tipo vinculación"}</span>
              </div>
            </div>
          </div>
          
          {investigador.grupos && investigador.grupos.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-medium text-slate-500 mb-2">Grupos de Investigación:</h4>
              <div className="flex flex-wrap gap-2">
                {investigador.grupos.map((g: string, i: number) => (
                  <span key={i} className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-medium">
                    {g}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-primary to-blue-600 rounded-2xl p-6 text-white shadow-lg flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <FileText className="w-24 h-24" />
          </div>
          <div>
            <h3 className="text-blue-100 font-medium mb-1">Total Producción</h3>
            <div className="text-5xl font-black">{total_productos}</div>
            <p className="text-blue-100 text-sm mt-2 opacity-80">
              {yearStart || yearEnd ? 'En el periodo seleccionado' : 'Histórico total registrado'}
            </p>
          </div>
          
          <div className="mt-6 flex gap-3">
            {investigador.link_cvlac && (
              <a 
                href={investigador.link_cvlac} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 py-2 px-4 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg transition-colors text-sm font-medium flex-1"
              >
                CvLAC <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <PieChartIcon className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Distribución por Tipología</h3>
          </div>
          <div className="h-[300px] w-full">
            {estadisticas_tipologias.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={estadisticas_tipologias}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="cantidad"
                    nameKey="nombre"
                  >
                    {estadisticas_tipologias.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">Sin datos</div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <BarChart2 className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Producción por Año</h3>
          </div>
          <div className="h-[300px] w-full">
            {produccion_por_ano.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={produccion_por_ano} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="anio" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} dy={10}/>
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cantidad" 
                    name="Productos" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#3b82f6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">Sin datos</div>
            )}
          </div>
        </div>

        <div className="col-span-1 lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-8 items-center justify-center">
          <div className="w-full md:w-1/2 h-[350px]">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2 text-center">Perfil Temático (Radar)</h3>
            {spiderData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={spiderData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} tick={false} axisLine={false} />
                  <Radar name="Tipologías" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">Sin datos para el radar</div>
            )}
          </div>
          <div className="w-full md:w-1/2">
             <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-100 dark:border-slate-700">
               <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-3">Top Tipologías</h4>
               <ul className="space-y-3">
                 {estadisticas_tipologias.slice(0, 5).map((t: any, i: number) => (
                   <li key={i} className="flex justify-between items-center text-sm">
                     <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length]}}></span>
                       {t.nombre}
                     </span>
                     <span className="font-bold text-slate-800 dark:text-slate-200">{t.cantidad}</span>
                   </li>
                 ))}
                 {estadisticas_tipologias.length === 0 && (
                   <li className="text-slate-400 text-sm">No hay datos disponibles</li>
                 )}
               </ul>
             </div>
          </div>
        </div>
      </div>

      {/* PRODUCTS LIST */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Productos del Investigador</h2>
            <p className="text-sm text-slate-500 mt-1">Listado detallado de su producción</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar producto..." 
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredProductos.length > 0 ? (
            filteredProductos.map((prod: any, i: number) => (
              <div key={i} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-2">{prod.titulo}</h3>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {prod.tipologia && (
                      <span className="px-2 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-md border border-indigo-100 dark:border-indigo-800/50">
                        {prod.tipologia}
                      </span>
                    )}
                    {prod.subtipologia && (
                      <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md">
                        {prod.subtipologia}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <Calendar className="w-4 h-4" />
                    {prod.fecha_publicacion ? new Date(prod.fecha_publicacion).getFullYear() : 'Sin fecha'}
                  </div>
                  {prod.url_soporte && (
                    <a 
                      href={prod.url_soporte} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      Soporte <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-slate-500">
              No se encontraron productos para los criterios seleccionados.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
