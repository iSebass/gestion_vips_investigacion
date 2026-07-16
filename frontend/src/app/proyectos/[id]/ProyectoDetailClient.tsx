'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CheckCircle2, Clock, Plus, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';

// Toggle para habilitar/deshabilitar la opción de eliminar
const ENABLE_DELETE = true;

export function ProyectoDetailClient({ initialData }: { initialData: any }) {
  const [proyecto, setProyecto] = useState(initialData);
  const [isCreating, setIsCreating] = useState(false);
  const [newEntregable, setNewEntregable] = useState({ descripcion: '', fecha_pactada: '' });
  const [editingEntregable, setEditingEntregable] = useState<any>(null);
  const router = useRouter();

  const handleCreateEntregable = async () => {
    try {
      const data = {
        ...newEntregable,
        proyecto_id: proyecto.id
      };
      const created = await api.createEntregable(data);
      setProyecto({
        ...proyecto,
        entregables: [...proyecto.entregables, created]
      });
      setIsCreating(false);
      setNewEntregable({ descripcion: '', fecha_pactada: '' });
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al crear entregable");
    }
  };

  const handleUpdateEntregable = async () => {
    if (!editingEntregable) return;
    try {
      const data = {
        descripcion: editingEntregable.descripcion,
        fecha_pactada: editingEntregable.fecha_pactada || null
      };
      await api.updateEntregable(editingEntregable.id, data);
      
      const updatedEntregables = proyecto.entregables.map((e: any) => 
        e.id === editingEntregable.id ? { ...e, ...data } : e
      );
      
      setProyecto({
        ...proyecto,
        entregables: updatedEntregables
      });
      setEditingEntregable(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar entregable");
    }
  };

  const handleDeleteEntregable = async (id: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este entregable? Esta acción no se puede deshacer.")) return;
    try {
      await api.deleteEntregable(id);
      setProyecto({
        ...proyecto,
        entregables: proyecto.entregables.filter((e: any) => e.id !== id)
      });
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al eliminar entregable.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-semibold rounded-full">
                {proyecto.tipo}
              </span>
              <span className="text-slate-500 font-medium">{proyecto.radicado}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">{proyecto.nombre_proyecto}</h1>
            <p className="text-slate-500 mt-2">Apertura: {proyecto.fecha_apertura || 'No definida'}</p>
          </div>
          <Button onClick={() => setIsCreating(!isCreating)} className="bg-primary hover:bg-primary/90 text-white gap-2">
            <Plus className="h-4 w-4" /> Añadir Entregable
          </Button>
        </div>
      </div>

      {isCreating && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Nuevo Entregable Pactado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Descripción del Entregable</label>
                <Input value={newEntregable.descripcion} onChange={e => setNewEntregable({...newEntregable, descripcion: e.target.value})} placeholder="Ej: Artículo Q1, Ponencia, etc." />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha Pactada (Opcional)</label>
                <Input type="date" value={newEntregable.fecha_pactada} onChange={e => setNewEntregable({...newEntregable, fecha_pactada: e.target.value})} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsCreating(false)}>Cancelar</Button>
              <Button onClick={handleCreateEntregable}>Guardar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Entregables del Radicado</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {proyecto.entregables?.length > 0 ? proyecto.entregables.map((entregable: any) => {
              const isEntregado = entregable.estado === 'Entregado';
              return (
                <div 
                  key={entregable.id} 
                  className="group relative flex flex-col justify-between p-5 rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white/50 dark:bg-slate-900/40 backdrop-blur-sm hover:shadow-lg hover:shadow-blue-500/5 hover:-translate-y-1 transition-all duration-300 gap-4 overflow-hidden"
                >
                  <div className={`absolute top-0 left-0 w-1 h-full transition-colors duration-300 ${isEntregado ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-2.5 rounded-xl transition-colors duration-300 ${
                        isEntregado ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                      }`}>
                        {isEntregado ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-100 leading-tight mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{entregable.descripcion}</h4>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <Clock className="w-3.5 h-3.5 opacity-70" />
                          {entregable.fecha_pactada ? (
                            <span>{new Date(entregable.fecha_pactada).toLocaleDateString()}</span>
                          ) : (
                            <span className="italic opacity-80">Por definir</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className={`shrink-0 px-3 py-1 text-[11px] uppercase tracking-wider font-bold rounded-full border ${
                        isEntregado 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-800/30'
                          : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-800/30'
                      }`}>
                        {entregable.estado}
                      </span>
                      <button 
                        onClick={() => setEditingEntregable(entregable)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                        title="Editar Entregable"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {ENABLE_DELETE && (
                        <button 
                          onClick={() => handleDeleteEntregable(entregable.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                          title="Eliminar Entregable"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {entregable.producto_id && (
                    <div className="pt-3 mt-1 border-t border-slate-100 dark:border-slate-800/60">
                      <Link 
                        href={`/productos`} 
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        title="Ver Producto Vinculado"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Ver Producto Vinculado
                      </Link>
                    </div>
                  )}
                </div>
              );
            }) : (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-center bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
                <div className="w-12 h-12 mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Sin Entregables</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-[200px]">Aún no hay entregables pactados para este radicado.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal
        isOpen={!!editingEntregable}
        onClose={() => setEditingEntregable(null)}
        title="Editar Entregable"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Descripción</label>
              <Input 
                value={editingEntregable?.descripcion || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, descripcion: e.target.value})} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha Pactada</label>
              <Input 
                type="date" 
                value={editingEntregable?.fecha_pactada || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, fecha_pactada: e.target.value})} 
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEditingEntregable(null)}>Cancelar</Button>
            <Button onClick={handleUpdateEntregable}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
