'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Calendar, Folder, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';

// Toggle para habilitar/deshabilitar la opción de eliminar
const ENABLE_DELETE = true;

export function ConvocatoriaDetalleClient({ convocatoria }: { convocatoria: any }) {
  const router = useRouter();
  const [convocatoriaState, setConvocatoriaState] = useState(convocatoria);
  const [proyectos, setProyectos] = useState(convocatoria.proyectos || []);
  const [isCreating, setIsCreating] = useState(false);
  const [editingConvocatoria, setEditingConvocatoria] = useState<any>(null);
  const [editingProyecto, setEditingProyecto] = useState<any>(null);
  const [newProyecto, setNewProyecto] = useState({ 
    radicado: '', 
    nombre_proyecto: '', 
    fecha_apertura: '',
    convocatoria_id: convocatoria.id
  });

  const handleCreate = async () => {
    try {
      const created = await api.createProyecto(newProyecto);
      setProyectos([...proyectos, { ...created, entregables: [] }]);
      setIsCreating(false);
      setNewProyecto({ radicado: '', nombre_proyecto: '', fecha_apertura: '', convocatoria_id: convocatoria.id });
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al crear radicado");
    }
  };

  const handleUpdateConvocatoria = async () => {
    if (!editingConvocatoria) return;
    try {
      const data = {
        nombre: editingConvocatoria.nombre,
        anio: editingConvocatoria.anio,
        activa: editingConvocatoria.activa
      };
      await api.updateConvocatoria(editingConvocatoria.id, data);
      
      setConvocatoriaState({ ...convocatoriaState, ...data });
      setEditingConvocatoria(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar convocatoria");
    }
  };

  const handleUpdateProyecto = async () => {
    if (!editingProyecto) return;
    try {
      const data = {
        radicado: editingProyecto.radicado,
        nombre_proyecto: editingProyecto.nombre_proyecto,
        fecha_apertura: editingProyecto.fecha_apertura || null
      };
      await api.updateProyecto(editingProyecto.id, data);
      
      const updated = proyectos.map((p: any) => 
        p.id === editingProyecto.id ? { ...p, ...data } : p
      );
      setProyectos(updated);
      setEditingProyecto(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar radicado");
    }
  };

  const handleDeleteConvocatoria = async () => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta convocatoria? Esta acción no se puede deshacer y borrará todos los radicados asociados.")) return;
    try {
      await api.deleteConvocatoria(convocatoriaState.id);
      router.push('/convocatorias');
    } catch (error) {
      console.error(error);
      alert("Error al eliminar la convocatoria.");
    }
  };

  const handleDeleteProyecto = async (id: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este radicado? Esta acción no se puede deshacer y borrará todos sus entregables.")) return;
    try {
      await api.deleteProyecto(id);
      setProyectos(proyectos.filter((p: any) => p.id !== id));
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al eliminar radicado.");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-primary/20 text-primary rounded-full text-xs font-bold">
                {convocatoriaState.anio}
              </span>
              {convocatoriaState.activa ? (
                <span className="px-3 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded-full text-xs font-bold">Activa</span>
              ) : (
                <span className="px-3 py-1 bg-slate-500/20 text-slate-700 dark:text-slate-400 rounded-full text-xs font-bold">Inactiva</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setEditingConvocatoria(convocatoriaState)}
                className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                title="Editar Convocatoria Interna"
              >
                <Pencil className="w-5 h-5" />
              </button>
              {ENABLE_DELETE && (
                <button 
                  onClick={handleDeleteConvocatoria}
                  className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                  title="Eliminar Convocatoria Interna"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mt-4">{convocatoriaState.nombre}</h1>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Radicados / Proyectos</h2>
        <Button onClick={() => setIsCreating(!isCreating)} className="gap-2 bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Nuevo Radicado
        </Button>
      </div>

      {isCreating && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Crear Nuevo Radicado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Radicado (Ej: PI-1300...)</label>
                <Input 
                  placeholder="PI-1300..." 
                  value={newProyecto.radicado}
                  onChange={e => setNewProyecto({...newProyecto, radicado: e.target.value})}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Nombre del Proyecto</label>
                <Input 
                  placeholder="Nombre de la investigación..." 
                  value={newProyecto.nombre_proyecto}
                  onChange={e => setNewProyecto({...newProyecto, nombre_proyecto: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha de Apertura (Opcional)</label>
                <Input 
                  type="date"
                  value={newProyecto.fecha_apertura}
                  onChange={e => setNewProyecto({...newProyecto, fecha_apertura: e.target.value})}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsCreating(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={!newProyecto.radicado || !newProyecto.nombre_proyecto}>Guardar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {proyectos.map((proyecto: any) => (
          <Link href={`/proyectos/${proyecto.id}`} key={proyecto.id}>
            <Card className="hover:shadow-md transition-all cursor-pointer h-full border-slate-200 dark:border-slate-800 hover:border-primary/50 group">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <div className="font-mono text-sm text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                    {proyecto.radicado}
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditingProyecto(proyecto);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-100 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      title="Editar Radicado"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {ENABLE_DELETE && (
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteProyecto(proyecto.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-100 dark:bg-slate-800/50 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        title="Eliminar Radicado"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {proyecto.nombre_proyecto}
                </h3>
                
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between text-sm text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    <span>{proyecto.fecha_apertura || 'Sin fecha'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <Folder className="h-4 w-4 text-primary" />
                    <span className="text-primary">{proyecto.entregables?.length || 0} Entregables</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {proyectos.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            No hay radicados creados en esta convocatoria.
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
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input 
              type="checkbox" 
              id="activa_detail" 
              checked={editingConvocatoria?.activa || false}
              onChange={e => setEditingConvocatoria({...editingConvocatoria, activa: e.target.checked})}
              className="w-4 h-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="activa_detail" className="text-sm font-medium">Convocatoria Interna Activa</label>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEditingConvocatoria(null)}>Cancelar</Button>
            <Button onClick={handleUpdateConvocatoria}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!editingProyecto}
        onClose={() => setEditingProyecto(null)}
        title="Editar Radicado / Proyecto"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Radicado</label>
              <Input 
                value={editingProyecto?.radicado || ''}
                onChange={e => setEditingProyecto({...editingProyecto, radicado: e.target.value})}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Nombre del Proyecto</label>
              <Input 
                value={editingProyecto?.nombre_proyecto || ''}
                onChange={e => setEditingProyecto({...editingProyecto, nombre_proyecto: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha de Apertura</label>
              <Input 
                type="date"
                value={editingProyecto?.fecha_apertura || ''}
                onChange={e => setEditingProyecto({...editingProyecto, fecha_apertura: e.target.value})}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEditingProyecto(null)}>Cancelar</Button>
            <Button onClick={handleUpdateProyecto}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
