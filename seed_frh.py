import pandas as pd
from sqlmodel import Session, select
from database import engine
from models import (
    Tipologia, Subtipologia, ProductoBase, AutorProducto, GrupoProducto,
    FrhTrabajoGrado, Investigador, GrupoInvestigacion
)
import unicodedata
import re

FILE_PATH = "datasets/frh_direcciones_trabajos_grado.xlsx"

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

def get_or_create_investigador(session, nombre_completo):
    norm_name = normalize_name(nombre_completo)
    if not norm_name: return None
    
    todos = session.exec(select(Investigador)).all()
    for inv in todos:
        inv_name = f"{inv.nombres or ''} {inv.apellidos or ''}"
        if normalize_name(inv_name) == norm_name:
            return inv
            
    # Si no existe, lo creamos como externo/estudiante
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

def seed_frh():
    print("Iniciando migración de FRH...")
    xls = pd.ExcelFile(FILE_PATH)
    
    mapping_nivel = {
        "Doctorado": "Dirección de tesis doctorado",
        "Maestría": "Dirección de tesis de maestría o de especialidad clínica",
        "Pregrado": "Dirección de tesis pregrado",
        "Especialización": "Monografía de conclusión de curso de perfeccionamiento / especialización",
        "Iniciación": "Iniciación científica",
        "Tutorías": "Trabajos dirigidos / Tutorías de otro tipo"
    }
    
    with Session(engine) as session:
        for sheet in xls.sheet_names:
            print(f"Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            
            for index, row in df.iterrows():
                # En algunas hojas la columna se llama 'Trabajo dirigido', en otras podría variar
                titulo_col = next((col for col in df.columns if 'dirigido' in str(col).lower() or 'título' in str(col).lower()), None)
                if not titulo_col:
                    # fallback
                    titulo_col = df.columns[0]
                    
                titulo = clean_str(row.get(titulo_col))
                if not titulo:
                    continue
                    
                nivel_tipo = clean_str(row.get('Nivel o tipo')) or sheet
                
                # Intentar mapear desde el nivel_tipo o el nombre de la hoja
                sub_nombre = "Trabajos dirigidos / Tutorías de otro tipo"
                for clave, valor in mapping_nivel.items():
                    if clave.lower() in nivel_tipo.lower():
                        sub_nombre = valor
                        break
                
                # Obtener subtipologia
                subtipologia = session.exec(
                    select(Subtipologia).where(Subtipologia.nombre == sub_nombre)
                ).first()
                
                if not subtipologia:
                    print(f"Subtipologia no encontrada: {sub_nombre}. Saltando {titulo[:30]}...")
                    continue
                    
                # Obtener Grupo
                codigo_grupo = clean_str(row.get('Código del grupo'))
                grupo_id = None
                if codigo_grupo:
                    grupo = session.exec(
                        select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo_grupo)
                    ).first()
                    if grupo:
                        grupo_id = grupo.id
                
                # Verificar si ya existe el producto (Manejo de duplicados)
                producto_existente = session.exec(
                    select(ProductoBase).where(ProductoBase.titulo == titulo)
                ).first()
                
                prod_id = None
                if producto_existente:
                    print(f"Producto ya existe: {titulo[:30]}... Agregando autores/grupos adicionales.")
                    prod_id = producto_existente.id
                else:
                    fecha_pub_col = next((col for col in df.columns if 'a' in str(col).lower() and 'o' in str(col).lower() and len(str(col)) <= 3), 'AÑO')
                    fecha_pub = str(row.get(fecha_pub_col)) if not pd.isna(row.get(fecha_pub_col)) else None
                    if fecha_pub and fecha_pub.endswith('.0'): fecha_pub = fecha_pub[:-2]
                    
                    # Crear ProductoBase
                    nuevo_prod = ProductoBase(
                        titulo=titulo,
                        fecha_publicacion=fecha_pub,
                        subtipologia_id=subtipologia.id
                    )
                    session.add(nuevo_prod)
                    session.commit()
                    session.refresh(nuevo_prod)
                    prod_id = nuevo_prod.id
                    
                    # Crear Hija Especifica
                    institucion_col = next((col for col in df.columns if 'instituci' in str(col).lower()), 'Institución')
                    institucion = clean_str(row.get(institucion_col)) or "No especificada"
                    hija = FrhTrabajoGrado(
                        producto_id=prod_id,
                        institucion_nombre=institucion
                    )
                    session.add(hija)
                
                # Asociar Grupo (N:M)
                if grupo_id:
                    rel_grupo = session.exec(
                        select(GrupoProducto).where(
                            GrupoProducto.producto_id == prod_id,
                            GrupoProducto.grupo_id == grupo_id
                        )
                    ).first()
                    if not rel_grupo:
                        session.add(GrupoProducto(producto_id=prod_id, grupo_id=grupo_id))
                
                # Parsear Participantes y Asociarlos
                participantes_col = next((col for col in df.columns if 'participante' in str(col).lower()), 'Participantes')
                participantes_str = clean_str(row.get(participantes_col))
                
                if participantes_str:
                    lineas = participantes_str.split('\n')
                    for linea in lineas:
                        if '-' in linea:
                            partes = linea.split('-')
                            nombre = partes[0].strip()
                            rol_bruto = partes[1].strip()
                            
                            rol_final = "Director/Tutor" if "Tutor" in rol_bruto or "Director" in rol_bruto else "Estudiante"
                            
                            inv = get_or_create_investigador(session, nombre)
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
                                        rol_autoria=rol_final
                                    ))
                
                session.commit()
            
    print("Migración finalizada con éxito!")

if __name__ == "__main__":
    seed_frh()
