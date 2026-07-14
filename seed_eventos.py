import pandas as pd
from sqlmodel import Session, select
from database import engine
from models import (
    Tipologia, Subtipologia, ProductoBase, AutorProducto, GrupoProducto,
    DpEventoCientifico, Investigador, GrupoInvestigacion
)
import unicodedata
import re

FILE_PATH = "datasets/dp_DataSetEventosCientificos.xlsx"

def clean_str(s):
    if pd.isna(s):
        return None
    s = str(s).strip()
    return s if s else None

def normalize_name(name):
    if not name: return ""
    name_no_accents = ''.join(c for c in unicodedata.normalize('NFD', name) if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', name_no_accents.lower().strip())

def parse_autores(autores_str):
    if not autores_str: return []
    # Usualmente separados por coma o punto y coma
    separador = ';' if ';' in autores_str else ','
    autores = [a.strip() for a in str(autores_str).split(separador) if a.strip()]
    return autores

def get_or_create_investigador(session, nombre_completo):
    norm_name = normalize_name(nombre_completo)
    if not norm_name: return None
    
    todos = session.exec(select(Investigador)).all()
    for inv in todos:
        inv_name = f"{inv.nombres or ''} {inv.apellidos or ''}"
        if normalize_name(inv_name) == norm_name:
            return inv
            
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

def seed_eventos():
    print("Iniciando migración de DP Eventos Científicos...")
    xls = pd.ExcelFile(FILE_PATH)
    
    with Session(engine) as session:
        # Asegurar que existe la tipología principal DP
        tipologia_dp = session.exec(select(Tipologia).where(Tipologia.codigo == 'DP')).first()
        if not tipologia_dp:
            tipologia_dp = Tipologia(codigo='DP', nombre='Divulgación Pública')
            session.add(tipologia_dp)
            session.commit()
            session.refresh(tipologia_dp)
            print("Tipología DP creada dinámicamente.")
            
        for sheet in xls.sheet_names:
            print(f"Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            
            for index, row in df.iterrows():
                # Título del producto
                titulo_col = next((col for col in df.columns if 'producto' in str(col).lower()), 'Producto o resultado')
                titulo = clean_str(row.get(titulo_col))
                if not titulo:
                    continue
                
                # Subtipo
                subtipo_col = clean_str(row.get('Subtipo'))
                nombre_subtipologia = subtipo_col or sheet
                
                # Buscar o crear subtipología
                subtipologia = session.exec(
                    select(Subtipologia).where(
                        Subtipologia.nombre == nombre_subtipologia,
                        Subtipologia.tipologia_id == tipologia_dp.id
                    )
                ).first()
                
                if not subtipologia:
                    if len(nombre_subtipologia) > 3:
                        subtipologia = Subtipologia(nombre=nombre_subtipologia, tipologia_id=tipologia_dp.id)
                        session.add(subtipologia)
                        session.commit()
                        session.refresh(subtipologia)
                        print(f"Subtipología '{nombre_subtipologia}' creada dinámicamente.")
                    else:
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
                
                # Producto Existente?
                producto_existente = session.exec(
                    select(ProductoBase).where(ProductoBase.titulo == titulo)
                ).first()
                
                prod_id = None
                if producto_existente:
                    prod_id = producto_existente.id
                else:
                    fecha_pub_col = next((col for col in df.columns if 'a' in str(col).lower() and 'o' in str(col).lower() and len(str(col)) <= 3), 'Año')
                    fecha_pub = str(row.get(fecha_pub_col)) if fecha_pub_col in df.columns and not pd.isna(row.get(fecha_pub_col)) else None
                    if fecha_pub and fecha_pub.endswith('.0'): fecha_pub = fecha_pub[:-2]
                    
                    nombre_proyecto = clean_str(row.get('Nombre proyecto'))
                    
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
                    
                    # DpEventoCientifico
                    inst_part = clean_str(row.get('Instituciones participanes')) or clean_str(row.get('Institución de servicio'))
                    
                    hija = DpEventoCientifico(
                        producto_id=prod_id,
                        pais=clean_str(row.get('País')),
                        ciudad=clean_str(row.get('Ciudad')),
                        idioma=clean_str(row.get('Idioma')),
                        mes=clean_str(row.get('Mes')),
                        disponibilidad=clean_str(row.get('Disponibilidad')),
                        medio_divulgacion=clean_str(row.get('Medio divulgacion')),
                        medio_circulacion=clean_str(row.get('Medio circulacion')),
                        medio_verificacion=clean_str(row.get('Medio verificacion')),
                        sitio_web=clean_str(row.get('Sitio web')),
                        instituciones_participantes=inst_part,
                        ambito=clean_str(row.get('Ámbito')),
                        soporte_textual_complementario=clean_str(row.get('Soporte textual complementario')),
                        doi=clean_str(row.get('Doi')),
                        isbn=clean_str(row.get('I s b n'))
                    )
                    session.add(hija)
                
                # Relación Grupo
                if grupo_id:
                    rel_grupo = session.exec(
                        select(GrupoProducto).where(
                            GrupoProducto.producto_id == prod_id,
                            GrupoProducto.grupo_id == grupo_id
                        )
                    ).first()
                    if not rel_grupo:
                        session.add(GrupoProducto(producto_id=prod_id, grupo_id=grupo_id))
                
                # Relación Autores
                autores_col = next((col for col in df.columns if 'autor' in str(col).lower()), 'Autores')
                if autores_col in df.columns:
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
            
    print("Migración de DP Eventos Científicos finalizada con éxito!")

if __name__ == "__main__":
    seed_eventos()
