import pandas as pd
from sqlmodel import Session, select
from database import engine
from models import (
    Tipologia, Subtipologia, ProductoBase, GrupoProducto,
    PascProducto, GrupoInvestigacion
)
import unicodedata
import re

FILE_PATH = "datasets/pasc_DataSet.xlsx"

def clean_str(s):
    if pd.isna(s):
        return None
    s = str(s).strip()
    return s if s else None

def seed_pasc():
    print("Iniciando migración de PASC...")
    try:
        xls = pd.ExcelFile(FILE_PATH)
    except Exception as e:
        print(f"Error al leer el archivo {FILE_PATH}: {e}")
        return
    
    with Session(engine) as session:
        for sheet in xls.sheet_names:
            print(f"Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            
            for index, row in df.iterrows():
                # Título del producto
                titulo = clean_str(row.get('Producto o resultado'))
                if not titulo:
                    continue
                
                # Tipología/Subtipo
                subtipo_col = clean_str(row.get('Subtipo'))
                tipo_col = clean_str(row.get('Tipo'))
                
                # Buscar la subtipología en la base de datos
                subtipologia = None
                if subtipo_col:
                    subtipologia = session.exec(
                        select(Subtipologia).where(Subtipologia.nombre == subtipo_col)
                    ).first()
                if not subtipologia and tipo_col:
                    subtipologia = session.exec(
                        select(Subtipologia).where(Subtipologia.nombre == tipo_col)
                    ).first()
                
                # Intentar crearla dinámicamente si no existe
                if not subtipologia:
                    tipologia_pasc = session.exec(select(Tipologia).where((Tipologia.codigo == 'PASC') | (Tipologia.codigo == 'ASC'))).first()
                    # Si no existe la tipologia PASC, la creamos
                    if not tipologia_pasc:
                        tipologia_pasc = Tipologia(codigo='PASC', nombre="Apropiación Social del Conocimiento")
                        session.add(tipologia_pasc)
                        session.commit()
                        session.refresh(tipologia_pasc)
                        
                    nombre_nuevo = subtipo_col or tipo_col or sheet
                    if len(nombre_nuevo) > 3:
                        subtipologia = Subtipologia(nombre=nombre_nuevo, tipologia_id=tipologia_pasc.id)
                        session.add(subtipologia)
                        session.commit()
                        session.refresh(subtipologia)
                        print(f"Subtipología '{nombre_nuevo}' creada dinámicamente bajo PASC.")
                    
                if not subtipologia:
                    msg = f"Subtipologia no encontrada ni pudo ser creada. Saltando {titulo[:30]}..."
                    print(msg.encode('ascii', 'ignore').decode('ascii'))
                    continue
                    
                # Grupo
                codigo_grupo = clean_str(row.get('Código del grupo'))
                grupo_id = None
                if codigo_grupo:
                    grupo = session.exec(
                        select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo_grupo)
                    ).first()
                    if grupo:
                        grupo_id = grupo.id
                
                # Verificar duplicados
                producto_existente = session.exec(
                    select(ProductoBase).where(ProductoBase.titulo == titulo)
                ).first()
                
                prod_id = None
                if producto_existente:
                    msg = f"Producto ya existe: {titulo[:30]}... Agregando grupo adicional si aplica."
                    print(msg.encode('ascii', 'ignore').decode('ascii'))
                    prod_id = producto_existente.id
                else:
                    fecha_pub_col = next((col for col in df.columns if 'a' in str(col).lower() and 'o' in str(col).lower() and len(str(col)) <= 3), 'Año')
                    fecha_pub = str(row.get(fecha_pub_col)) if fecha_pub_col in df.columns and not pd.isna(row.get(fecha_pub_col)) else None
                    if fecha_pub and fecha_pub.endswith('.0'): fecha_pub = fecha_pub[:-2]
                    
                    nombre_proyecto = clean_str(row.get('Nombre proyecto'))
                    
                    # ProductoBase
                    nuevo_prod = ProductoBase(
                        titulo=titulo,
                        fecha_publicacion=fecha_pub,
                        nombre_proyecto_interno=nombre_proyecto,
                        subtipologia_id=subtipologia.id
                    )
                    session.add(nuevo_prod)
                    session.commit()
                    session.refresh(nuevo_prod)
                    prod_id = nuevo_prod.id
                    
                    # PascProducto
                    pais = clean_str(row.get('País')) or clean_str(row.get('Pas'))
                    mes = clean_str(row.get('Mes'))
                    medio_verificacion = clean_str(row.get('Medio verificacion'))
                    tipo_formato = clean_str(row.get('Tipo formato'))
                    tipo_licencia = clean_str(row.get('Tipo licencia'))
                    soporte = clean_str(row.get('Soporte textual complementario'))
                    
                    hija = PascProducto(
                        producto_id=prod_id,
                        pais=pais,
                        mes=mes,
                        medio_verificacion=medio_verificacion,
                        tipo_formato=tipo_formato,
                        tipo_licencia=tipo_licencia,
                        soporte_textual_complementario=soporte
                    )
                    session.add(hija)
                
                # Relación N:M Grupo
                if grupo_id:
                    rel_grupo = session.exec(
                        select(GrupoProducto).where(
                            GrupoProducto.producto_id == prod_id,
                            GrupoProducto.grupo_id == grupo_id
                        )
                    ).first()
                    if not rel_grupo:
                        session.add(GrupoProducto(producto_id=prod_id, grupo_id=grupo_id))
                
                session.commit()
            
    print("Migración de PASC finalizada con éxito!")

if __name__ == "__main__":
    seed_pasc()
