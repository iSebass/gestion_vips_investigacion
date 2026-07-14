"use client"
import { Input } from "@/components/ui/Input"

export function GncCapituloFields({ formData, setFormData }: { formData: any, setFormData: any }) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nombre del Libro y Editorial *</label>
          <Input 
            required 
            placeholder="Ej: Avances en IA - Oxford Press..."
            value={formData.nombre_libro_editorial || ''}
            onChange={e => setFormData({ ...formData, nombre_libro_editorial: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">ISBN Mayor *</label>
          <Input 
            required 
            placeholder="Ej: 978-3-16-148410-0"
            value={formData.isbn_mayor || ''}
            onChange={e => setFormData({ ...formData, isbn_mayor: e.target.value })}
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">URL del Capítulo</label>
        <Input 
          type="url"
          placeholder="https://..."
          value={formData.url_capitulo || ''}
          onChange={e => setFormData({ ...formData, url_capitulo: e.target.value })}
        />
      </div>
    </div>
  )
}
