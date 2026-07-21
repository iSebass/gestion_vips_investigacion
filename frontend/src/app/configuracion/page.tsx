import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Building2, Settings } from 'lucide-react';

export default function ConfiguracionDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Configuración del Sistema</h1>
      </div>
      
      <p className="text-slate-500 dark:text-slate-400">
        Selecciona el módulo de configuración que deseas administrar.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/configuracion/facultades-programas" className="group">
          <Card className="h-full transition-all duration-300 hover:shadow-md hover:border-primary/50 cursor-pointer">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                  <Building2 className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg">Facultades y Programas</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-sm text-slate-500">
                Gestiona las facultades y los programas académicos que se despliegan en los formularios y tablas de los proyectos.
              </CardDescription>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/configuracion/almacenamiento" className="group">
          <Card className="h-full transition-all duration-300 hover:shadow-md hover:border-primary/50 cursor-pointer">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                  <Settings className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg">Almacenamiento (Google Drive)</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-sm text-slate-500">
                Configura la estructura de carpetas y la integración principal con Google Drive.
              </CardDescription>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
