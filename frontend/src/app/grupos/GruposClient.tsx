"use client"

import { useState, useMemo } from "react"
import { DataTable } from "@/components/DataTable"
import { Modal } from "@/components/ui/Modal"
import GrupoForm from "@/components/forms/GrupoForm"
import { useRouter, useSearchParams } from "next/navigation"
import * as ExcelJS from "exceljs"
import { saveAs } from "file-saver"

interface GruposClientProps {
  initialData: any[]
}

export function GruposClient({ initialData }: GruposClientProps) {
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  
  // Local Filters
  const searchParams = useSearchParams()
  const searchTerm = searchParams.get('q') || ""
  const [localSearch, setLocalSearch] = useState("")
  const [filterCategoria, setFilterCategoria] = useState("")

  const filteredData = useMemo(() => {
    return initialData.filter((grupo) => {
      // 1. Search (combines global and local)
      const activeSearch = localSearch || searchTerm
      if (activeSearch) {
        const lower = activeSearch.toLowerCase()
        const matchName = grupo.nombre_grupo?.toLowerCase().includes(lower)
        const matchCode = grupo.codigo_minciencias?.toLowerCase().includes(lower)
        if (!matchName && !matchCode) return false
      }

      // 2. Filter by Categoria
      if (filterCategoria && filterCategoria !== 'all') {
        if (grupo.categoria_grupo !== filterCategoria) return false
      }

      return true
    })
  }, [initialData, searchTerm, localSearch, filterCategoria])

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
      const res = await fetch(`http://localhost:8000/api/grupos/${idToDelete}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'grupos', path: '/grupos' }) })
        alert("¡Grupo eliminado exitosamente! ✅")
        router.refresh()
      } else {
        const err = await res.json()
        alert("Error al eliminar: " + JSON.stringify(err))
      }
    } catch (error) {
      console.error(error)
      alert("Error de red al eliminar el grupo")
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

    // Analíticas
    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'MÉTRICAS Y ANALÍTICAS', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }
    summarySheet.addRow({ concepto: 'Total Grupos Exportados', valor: filteredData.length })

    // Categorias
    summarySheet.addRow({ concepto: '', valor: '' })
    summarySheet.addRow({ concepto: 'DESGLOSE POR CATEGORÍA', valor: '' })
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true, color: { argb: 'FF1F4E79' } }
    
    const catCounts = filteredData.reduce((acc, grupo) => {
      const cat = grupo.categoria_grupo || 'Sin categoría';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(catCounts).sort((a, b) => b[1] - a[1]).forEach(([cat, count]) => {
      summarySheet.addRow({ concepto: ` - ${cat}`, valor: count })
    });

    // Hoja 2: Datos
    const dataSheet = workbook.addWorksheet('Datos Grupos')
    dataSheet.columns = [
      { header: 'Código Minciencias', key: 'codigo', width: 25 },
      { header: 'Nombre del Grupo', key: 'nombre', width: 40 },
      { header: 'Categoría', key: 'categoria', width: 15 },
      { header: 'Convocatoria Minciencias', key: 'convocatoria', width: 25 },
      { header: 'Líneas de Investigación', key: 'lineas', width: 50 },
      { header: 'Enlace Minciencias', key: 'url', width: 40 }
    ]

    // Estilos de encabezado
    dataSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    dataSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF203764' } }

    filteredData.forEach(grupo => {
      dataSheet.addRow({
        codigo: grupo.codigo_minciencias || 'No registrado',
        nombre: grupo.nombre_grupo || 'Sin nombre',
        categoria: grupo.categoria_grupo || 'Sin categoría',
        convocatoria: grupo.convocatoria_minciencias || 'Sin convocatoria',
        lineas: grupo.lineas_investigacion && grupo.lineas_investigacion.length > 0 ? grupo.lineas_investigacion.join(', ') : 'Ninguna',
        url: grupo.url_grupo || 'No disponible'
      })
    })

    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(blob, `Grupos_Investigacion_VIPS_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  return (
    <>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--color-foreground)] mb-2">Grupos de Investigación</h2>
          <p className="text-slate-500 dark:text-slate-400">Directorio de grupos de investigación registrados en el sistema.</p>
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
            <span>+</span> Añadir Grupo
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm items-center">
        <div className="flex-1 w-full relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text"
            placeholder="Buscar por nombre o código..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50/50 dark:bg-slate-800/50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
        </div>
        
        {/* Filtro Categoría */}
        <div className="w-full md:w-48">
          <select 
            className="w-full px-3 py-2 bg-slate-50/50 dark:bg-slate-800/50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-200"
            value={filterCategoria}
            onChange={(e) => setFilterCategoria(e.target.value)}
          >
            <option value="all">Todas las Categorías</option>
            <option value="A1">A1</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="Reconocido">Reconocido</option>
            <option value="Reconocimiento Institucional">Reconocimiento Institucional</option>
            <option value="No Reconocido">No Reconocido</option>
          </select>
        </div>
      </div>

      <DataTable 
        data={filteredData}
        columns={[
          { header: 'Código', accessor: 'codigo_minciencias' },
          { header: 'Nombre del Grupo', accessor: 'nombre_grupo' },
          { header: 'Categoría', accessor: (row) => (
            <span className={`px-2 py-1 rounded text-xs font-semibold ${row.categoria_grupo ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-slate-400'}`}>
              {row.categoria_grupo || 'N/A'}
            </span>
          )},
          { header: 'Líneas de Investigación', accessor: (row) => row.lineas_investigacion && row.lineas_investigacion.length > 0 ? (
            <div className="flex flex-wrap gap-1 max-w-xs">
              {row.lineas_investigacion.slice(0, 2).map((l: string, i: number) => (
                <span key={i} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded text-xs truncate max-w-[150px]" title={l}>
                  {l}
                </span>
              ))}
              {row.lineas_investigacion.length > 2 && (
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded text-xs">
                  +{row.lineas_investigacion.length - 2}
                </span>
              )}
            </div>
          ) : '-' },
          { header: 'URL Minciencias', accessor: (row) => (
            row.url_grupo ? (
              <a href={row.url_grupo} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-600 hover:underline font-medium text-sm">
                Enlace
              </a>
            ) : <span className="text-slate-400 dark:text-slate-500 text-sm">No disponible</span>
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
        title={selectedId ? "Editar Grupo" : "Nuevo Grupo"}
      >
        <GrupoForm key={selectedId || 'new'} id={selectedId} onSuccess={handleClose} />
      </Modal>

      <Modal
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="⚠️ Confirmar Eliminación"
      >
        <div className="p-2 space-y-6">
          <p className="text-slate-600 dark:text-slate-300">
            ¿Estás completamente seguro de que deseas eliminar el grupo de investigación 
            <strong className="text-slate-900 dark:text-white px-1">
              {deleteConfirmId && (() => {
                const grupo = filteredData.find(g => g.id === deleteConfirmId);
                return grupo ? `"${grupo.nombre_grupo}"` : '';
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
