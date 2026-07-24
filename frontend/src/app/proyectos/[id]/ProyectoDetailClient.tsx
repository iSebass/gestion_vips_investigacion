'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CheckCircle2, Clock, Plus, ExternalLink, Pencil, Trash2, Users, Building, Banknote, Briefcase, X, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { MultiSelectSearch } from '@/components/ui/MultiSelectSearch';
import { Badge } from '@/components/ui/Badge';

// Toggle para habilitar/deshabilitar la opción de eliminar
const ENABLE_DELETE = true;

export function ProyectoDetailClient({ initialData }: { initialData: any }) {
  const [proyecto, setProyecto] = useState(initialData);
  const [isCreating, setIsCreating] = useState(false);
  const [newEntregable, setNewEntregable] = useState({ descripcion: '', fecha_inicio: '', fecha_entrega: '', tipologia_esperada: '', subtipologia_esperada: '' });
  const [editingEntregable, setEditingEntregable] = useState<any>(null);
  
  // States for editing project
  const [editingProyecto, setEditingProyecto] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('general');
  const [facultades, setFacultades] = useState<any[]>([]);
  const [programas, setProgramas] = useState<any[]>([]);
  const [grupos, setGrupos] = useState<any[]>([]);
  const [investigadores, setInvestigadores] = useState<any[]>([]);
  const [tipologias, setTipologias] = useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([api.getFacultades(), api.getProgramas(), api.getGrupos(), api.getInvestigadores(), api.getTipologias()]).then(([facs, progs, grps, invs, tips]) => {
      setFacultades(facs);
      setProgramas(progs);
      setGrupos(grps);
      setInvestigadores(invs);
      setTipologias(tips);
    }).catch(console.error);
  }, []);

  const getProgramasFiltrados = (facultadNombre: string) => {
    if (!facultadNombre) return [];
    const fac = facultades.find(f => f.nombre === facultadNombre);
    if (!fac) return [];
    return programas.filter(p => p.facultad_id === fac.id);
  };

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
      setNewEntregable({ descripcion: '', fecha_inicio: '', fecha_entrega: '', tipologia_esperada: '', subtipologia_esperada: '' });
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
        fecha_inicio: editingEntregable.fecha_inicio || null,
        fecha_entrega: editingEntregable.fecha_entrega || null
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

  const handleUpdateProyecto = async () => {
    if (!editingProyecto) return;
    try {
      await api.updateProyecto(editingProyecto.id, editingProyecto);
      setProyecto(editingProyecto);
      setEditingProyecto(null);
      setActiveTab('general');
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar proyecto");
    }
  };

  const addInvestigador = () => {
    const newInv = {
      investigador_nombre: '', investigador_cc: '', investigador_correo: '', 
      rol: '', vinculacion: '', horas_dedicacion_semanal: 0, semanas_dedicacion: 0, horas_dedicacion_total: 0
    };
    setEditingProyecto({...editingProyecto, investigadores: [...(editingProyecto.investigadores || []), newInv]});
  };

  const updateInvestigador = (index: number, field: string, value: any) => {
    const invs = [...(editingProyecto.investigadores || [])];
    invs[index] = { ...invs[index], [field]: value };
    setEditingProyecto({ ...editingProyecto, investigadores: invs });
  };

  const removeInvestigador = (index: number) => {
    const invs = [...(editingProyecto.investigadores || [])];
    invs.splice(index, 1);
    setEditingProyecto({ ...editingProyecto, investigadores: invs });
  };

  const handleInvestigadorSelect = (index: number, selectedName: string) => {
    const invs = [...(editingProyecto.investigadores || [])];
    const selectedInv = investigadores.find(i => `${i.nombres} ${i.apellidos}` === selectedName);
    
    invs[index] = { 
      ...invs[index], 
      investigador_nombre: selectedName,
      ...(selectedInv?.correo_institucional ? { investigador_correo: selectedInv.correo_institucional } : {}),
      ...(selectedInv?.tipo_vinculacion ? { vinculacion: selectedInv.tipo_vinculacion } : {})
    };
    setEditingProyecto({ ...editingProyecto, investigadores: invs });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-semibold rounded-full">
                {proyecto.tipo || 'Proyecto'}
              </span>
            </div>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{proyecto.nombre_proyecto}</h2>
              </div>
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 whitespace-nowrap ml-4">
                Radicado: {proyecto.radicado}
              </Badge>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <Button 
              onClick={() => {
                const url = api.exportarProyectoConsolidadoUrl(proyecto.id);
                const a = document.createElement('a');
                a.href = url;
                a.download = `consolidado_proyecto_${proyecto.id}.xlsx`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
              }} 
              className="bg-green-600 hover:bg-green-700 text-white gap-2 w-full sm:w-auto"
            >
              <Download className="h-4 w-4" /> Exportar Consolidado
            </Button>
            <Button onClick={() => setEditingProyecto(proyecto)} variant="outline" className="gap-2 w-full sm:w-auto">
              <Pencil className="h-4 w-4" /> Editar Proyecto
            </Button>
            <Button onClick={() => setIsCreating(!isCreating)} className="bg-primary hover:bg-primary/90 text-white gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Añadir Entregable
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Building className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Facultad Líder</p>
                <p className="font-medium">{proyecto.facultad_lider || 'N/A'}</p>
                {proyecto.facultades_articuladas && <p className="text-sm text-slate-500">Articuladas: {proyecto.facultades_articuladas}</p>}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Briefcase className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Programa Académico Líder</p>
                <p className="font-medium">{proyecto.programa_lider || 'N/A'}</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Grupo de Investigación</p>
                <p className="font-medium">{proyecto.grupo_investigacion_lider || 'N/A'}</p>
                {proyecto.grupos_investigacion_articulados && <p className="text-sm text-slate-500">Articulados: {proyecto.grupos_investigacion_articulados}</p>}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Fechas del Proyecto</p>
                <p className="font-medium">Inicio: {proyecto.fecha_inicio || 'N/A'}</p>
                <p className="font-medium">Fin: {proyecto.fecha_fin || 'N/A'}</p>
                <p className="text-sm text-slate-500">{proyecto.tipo_investigacion}</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
              <div className="flex items-start gap-3 mb-3">
                <Banknote className="w-5 h-5 text-green-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">Presupuesto Asignado</p>
                  <p className="font-bold text-lg text-green-600 dark:text-green-400">
                    ${(proyecto.presupuesto_total || 0).toLocaleString('es-CO')}
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 mb-3">
                <Banknote className="w-5 h-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">Presupuesto Ejecutado</p>
                  <p className="font-bold text-lg text-blue-600 dark:text-blue-400">
                    ${(proyecto.presupuesto_ejecutado || 0).toLocaleString('es-CO')}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-500">Ejecución</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {proyecto.presupuesto_total ? Math.round(((proyecto.presupuesto_ejecutado || 0) / proyecto.presupuesto_total) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(((proyecto.presupuesto_ejecutado || 0) / (proyecto.presupuesto_total || 1)) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 px-2 pt-2">
              <Users className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Equipo</p>
                <p className="font-medium">{proyecto.investigadores?.length || 0} Miembros</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {proyecto.investigadores && proyecto.investigadores.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Equipo de Investigación</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {proyecto.investigadores.map((inv: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{inv.investigador_nombre}</h4>
                      <p className="text-sm text-slate-500">{inv.investigador_correo || 'Sin correo'} • C.C {inv.investigador_cc || 'N/A'}</p>
                    </div>
                    <span className="px-2 py-1 text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 rounded">
                      {inv.rol || 'Miembro'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Vinculación</p>
                      <p className="font-medium">{inv.vinculacion || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Horas / Sem</p>
                      <p className="font-medium">{inv.horas_dedicacion_semanal || 0}h</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Total Horas</p>
                      <p className="font-medium">{inv.horas_dedicacion_total || 0}h</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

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
                <label className="text-sm font-medium">Fecha de Inicio (Opcional)</label>
                <Input type="date" value={newEntregable.fecha_inicio} onChange={e => setNewEntregable({...newEntregable, fecha_inicio: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha de Entrega (Opcional)</label>
                <Input type="date" value={newEntregable.fecha_entrega} onChange={e => setNewEntregable({...newEntregable, fecha_entrega: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tipología Esperada</label>
                <select className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm" value={newEntregable.tipologia_esperada || ''} onChange={e => setNewEntregable({...newEntregable, tipologia_esperada: e.target.value, subtipologia_esperada: ''})}>
                  <option value="">Seleccione una tipología...</option>
                  {tipologias.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Subtipología Esperada</label>
                <select className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm" value={newEntregable.subtipologia_esperada || ''} onChange={e => setNewEntregable({...newEntregable, subtipologia_esperada: e.target.value})} disabled={!newEntregable.tipologia_esperada}>
                  <option value="">Seleccione una subtipología...</option>
                  {tipologias.find(t => t.id.toString() === String(newEntregable.tipologia_esperada))?.subtipologias?.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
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
          <CardTitle>Entregables del Proyecto</CardTitle>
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
                          {entregable.fecha_inicio || entregable.fecha_entrega ? (
                            <span>{entregable.fecha_inicio ? new Date(entregable.fecha_inicio).toLocaleDateString() : 'N/A'} - {entregable.fecha_entrega ? new Date(entregable.fecha_entrega).toLocaleDateString() : 'N/A'}</span>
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
                <p className="text-xs text-slate-500 mt-1 max-w-[200px]">Aún no hay entregables pactados para este proyecto.</p>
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
              <label className="text-sm font-medium">Fecha de Inicio</label>
              <Input 
                type="date" 
                value={editingEntregable?.fecha_inicio || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, fecha_inicio: e.target.value})} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha de Entrega</label>
              <Input 
                type="date" 
                value={editingEntregable?.fecha_entrega || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, fecha_entrega: e.target.value})} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipología Esperada</label>
              <select className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm" value={editingEntregable?.tipologia_esperada || ''} onChange={e => setEditingEntregable({...editingEntregable, tipologia_esperada: e.target.value, subtipologia_esperada: ''})}>
                <option value="">Seleccione una tipología...</option>
                {tipologias.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtipología Esperada</label>
              <select className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm" value={editingEntregable?.subtipologia_esperada || ''} onChange={e => setEditingEntregable({...editingEntregable, subtipologia_esperada: e.target.value})} disabled={!editingEntregable?.tipologia_esperada}>
                <option value="">Seleccione una subtipología...</option>
                {tipologias.find(t => t.id.toString() === String(editingEntregable?.tipologia_esperada))?.subtipologias?.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEditingEntregable(null)}>Cancelar</Button>
            <Button onClick={handleUpdateEntregable}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!editingProyecto}
        onClose={() => { setEditingProyecto(null); setActiveTab('general'); }}
        title="Editar Proyecto"
        maxWidth="max-w-5xl"
      >
        {editingProyecto && (
          <div className="space-y-4">
            <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-700 pb-2">
              <button className={`px-4 py-2 text-sm font-medium rounded-t-lg ${activeTab === 'general' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('general')}>Datos Generales</button>
              <button className={`px-4 py-2 text-sm font-medium rounded-t-lg ${activeTab === 'areas' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('areas')}>Áreas y Grupos</button>
              <button className={`px-4 py-2 text-sm font-medium rounded-t-lg flex items-center gap-2 ${activeTab === 'equipo' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('equipo')}><Users className="w-4 h-4" /> Equipo ({editingProyecto.investigadores?.length || 0})</button>
            </div>

            {activeTab === 'general' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Radicado</label>
                  <Input value={editingProyecto.radicado || ''} onChange={e => setEditingProyecto({...editingProyecto, radicado: e.target.value})} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Nombre del Proyecto</label>
                  <Input value={editingProyecto.nombre_proyecto || ''} onChange={e => setEditingProyecto({...editingProyecto, nombre_proyecto: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipo</label>
                  <Input placeholder="Ej: Investigación" value={editingProyecto.tipo || ''} onChange={e => setEditingProyecto({...editingProyecto, tipo: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipo de Investigación</label>
                  <Input placeholder="Ej: Investigación Aplicada" value={editingProyecto.tipo_investigacion || ''} onChange={e => setEditingProyecto({...editingProyecto, tipo_investigacion: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Fecha de Inicio</label>
                  <Input type="date" value={editingProyecto.fecha_inicio || ''} onChange={e => setEditingProyecto({...editingProyecto, fecha_inicio: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Fecha Fin</label>
                  <Input type="date" value={editingProyecto.fecha_fin || ''} onChange={e => setEditingProyecto({...editingProyecto, fecha_fin: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Presupuesto Total</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                    <Input 
                      type="text" 
                      className="pl-7"
                      value={editingProyecto.presupuesto_total ? new Intl.NumberFormat('es-CO').format(editingProyecto.presupuesto_total) : ''} 
                      onChange={e => {
                        const rawValue = e.target.value.replace(/\D/g, '');
                        const numericValue = parseInt(rawValue, 10) || 0;
                        setEditingProyecto({...editingProyecto, presupuesto_total: numericValue});
                      }} 
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'areas' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Facultad Líder</label>
                  <MultiSelectSearch 
                    options={facultades.filter(f => f.activa).map(f => ({ id: f.nombre, label: f.nombre }))}
                    selectedValues={editingProyecto.facultad_lider ? [editingProyecto.facultad_lider] : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, facultad_lider: vals.length > 0 ? vals[0] as string : '', programa_lider: ''})}
                    placeholder="Seleccione una facultad..."
                    singleSelect={true}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Facultades Articuladas</label>
                  <MultiSelectSearch 
                    options={facultades.filter(f => f.activa).map(f => ({ id: f.nombre, label: f.nombre }))}
                    selectedValues={editingProyecto.facultades_articuladas ? editingProyecto.facultades_articuladas.split('|').filter(Boolean) : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, facultades_articuladas: vals.join('|')})}
                    placeholder="Seleccionar facultades..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Programa Académico Líder</label>
                  <MultiSelectSearch 
                    options={getProgramasFiltrados(editingProyecto.facultad_lider).filter(p => p.activa).map(p => ({ id: p.nombre, label: p.nombre }))}
                    selectedValues={editingProyecto.programa_lider ? [editingProyecto.programa_lider] : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, programa_lider: vals.length > 0 ? vals[0] as string : ''})}
                    placeholder={editingProyecto.facultad_lider ? "Seleccione un programa académico..." : "Seleccione primero una facultad"}
                    singleSelect={true}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Programas Académicos Articulados</label>
                  <MultiSelectSearch 
                    options={programas.filter(p => p.activa).map(p => ({ id: p.nombre, label: p.nombre }))}
                    selectedValues={editingProyecto.programas_articulados ? editingProyecto.programas_articulados.split('|').filter(Boolean) : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, programas_articulados: vals.join('|')})}
                    placeholder="Seleccionar programas..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Grupo de Investigación Líder</label>
                  <MultiSelectSearch 
                    options={grupos.map(g => ({ id: g.nombre_grupo, label: g.nombre_grupo }))}
                    selectedValues={editingProyecto.grupo_investigacion_lider ? [editingProyecto.grupo_investigacion_lider] : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, grupo_investigacion_lider: vals.length > 0 ? vals[0] as string : ''})}
                    placeholder="Seleccione un grupo..."
                    singleSelect={true}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Grupos Articulados</label>
                  <MultiSelectSearch 
                    options={grupos.map(g => ({ id: g.nombre_grupo, label: g.nombre_grupo }))}
                    selectedValues={editingProyecto.grupos_investigacion_articulados ? editingProyecto.grupos_investigacion_articulados.split('|').filter(Boolean) : []}
                    onChange={(vals) => setEditingProyecto({...editingProyecto, grupos_investigacion_articulados: vals.join('|')})}
                    placeholder="Seleccionar grupos..."
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Línea de Investigación</label>
                  <Input value={editingProyecto.linea_investigacion || ''} onChange={e => setEditingProyecto({...editingProyecto, linea_investigacion: e.target.value})} />
                </div>
              </div>
            )}

            {activeTab === 'equipo' && (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
                {editingProyecto.investigadores?.map((inv: any, i: number) => (
                  <div key={i} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg relative bg-slate-50 dark:bg-slate-900/50">
                    <button onClick={() => removeInvestigador(i)} className="absolute top-2 right-2 text-red-500 hover:text-red-700"><X className="w-4 h-4"/></button>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs">Nombre</label>
                        <MultiSelectSearch 
                          options={investigadores.map(inv => ({ id: `${inv.nombres} ${inv.apellidos}`, label: `${inv.nombres} ${inv.apellidos}` }))}
                          selectedValues={inv.investigador_nombre ? [inv.investigador_nombre] : []}
                          onChange={(vals) => handleInvestigadorSelect(i, vals.length > 0 ? vals[0] as string : '')}
                          placeholder="Seleccionar..."
                          singleSelect={true}
                        />
                      </div>
                      <div className="space-y-2"><label className="text-xs">C.C</label><Input value={inv.investigador_cc} onChange={e => updateInvestigador(i, 'investigador_cc', e.target.value)} /></div>
                      <div className="space-y-2"><label className="text-xs">Correo</label><Input value={inv.investigador_correo} onChange={e => updateInvestigador(i, 'investigador_correo', e.target.value)} /></div>
                      <div className="space-y-2">
                        <label className="text-xs">Rol</label>
                        <select 
                          className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-50"
                          value={inv.rol} 
                          onChange={e => updateInvestigador(i, 'rol', e.target.value)}
                        >
                          <option value="">Seleccionar Rol...</option>
                          <option value="Investigador Principal">Investigador Principal</option>
                          <option value="Co-investigador">Co-investigador</option>
                          <option value="Estudiante">Estudiante</option>
                          <option value="Joven Investigador">Joven Investigador</option>
                          <option value="Asesor/Tutor">Asesor/Tutor</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs">Vinculación</label>
                        <select 
                          className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-50"
                          value={inv.vinculacion} 
                          onChange={e => updateInvestigador(i, 'vinculacion', e.target.value)}
                        >
                          <option value="">Seleccionar Vinculación...</option>
                          <option value="Ad-Honorem">Ad-Honorem</option>
                          <option value="Admon">Admon</option>
                          <option value="DHC">DHC</option>
                          <option value="DTC">DTC</option>
                          <option value="DTCO">DTCO</option>
                        </select>
                      </div>
                      <div className="space-y-2"><label className="text-xs">Horas Semanales</label><Input type="number" value={inv.horas_dedicacion_semanal} onChange={e => updateInvestigador(i, 'horas_dedicacion_semanal', parseFloat(e.target.value)||0)} /></div>
                      <div className="space-y-2"><label className="text-xs">Semanas</label><Input type="number" value={inv.semanas_dedicacion} onChange={e => updateInvestigador(i, 'semanas_dedicacion', parseInt(e.target.value)||0)} /></div>
                      <div className="space-y-2"><label className="text-xs">Total Horas</label><Input type="number" value={inv.horas_dedicacion_total} onChange={e => updateInvestigador(i, 'horas_dedicacion_total', parseFloat(e.target.value)||0)} /></div>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addInvestigador} className="w-full border-dashed"><Plus className="w-4 h-4 mr-2"/> Añadir Investigador</Button>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
              <Button variant="outline" onClick={() => { setEditingProyecto(null); setActiveTab('general'); }}>Cancelar</Button>
              <Button onClick={handleUpdateProyecto}>Guardar Cambios</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
