import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import ProductoForm from "@/components/forms/ProductoForm"

export default function NuevoProductoPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Nuevo Producto de Investigación</h1>
        <p className="text-muted-foreground mt-2 text-gray-500">
          Registra un nuevo producto, seleccionando su tipología para habilitar los campos específicos.
        </p>
      </div>
      
      <Card className="max-w-4xl border-gray-200/20 bg-white/40 dark:bg-black/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Formulario de Registro</CardTitle>
          <CardDescription>Completa los datos requeridos para el producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProductoForm />
        </CardContent>
      </Card>
    </div>
  )
}
