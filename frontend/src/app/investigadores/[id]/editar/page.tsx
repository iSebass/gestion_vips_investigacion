import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import InvestigadorForm from "@/components/forms/InvestigadorForm"

export default async function EditarInvestigadorPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Editar Investigador</h1>
        <p className="text-muted-foreground mt-2 text-gray-500">
          Modifica los datos del investigador seleccionado.
        </p>
      </div>
      
      <Card className="max-w-4xl border-gray-200/20 bg-white/40 dark:bg-black/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Formulario de Edición</CardTitle>
          <CardDescription>Actualiza los campos necesarios y guarda los cambios.</CardDescription>
        </CardHeader>
        <CardContent>
          <InvestigadorForm id={parseInt(params.id)} />
        </CardContent>
      </Card>
    </div>
  )
}
