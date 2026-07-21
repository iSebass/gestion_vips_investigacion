import { FacultadesProgramasClient } from './FacultadesProgramasClient';
import { api } from '@/lib/api';

export const revalidate = 0;

export default async function FacultadesProgramasPage() {
  const [facultades, programas] = await Promise.all([
    api.getFacultades(),
    api.getProgramas()
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Facultades y Programas Académicos</h1>
      </div>
      <FacultadesProgramasClient initialFacultades={facultades} initialProgramas={programas} />
    </div>
  );
}
