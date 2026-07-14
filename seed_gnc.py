import pandas as pd
import math
from sqlmodel import Session, select
from database import engine
from models import (
    Tipologia, Subtipologia, ProductoBase, AutorProducto, GrupoProducto,
    GncArticulo, GncLibro, GncCapitulo, Investigador, GrupoInvestigacion
)
import unicodedata
import re

FILE_PATH = "datasets/gnc_articulos_libros_capitulosdelibro.xlsx"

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
            
    nuevo = Investigador(
        nombres=nombre_completo,
        apellidos="",
        categoria="Externo",
        estado=False
    )
    session.add(nuevo)
    session.commit()
    session.refresh(nuevo)
    return nuevo

def seed_gnc():
    print("Iniciando migración de GNC...")
    xls = pd.ExcelFile(FILE_PATH)
    
    with Session(engine) as session:
        for sheet in xls.sheet_names:
            print(f"Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            
            for index, row in df.iterrows():
                tipo_registro = clean_str(row.get('Tipo de registro'))
                if not tipo_registro:
                    continue
                
                mapping_tipos = {
                    "Capítulo de libro": "Capítulos de libro",
                    "Capitulo de libro": "Capítulos de libro",
                    "Artículo": "Artículos",
                    "Articulo": "Artículos",
                    "Libro": "Libros"
                }
                tipo_registro = mapping_tipos.get(tipo_registro, tipo_registro)
                    
                subtipologia = session.exec(
                    select(Subtipologia).where(Subtipologia.nombre == tipo_registro)
                ).first()
                
                if not subtipologia:
                    print(f"Subtipologia no encontrada: {tipo_registro}. Saltando...")
                    continue
                    
                codigo_grupo = clean_str(row.get('Código del grupo'))
                grupo_id = None
                if codigo_grupo:
                    grupo = session.exec(
                        select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo_grupo)
                    ).first()
                    if grupo:
                        grupo_id = grupo.id
                        
                titulo = clean_str(row.get('Título del producto')) or "Sin título"
                
                producto_existente = session.exec(
                    select(ProductoBase).where(ProductoBase.titulo == titulo)
                ).first()
                
                prod_id = None
                if producto_existente:
                    prod_id = producto_existente.id
                else:
                    fecha_pub = str(row.get('Año')) if not pd.isna(row.get('Año')) else None
                    if fecha_pub and fecha_pub.endswith('.0'): fecha_pub = fecha_pub[:-2]
                    
                    nuevo_prod = ProductoBase(
                        titulo=titulo,
                        fecha_publicacion=fecha_pub,
                        subtipologia_id=subtipologia.id
                    )
                    session.add(nuevo_prod)
                    session.commit()
                    session.refresh(nuevo_prod)
                    prod_id = nuevo_prod.id
                    
                    nombre_contenedor = clean_str(row.get('Nombre del Libro o Revista')) or ""
                    issn_isbn = clean_str(row.get('ISSN / ISBN')) or ""
                    categoria = clean_str(row.get('Categoría o contenedor')) or ""
                    fuente = clean_str(row.get('Fuente de categoría')) or ""
                    doi = clean_str(row.get('DOI'))
                    
                    hija = None
                    if sheet == 'articulos':
                        hija = GncArticulo(
                            producto_id=prod_id,
                            revista_nombre=nombre_contenedor,
                            revista_issn=issn_isbn,
                            categoria_publindex=categoria,
                            fuente_categorizacion=fuente,
                            doi_url=doi
                        )
                    elif sheet == 'libros':
                        hija = GncLibro(
                            producto_id=prod_id,
                            sello_editorial=nombre_contenedor,
                            isbn=issn_isbn,
                            categoria=categoria
                        )
                    elif sheet == 'capitulos_libro':
                        hija = GncCapitulo(
                            producto_id=prod_id,
                            nombre_libro_editorial=nombre_contenedor,
                            isbn_mayor=issn_isbn
                        )
                    
                    if hija:
                        session.add(hija)
                        
                # 5. Asociar grupo
                if grupo_id:
                    rel_grupo = session.exec(
                        select(GrupoProducto).where(
                            GrupoProducto.producto_id == prod_id,
                            GrupoProducto.grupo_id == grupo_id
                        )
                    ).first()
                    if not rel_grupo:
                        session.add(GrupoProducto(producto_id=prod_id, grupo_id=grupo_id))
                        
                # 6. Autores
                autores_list = parse_autores(row.get('Autores'))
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
                
    print("Migración finalizada con éxito!")

if __name__ == "__main__":
    seed_gnc()
