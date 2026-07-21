"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"

interface GrupoFormProps {
  id?: number
  onSuccess?: () => void
}

export default function GrupoForm({ id, onSuccess }: GrupoFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(!!id)

  const [formData, setFormData] = useState({
    codigo_minciencias: "",
    nombre_grupo: "",
    categoria_grupo: "",
    convocatoria_minciencias: "",
    url_grupo: "",
    lineas_investigacion: [] as string[],
    facultades_ids: [] as number[]
  })

  const [facultadesList, setFacultadesList] = useState<{id: number, nombre: string}[]>([])
  const [lineaToAdd, setLineaToAdd] = useState("")

  useEffect(() => {
    // Fetch facultades
    fetch("http://localhost:8000/api/facultades")
      .then(res => res.json())
      .then(data => setFacultadesList(data))
      .catch(err => console.error("Error cargando facultades", err))

    if (id) {
      fetch(`http://localhost:8000/api/grupos/${id}`)
        .then(res => {
          if (!res.ok) throw new Error("No encontrado")
          return res.json()
        })
        .then(grupo => {
          setFormData({
            codigo_minciencias: grupo.codigo_minciencias || "",
            nombre_grupo: grupo.nombre_grupo || "",
            categoria_grupo: grupo.categoria_grupo || "",
            convocatoria_minciencias: grupo.convocatoria_minciencias || "",
            url_grupo: grupo.url_grupo || "",
            lineas_investigacion: grupo.lineas_investigacion || [],
            facultades_ids: grupo.facultades_ids || []
          })
        })
        .catch(err => {
          console.error(err)
          alert("Error al cargar el grupo.")
        })
        .finally(() => setInitialLoading(false))
    } else {
      setInitialLoading(false)
    }
  }, [id])

  const handleAddLinea = () => {
    const val = lineaToAdd.trim()
    if (!val) return
    if (!formData.lineas_investigacion.includes(val)) {
      setFormData(prev => ({ ...prev, lineas_investigacion: [...prev.lineas_investigacion, val] }))
    }
    setLineaToAdd("")
  }

  const handleRemoveLinea = (linea: string) => {
    setFormData(prev => ({
      ...prev,
      lineas_investigacion: prev.lineas_investigacion.filter(l => l !== linea)
    }))
  }

  const handleLineaKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddLinea()
    }
  }

  const handleFacultadToggle = (facultadId: number) => {
    setFormData(prev => {
      const ids = prev.facultades_ids
      if (ids.includes(facultadId)) {
        return { ...prev, facultades_ids: ids.filter(id => id !== facultadId) }
      } else {
        return { ...prev, facultades_ids: [...ids, facultadId] }
      }
    })
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const url = id 
      ? `http://localhost:8000/api/grupos/${id}`
      : `http://localhost:8000/api/grupos`
    
    const method = id ? "PUT" : "POST"

    const payload = {
      codigo_minciencias: formData.codigo_minciencias,
      nombre_grupo: formData.nombre_grupo,
      categoria_grupo: formData.categoria_grupo,
      convocatoria_minciencias: formData.convocatoria_minciencias,
      url_grupo: formData.url_grupo,
      lineas_investigacion: formData.lineas_investigacion,
      facultades_ids: formData.facultades_ids
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        await fetch('/api/revalidate', { method: 'POST', body: JSON.stringify({ tag: 'grupos', path: '/grupos' }) })
        if (onSuccess) {
          onSuccess()
        } else {
          router.push("/grupos")
        }
        router.refresh()
      } else {
        const err = await res.json()
        alert("Error al guardar: " + JSON.stringify(err))
      }
    } catch (error) {
      console.error(error)
      alert("Error de red al guardar el grupo")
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
          <label className="text-sm font-medium">Nombre del Grupo *</label>
          <Input required name="nombre_grupo" value={formData.nombre_grupo} onChange={handleChange} placeholder="Ej: Grupo de Investigación Avanzada" />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Código Minciencias *</label>
          <Input required name="codigo_minciencias" value={formData.codigo_minciencias} onChange={handleChange} placeholder="Ej: COL0001234" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Categoría del Grupo</label>
          <select 
            name="categoria_grupo" 
            value={formData.categoria_grupo} 
            onChange={handleChange as any} 
            className="flex h-10 w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-2 text-sm backdrop-blur-md placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="">Seleccione una categoría...</option>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Convocatoria Minciencias</label>
          <Input name="convocatoria_minciencias" value={formData.convocatoria_minciencias} onChange={handleChange} placeholder="Ej: Convocatoria 894 de 2021" />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Enlace Minciencias (URL)</label>
          <Input type="url" name="url_grupo" value={formData.url_grupo} onChange={handleChange} placeholder="https://scienti.minciencias.gov.co/..." />
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium">Facultades Asociadas</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900/50">
          {facultadesList.length > 0 ? (
            facultadesList.map(fac => (
              <label key={fac.id} className="flex items-center gap-2 text-sm p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={formData.facultades_ids.includes(fac.id)}
                  onChange={() => handleFacultadToggle(fac.id)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-700 dark:text-slate-300">{fac.nombre}</span>
              </label>
            ))
          ) : (
            <p className="text-sm text-slate-500">Cargando facultades...</p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium">Líneas de Investigación</label>
        
        {formData.lineas_investigacion.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {formData.lineas_investigacion.map((linea, index) => (
              <div key={index} className="flex items-center gap-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg text-sm border border-blue-200 dark:border-blue-800/50">
                <span className="font-medium">{linea}</span>
                <button 
                  type="button" 
                  onClick={() => handleRemoveLinea(linea)}
                  className="ml-1 text-blue-400 hover:text-blue-600 dark:hover:text-blue-200 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 items-center w-full">
          <Input
            value={lineaToAdd}
            onChange={(e) => setLineaToAdd(e.target.value)}
            onKeyDown={handleLineaKeyDown}
            placeholder="Ej: Inteligencia Artificial (Presione Enter para añadir)"
            className="flex-1"
          />
          <Button 
            type="button" 
            onClick={handleAddLinea}
            disabled={!lineaToAdd.trim()}
            className="shrink-0 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700"
          >
            Añadir
          </Button>
        </div>
      </div>

      <div className="pt-4 flex justify-end gap-3">
        <Button 
          type="button" 
          onClick={() => {
            if (onSuccess) onSuccess()
            else router.push("/grupos")
          }} 
          disabled={loading}
          className="px-8 bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 shadow-sm"
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="px-8 bg-blue-600 hover:bg-blue-700 text-white shadow-md">
          {loading ? "Guardando..." : "Guardar Grupo"}
        </Button>
      </div>
    </form>
  )
}
