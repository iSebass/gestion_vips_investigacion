import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { MultiSelectSearch } from "@/components/ui/MultiSelectSearch"
import { GncArticuloFields } from "./gnc/GncArticuloFields"
import { GncLibroFields } from "./gnc/GncLibroFields"
import { GncCapituloFields } from "./gnc/GncCapituloFields"
import { api, Tipologia } from "@/lib/api"

export function ProductoForm({ 
  onSuccess, 
  tipologias, 
  currentTipo,
  productoId
}: { 
  onSuccess: () => void, 
  tipologias: Tipologia[],
  currentTipo: string,
  productoId?: number | null
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(!!productoId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [grupos, setGrupos] = useState<any[]>([])
  const [investigadores, setInvestigadores] = useState<any[]>([])
  const [convocatorias, setConvocatorias] = useState<any[]>([])
  const [selectedConvocatoria, setSelectedConvocatoria] = useState<string>("")
  const [proyectos, setProyectos] = useState<any[]>([])
  const [selectedProyecto, setSelectedProyecto] = useState<string>("")
  const [entregables, setEntregables] = useState<any[]>([])
  
  // Data State
  const [baseData, setBaseData] = useState({
    titulo: "",
    fecha_publicacion: "",
    url_soporte: "",
    url_soporte: "",
    subtipologia_id: "",
    entregable_id: "",
    presupuesto_ejecutado: "",
    pais: "Colombia",
    ambito: "Nacional",
    grupos: [] as number[],
    autores: [] as number[]
  })
  
  // Specific Data State (detalles_especificos)
  const [specificData, setSpecificData] = useState<any>({})

  useEffect(() => {
    // Fetch dependencies
    Promise.all([
      api.getGrupos(),
      api.getInvestigadores(),
      api.getConvocatorias(),
      api.getEntregables().catch(() => [])
    ]).then(([g, inv, conv, entr]) => {
      setGrupos(g)
      setInvestigadores(inv)
      setConvocatorias(conv)
      // Extract all projects from convocatorias for easier filtering
      let allProyectos: any[] = []
      conv.forEach((c: any) => {
        if (c.proyectos) {
          allProyectos = [...allProyectos, ...c.proyectos]
        }
      })
      setProyectos(allProyectos)
      setEntregables(entr)
    }).catch(console.error)
    
    if (productoId) {
      // Edit mode: fetch product data
      api.getProducto(productoId)
        .then((data: any) => {
          setBaseData({
            titulo: data.titulo || "",
            fecha_publicacion: data.fecha_publicacion || "",
            url_soporte: data.url_soporte || "",
            entregable_id: data.entregable_id ? data.entregable_id.toString() : "",
            subtipologia_id: data.subtipologia_id ? data.subtipologia_id.toString() : "",
            presupuesto_ejecutado: data.presupuesto_ejecutado !== undefined && data.presupuesto_ejecutado !== null ? data.presupuesto_ejecutado.toString() : "",
            pais: data.pais || "Colombia",
            ambito: data.ambito || "Nacional",
            grupos: data.grupos || [],
            autores: data.autores || []
          })
          if (data.convocatoria_id) setSelectedConvocatoria(data.convocatoria_id.toString())
          if (data.proyecto_id) setSelectedProyecto(data.proyecto_id.toString())
          
          if (data.detalles_especificos) {
            setSpecificData(data.detalles_especificos)
          }
          setInitialLoading(false)
        })
        .catch(err => {
          console.error(err)
          alert("Error al cargar el producto")
          setInitialLoading(false)
        })
    } else {
      // Auto-select subtipologia if it's the first time
      const activeTipologia = tipologias.find(t => t.codigo === currentTipo)
      if (activeTipologia && activeTipologia.subtipologias.length > 0) {
        setBaseData(prev => ({ ...prev, subtipologia_id: activeTipologia.subtipologias[0].id.toString() }))
      }
      setInitialLoading(false)
    }
  }, [currentTipo, tipologias, productoId])

  // Get active Tipologia to know which Subtipologias to show
  const activeTipologia = tipologias.find(t => t.codigo === currentTipo)
  const activeSubtipo = activeTipologia?.subtipologias.find(s => s.id.toString() === baseData.subtipologia_id)
  
  // Determine which specific form to render based on currentTipo and Subtipologia name
  const renderSpecificFields = () => {
    if (currentTipo !== 'GNC') return <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 rounded-xl">Formulario para esta tipología en construcción.</div>
    
    if (activeSubtipo?.nombre === 'Artículos') {
      return <GncArticuloFields formData={specificData} setFormData={setSpecificData} />
    }
    if (activeSubtipo?.nombre === 'Libros') {
      return <GncLibroFields formData={specificData} setFormData={setSpecificData} />
    }
    if (activeSubtipo?.nombre === 'Capítulos de libro') {
      return <GncCapituloFields formData={specificData} setFormData={setSpecificData} />
    }
    return <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 text-sm">Selecciona una subtipología válida o contacte a soporte si cree que es un error. (Seleccionado: {activeSubtipo?.nombre})</div>
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    // Determine the 'tipo' string for backend based on tipologia and subtipo
    let tipoString = ""
    if (currentTipo === 'GNC') {
      if (activeSubtipo?.nombre === 'Artículos') tipoString = "gnc_articulo"
      if (activeSubtipo?.nombre === 'Libros') tipoString = "gnc_libro"
      if (activeSubtipo?.nombre === 'Capítulos de libro') tipoString = "gnc_capitulo"
    }

    const payload = {
      titulo: baseData.titulo,
      fecha_publicacion: baseData.fecha_publicacion || null,
      url_soporte: baseData.url_soporte || null,
      subtipologia_id: baseData.subtipologia_id ? parseInt(baseData.subtipologia_id) : null,
      entregable_id: baseData.entregable_id === 'adicional' ? null : (baseData.entregable_id ? parseInt(baseData.entregable_id) : null),
      proyecto_id: selectedProyecto ? parseInt(selectedProyecto) : null,
      presupuesto_ejecutado: baseData.presupuesto_ejecutado ? parseFloat(baseData.presupuesto_ejecutado) : 0,
      pais: baseData.pais,
      ambito: baseData.ambito,
      grupos: baseData.grupos,
      autores: baseData.autores,
      detalles_especificos: {
        tipo: tipoString,
        ...specificData
      }
    }

    try {
      let createdId = productoId
      if (productoId) {
        await api.actualizarProducto(productoId, payload)
      } else {
        const response: any = await api.crearProducto(payload)
        createdId = response?.producto_id || createdId
      }
      
      if (selectedFile && createdId) {
        const formData = new FormData()
        formData.append("file", selectedFile)
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        try {
          await fetch(`${apiUrl}/api/productos/${createdId}/evidencia`, { 
            method: "POST", 
            body: formData 
          })
        } catch (uploadError) {
          console.error("Error al subir evidencia:", uploadError)
          alert("El producto se guardó, pero hubo un error al enviar la evidencia a Google Drive.")
        }
      }

      await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'productos', path: '/productos' }) })
      onSuccess()
      router.refresh()
    } catch (err: any) {
      console.error(err)
      alert(`Error al ${productoId ? 'actualizar' : 'guardar'} el producto`)
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return <div className="p-12 text-center text-slate-500">Cargando datos del producto...</div>
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Sección Base */}
      <div className="space-y-6 bg-slate-50 dark:bg-slate-800/30 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/60">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Información General</h3>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Título del Producto *</label>
            <Input 
              required 
              placeholder="Ej: Análisis de algoritmos cuánticos..."
              value={baseData.titulo}
              onChange={e => setBaseData({ ...baseData, titulo: e.target.value })}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Subtipología *</label>
              <select 
                required
                className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                value={baseData.subtipologia_id}
                onChange={e => setBaseData({ ...baseData, subtipologia_id: e.target.value })}
              >
                {activeTipologia?.subtipologias.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.nombre}</option>
                ))}
              </select>
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Año de Publicación</label>
              <Input 
                type="number"
                placeholder="Ej: 2024"
                value={baseData.fecha_publicacion}
                onChange={e => setBaseData({ ...baseData, fecha_publicacion: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">País</label>
              <Input 
                placeholder="Ej: Colombia"
                value={baseData.pais}
                onChange={e => setBaseData({ ...baseData, pais: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Ámbito</label>
              <select 
                className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                value={baseData.ambito}
                onChange={e => setBaseData({ ...baseData, ambito: e.target.value })}
              >
                <option value="Nacional">Nacional</option>
                <option value="Internacional">Internacional</option>
                <option value="Regional">Regional</option>
                <option value="Local">Local</option>
              </select>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Convocatoria Interna</label>
                <select 
                  className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-sm"
                  value={selectedConvocatoria}
                  onChange={e => {
                    setSelectedConvocatoria(e.target.value)
                    setSelectedProyecto("")
                    setBaseData({ ...baseData, entregable_id: "" })
                  }}
                >
                  <option value="">Seleccione convocatoria interna...</option>
                  {convocatorias.map(c => (
                    <option key={c.id} value={c.id}>[{c.anio}] {c.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Radicado</label>
                <select 
                  className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-sm disabled:opacity-50"
                  value={selectedProyecto}
                  onChange={e => {
                    setSelectedProyecto(e.target.value)
                    setBaseData({ ...baseData, entregable_id: "" })
                  }}
                  disabled={!selectedConvocatoria}
                >
                  <option value="">{selectedConvocatoria ? "Seleccione radicado..." : "Seleccione primero convocatoria interna..."}</option>
                  {proyectos.filter(p => p.convocatoria_id.toString() === selectedConvocatoria).map(p => (
                    <option key={p.id} value={p.id}>{p.radicado}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Entregable Asociado *</label>
                <select 
                  required
                  className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-sm disabled:opacity-50"
                  value={baseData.entregable_id}
                  onChange={e => setBaseData({ ...baseData, entregable_id: e.target.value })}
                  disabled={!selectedProyecto}
                >
                  <option value="">{selectedProyecto ? "Seleccione entregable..." : "Seleccione primero proyecto..."}</option>
                  {entregables.filter(e => e.proyecto_id.toString() === selectedProyecto && (e.estado === 'Pendiente' || e.id.toString() === baseData.entregable_id)).map(e => (
                    <option key={e.id} value={e.id}>{e.descripcion}</option>
                  ))}
                  {selectedProyecto && (
                    <option value="adicional">Producto Adicional (Fuera de los compromisos)</option>
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Presupuesto Ejecutado ($)</label>
                <Input 
                  type="number"
                  step="0.01"
                  placeholder="Ej: 2500000"
                  value={baseData.presupuesto_ejecutado}
                  onChange={e => setBaseData({ ...baseData, presupuesto_ejecutado: e.target.value })}
                  disabled={!selectedProyecto}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Autores y Grupos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-700/50">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Autores (Investigadores)</label>
            <MultiSelectSearch 
              options={investigadores.map(inv => ({ id: inv.id, label: `${inv.nombres} ${inv.apellidos}` }))}
              selectedValues={baseData.autores}
              onChange={(values) => setBaseData({ ...baseData, autores: values as number[] })}
              placeholder="Buscar autor..."
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Grupos de Investigación</label>
            <MultiSelectSearch 
              options={grupos.map(g => ({ id: g.id, label: g.nombre_grupo }))}
              selectedValues={baseData.grupos}
              onChange={(values) => setBaseData({ ...baseData, grupos: values as number[] })}
              placeholder="Buscar grupo..."
            />
          </div>
        </div>
      </div>

      {/* Sección Específica Dinámica */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
          Detalles Específicos: {activeSubtipo?.nombre || 'Seleccione subtipología'}
        </h3>
        {renderSpecificFields()}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Evidencia (PDF/ZIP)</label>
          <Input 
            type="file"
            accept=".pdf,.zip,.doc,.docx,.xls,.xlsx"
            onChange={e => {
              if (e.target.files && e.target.files.length > 0) {
                setSelectedFile(e.target.files[0])
              }
            }}
          />
          <p className="text-xs text-slate-500">Se guardará automáticamente en Google Drive.</p>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">URL de Soporte (Alternativa)</label>
          <Input 
            type="url"
            placeholder="https://..."
            value={baseData.url_soporte}
            onChange={e => setBaseData({ ...baseData, url_soporte: e.target.value })}
          />
          <p className="text-xs text-slate-500">Usa esto si el archivo ya está subido en otra nube.</p>
        </div>
      </div>

      <div className="pt-6 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
        <Button 
          type="button" 
          onClick={onSuccess} 
          disabled={loading}
          className="px-6 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={loading || !baseData.subtipologia_id} className="px-8 bg-blue-600 hover:bg-blue-700 text-white shadow-md">
          {loading ? "Guardando..." : "Registrar Producto"}
        </Button>
      </div>
    </form>
  )
}
