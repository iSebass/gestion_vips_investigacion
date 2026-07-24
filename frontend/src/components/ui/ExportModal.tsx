import React, { useState } from 'react';
import { Download, X, CheckCircle2, Circle } from 'lucide-react';
import { Modal } from './Modal';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (selectedTipologias: string[]) => void;
  isConvocatoriasMode?: boolean;
}

const TIPOLOGIAS = [
  { id: 'GNC', name: 'Generación de Nuevo Conocimiento', color: 'bg-blue-500' },
  { id: 'DP', name: 'Divulgación Pública', color: 'bg-emerald-500' },
  { id: 'FRH', name: 'Formación de Recurso Humano', color: 'bg-amber-500' },
  { id: 'DTeI', name: 'Desarrollo Tecnológico e Innovación', color: 'bg-purple-500' },
  { id: 'PASC', name: 'Apropiación Social', color: 'bg-rose-500' }
];

export function ExportModal({ isOpen, onClose, onExport, isConvocatoriasMode = false }: ExportModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [exportType, setExportType] = useState<'all' | 'custom'>('all');

  const handleToggle = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(item => item !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  const handleExportClick = () => {
    if (exportType === 'all') {
      onExport([]);
    } else {
      onExport(selected);
    }
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Exportar Datos a Excel">
      <div className="space-y-6">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isConvocatoriasMode 
            ? "Se generará un reporte detallado con las convocatorias, sus proyectos de investigación y la producción asociada. Puedes filtrar qué tipologías incluir."
            : "Selecciona qué información de la producción deseas exportar en el archivo Excel. La producción incluirá su respectivo proyecto asociado."}
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setExportType('all')}
                className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col gap-2 ${
                  exportType === 'all' 
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/20 shadow-sm' 
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className={`font-semibold ${exportType === 'all' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>Toda la Producción</span>
                  {exportType === 'all' ? <CheckCircle2 className="w-5 h-5 text-blue-500" /> : <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />}
                </div>
                <span className="text-xs text-slate-500">Exporta todas las tipologías juntas.</span>
              </button>

              <button
                onClick={() => setExportType('custom')}
                className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col gap-2 ${
                  exportType === 'custom' 
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/20 shadow-sm' 
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className={`font-semibold ${exportType === 'custom' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>Personalizado</span>
                  {exportType === 'custom' ? <CheckCircle2 className="w-5 h-5 text-blue-500" /> : <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />}
                </div>
                <span className="text-xs text-slate-500">Elige qué tipologías incluir.</span>
              </button>
            </div>

            {exportType === 'custom' && (
              <div className="animate-in slide-in-from-top-2 fade-in duration-300 space-y-3 pt-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tipologías a incluir</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TIPOLOGIAS.map((tipo) => {
                    const isSelected = selected.includes(tipo.id);
                    return (
                      <button
                        key={tipo.id}
                        onClick={() => handleToggle(tipo.id)}
                        className={`relative overflow-hidden group flex items-center gap-3 p-3 rounded-lg border transition-all ${
                          isSelected 
                            ? 'border-blue-200 dark:border-blue-800/50 bg-white dark:bg-slate-800 shadow-sm' 
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className={`flex-shrink-0 w-5 h-5 rounded flex items-center justify-center transition-colors ${
                          isSelected ? tipo.color : 'bg-slate-200 dark:bg-slate-700'
                        }`}>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className={`text-sm font-semibold transition-colors ${
                            isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
                          }`}>
                            {tipo.id}
                          </span>
                          <span className="text-[10px] leading-tight text-slate-500 line-clamp-1">{tipo.name}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={handleExportClick}
            disabled={exportType === 'custom' && selected.length === 0}
            className="px-5 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            Descargar Excel
          </button>
        </div>
      </div>
    </Modal>
  );
}
