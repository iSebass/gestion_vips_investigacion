import { api } from '@/lib/api';
import { ProductosClient } from './ProductosClient';

interface PageProps {
  searchParams: {
    tipo?: string;
  }
}

export default async function ProductosPage({ searchParams }: PageProps) {
  let productos: any[] = [];
  let tipologias: any[] = [];
  let error = null;
  
  const resolvedSearchParams = await searchParams;
  const tipo = resolvedSearchParams?.tipo;

  try {
    tipologias = await api.getTipologias();
    
    if (tipo) {
      productos = await api.getProductos(tipo);
    }
  } catch (err) {
    console.error("Error loading products data:", err);
    error = "No se pudo cargar la información necesaria.";
  }

  return (
    <>
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/50 text-rose-400 p-4 rounded-xl mb-4">
          {error}
        </div>
      )}
      <ProductosClient initialData={productos} currentTipo={tipo} tipologias={tipologias} />
    </>
  );
}
