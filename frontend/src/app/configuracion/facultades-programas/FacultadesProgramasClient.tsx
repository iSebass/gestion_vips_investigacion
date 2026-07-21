'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api, Facultad, Programa } from '@/lib/api';
import { Pencil, CheckCircle, XCircle, Trash2, ChevronDown, ChevronRight, Save, X, Plus } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000/api';

export function FacultadesProgramasClient({ initialFacultades, initialProgramas }: { initialFacultades: Facultad[], initialProgramas: Programa[] }) {
  const [facultades, setFacultades] = useState(initialFacultades);
  const [programas, setProgramas] = useState(initialProgramas);

  const [nuevaFac, setNuevaFac] = useState('');
  const [nuevoProg, setNuevoProg] = useState('');
  const [expandedFacId, setExpandedFacId] = useState<number | null>(null);

  // Estados de edición
  const [editingFacId, setEditingFacId] = useState<number | null>(null);
  const [editingFacName, setEditingFacName] = useState('');
  const [editingProgId, setEditingProgId] = useState<number | null>(null);
  const [editingProgName, setEditingProgName] = useState('');

  // CREATE
  const handleCreateFac = async () => {
    if (!nuevaFac) return;
    try {
      const res = await fetch(`${API_BASE}/facultades`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nuevaFac, activa: true })
      });
      const data = await res.json();
      setFacultades([...facultades, data]);
      setNuevaFac('');
    } catch(e) { console.error(e); }
  }

  const handleCreateProg = async (facId: number) => {
    if (!nuevoProg) return;
    try {
      const res = await fetch(`${API_BASE}/programas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nuevoProg, facultad_id: facId, activa: true })
      });
      const data = await res.json();
      setProgramas([...programas, data]);
      setNuevoProg('');
    } catch(e) { console.error(e); }
  }

  // UPDATE (Nombre y Estado)
  const updateFac = async (id: number, nombre: string, activa: boolean) => {
    try {
      const res = await fetch(`${API_BASE}/facultades/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, activa })
      });
      const data = await res.json();
      setFacultades(facultades.map(x => x.id === id ? data : x));
    } catch (e) { console.error(e); }
  }

  const updateProg = async (id: number, nombre: string, facultad_id: number, activa: boolean) => {
    try {
      const res = await fetch(`${API_BASE}/programas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, facultad_id, activa })
      });
      const data = await res.json();
      setProgramas(programas.map(x => x.id === id ? data : x));
    } catch (e) { console.error(e); }
  }

  // DELETE
  const deleteFac = async (id: number) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta facultad? Esto podría afectar proyectos existentes.")) return;
    try {
      await fetch(`${API_BASE}/facultades/${id}`, { method: 'DELETE' });
      setFacultades(facultades.filter(x => x.id !== id));
      setProgramas(programas.filter(x => x.facultad_id !== id));
    } catch (e) { console.error(e); }
  }

  const deleteProg = async (id: number) => {
    if (!window.confirm("¿Seguro que deseas eliminar este programa académico?")) return;
    try {
      await fetch(`${API_BASE}/programas/${id}`, { method: 'DELETE' });
      setProgramas(programas.filter(x => x.id !== id));
    } catch (e) { console.error(e); }
  }

  return (
    <div className="w-full max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header de la sección de Configuración */}
      <div className="bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 transition-all hover:shadow-md">
        <div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
            Añadir nueva Facultad
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Ingresa el nombre de la facultad para crear una nueva categoría.
          </p>
        </div>
        <div className="flex w-full md:w-auto items-center gap-3 bg-slate-50 dark:bg-slate-950 p-2 rounded-2xl border border-slate-200/60 dark:border-slate-800">
          <Input 
            placeholder="Ej. Facultad de Ciencias..." 
            value={nuevaFac} 
            onChange={e => setNuevaFac(e.target.value)} 
            className="border-0 bg-transparent focus-visible:ring-0 shadow-none px-4 w-full md:w-64"
          />
          <Button onClick={handleCreateFac} className="rounded-xl shadow-sm bg-blue-600 hover:bg-blue-700 text-white font-medium px-6">
            Añadir
          </Button>
        </div>
      </div>

      {/* Lista de Facultades */}
      <div className="space-y-4">
        {facultades.map(f => {
          const isExpanded = expandedFacId === f.id;
          const isEditing = editingFacId === f.id;
          const progs = programas.filter(p => p.facultad_id === f.id);

          return (
            <div 
              key={f.id} 
              className={`bg-white dark:bg-slate-900 border ${isExpanded ? 'border-blue-200 dark:border-blue-800/40 shadow-md shadow-blue-500/5' : 'border-slate-100 dark:border-slate-800 shadow-sm'} rounded-3xl overflow-hidden transition-all duration-300 group`}
            >
              
              {/* Cabecera de la Facultad */}
              <div 
                className={`flex items-center justify-between p-5 md:px-8 cursor-pointer transition-colors ${isExpanded ? 'bg-blue-50/30 dark:bg-blue-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
              >
                <div className="flex items-center gap-4 flex-1" onClick={() => !isEditing && setExpandedFacId(isExpanded ? null : f.id)}>
                  <div className={`p-2 rounded-full transition-colors ${isExpanded ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 group-hover:bg-slate-200 dark:group-hover:bg-slate-700'}`}>
                    {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                  
                  {isEditing ? (
                    <div className="flex items-center gap-3 flex-1 max-w-lg" onClick={e => e.stopPropagation()}>
                      <Input 
                        value={editingFacName} 
                        onChange={e => setEditingFacName(e.target.value)} 
                        className="h-10 text-lg font-medium shadow-sm border-blue-200 focus-visible:ring-blue-500"
                        autoFocus
                      />
                      <button onClick={() => { updateFac(f.id, editingFacName, f.activa); setEditingFacId(null); }} className="p-2 text-green-600 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 rounded-xl transition-colors">
                        <Save className="w-5 h-5" />
                      </button>
                      <button onClick={() => setEditingFacId(null)} className="p-2 text-slate-400 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <h3 className={`font-semibold text-lg md:text-xl transition-colors ${isExpanded ? 'text-blue-700 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'} ${!f.activa ? 'opacity-50 line-through' : ''}`}>
                        {f.nombre}
                      </h3>
                      <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">
                        {progs.length} {progs.length === 1 ? 'programa académico' : 'programas académicos'}
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Acciones de Facultad */}
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                  <button onClick={() => updateFac(f.id, f.nombre, !f.activa)} className={`p-2.5 rounded-xl transition-colors ${f.activa ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title={f.activa ? "Desactivar" : "Activar"}>
                    {f.activa ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                  </button>
                  {!isEditing && (
                    <button onClick={() => { setEditingFacId(f.id); setEditingFacName(f.nombre); }} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors" title="Editar Nombre">
                      <Pencil className="w-5 h-5" />
                    </button>
                  )}
                  <button onClick={() => deleteFac(f.id)} className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors" title="Eliminar">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Cuerpo del Acordeón: Programas */}
              <div 
                className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="overflow-hidden">
                  <div className="px-5 md:px-8 pb-8 pt-2">
                    
                    {/* Lista de programas estilo tabla invisible */}
                    <div className="bg-slate-50/50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-2 md:p-4 mb-4">
                      {progs.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
                            <Plus className="w-6 h-6 text-slate-300" />
                          </div>
                          <p className="text-slate-500 font-medium">Aún no hay programas registrados</p>
                          <p className="text-sm text-slate-400 mt-1">Agrega el primer programa usando el campo de abajo.</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {progs.map(p => {
                            const isProgEditing = editingProgId === p.id;
                            return (
                              <div key={p.id} className="flex items-center justify-between py-3 px-2 md:px-4 group/prog hover:bg-white dark:hover:bg-slate-800/40 rounded-xl transition-colors">
                                
                                {isProgEditing ? (
                                  <div className="flex items-center gap-3 flex-1 mr-4">
                                    <Input 
                                      value={editingProgName} 
                                      onChange={e => setEditingProgName(e.target.value)} 
                                      className="h-9 max-w-sm font-medium shadow-sm border-blue-200 focus-visible:ring-blue-500"
                                      autoFocus
                                    />
                                    <button onClick={() => { updateProg(p.id, editingProgName, p.facultad_id, p.activa); setEditingProgId(null); }} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg">
                                      <Save className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setEditingProgId(null)} className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-3">
                                    <div className={`w-2 h-2 rounded-full ${p.activa ? 'bg-emerald-400' : 'bg-slate-300'}`} />
                                    <span className={`text-base font-medium ${!p.activa ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}`}>
                                      {p.nombre}
                                    </span>
                                  </div>
                                )}

                                {/* Acciones del Programa */}
                                <div className="flex items-center gap-1 opacity-0 group-hover/prog:opacity-100 focus-within:opacity-100 transition-opacity">
                                  <button onClick={() => updateProg(p.id, p.nombre, p.facultad_id, !p.activa)} className={`p-2 rounded-lg transition-colors ${p.activa ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title={p.activa ? "Desactivar" : "Activar"}>
                                    {p.activa ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                  </button>
                                  {!isProgEditing && (
                                    <button onClick={() => { setEditingProgId(p.id); setEditingProgName(p.nombre); }} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" title="Editar">
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button onClick={() => deleteProg(p.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Eliminar">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Input Añadir Programa Integrado */}
                    <div className="flex w-full items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm focus-within:border-blue-400 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-400 transition-all">
                      <Input 
                        placeholder="Añadir un nuevo programa..." 
                        value={nuevoProg} 
                        onChange={e => setNuevoProg(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleCreateProg(f.id)}
                        className="border-0 bg-transparent focus-visible:ring-0 shadow-none px-4"
                      />
                      <Button size="sm" onClick={() => handleCreateProg(f.id)} className="rounded-xl px-4 py-4 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 font-semibold text-white transition-colors">
                        Añadir
                      </Button>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  )
}
