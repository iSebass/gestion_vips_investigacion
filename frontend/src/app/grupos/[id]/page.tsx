import { GrupoDashboardClient } from "./GrupoDashboardClient"

async function getGrupoDashboard(id: string, start?: string, end?: string) {
  try {
    let url = `http://127.0.0.1:8000/api/grupos/${id}/dashboard`
    const params = new URLSearchParams()
    if (start) params.append("year_start", start)
    if (end) params.append("year_end", end)
    
    if (params.toString()) {
      url += `?${params.toString()}`
    }

    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) {
      if (res.status === 404) return null
      throw new Error("Failed to fetch dashboard data")
    }
    return res.json()
  } catch (error) {
    console.error(error)
    return null
  }
}

export default async function GrupoDashboardPage({ 
  params,
  searchParams
}: { 
  params: Promise<{ id: string }>,
  searchParams: Promise<{ start?: string, end?: string }>
}) {
  const { id } = await params
  const { start, end } = await searchParams
  const data = await getGrupoDashboard(id, start, end)

  if (!data) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Grupo no encontrado</h2>
        <p className="text-slate-500 mt-2">El grupo que intentas ver no existe o hubo un error al cargar los datos.</p>
      </div>
    )
  }

  return <GrupoDashboardClient data={data} initialStart={start} initialEnd={end} />
}
