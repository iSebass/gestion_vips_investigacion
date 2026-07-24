import re

file_path = "frontend/src/app/proyectos/[id]/ProyectoDetailClient.tsx"

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add tipologia imports if Tipologia is not there
if 'Tipologia' not in content:
    content = content.replace("import { api, Facultad, Programa, GrupoInvestigacion, Investigador } from '@/lib/api';", 
                              "import { api, Facultad, Programa, GrupoInvestigacion, Investigador, Tipologia } from '@/lib/api';")

# 2. Add tipologias state
if 'const [tipologias' not in content:
    state_anchor = "const [investigadores, setInvestigadores] = useState<Investigador[]>([]);"
    state_new = "const [investigadores, setInvestigadores] = useState<Investigador[]>([]);\n  const [tipologias, setTipologias] = useState<Tipologia[]>([]);"
    content = content.replace(state_anchor, state_new)

# 3. Update Promise.all to fetch tipologias
if 'api.getTipologias()' not in content:
    promise_anchor = "Promise.all([api.getFacultades(), api.getProgramas(), api.getGrupos(), api.getInvestigadores()]).then(([facs, progs, grps, invs]) => {"
    promise_new = "Promise.all([api.getFacultades(), api.getProgramas(), api.getGrupos(), api.getInvestigadores(), api.getTipologias()]).then(([facs, progs, grps, invs, tips]) => {"
    content = content.replace(promise_anchor, promise_new)
    
    set_anchor = "setInvestigadores(invs);\n    }).catch(console.error);"
    set_new = "setInvestigadores(invs);\n      setTipologias(tips);\n    }).catch(console.error);"
    content = content.replace(set_anchor, set_new)

# 4. Add tipologia fields to newEntregable state
if 'tipologia_esperada: \'\'' not in content:
    new_entregable_anchor = "setNewEntregable({ descripcion: '', fecha_pactada: '' });"
    new_entregable_new = "setNewEntregable({ descripcion: '', fecha_pactada: '', tipologia_esperada: '', subtipologia_esperada: '' });"
    content = content.replace(new_entregable_anchor, new_entregable_new)

# 5. Add form fields for newEntregable
new_entregable_form_anchor = """              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha Pactada (Opcional)</label>
                <Input type="date" value={newEntregable.fecha_pactada} onChange={e => setNewEntregable({...newEntregable, fecha_pactada: e.target.value})} />
              </div>
            </div>"""
new_entregable_form_new = """              <div className="space-y-2">
                <label className="text-sm font-medium">Fecha Pactada (Opcional)</label>
                <Input type="date" value={newEntregable.fecha_pactada} onChange={e => setNewEntregable({...newEntregable, fecha_pactada: e.target.value})} />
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
                  {tipologias.find(t => t.id === newEntregable.tipologia_esperada)?.subtipologias?.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>
            </div>"""
content = content.replace(new_entregable_form_anchor, new_entregable_form_new)

# 6. Add form fields for editingEntregable
editing_entregable_form_anchor = """            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha Pactada</label>
              <Input 
                type="date" 
                value={editingEntregable?.fecha_pactada || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, fecha_pactada: e.target.value})} 
              />
            </div>
          </div>"""
editing_entregable_form_new = """            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha Pactada</label>
              <Input 
                type="date" 
                value={editingEntregable?.fecha_pactada || ''} 
                onChange={e => setEditingEntregable({...editingEntregable, fecha_pactada: e.target.value})} 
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
                {tipologias.find(t => t.id === editingEntregable?.tipologia_esperada)?.subtipologias?.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
          </div>"""
content = content.replace(editing_entregable_form_anchor, editing_entregable_form_new)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")
