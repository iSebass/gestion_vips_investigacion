"use client"
import { Input } from "@/components/ui/Input"

export function GncArticuloFields({ formData, setFormData }: { formData: any, setFormData: any }) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nombre de la Revista *</label>
          <Input 
            required 
            placeholder="Ej: Nature..."
            value={formData.revista_nombre || ''}
            onChange={e => setFormData({ ...formData, revista_nombre: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">ISSN *</label>
          <Input 
            required 
            placeholder="Ej: 0028-0836"
            value={formData.revista_issn || ''}
            onChange={e => setFormData({ ...formData, revista_issn: e.target.value })}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Publindex *</label>
          <select 
            required
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            value={formData.categoria_publindex || 'N/A'}
            onChange={e => setFormData({ ...formData, categoria_publindex: e.target.value })}
          >
            <option value="A1">A1</option>
            <option value="A2">A2</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="N/A">N/A</option>
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">SJR</label>
          <select 
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            value={formData.categoria_sjr || ''}
            onChange={e => setFormData({ ...formData, categoria_sjr: e.target.value })}
          >
            <option value="">Seleccionar...</option>
            <option value="Q1">Q1</option>
            <option value="Q2">Q2</option>
            <option value="Q3">Q3</option>
            <option value="Q4">Q4</option>
            <option value="N/A">N/A</option>
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Cuartil JCR</label>
          <select 
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            value={formData.cuartil_jcr || ''}
            onChange={e => setFormData({ ...formData, cuartil_jcr: e.target.value })}
          >
            <option value="">Seleccionar...</option>
            <option value="Q1">Q1</option>
            <option value="Q2">Q2</option>
            <option value="Q3">Q3</option>
            <option value="Q4">Q4</option>
            <option value="N/A">N/A</option>
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Fuente Categorización</label>
          <Input 
            placeholder="Ej: Scopus"
            value={formData.fuente_categorizacion || ''}
            onChange={e => setFormData({ ...formData, fuente_categorizacion: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">URL del DOI (Opcional)</label>
        <Input 
          type="url"
          placeholder="https://doi.org/10..."
          value={formData.doi_url || ''}
          onChange={e => setFormData({ ...formData, doi_url: e.target.value })}
        />
      </div>
    </div>
  )
}
