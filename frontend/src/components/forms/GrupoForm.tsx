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
    lineas_investigacion_str: "" // Manejamos esto como string separada por comas en el UI
  })

  useEffect(() => {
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
            lineas_investigacion_str: (grupo.lineas_investigacion || []).join(", ")
          })
        })
        .catch(err => {
          console.error(err)
          alert("Error al cargar el grupo.")
        })
        .finally(() => setInitialLoading(false))
    }
  }, [id])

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

    const lineasArray = formData.lineas_investigacion_str
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0)

    const payload = {
      codigo_minciencias: formData.codigo_minciencias,
      nombre_grupo: formData.nombre_grupo,
      categoria_grupo: formData.categoria_grupo,
      convocatoria_minciencias: formData.convocatoria_minciencias,
      url_grupo: formData.url_grupo,
      lineas_investigacion: lineasArray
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

      <div className="space-y-2">
        <label className="text-sm font-medium">Líneas de Investigación</label>
        <p className="text-xs text-gray-500 mb-1">Separe cada línea con una coma (,)</p>
        <textarea 
          name="lineas_investigacion_str" 
          value={formData.lineas_investigacion_str} 
          onChange={handleChange} 
          rows={3}
          placeholder="Inteligencia Artificial, Energías Renovables, Desarrollo de Software..."
          className="flex w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 px-3 py-2 text-sm backdrop-blur-md placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        />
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
