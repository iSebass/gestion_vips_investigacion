import { api } from '@/lib/api';
import { InvestigadorDashboardClient } from './InvestigadorDashboardClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard de Investigador - VIPS',
};

// Next.js page for investigator profile
export default async function InvestigadorPage(props: { 
  params: Promise<{ id: string }>,
  searchParams: Promise<{ year_start?: string, year_end?: string }>
}) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const yearStart = searchParams.year_start ? parseInt(searchParams.year_start) : undefined;
  const yearEnd = searchParams.year_end ? parseInt(searchParams.year_end) : undefined;

  let dashboardData = null;
  try {
    dashboardData = await api.getInvestigadorDashboard(parseInt(params.id), yearStart, yearEnd);
  } catch (error) {
    console.error("Failed to fetch investigador dashboard", error);
  }

  if (!dashboardData) {
    return <div className="p-8 text-center text-red-500">Error al cargar el perfil del investigador.</div>;
  }

  return (
    <InvestigadorDashboardClient 
      initialData={dashboardData} 
      yearStart={yearStart}
      yearEnd={yearEnd}
      investigadorId={parseInt(params.id)}
    />
  );
}
