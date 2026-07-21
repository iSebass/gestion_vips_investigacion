"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { MultiSelectSearch } from "@/components/ui/MultiSelectSearch"

interface InvestigadorFormProps {
  id?: number
  onSuccess?: () => void
}

export default function InvestigadorForm({ id, onSuccess }: InvestigadorFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(!!id)

  const [formData, setFormData] = useState({
    nombres: "",
    apellidos: "",
    categoria_minciencias: "",
    tipo_vinculacion: "",
    link_cvlac: "",
    activo: true,
    grupos_ids: [] as number[],
    grupos_detalle: [] as any[]
  })
  
  const [gruposDisponibles, setGruposDisponibles] = useState<any[]>([])
  const [grupoToAdd, setGrupoToAdd] = useState<string>("")
  const [isOtraCategoria, setIsOtraCategoria] = useState(false)

  const CATEGORIAS_MINCIENCIAS = [
    "Investigador Emérito",
    "Investigador Senior (IS)",
    "Investigador Asociado (I)",
    "Investigador Junior (IJ)",
    "Investigador en formación",
    "No categorizado"
  ];

  useEffect(() => {
    if (id) {
      fetch(`http://localhost:8000/api/investigadores/${id}`)
        .then(res => {
          if (!res.ok) throw new Error("No encontrado")
          return res.json()
        })
        .then(data => {
          const cat = data.categoria_minciencias || ""
          if (cat && !CATEGORIAS_MINCIENCIAS.includes(cat)) {
            setIsOtraCategoria(true)
          }

          setFormData({
            nombres: data.nombres || "",
            apellidos: data.apellidos || "",
            categoria_minciencias: cat,
            tipo_vinculacion: data.tipo_vinculacion || "",
            link_cvlac: data.link_cvlac || "",
            activo: data.activo ?? true,
            grupos_ids: data.grupos_ids || [],
            grupos_detalle: data.grupos_detalle || (data.grupos_ids || []).map((id: number) => ({ grupo_id: id, estado_en_grupo: true, fecha_inicio: "", fecha_fin: "" }))
          })
        })
        .catch(err => {
          console.error(err)
          alert("Error al cargar el investigador")
        })
        .finally(() => setInitialLoading(false))
    } else {
      setInitialLoading(false)
    }

    // Cargar grupos disponibles
    fetch(`http://localhost:8000/api/grupos`)
      .then(res => res.json())
      .then(data => setGruposDisponibles(data))
      .catch(err => console.error("Error cargando grupos", err))

  }, [id])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement
    if (type === "checkbox") {
      const { checked } = e.target as HTMLInputElement
      setFormData(prev => ({ ...prev, [name]: checked }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const handleCategoriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "Otra") {
      setIsOtraCategoria(true);
      setFormData(prev => ({ ...prev, categoria_minciencias: "" }));
    } else {
      setIsOtraCategoria(false);
      setFormData(prev => ({ ...prev, categoria_minciencias: val }));
    }
  }

  const handleAddGrupo = () => {
    if (!grupoToAdd) return
    const id = parseInt(grupoToAdd)
    if (!formData.grupos_ids.includes(id)) {
      setFormData(prev => ({ 
        ...prev, 
        grupos_ids: [...prev.grupos_ids, id],
        grupos_detalle: [...prev.grupos_detalle, { grupo_id: id, estado_en_grupo: true, fecha_inicio: "", fecha_fin: "" }]
      }))
    }
    setGrupoToAdd("")
  }

  const handleRemoveGrupo = (id: number) => {
    setFormData(prev => ({
      ...prev,
      grupos_ids: prev.grupos_ids.filter(gId => gId !== id),
      grupos_detalle: prev.grupos_detalle.filter(g => g.grupo_id !== id)
    }))
  }

  const updateGrupoDetalle = (id: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      grupos_detalle: prev.grupos_detalle.map(g => g.grupo_id === id ? { ...g, [field]: value } : g)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const url = id 
      ? `http://localhost:8000/api/investigadores/${id}` 
      : `http://localhost:8000/api/investigadores`
    
    const method = id ? "PUT" : "POST"

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'investigadores', path: '/investigadores' }) })
        if (onSuccess) {
          onSuccess()
        } else {
          router.push("/investigadores")
        }
        router.refresh()
      } else {
        const err = await res.json()
        alert("Error al guardar: " + JSON.stringify(err))
      }
    } catch (error) {
      console.error(error)
      alert("Error de red al guardar el investigador")
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return <div className="p-4 text-center text-gray-500">Cargando datos...</div>
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Nombres *</label>
          <Input required name="nombres" value={formData.nombres} onChange={handleChange} placeholder="Ej: Maria del Pilar" />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Apellidos *</label>
          <Input required name="apellidos" value={formData.apellidos} onChange={handleChange} placeholder="Ej: Garcia Valdes" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Categoría Minciencias</label>
          {isOtraCategoria ? (
            <div className="flex gap-2 items-center">
              <Input 
                name="categoria_minciencias" 
                value={formData.categoria_minciencias} 
                onChange={handleChange} 
                placeholder="Especifique la categoría..." 
                autoFocus
              />
              <button 
                type="button"
                onClick={() => {
                  setIsOtraCategoria(false);
                  setFormData(prev => ({ ...prev, categoria_minciencias: "" }));
                }}
                className="shrink-0 px-3 h-10 text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 transition-colors"
              >
                Volver
              </button>
            </div>
          ) : (
            <select
              value={formData.categoria_minciencias}
              onChange={handleCategoriaChange}
              className="flex h-10 w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-2 text-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              <option value="">Seleccione una categoría...</option>
              {CATEGORIAS_MINCIENCIAS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
              <option value="Otra">Otra (Especifique)...</option>
            </select>
          )}
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Tipo de Vinculación</label>
          <select 
            name="tipo_vinculacion" 
            value={formData.tipo_vinculacion} 
            onChange={handleChange} 
            className="flex h-10 w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-2 text-sm backdrop-blur-md placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="">Seleccione una vinculación...</option>
            <option value="Tiempo completo (TC)">Tiempo completo (TC)</option>
            <option value="Tiempo Completo Ocasional (TCO)">Tiempo Completo Ocasional (TCO)</option>
            <option value="Medio Tiempo (MT)">Medio Tiempo (MT)</option>
            <option value="Docente Hora Catedra (DHC)">Docente Hora Catedra (DHC)</option>
            <option value="Administrativos (Admon)">Administrativos (Admon)</option>
            <option value="Ad honorem">Ad honorem</option>
            <option value="Estudiante">Estudiante</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Enlace CvLAC</label>
        <Input name="link_cvlac" value={formData.link_cvlac} onChange={handleChange} placeholder="https://scienti.minciencias.gov.co/cvlac/..." />
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium">Grupos de Investigación a los que pertenece</label>
        
        {/* Selected Groups Detalle */}
        {formData.grupos_ids.length > 0 && (
          <div className="flex flex-col gap-3 mb-4">
            {formData.grupos_ids.map(id => {
              const g = gruposDisponibles.find(g => g.id === id)
              if (!g) return null
              const detalle = formData.grupos_detalle.find(d => d.grupo_id === id) || { estado_en_grupo: true, fecha_inicio: "", fecha_fin: "" }
              
              return (
                <div key={id} className="flex flex-col gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-sm text-slate-700 dark:text-slate-300">{g.codigo_minciencias ? `[${g.codigo_minciencias}] ` : ''}{g.nombre_grupo}</span>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveGrupo(id)}
                      className="text-red-400 hover:text-red-600 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-500">Estado en Grupo</label>
                      <select 
                        className="flex h-9 w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-1.5 text-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        value={detalle.estado_en_grupo ? "true" : "false"}
                        onChange={e => updateGrupoDetalle(id, 'estado_en_grupo', e.target.value === "true")}
                      >
                        <option value="true">Activo</option>
                        <option value="false">Inactivo (Histórico)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-500">Año Ingreso</label>
                      <Input 
                        type="text" 
                        placeholder="Ej. 2018"
                        className="h-9"
                        value={detalle.fecha_inicio || ""} 
                        onChange={e => updateGrupoDetalle(id, 'fecha_inicio', e.target.value)} 
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-500">Año Salida</label>
                      <Input 
                        type="text" 
                        placeholder="Ej. 2020 (Dejar vacío si sigue activo)"
                        className="h-9"
                        value={detalle.fecha_fin || ""} 
                        onChange={e => updateGrupoDetalle(id, 'fecha_fin', e.target.value)} 
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Add Group Controls */}
        <div className="flex gap-2 items-center w-full">
          <select 
            value={grupoToAdd}
            onChange={(e) => setGrupoToAdd(e.target.value)}
            className="flex-1 min-w-0 h-10 rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-2 text-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="">Seleccione un grupo para añadir...</option>
            {gruposDisponibles
              .filter(g => !formData.grupos_ids.includes(g.id))
              .map((g) => (
              <option key={g.id} value={g.id}>
                {g.codigo_minciencias ? `[${g.codigo_minciencias}] ` : ''}{g.nombre_grupo}
              </option>
            ))}
          </select>
          <Button 
            type="button" 
            onClick={handleAddGrupo}
            disabled={!grupoToAdd}
            className="shrink-0 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700"
          >
            Añadir
          </Button>
        </div>
      </div>

      <div className="flex items-center space-x-2 pt-2">
        <input 
          type="checkbox" 
          id="activo" 
          name="activo" 
          checked={formData.activo} 
          onChange={handleChange}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="activo" className="text-sm font-medium">
          Investigador Activo
        </label>
      </div>

      <div className="pt-4 flex justify-end gap-3">
        <Button 
          type="button" 
          onClick={() => {
            if (onSuccess) onSuccess()
            else router.push("/investigadores")
          }} 
          disabled={loading}
          className="px-8 bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 shadow-sm"
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="px-8 bg-blue-600 hover:bg-blue-700 text-white shadow-md">
          {loading ? "Guardando..." : "Guardar Investigador"}
        </Button>
      </div>
    </form>
  )
}
