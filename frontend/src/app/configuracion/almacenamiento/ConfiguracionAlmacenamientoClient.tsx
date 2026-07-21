'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Save, AlertCircle, HardDrive, RefreshCcw, FolderTree } from 'lucide-react';

export default function ConfiguracionAlmacenamientoClient() {
  const [rootFolderId, setRootFolderId] = useState('');
  const [folderTemplate, setFolderTemplate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/configuracion');
      if (response.ok) {
        const data = await response.json();
        const rootIdConf = data.find((c: any) => c.clave === 'drive_root_folder_id');
        const templateConf = data.find((c: any) => c.clave === 'drive_folder_template');
        
        if (rootIdConf) setRootFolderId(rootIdConf.valor);
        if (templateConf) setFolderTemplate(templateConf.valor);
      }
    } catch (error) {
      console.error('Error fetching config:', error);
      setMessage({ type: 'error', text: 'Error al conectar con el servidor.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        'drive_root_folder_id': rootFolderId,
        'drive_folder_template': folderTemplate
      };

      const response = await fetch('http://localhost:8000/api/configuracion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Configuración guardada exitosamente.' });
      } else {
        setMessage({ type: 'error', text: 'Error al guardar la configuración.' });
      }
    } catch (error) {
      console.error('Error saving config:', error);
      setMessage({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const getPreview = () => {
    if (!folderTemplate) return "Carpeta Raíz / ";
    
    let preview = folderTemplate
      .replace('{tipologia}', 'GNC')
      .replace('{anio}', '2026');
      
    // Replace slashes with visual arrows
    return "Raíz / " + preview.split('/').join(' / ') + " / archivo.pdf";
  };

  if (loading) {
    return <div className="flex justify-center p-8"><RefreshCcw className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Almacenamiento (Google Drive)</h1>
        <p className="text-slate-500 mt-2">Configura cómo la plataforma sube y organiza los soportes de producción.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-primary" />
            Conexión Principal
          </CardTitle>
          <CardDescription>Establece el ID de la carpeta o Unidad Compartida donde se guardará toda la información.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <label htmlFor="rootFolderId" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">ID de Carpeta Raíz</label>
            <Input 
              id="rootFolderId"
              value={rootFolderId}
              onChange={(e) => setRootFolderId(e.target.value)}
              placeholder="Ej: 17msgBoaY49P_2SmocCwmKnu14OfxZuAZ"
              className="font-mono text-sm"
            />
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <AlertCircle className="w-3 h-3" />
              Asegúrate de que la cuenta de servicio de Google Cloud tenga permisos de "Editor" en esta carpeta.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-primary" />
            Estructura Dinámica de Carpetas
          </CardTitle>
          <CardDescription>
            Define cómo se organizarán automáticamente las subcarpetas. 
            Usa <code>{`{tipologia}`}</code> y <code>{`{anio}`}</code> para inyectar los datos del producto.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="folderTemplate" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Plantilla de Organización</label>
            <Input 
              id="folderTemplate"
              value={folderTemplate}
              onChange={(e) => setFolderTemplate(e.target.value)}
              placeholder="Ej: {tipologia}/{anio}"
            />
          </div>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            <h4 className="text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Previsualización (Ejemplo)</h4>
            <div className="flex flex-wrap items-center gap-2 text-sm font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded border border-emerald-100 dark:border-emerald-800/30">
              <FolderTree className="w-4 h-4 mr-1" />
              {getPreview()}
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Si una carpeta no existe, el sistema la creará automáticamente en tiempo real.
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
          <div className="text-sm">
            {message && (
              <span className={`flex items-center gap-1 ${message.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
                <AlertCircle className="w-4 h-4" />
                {message.text}
              </span>
            )}
          </div>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
