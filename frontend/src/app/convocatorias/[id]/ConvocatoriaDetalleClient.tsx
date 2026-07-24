'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Calendar, Folder, Pencil, Trash2, X, Users, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api, Facultad, Programa, GrupoInvestigacion, Investigador } from '@/lib/api';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { MultiSelectSearch } from '@/components/ui/MultiSelectSearch';

const ENABLE_DELETE = true;

const initialProyectoState = (convocatoriaId: number) => ({
  radicado: '', 
  nombre_proyecto: '', 
  convocatoria_id: convocatoriaId,
  tipo: '',
  facultad_lider: '',
  facultades_articuladas: '',
  programa_lider: '',
  programas_articulados: '',
  grupo_investigacion_lider: '',
  grupos_investigacion_articulados: '',
  linea_investigacion: '',
  fecha_inicio: '',
  fecha_fin: '',
  tipo_investigacion: '',
  presupuesto_total: 0,
  investigadores: []
});

export function ConvocatoriaDetalleClient({ convocatoria }: { convocatoria: any }) {
  const router = useRouter();
  const [convocatoriaState, setConvocatoriaState] = useState(convocatoria);
  const [proyectos, setProyectos] = useState(convocatoria.proyectos || []);
  const [isCreating, setIsCreating] = useState(false);
  const [editingConvocatoria, setEditingConvocatoria] = useState<any>(null);
  const [editingProyecto, setEditingProyecto] = useState<any>(null);
  
  const [newProyecto, setNewProyecto] = useState<any>(initialProyectoState(convocatoria.id));
  
  const [activeTab, setActiveTab] = useState('general');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProyectos = React.useMemo(() => {
    if (!searchTerm.trim()) return proyectos;
    
    // Función auxiliar para quitar tildes
    const removeAccents = (str: string) => {
      return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    };

    const searchLower = removeAccents(searchTerm.toLowerCase());
    const tokens = searchLower.split(/\s+/).filter(Boolean);

    return proyectos.filter((p: any) => {
      const nameLower = removeAccents(p.nombre_proyecto?.toLowerCase() || '');
      const radicadoLower = removeAccents(p.radicado?.toLowerCase() || '');
      
      // Primera verificación: ¿Contiene la frase exacta?
      if (nameLower.includes(searchLower) || radicadoLower.includes(searchLower)) return true;
      
      // Segunda verificación: Similitud (todas las palabras deben estar, sin importar el orden)
      if (tokens.length > 0) {
        return tokens.every(token => nameLower.includes(token) || radicadoLower.includes(token));
      }
      
      return false;
    });
  }, [proyectos, searchTerm]);

  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [programas, setProgramas] = useState<Programa[]>([]);
  const [grupos, setGrupos] = useState<GrupoInvestigacion[]>([]);
  const [investigadores, setInvestigadores] = useState<Investigador[]>([]);

  React.useEffect(() => {
    Promise.all([api.getFacultades(), api.getProgramas(), api.getGrupos(), api.getInvestigadores()]).then(([facs, progs, grps, invs]) => {
      setFacultades(facs);
      setProgramas(progs);
      setGrupos(grps);
      setInvestigadores(invs);
    }).catch(console.error);
  }, []);

  const getProgramasFiltrados = (facultadNombre: string) => {
    if (!facultadNombre) return [];
    const fac = facultades.find(f => f.nombre === facultadNombre);
    if (!fac) return [];
    return programas.filter(p => p.facultad_id === fac.id);
  };

  const handleCreate = async () => {
    try {
      const created = await api.createProyecto(newProyecto);
      setProyectos([...proyectos, { ...created, entregables: [] }]);
      setIsCreating(false);
      setNewProyecto(initialProyectoState(convocatoria.id));
      setActiveTab('general');
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al crear proyecto");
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
      await api.updateProyecto(editingProyecto.id, editingProyecto);
      
      const updated = proyectos.map((p: any) => 
        p.id === editingProyecto.id ? { ...editingProyecto } : p
      );
      setProyectos(updated);
      setEditingProyecto(null);
      setActiveTab('general');
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al actualizar proyecto");
    }
  };

  const handleDeleteConvocatoria = async () => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta convocatoria? Esta acción no se puede deshacer y borrará todos los proyectos asociados.")) return;
    try {
      await api.deleteConvocatoria(convocatoriaState.id);
      router.push('/convocatorias');
    } catch (error) {
      console.error(error);
      alert("Error al eliminar la convocatoria.");
    }
  };

  const handleDeleteProyecto = async (id: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este proyecto? Esta acción no se puede deshacer y borrará todos sus entregables.")) return;
    try {
      await api.deleteProyecto(id);
      setProyectos(proyectos.filter((p: any) => p.id !== id));
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error al eliminar proyecto.");
    }
  };

  const addInvestigador = (isEditing: boolean) => {
    const newInv = {
      investigador_nombre: '', investigador_cc: '', investigador_correo: '', 
      rol: '', vinculacion: '', horas_dedicacion_semanal: 0, semanas_dedicacion: 0, horas_dedicacion_total: 0
    };
    if (isEditing) {
      setEditingProyecto({...editingProyecto, investigadores: [...(editingProyecto.investigadores || []), newInv]});
    } else {
      setNewProyecto({...newProyecto, investigadores: [...(newProyecto.investigadores || []), newInv]});
    }
  };

  const updateInvestigador = (index: number, field: string, value: any, isEditing: boolean) => {
    const target = isEditing ? editingProyecto : newProyecto;
    const setter = isEditing ? setEditingProyecto : setNewProyecto;
    const invs = [...(target.investigadores || [])];
    invs[index] = { ...invs[index], [field]: value };
    setter({ ...target, investigadores: invs });
  };

  const removeInvestigador = (index: number, isEditing: boolean) => {
    const target = isEditing ? editingProyecto : newProyecto;
    const setter = isEditing ? setEditingProyecto : setNewProyecto;
    const invs = [...(target.investigadores || [])];
    invs.splice(index, 1);
    setter({ ...target, investigadores: invs });
  };

  const handleInvestigadorSelect = (index: number, selectedName: string, isEditing: boolean) => {
    const target = isEditing ? editingProyecto : newProyecto;
    const setter = isEditing ? setEditingProyecto : setNewProyecto;
    const invs = [...(target.investigadores || [])];
    
    const selectedInv = investigadores.find(i => `${i.nombres} ${i.apellidos}` === selectedName);
    
    invs[index] = { 
      ...invs[index], 
      investigador_nombre: selectedName,
      ...(selectedInv?.correo_institucional ? { investigador_correo: selectedInv.correo_institucional } : {}),
      ...(selectedInv?.tipo_vinculacion ? { vinculacion: selectedInv.tipo_vinculacion } : {})
    };
    setter({ ...target, investigadores: invs });
  };

  const renderProyectoForm = (proyectoState: any, setProyectoState: any, isEditing: boolean) => {
    if (!proyectoState) return null;
    return (
    <div className="space-y-6">
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button className={`px-4 py-2 text-sm font-medium rounded-t-lg ${activeTab === 'general' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('general')}>Datos Generales</button>
        <button className={`px-4 py-2 text-sm font-medium rounded-t-lg ${activeTab === 'areas' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('areas')}>Áreas y Grupos</button>
        <button className={`px-4 py-2 text-sm font-medium rounded-t-lg flex items-center gap-2 ${activeTab === 'equipo' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`} onClick={() => setActiveTab('equipo')}><Users className="w-4 h-4" /> Equipo ({proyectoState.investigadores?.length || 0})</button>
      </div>

      {activeTab === 'general' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
          <div className="space-y-2">
            <label className="text-sm font-medium">Radicado</label>
            <Input value={proyectoState.radicado || ''} onChange={e => setProyectoState({...proyectoState, radicado: e.target.value})} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium">Nombre del Proyecto</label>
            <Input value={proyectoState.nombre_proyecto || ''} onChange={e => setProyectoState({...proyectoState, nombre_proyecto: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo</label>
            <Input placeholder="Ej: Investigación" value={proyectoState.tipo || ''} onChange={e => setProyectoState({...proyectoState, tipo: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo de Investigación</label>
            <Input placeholder="Ej: Investigación Aplicada" value={proyectoState.tipo_investigacion || ''} onChange={e => setProyectoState({...proyectoState, tipo_investigacion: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Fecha de Inicio</label>
            <Input type="date" value={proyectoState.fecha_inicio || ''} onChange={e => setProyectoState({...proyectoState, fecha_inicio: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Fecha Fin</label>
            <Input type="date" value={proyectoState.fecha_fin || ''} onChange={e => setProyectoState({...proyectoState, fecha_fin: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Presupuesto Total</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
              <Input 
                type="text" 
                className="pl-7"
                value={proyectoState.presupuesto_total ? new Intl.NumberFormat('es-CO').format(proyectoState.presupuesto_total) : ''} 
                onChange={e => {
                  const rawValue = e.target.value.replace(/\D/g, '');
                  const numericValue = parseInt(rawValue, 10) || 0;
                  setProyectoState({...proyectoState, presupuesto_total: numericValue});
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
              selectedValues={proyectoState.facultad_lider ? [proyectoState.facultad_lider] : []}
              onChange={(vals) => setProyectoState({...proyectoState, facultad_lider: vals.length > 0 ? vals[0] as string : '', programa_lider: ''})}
              placeholder="Seleccione una facultad..."
              singleSelect={true}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Facultades Articuladas</label>
            <MultiSelectSearch 
              options={facultades.filter(f => f.activa).map(f => ({ id: f.nombre, label: f.nombre }))}
              selectedValues={proyectoState.facultades_articuladas ? proyectoState.facultades_articuladas.split('|').filter(Boolean) : []}
              onChange={(vals) => setProyectoState({...proyectoState, facultades_articuladas: vals.join('|')})}
              placeholder="Seleccionar facultades..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Programa Académico Líder</label>
            <MultiSelectSearch 
              options={getProgramasFiltrados(proyectoState.facultad_lider).filter(p => p.activa).map(p => ({ id: p.nombre, label: p.nombre }))}
              selectedValues={proyectoState.programa_lider ? [proyectoState.programa_lider] : []}
              onChange={(vals) => setProyectoState({...proyectoState, programa_lider: vals.length > 0 ? vals[0] as string : ''})}
              placeholder={proyectoState.facultad_lider ? "Seleccione un programa académico..." : "Seleccione primero una facultad"}
              singleSelect={true}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Programas Académicos Articulados</label>
            <MultiSelectSearch 
              options={programas.filter(p => p.activa).map(p => ({ id: p.nombre, label: p.nombre }))}
              selectedValues={proyectoState.programas_articulados ? proyectoState.programas_articulados.split('|').filter(Boolean) : []}
              onChange={(vals) => setProyectoState({...proyectoState, programas_articulados: vals.join('|')})}
              placeholder="Seleccionar programas..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Grupo de Investigación Líder</label>
            <MultiSelectSearch 
              options={grupos.map(g => ({ id: g.nombre_grupo, label: g.nombre_grupo }))}
              selectedValues={proyectoState.grupo_investigacion_lider ? [proyectoState.grupo_investigacion_lider] : []}
              onChange={(vals) => setProyectoState({...proyectoState, grupo_investigacion_lider: vals.length > 0 ? vals[0] as string : ''})}
              placeholder="Seleccione un grupo..."
              singleSelect={true}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Grupos Articulados</label>
            <MultiSelectSearch 
              options={grupos.map(g => ({ id: g.nombre_grupo, label: g.nombre_grupo }))}
              selectedValues={proyectoState.grupos_investigacion_articulados ? proyectoState.grupos_investigacion_articulados.split('|').filter(Boolean) : []}
              onChange={(vals) => setProyectoState({...proyectoState, grupos_investigacion_articulados: vals.join('|')})}
              placeholder="Seleccionar grupos..."
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium">Línea de Investigación</label>
            <Input value={proyectoState.linea_investigacion || ''} onChange={e => setProyectoState({...proyectoState, linea_investigacion: e.target.value})} />
          </div>
        </div>
      )}

      {activeTab === 'equipo' && (
        <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
          {proyectoState.investigadores?.map((inv: any, i: number) => (
            <div key={i} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg relative bg-slate-50 dark:bg-slate-900/50">
              <button onClick={() => removeInvestigador(i, isEditing)} className="absolute top-2 right-2 text-red-500 hover:text-red-700"><X className="w-4 h-4"/></button>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs">Nombre</label>
                  <MultiSelectSearch 
                    options={investigadores.map(inv => ({ id: `${inv.nombres} ${inv.apellidos}`, label: `${inv.nombres} ${inv.apellidos}` }))}
                    selectedValues={inv.investigador_nombre ? [inv.investigador_nombre] : []}
                    onChange={(vals) => handleInvestigadorSelect(i, vals.length > 0 ? vals[0] as string : '', isEditing)}
                    placeholder="Seleccionar..."
                    singleSelect={true}
                  />
                </div>
                <div className="space-y-2"><label className="text-xs">C.C</label><Input value={inv.investigador_cc} onChange={e => updateInvestigador(i, 'investigador_cc', e.target.value, isEditing)} /></div>
                <div className="space-y-2"><label className="text-xs">Correo</label><Input value={inv.investigador_correo} onChange={e => updateInvestigador(i, 'investigador_correo', e.target.value, isEditing)} /></div>
                <div className="space-y-2">
                  <label className="text-xs">Rol</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-50"
                    value={inv.rol} 
                    onChange={e => updateInvestigador(i, 'rol', e.target.value, isEditing)}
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
                    onChange={e => updateInvestigador(i, 'vinculacion', e.target.value, isEditing)}
                  >
                    <option value="">Seleccionar Vinculación...</option>
                    <option value="Ad-Honorem">Ad-Honorem</option>
                    <option value="Admon">Admon</option>
                    <option value="DHC">DHC</option>
                    <option value="DTC">DTC</option>
                    <option value="DTCO">DTCO</option>
                  </select>
                </div>
                <div className="space-y-2"><label className="text-xs">Horas Semanales</label><Input type="number" value={inv.horas_dedicacion_semanal} onChange={e => updateInvestigador(i, 'horas_dedicacion_semanal', parseFloat(e.target.value)||0, isEditing)} /></div>
                <div className="space-y-2"><label className="text-xs">Semanas</label><Input type="number" value={inv.semanas_dedicacion} onChange={e => updateInvestigador(i, 'semanas_dedicacion', parseInt(e.target.value)||0, isEditing)} /></div>
                <div className="space-y-2"><label className="text-xs">Total Horas</label><Input type="number" value={inv.horas_dedicacion_total} onChange={e => updateInvestigador(i, 'horas_dedicacion_total', parseFloat(e.target.value)||0, isEditing)} /></div>
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => addInvestigador(isEditing)} className="w-full border-dashed"><Plus className="w-4 h-4 mr-2"/> Añadir Investigador</Button>
        </div>
      )}
    </div>
  );
  }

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

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Proyectos</h2>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input 
              type="text"
              placeholder="Buscar proyecto..."
              className="pl-9 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button 
            onClick={() => {
              const url = api.exportarProyectosUrl();
              const a = document.createElement('a');
              a.href = url;
              a.download = 'proyectos.xlsx';
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            }} 
            className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 text-white gap-2"
          >
            <Download className="h-4 w-4" /> Exportar a Excel
          </Button>
          <Button onClick={() => setIsCreating(true)} className="gap-2 bg-primary hover:bg-primary/90 whitespace-nowrap w-full sm:w-auto">
            <Plus className="h-4 w-4" /> Nuevo Proyecto
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProyectos.map((proyecto: any) => (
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
                        setActiveTab('general');
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-100 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      title="Editar Proyecto"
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
                        title="Eliminar Proyecto"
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
                  <div className="flex items-center gap-1.5 font-medium">
                    <Users className="h-4 w-4" />
                    <span>{proyecto.investigadores?.length || 0} Miembros</span>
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
        {filteredProyectos.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            {searchTerm ? "No se encontraron proyectos similares a tu búsqueda." : "No hay proyectos creados en esta convocatoria."}
          </div>
        )}
      </div>

      <Modal
        isOpen={isCreating}
        onClose={() => { setIsCreating(false); setActiveTab('general'); }}
        title="Crear Nuevo Proyecto"
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4">
          {renderProyectoForm(newProyecto, setNewProyecto, false)}
          <div className="flex justify-end gap-3 px-6 py-4 md:px-8 -mx-6 md:-mx-8 -mb-6 md:-mb-8 mt-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 rounded-b-xl">
            <Button variant="outline" onClick={() => { setIsCreating(false); setActiveTab('general'); }} className="bg-white">Cancelar</Button>
            <Button onClick={handleCreate} disabled={!newProyecto.radicado || !newProyecto.nombre_proyecto} className="shadow-sm">Guardar Proyecto</Button>
          </div>
        </div>
      </Modal>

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
          <div className="flex justify-end gap-3 px-6 py-4 md:px-8 -mx-6 md:-mx-8 -mb-6 md:-mb-8 mt-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 rounded-b-xl">
            <Button variant="outline" onClick={() => setEditingConvocatoria(null)} className="bg-white">Cancelar</Button>
            <Button onClick={handleUpdateConvocatoria} className="shadow-sm">Guardar Cambios</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!editingProyecto}
        onClose={() => { setEditingProyecto(null); setActiveTab('general'); }}
        title="Editar Proyecto"
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4">
          {renderProyectoForm(editingProyecto, setEditingProyecto, true)}
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
            <Button variant="outline" onClick={() => { setEditingProyecto(null); setActiveTab('general'); }}>Cancelar</Button>
            <Button onClick={handleUpdateProyecto}>Guardar Cambios</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
