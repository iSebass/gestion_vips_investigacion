"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { DataTable } from "@/components/DataTable"
import { Modal } from "@/components/ui/Modal"
import InvestigadorForm from "@/components/forms/InvestigadorForm"
import { useRouter, useSearchParams } from "next/navigation"
import * as ExcelJS from "exceljs"
import { saveAs } from "file-saver"
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"

interface InvestigadoresClientProps {
  initialData: any[]
  estadisticasTipologias?: any[]
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b']

export function InvestigadoresClient({ initialData, estadisticasTipologias = [] }: InvestigadoresClientProps) {
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  
  // Local Filters
  const searchParams = useSearchParams()
  const searchTerm = searchParams.get('q') || ""
  const [localSearch, setLocalSearch] = useState("")
  const [estadoFilter, setEstadoFilter] = useState<"todos" | "activos" | "inactivos">("todos")
  const [grupoFilter, setGrupoFilter] = useState("todos")
  const [categoriaFilter, setCategoriaFilter] = useState("todas")

  const allGrupos = useMemo(() => {
    const gruposSet = new Set<string>()
    initialData.forEach(inv => {
      if (inv.grupos && Array.isArray(inv.grupos)) {
        inv.grupos.forEach(g => gruposSet.add(g))
      }
    })
    return Array.from(gruposSet).sort()
  }, [initialData])

  const allCategorias = useMemo(() => {
    const categoriasSet = new Set<string>([
      "Investigador Emérito",
      "Investigador Senior (IS)",
      "Investigador Asociado (I)",
      "Investigador Junior (IJ)",
      "No categorizado"
    ])
    initialData.forEach(inv => {
      const cat = inv.categoria_minciencias
      if (cat) categoriasSet.add(cat)
    })
    return Array.from(categoriasSet).sort()
  }, [initialData])

  const filteredData = useMemo(() => {
    return initialData.filter((inv) => {
      // 1. Search (combines global and local)
      const activeSearch = localSearch || searchTerm
      if (activeSearch) {
        const lower = activeSearch.toLowerCase()
        const fullName = `${inv.nombres || ''} ${inv.apellidos || ''}`.toLowerCase()
        if (!fullName.includes(lower)) return false
      }
      
      // 2. Estado filter
      if (estadoFilter === "activos" && !inv.activo) return false
      if (estadoFilter === "inactivos" && inv.activo) return false
      
      // 3. Grupo filter
      if (grupoFilter !== "todos") {
        if (!inv.grupos || !inv.grupos.includes(grupoFilter)) return false
      }
      
      // 4. Categoría filter
      if (categoriaFilter !== "todas") {
        const cat = inv.categoria_minciencias || "No categorizado"
        if (cat !== categoriaFilter) return false
      }

      return true
    })
  }, [initialData, searchTerm, localSearch, estadoFilter, grupoFilter, categoriaFilter])

  const conteoCategorias = useMemo(() => {
    const counts: Record<string, number> = {
      'Investigador Emérito': 0,
      'Investigador Senior (IS)': 0,
      'Investigador Asociado (I)': 0,
      'Investigador Junior (IJ)': 0,
      'No categorizado': 0
    }
    initialData.forEach(inv => {
      const cat = inv.categoria_minciencias || 'No categorizado'
      if (counts[cat] !== undefined) {
        counts[cat]++
      } else {
        counts[cat] = 1
      }
    })
    return counts
  }, [initialData])

  const handleOpenCreate = () => {
    setSelectedId(undefined)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (id: number) => {
    setSelectedId(id)
    setIsModalOpen(true)
  }

  const handleClose = () => {
    setIsModalOpen(false)
    setSelectedId(undefined)
  }

  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  const handleConfirmDelete = (id: number) => {
    setDeleteConfirmId(id)
  }

  const handleDelete = async () => {
    if (deleteConfirmId === null) return
    
    setDeletingId(deleteConfirmId)
    const idToDelete = deleteConfirmId
    setDeleteConfirmId(null) // Hide modal immediately
    
    try {
      const res = await fetch(`http://localhost:8000/api/investigadores/${idToDelete}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'investigadores', path: '/investigadores' }) })
        alert("¡Investigador eliminado exitosamente! ✅")
        router.refresh()
      } else {
        const err = await res.json()
        alert("Error al eliminar: " + JSON.stringify(err))
      }
    } catch (error) {
      console.error(error)
      alert("Error de red al eliminar el investigador")
    } finally {
      setDeletingId(null)
    }
  }

  const handleExportExcel = async () => {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'VIPS UCEVA'
    workbook.created = new Date()

    // Hoja 1: Resumen
    const summarySheet = workbook.addWorksheet('Resumen')
    summarySheet.columns = [
      { header: 'Concepto', key: 'concepto', width: 30 },
      { header: 'Valor', key: 'valor', width: 50 }
    ]
    
    // Estilos de encabezado
    summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    summarySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } }

    summarySheet.addRow({ concepto: 'Fecha de exportación', valor: new Date().toLocaleString() })
    summarySheet.addRow({ concepto: 'Total registros exportados', valor: filteredData.length })
    summarySheet.addRow({ concepto: 'Filtro de búsqueda', valor: (localSearch || searchTerm) || 'Ninguno' })
    summarySheet.addRow({ concepto: 'Filtro de estado', valor: estadoFilter.toUpperCase() })
    summarySheet.addRow({ concepto: 'Filtro de grupo', valor: grupoFilter })

    // Analíticas
    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'MÉTRICAS Y ANALÍTICAS', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }

    const activos = filteredData.filter(i => i.activo).length;
    const inactivos = filteredData.length - activos;
    summarySheet.addRow({ concepto: 'Total Investigadores Activos', valor: activos })
    summarySheet.addRow({ concepto: 'Total Investigadores Inactivos', valor: inactivos })

    // Categorias
    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'DESGLOSE POR CATEGORÍA', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }
    
    const catCounts = filteredData.reduce((acc, inv) => {
      const cat = inv.categoria_minciencias || 'Sin categoría';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(catCounts).sort((a, b) => b[1] - a[1]).forEach(([cat, count]) => {
      summarySheet.addRow({ concepto: ` - ${cat}`, valor: count })
    });

    // Instituciones
    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'DESGLOSE POR INSTITUCIÓN', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }
    
    const instCounts = filteredData.reduce((acc, inv) => {
      const inst = inv.institucion || 'No registrada';
      acc[inst] = (acc[inst] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    let ucevaCount = 0;
    let otrasCount = 0;

    Object.entries(instCounts).sort((a, b) => b[1] - a[1]).forEach(([inst, count]) => {
      summarySheet.addRow({ concepto: ` - ${inst}`, valor: count })
      if (inst.toLowerCase().includes('uceva') || inst.toLowerCase().includes('unidad central del valle del cauca')) {
        ucevaCount += count;
      } else {
        otrasCount += count;
      }
    });

    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'RESUMEN INSTITUCIONAL', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }
    summarySheet.addRow({ concepto: 'Total UCEVA', valor: ucevaCount })
    summarySheet.addRow({ concepto: 'Total Otras Instituciones (incl. No registradas)', valor: otrasCount })

    // Hoja 2: Datos
    const dataSheet = workbook.addWorksheet('Datos Investigadores')
    dataSheet.columns = [
      { header: 'Nombres', key: 'nombres', width: 25 },
      { header: 'Apellidos', key: 'apellidos', width: 25 },
      { header: 'Categoría', key: 'categoria', width: 20 },
      { header: 'Institución Educativa', key: 'institucion', width: 30 },
      { header: 'Rol de Vinculación', key: 'vinculacion', width: 30 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Grupos', key: 'grupos', width: 40 },
      { header: 'Enlace CvLAC', key: 'cvlac', width: 40 }
    ]

    // Estilos de encabezado
    dataSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    dataSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF203764' } }

    filteredData.forEach(inv => {
      dataSheet.addRow({
        nombres: inv.nombres,
        apellidos: inv.apellidos,
        categoria: inv.categoria_minciencias || 'No registrada',
        institucion: inv.institucion || 'No registrada',
        vinculacion: inv.tipo_vinculacion || 'No registrada',
        estado: inv.activo ? 'ACTIVO' : 'INACTIVO',
        grupos: inv.grupos && inv.grupos.length > 0 ? inv.grupos.join(', ') : 'Ninguno',
        cvlac: inv.link_cvlac || 'No disponible'
      })
    })

    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(blob, `Investigadores_VIPS_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  return (
    <>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--color-foreground)] mb-2">Investigadores</h2>
          <p className="text-slate-500 dark:text-slate-400">Directorio de todos los investigadores de la institución.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 rounded-xl shadow-sm transition-all font-medium"
            title="Exportar a Excel"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
              <path d="M14 3v4a1 1 0 0 0 1 1h4" />
              <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
              <path d="M8 11h8v7h-8z" />
              <path d="M8 15h8" />
              <path d="M11 11v7" />
            </svg>
            Exportar Excel
          </button>
          <button 
            onClick={handleOpenCreate}
            className="btn-primary flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-md transition-all font-medium"
          >
            <span>+</span> Añadir Investigador
          </button>
        </div>
      </header>

      {/* Dashboard Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Categorías */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
           <h3 className="text-lg font-bold text-[var(--color-foreground)] mb-4">Clasificación Minciencias</h3>
           <div className="flex flex-wrap gap-4">
             {Object.entries(conteoCategorias).map(([cat, count]) => {
               if (count === 0) return null;
               return (
                 <div key={cat} className="flex-1 min-w-[140px] bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-xl p-4 flex flex-col justify-center items-center text-center">
                   <p className="text-3xl font-black text-blue-600 dark:text-blue-400 mb-1">{count}</p>
                   <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                     {cat === "No categorizado" ? cat : `Cat. ${cat}`}
                   </p>
                 </div>
               )
             })}
           </div>
        </div>
        
        {/* Tipologías Globales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
           <h3 className="text-lg font-bold text-[var(--color-foreground)] mb-2">Producción Global por Tipología</h3>
           <div className="flex-1 min-h-[220px] flex items-center justify-center">
             {estadisticasTipologias.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={estadisticasTipologias}
                     cx="50%"
                     cy="50%"
                     innerRadius={50}
                     outerRadius={80}
                     paddingAngle={5}
                     dataKey="cantidad"
                     nameKey="tipologia"
                   >
                     {estadisticasTipologias.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip 
                     contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                   />
                 </PieChart>
               </ResponsiveContainer>
             ) : (
                <div className="text-slate-500 text-sm">No hay datos de productos.</div>
             )}
           </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row flex-wrap gap-4 mb-6 bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm items-center">
        <div className="flex-1 w-full relative min-w-[280px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text"
            placeholder="Buscar investigadores..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50/50 dark:bg-slate-800/50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Segmented Control for Estado */}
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
          
          {/* Select for Grupos */}
          <div className="relative">
            <select 
              value={grupoFilter}
              onChange={(e) => setGrupoFilter(e.target.value)}
              className="appearance-none bg-slate-100 dark:bg-slate-800/80 border-none rounded-xl py-2 pl-4 pr-10 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer text-slate-700 dark:text-slate-200 transition-colors"
            >
              <option value="todos">Todos los grupos</option>
              {allGrupos.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Select for Categoría */}
          <div className="relative">
            <select 
              value={categoriaFilter}
              onChange={(e) => setCategoriaFilter(e.target.value)}
              className="appearance-none bg-slate-100 dark:bg-slate-800/80 border-none rounded-xl py-2 pl-4 pr-10 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer text-slate-700 dark:text-slate-200 transition-colors"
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

      <DataTable 
        data={filteredData}
        columns={[
          { header: 'Nombres', accessor: (row) => (
            <Link href={`/investigadores/${row.id}`} className="text-primary hover:underline font-medium">
              {row.nombres}
            </Link>
          ) },
          { header: 'Apellidos', accessor: 'apellidos' },
          { header: 'Grupos', accessor: (row) => row.grupos && row.grupos.length > 0 ? row.grupos.join(", ") : '-' },
          { header: 'Vinculación', accessor: (row) => row.tipo_vinculacion || '-' },
          { header: 'CVLaC', accessor: (row) => (
            row.link_cvlac ? (
              <a href={row.link_cvlac} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-600 hover:underline font-medium">
                Ver Perfil
              </a>
            ) : <span className="text-slate-400 dark:text-slate-500">No disponible</span>
          )},
          { header: 'Estado', accessor: (row) => (
            <span className={`px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide ${
              row.activo ? 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/30' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
            }`}>
              {row.activo ? 'ACTIVO' : 'INACTIVO'}
            </span>
          )},
          { header: 'Acciones', accessor: (row) => (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => handleOpenEdit(row.id)}
                disabled={deletingId === row.id}
                className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Editar
              </button>
              <button 
                onClick={() => handleConfirmDelete(row.id)}
                disabled={deletingId === row.id}
                className="text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 font-semibold text-sm transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletingId === row.id ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-rose-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Eliminando...
                  </>
                ) : 'Eliminar'}
              </button>
            </div>
          )}
        ]}
      />

      <Modal 
        isOpen={isModalOpen} 
        onClose={handleClose} 
        title={selectedId ? "Editar Investigador" : "Nuevo Investigador"}
      >
        <InvestigadorForm key={selectedId || 'new'} id={selectedId} onSuccess={handleClose} />
      </Modal>

      <Modal
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="⚠️ Confirmar Eliminación"
      >
        <div className="p-2 space-y-6">
          <p className="text-slate-600 dark:text-slate-300">
            ¿Estás completamente seguro de que deseas eliminar al investigador 
            <strong className="text-slate-900 dark:text-white px-1">
              {deleteConfirmId && (() => {
                const inv = filteredData.find(i => i.id === deleteConfirmId);
                return inv ? `"${inv.nombres} ${inv.apellidos}"` : '';
              })()}
            </strong>?
            <br/><br/>
            <strong className="text-rose-500">Esta acción no se puede deshacer y se perderá toda su información permanentemente.</strong>
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button 
              onClick={() => setDeleteConfirmId(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={handleDelete}
              className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-sm"
            >
              Sí, Eliminar Definitivamente
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
