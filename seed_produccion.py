import pandas as pd
import re
from sqlmodel import Session, select
from database import engine
from models import ProductoBase, Institucion, Investigador, AutorProductoLink

def normalize_name(name):
    # Remove accents and lower case
    import unicodedata
    n = unicodedata.normalize('NFKD', name).encode('ASCII', 'ignore').decode('utf-8')
    return re.sub(r'[^a-z]', '', n.lower())

def seed_produccion():
    with Session(engine) as session:
        print("Cargando investigadores en memoria para matching...")
        all_inv = session.exec(select(Investigador)).all()
        
        inv_map = {}
        for inv in all_inv:
            n1 = normalize_name(f"{inv.nombres} {inv.apellidos}")
            n2 = normalize_name(f"{inv.apellidos} {inv.nombres}")
            inv_map[n1] = inv
            inv_map[n2] = inv

        inst_externa = session.exec(select(Institucion).where(Institucion.nombre == "Otra Institución (Externa)")).first()
        if not inst_externa:
            inst_externa = Institucion(nombre="Otra Institución (Externa)", tipo="Externa", ubicacion="Por Definir")
            session.add(inst_externa)
            session.commit()
            session.refresh(inst_externa)

        print("Leyendo Excel...")
        df = pd.read_excel('datasets/Reporte_Produccion_Pares_2020_2025_Final.xlsx', sheet_name='GNC')
        df = df.fillna("")
        
        productos_creados = 0
        autores_externos_creados = 0
        
        # Para piloto procesamos solo 100 primeros registros para probar
        for index, row in df.head(100).iterrows():
            titulo = str(row.get('Título del producto', 'Sin Título')).strip()
            if not titulo:
                continue
                
            tipologia = str(row.get('Subtipo_Resumen', row.get('Tipo de registro', 'GNC')))
            url = str(row.get('DOI', ''))
            if not url or url.lower() == 'nan':
                url = None
                
            # Construir JSONB
            metadata = {}
            for col in df.columns:
                if col not in ['Título del producto', 'Subtipo_Resumen', 'Tipo de registro', 'DOI', 'Autores']:
                    val = str(row.get(col, ''))
                    if val and val.lower() != 'nan':
                        metadata[col] = val
                        
            producto = ProductoBase(
                titulo=titulo[:250],
                tipologia=tipologia[:100],
                url_soporte=url,
                metadata_json=metadata
            )
            session.add(producto)
            session.commit()
            session.refresh(producto)
            productos_creados += 1
            
            # Autores
            autores_str = str(row.get('Autores', ''))
            if autores_str:
                raw_authors = [a.strip() for a in autores_str.split(',') if a.strip()]
                for raw_author in raw_authors:
                    norm = normalize_name(raw_author)
                    investigador = inv_map.get(norm)
                    
                    if not investigador:
                        # Crear autor externo
                        investigador = Investigador(
                            nombres=raw_author.upper(),
                            apellidos="",
                            activo=True,
                            institucion_id=inst_externa.id,
                            tipo_vinculacion="Externo"
                        )
                        session.add(investigador)
                        session.commit()
                        session.refresh(investigador)
                        inv_map[norm] = investigador
                        autores_externos_creados += 1
                    
                    link = AutorProductoLink(producto_id=producto.id, investigador_id=investigador.id)
                    try:
                        session.add(link)
                        session.commit()
                    except Exception as e:
                        session.rollback() # Ya está enlazado

        print(f"Completado Piloto GNC: {productos_creados} productos creados.")
        print(f"Autores externos identificados y creados: {autores_externos_creados}")

if __name__ == "__main__":
    seed_produccion()
