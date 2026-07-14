import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import InvestigadorForm from "@/components/forms/InvestigadorForm"

export default function NuevoInvestigadorPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Nuevo Investigador</h1>
        <p className="text-muted-foreground mt-2 text-gray-500">
          Registra un nuevo investigador en el sistema.
        </p>
      </div>
      
      <Card className="max-w-4xl border-gray-200/20 bg-white/40 dark:bg-black/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Formulario de Registro</CardTitle>
          <CardDescription>Completa los datos del investigador.</CardDescription>
        </CardHeader>
        <CardContent>
          <InvestigadorForm />
        </CardContent>
      </Card>
    </div>
  )
}
