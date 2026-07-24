'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Search, Folder, Calendar, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Download } from 'lucide-react';

// Toggle para habilitar/deshabilitar la opción de eliminar
const ENABLE_DELETE = true;

export function ConvocatoriasClient({ initialData }: { initialData: any[] }) {
  const [convocatorias, setConvocatorias] = useState(initialData);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newConvocatoria, setNewConvocatoria] = useState({ nombre: '', anio: new Date().getFullYear(), activa: true, fecha_inicio: '', fecha_fin: '' });
  const [editingConvocatoria, setEditingConvocatoria] = useState<any>(null);
  const router = useRouter();

  const filteredConvocatorias = useMemo(() => {
    return convocatorias.filter(c => 
      c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.anio.toString().includes(searchTerm)
    );
  }, [convocatorias, searchTerm]);

  const handleCreate = async () => {
    try {
      const created = await api.createConvocatoria(newConvocatoria);
      setConvocatorias([...convocatorias, { ...created, proyectos: [] }]);
      setIsCreating(false);
      setNewConvocatoria({ nombre: '', anio: new Date().getFullYear(), activa: true, fecha_inicio: '', fecha_fin: '' });
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al crear convocatoria");
    }
  };

  const handleUpdate = async () => {
    if (!editingConvocatoria) return;
    try {
      const data = {
        nombre: editingConvocatoria.nombre,
        anio: editingConvocatoria.anio,
        fecha_inicio: editingConvocatoria.fecha_inicio || null,
        fecha_fin: editingConvocatoria.fecha_fin || null,
        activa: editingConvocatoria.activa
      };
      await api.updateConvocatoria(editingConvocatoria.id, data);
      
      const updated = convocatorias.map(c => 
        c.id === editingConvocatoria.id ? { ...c, ...data } : c
      );
      setConvocatorias(updated);
      setEditingConvocatoria(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar convocatoria");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta convocatoria? Esta acción no se puede deshacer.")) return;
    try {
      await api.deleteConvocatoria(id);
      setConvocatorias(convocatorias.filter(c => c.id !== id));
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al eliminar convocatoria. Asegúrate de que no tenga proyectos asociados.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 w-full min-w-[280px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por nombre o año..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 w-full bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            onClick={() => {
              const url = api.exportarConvocatoriasUrl();
              const a = document.createElement('a');
              a.href = url;
              a.download = 'convocatorias.xlsx';
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            }} 
            className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 text-white gap-2"
          >
            <Download className="h-4 w-4" /> Exportar a Excel
          </Button>
          <Button onClick={() => setIsCreating(!isCreating)} className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 text-white gap-2">
            <Plus className="h-4 w-4" /> Nueva Convocatoria
          </Button>
        </div>
      </div>

      {isCreating && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Crear Nueva Convocatoria Interna</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre de la Convocatoria Interna</label>
                <Input 
                  placeholder="Ej: Convocatoria Interna Semilleros" 
                  value={newConvocatoria.nombre}
                  onChange={e => setNewConvocatoria({...newConvocatoria, nombre: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Año</label>
                <Input 
                  type="number"
                  placeholder="Ej: 2024" 
                  value={newConvocatoria.anio}
                  onChange={e => setNewConvocatoria({...newConvocatoria, anio: parseInt(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha de Inicio</label>
                <Input 
                  type="date"
                  value={newConvocatoria.fecha_inicio}
                  onChange={e => setNewConvocatoria({...newConvocatoria, fecha_inicio: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha de Fin</label>
                <Input 
                  type="date"
                  value={newConvocatoria.fecha_fin}
                  onChange={e => setNewConvocatoria({...newConvocatoria, fecha_fin: e.target.value})}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsCreating(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={!newConvocatoria.nombre || !newConvocatoria.anio}>Guardar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredConvocatorias.map((conv) => (
          <Link href={`/convocatorias/${conv.id}`} key={conv.id}>
            <Card className="hover:shadow-lg transition-all cursor-pointer h-full border-slate-200 dark:border-slate-800 hover:border-primary/50 group">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                    <Folder className="h-6 w-6" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700">
                      {conv.anio}
                    </span>
                    <button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditingConvocatoria(conv);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-100 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      title="Editar Convocatoria Interna"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {ENABLE_DELETE && (
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDelete(conv.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-100 dark:bg-slate-800/50 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        title="Eliminar Convocatoria Interna"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {conv.nombre}
                </h3>
                
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between text-sm text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Folder className="h-4 w-4" />
                    <span>{conv.proyectos?.length || 0} Proyectos</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`h-2 w-2 rounded-full ${conv.activa ? 'bg-green-500' : 'bg-slate-400'}`}></div>
                    <span>{conv.activa ? 'Activa' : 'Inactiva'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {filteredConvocatorias.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            No se encontraron convocatorias internas.
          </div>
        )}
      </div>

      <Modal
        isOpen={!!editingConvocatoria}
        onClose={() => setEditingConvocatoria(null)}
        title="Editar Convocatoria Interna"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre de la Convocatoria Interna</label>
              <Input 
                value={editingConvocatoria?.nombre || ''}
                onChange={e => setEditingConvocatoria({...editingConvocatoria, nombre: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Año</label>
              <Input 
                type="number"
                value={editingConvocatoria?.anio || ''}
                onChange={e => setEditingConvocatoria({...editingConvocatoria, anio: parseInt(e.target.value) || 0})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha de Inicio</label>
              <Input 
                type="date"
                value={editingConvocatoria?.fecha_inicio || ''}
                onChange={e => setEditingConvocatoria({...editingConvocatoria, fecha_inicio: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha de Fin</label>
              <Input 
                type="date"
                value={editingConvocatoria?.fecha_fin || ''}
                onChange={e => setEditingConvocatoria({...editingConvocatoria, fecha_fin: e.target.value})}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input 
              type="checkbox" 
              id="activa" 
              checked={editingConvocatoria?.activa || false}
              onChange={e => setEditingConvocatoria({...editingConvocatoria, activa: e.target.checked})}
              className="w-4 h-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="activa" className="text-sm font-medium">Convocatoria Interna Activa</label>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEditingConvocatoria(null)}>Cancelar</Button>
            <Button onClick={handleUpdate}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
