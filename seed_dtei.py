import pandas as pd
from sqlmodel import Session, select
from database import engine
from models import (
    Tipologia, Subtipologia, ProductoBase, AutorProducto, GrupoProducto,
    DteiProducto, Investigador, GrupoInvestigacion
)
import unicodedata
import re

FILE_PATH = "datasets/DTeI_DataSet.xlsx"

def clean_str(s):
    if pd.isna(s):
        return None
    s = str(s).strip()
    return s if s else None

def normalize_name(name):
    """Normalize a name for comparison: lowercase, no accents, no extra spaces"""
    if not name: return ""
    name_no_accents = ''.join(c for c in unicodedata.normalize('NFD', name) if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', name_no_accents.lower().strip())

def parse_autores(autores_str):
    if not autores_str: return []
    # Usually comma separated
    autores = [a.strip() for a in str(autores_str).split(',') if a.strip()]
    return autores

def get_or_create_investigador(session, nombre_completo):
    norm_name = normalize_name(nombre_completo)
    if not norm_name: return None
    
    todos = session.exec(select(Investigador)).all()
    for inv in todos:
        inv_name = f"{inv.nombres or ''} {inv.apellidos or ''}"
        if normalize_name(inv_name) == norm_name:
            return inv
            
    # Si no existe, lo creamos como externo
    nuevo = Investigador(
        nombres=nombre_completo,
        apellidos="",
        categoria="Externo",
        estado=True
    )
    session.add(nuevo)
    session.commit()
    session.refresh(nuevo)
    return nuevo

def seed_dtei():
    print("Iniciando migración de DTeI...")
    xls = pd.ExcelFile(FILE_PATH)
    
    with Session(engine) as session:
        for sheet in xls.sheet_names:
            print(f"Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            
            for index, row in df.iterrows():
                # Título del producto
                titulo_col = next((col for col in df.columns if 'producto' in str(col).lower()), 'Producto o resultado')
                titulo = clean_str(row.get(titulo_col))
                if not titulo:
                    continue
                
                # Tipología/Subtipo
                subtipo_col = clean_str(row.get('Subtipo'))
                tipo_col = clean_str(row.get('Tipo'))
                
                # Buscar la subtipología en la base de datos (por Subtipo o Tipo)
                subtipologia = None
                if subtipo_col:
                    subtipologia = session.exec(
                        select(Subtipologia).where(Subtipologia.nombre == subtipo_col)
                    ).first()
                if not subtipologia and tipo_col:
                    subtipologia = session.exec(
                        select(Subtipologia).where(Subtipologia.nombre == tipo_col)
                    ).first()
                if not subtipologia:
                    # Intento de fallback usando la hoja
                    subtipologia = session.exec(
                        select(Subtipologia).where(Subtipologia.nombre.contains(sheet))
                    ).first()
                    
                if not subtipologia:
                    # Crear la subtipología dinámicamente bajo DTeI
                    tipologia_dtei = session.exec(select(Tipologia).where(Tipologia.codigo == 'DTeI')).first()
                    if tipologia_dtei:
                        nombre_nuevo = subtipo_col or tipo_col or sheet
                        if len(nombre_nuevo) > 3: # validación mínima
                            subtipologia = Subtipologia(nombre=nombre_nuevo, tipologia_id=tipologia_dtei.id)
                            session.add(subtipologia)
                            session.commit()
                            session.refresh(subtipologia)
                            print(f"Subtipología '{nombre_nuevo}' creada dinámicamente.")
                    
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
                    msg = f"Producto ya existe: {titulo[:30]}... Agregando autores/grupos adicionales."
                    print(msg.encode('ascii', 'ignore').decode('ascii'))
                    prod_id = producto_existente.id
                else:
                    fecha_pub_col = next((col for col in df.columns if 'a' in str(col).lower() and 'o' in str(col).lower() and len(str(col)) <= 3), 'AÑO')
                    if not fecha_pub_col:
                        fecha_pub_col = next((col for col in df.columns if 'ao' in str(col).lower()), 'AÑO')
                        
                    fecha_pub = str(row.get(fecha_pub_col)) if fecha_pub_col in df.columns and not pd.isna(row.get(fecha_pub_col)) else None
                    if fecha_pub and fecha_pub.endswith('.0'): fecha_pub = fecha_pub[:-2]
                    
                    # ProductoBase
                    nuevo_prod = ProductoBase(
                        titulo=titulo,
                        fecha_publicacion=fecha_pub,
                        subtipologia_id=subtipologia.id
                    )
                    session.add(nuevo_prod)
                    session.commit()
                    session.refresh(nuevo_prod)
                    prod_id = nuevo_prod.id
                    
                    # DteiProducto
                    pais = clean_str(row.get('País')) or clean_str(row.get('Pas'))
                    disponibilidad = clean_str(row.get('Disponibilidad'))
                    financiadora = clean_str(row.get('Institución financiadora')) or clean_str(row.get('Institucin financiadora'))
                    nombre_com = clean_str(row.get('Nombre comercial'))
                    sitio_web = clean_str(row.get('Sitio web'))
                    soporte = clean_str(row.get('Soporte textual complementario'))
                    
                    hija = DteiProducto(
                        producto_id=prod_id,
                        pais=pais,
                        disponibilidad=disponibilidad,
                        institucion_financiadora=financiadora,
                        nombre_comercial=nombre_com,
                        sitio_web=sitio_web,
                        soporte_textual=soporte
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
                
                # Relación N:M Autores
                autores_col = next((col for col in df.columns if 'autor' in str(col).lower()), 'Autores')
                autores_str = clean_str(row.get(autores_col))
                autores_list = parse_autores(autores_str)
                
                for autor_nombre in autores_list:
                    inv = get_or_create_investigador(session, autor_nombre)
                    if inv:
                        rel_autor = session.exec(
                            select(AutorProducto).where(
                                AutorProducto.producto_id == prod_id,
                                AutorProducto.investigador_id == inv.id
                            )
                        ).first()
                        if not rel_autor:
                            session.add(AutorProducto(
                                producto_id=prod_id,
                                investigador_id=inv.id,
                                rol_autoria="Autor"
                            ))
                
                session.commit()
            
    print("Migración de DTeI finalizada con éxito!")

if __name__ == "__main__":
    seed_dtei()
