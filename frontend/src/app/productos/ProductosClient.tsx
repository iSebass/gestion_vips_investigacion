"use client"

import { useState } from "react"
import { DataTable } from "@/components/DataTable"
import { useRouter } from "next/navigation"

const TIPOLOGIAS = [
  { id: 'GNC', name: 'Generación de Nuevo Conocimiento', color: 'from-blue-500 to-indigo-600', short: 'GNC' },
  { id: 'DP', name: 'Divulgación Pública', color: 'from-emerald-500 to-teal-600', short: 'DP' },
  { id: 'FRH', name: 'Formación de Recurso Humano', color: 'from-amber-500 to-orange-600', short: 'FRH' },
  { id: 'DTeI', name: 'Desarrollo Tecnológico e Innovación', color: 'from-purple-500 to-fuchsia-600', short: 'DTeI' },
  { id: 'PASC', name: 'Apropiación Social', color: 'from-rose-500 to-pink-600', short: 'PASC' }
]

import { api, Tipologia } from '@/lib/api'
import { Modal } from '@/components/ui/Modal'
import { ExportModal } from '@/components/ui/ExportModal'
import { Download } from 'lucide-react'
import { ProductoForm } from '@/components/forms/ProductoForm'

interface ProductosClientProps {
  initialData: any[]
  currentTipo?: string
  tipologias: Tipologia[]
}

export function ProductosClient({ initialData, currentTipo, tipologias }: ProductosClientProps) {
  const router = useRouter()
  const [activeSubtipo, setActiveSubtipo] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [yearFrom, setYearFrom] = useState<string>('Todos')
  const [yearTo, setYearTo] = useState<string>('Todos')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [productToDelete, setProductToDelete] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  
  const handleSelectTipo = (tipo: string) => {
    setActiveSubtipo(null) // Reset sub-filter when main category changes
    setSearchTerm('')
    setYearFrom('Todos')
    setYearTo('Todos')
    if (tipo === currentTipo) {
      router.push('/productos') // deselect
    } else {
      router.push(`/productos?tipo=${tipo}`)
    }
  }

  const handleDelete = async () => {
    if (!productToDelete) return
    setIsDeleting(true)
    try {
      await api.eliminarProducto(productToDelete)
      await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'productos', path: '/productos' }) })
      router.refresh()
    } catch (error) {
      console.error(error)
      alert("Error al eliminar el producto")
    } finally {
      setIsDeleting(false)
      setProductToDelete(null)
    }
  }

  const activeTipologiaInfo = TIPOLOGIAS.find(t => t.id === currentTipo)

  // Extract unique subtipologias dynamically from the loaded data
  const uniqueSubtipos = Array.from(new Set(initialData.map(item => item.subtipologia).filter(Boolean))) as string[];
  
  // Extract unique years
  const uniqueYears = Array.from(new Set(initialData.map(item => {
    if (item.fecha_publicacion) return item.fecha_publicacion.substring(0, 4);
    if (item.fecha_registro) return new Date(item.fecha_registro).getFullYear().toString();
    return null;
  }).filter(Boolean))) as string[];
  uniqueYears.sort((a, b) => b.localeCompare(a)); // Descending
  
  // Apply secondary filters
  const filteredData = initialData.filter(item => {
    // 1. Subtipo filter
    if (activeSubtipo && item.subtipologia !== activeSubtipo) return false;
    
    // 2. Search filter
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      if (!item.titulo?.toLowerCase().includes(lowerSearch) && 
          !item.subtipologia?.toLowerCase().includes(lowerSearch)) {
        return false;
      }
    }

    // 3. Year filter
    if (yearFrom !== 'Todos' || yearTo !== 'Todos') {
      const itemYearStr = item.fecha_publicacion?.substring(0,4) || 
                       (item.fecha_registro ? new Date(item.fecha_registro).getFullYear().toString() : '');
      const itemYear = parseInt(itemYearStr);
      const from = yearFrom !== 'Todos' ? parseInt(yearFrom) : 0;
      const to = yearTo !== 'Todos' ? parseInt(yearTo) : 9999;
      
      if (!isNaN(itemYear)) {
        if (itemYear < from || itemYear > to) return false;
      }
    }

    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--color-foreground)] mb-2">Producción Científica</h2>
          <p className="text-slate-500 dark:text-slate-400">Selecciona una tipología para explorar o registrar productos.</p>
        </div>
        
        <div className="flex items-center gap-3">
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl shadow-sm transition-all font-medium text-sm"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
            {currentTipo && (
              <button 
                onClick={() => {
                  setEditingProductId(null)
                  setIsModalOpen(true)
                }}
                className="btn-primary flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-md transition-all font-medium animate-in slide-in-from-right-4"
              >
                <span>+</span> Registrar {activeTipologiaInfo?.short}
              </button>
            )}
          </div>
      </header>

      {/* Tipologias Filter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {TIPOLOGIAS.map(tipo => {
          const isActive = currentTipo === tipo.id;
          return (
            <button
              key={tipo.id}
              onClick={() => handleSelectTipo(tipo.id)}
              className={`relative overflow-hidden flex flex-col items-start p-5 rounded-2xl text-left transition-all duration-300 ${
                isActive 
                  ? 'ring-2 ring-blue-500 shadow-lg scale-[1.02]' 
                  : 'hover:bg-white dark:hover:bg-slate-800/50 bg-slate-50/30 dark:bg-slate-900/20 hover:shadow-md border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {/* Background gradient if active */}
              {isActive && (
                <div className={`absolute inset-0 bg-gradient-to-br ${tipo.color} opacity-10 dark:opacity-20`} />
              )}
              
              <div className={`relative z-10 text-xl font-black mb-1 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>
                {tipo.id}
              </div>
              <div className={`relative z-10 text-xs font-semibold leading-tight transition-colors ${isActive ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                {tipo.name}
              </div>
            </button>
          )
        })}
      </div>

      {/* Main Content Area */}
      {!currentTipo ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50/50 dark:bg-slate-900/30 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 animate-in zoom-in-95">
          <div className="w-16 h-16 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">Ninguna Tipología Seleccionada</h3>
          <p className="text-slate-500 dark:text-slate-400 max-w-md">
            Por favor, selecciona una categoría en la parte superior para visualizar o registrar productos científicos.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-950 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full bg-gradient-to-r ${activeTipologiaInfo?.color}`} />
              Resultados de {activeTipologiaInfo?.short}
            </h3>
            <span className="text-sm font-medium px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg">
              {filteredData.length} registros
            </span>
          </div>

          {/* Subtipologia Filters */}
          {uniqueSubtipos.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800/60">
              <button
                onClick={() => setActiveSubtipo(null)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                  activeSubtipo === null 
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-sm' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                Todos
              </button>
              {uniqueSubtipos.sort().map(sub => (
                <button
                  key={sub}
                  onClick={() => setActiveSubtipo(sub)}
                  className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    activeSubtipo === sub 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Search and Year Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Buscar por título..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all"
              />
            </div>
            
            {uniqueYears.length > 0 && (
              <div className="flex gap-2 w-full sm:w-auto">
                <select
                  value={yearFrom}
                  onChange={(e) => {
                    const val = e.target.value;
                    setYearFrom(val);
                    if (val !== 'Todos' && yearTo !== 'Todos' && parseInt(val) > parseInt(yearTo)) {
                      setYearTo(val);
                    }
                  }}
                  className="w-full sm:w-32 px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="Todos">Desde...</option>
                  {uniqueYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                
                <select
                  value={yearTo}
                  onChange={(e) => {
                    const val = e.target.value;
                    setYearTo(val);
                    if (val !== 'Todos' && yearFrom !== 'Todos' && parseInt(val) < parseInt(yearFrom)) {
                      setYearFrom(val);
                    }
                  }}
                  className="w-full sm:w-32 px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="Todos">Hasta...</option>
                  {uniqueYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <DataTable 
            data={filteredData}
            columns={[
              { header: 'Título', accessor: (row) => <span className="font-medium text-[var(--color-foreground)]">{row.titulo}</span> },
              { header: 'Subtipología', accessor: (row) => <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">{row.subtipologia || '-'}</span> },
              { header: 'Fecha Registro', accessor: (row) => <span className="text-slate-500 text-sm">{new Date(row.fecha_registro).toLocaleDateString()}</span> },
              { header: 'Estado', accessor: (row) => (
                <span className={`px-2 py-1 rounded-md text-xs font-semibold ${
                  row.estado === 'Publicado' ? 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/30' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}>
                  {row.estado}
                </span>
              )},
              { header: 'Acciones', accessor: (row) => (
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      setEditingProductId(row.id)
                      setIsModalOpen(true)
                    }}
                    className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold text-sm transition-colors"
                  >
                    Editar
                  </button>
                  <button 
                    onClick={() => setProductToDelete(row.id)}
                    className="text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 font-semibold text-sm transition-colors"
                  >
                    Eliminar
                  </button>
                </div>
              )}
            ]}
          />
        </div>
      )}
      {/* Modal para Crear / Editar Producto */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingProductId(null)
        }}
        title={`${editingProductId ? 'Editar' : 'Registrar'} Producto: ${activeTipologiaInfo?.short || ''}`}
        maxWidth="max-w-4xl"
      >
        <ProductoForm 
          onSuccess={() => {
            setIsModalOpen(false)
            setEditingProductId(null)
          }} 
          tipologias={tipologias}
          currentTipo={currentTipo || ''}
          productoId={editingProductId}
        />
      </Modal>

      {/* Modal Confirmar Eliminación */}
      <Modal
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        title="Eliminar Producto"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-400">
            ¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer y eliminará todos los detalles específicos y las asociaciones con autores y grupos.
          </p>
          <div className="flex gap-4 justify-end">
            <button 
              className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg transition-colors"
              onClick={() => setProductToDelete(null)}
              disabled={isDeleting}
            >
              Cancelar
            </button>
            <button 
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
            </button>
          </div>
        </div>
      </Modal>

      <ExportModal 
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onExport={(tipologias) => {
          const url = api.exportarProductosUrl(tipologias);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'productos.xlsx';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }}
      />
    </div>
  )
}
