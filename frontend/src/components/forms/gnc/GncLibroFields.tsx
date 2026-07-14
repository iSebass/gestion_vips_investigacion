"use client"
import { Input } from "@/components/ui/Input"

export function GncLibroFields({ formData, setFormData }: { formData: any, setFormData: any }) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Sello Editorial *</label>
          <Input 
            required 
            placeholder="Ej: Oxford University Press..."
            value={formData.sello_editorial || ''}
            onChange={e => setFormData({ ...formData, sello_editorial: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">ISBN *</label>
          <Input 
            required 
            placeholder="Ej: 978-3-16-148410-0"
            value={formData.isbn || ''}
            onChange={e => setFormData({ ...formData, isbn: e.target.value })}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Categoría Minciencias</label>
          <select 
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            value={formData.categoria || ''}
            onChange={e => setFormData({ ...formData, categoria: e.target.value })}
          >
            <option value="">Seleccionar...</option>
            <option value="A1">A1</option>
            <option value="A2">A2</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="N/A">N/A</option>
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">URL del Libro</label>
          <Input 
            type="url"
            placeholder="https://..."
            value={formData.url_libro || ''}
            onChange={e => setFormData({ ...formData, url_libro: e.target.value })}
          />
        </div>
      </div>
    </div>
  )
}
