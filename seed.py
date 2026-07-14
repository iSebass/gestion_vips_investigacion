import os
import json
from sqlmodel import Session, select
from database import engine, init_db
from models import Investigador, GrupoInvestigacion, InvestigadorGrupoLink

# Ruta a la carpeta de JSONs
JSON_FOLDER = "informacion_grupos_uceva"

def cargar_datos_iniciales():
    print("Conectando a la base de datos...")
    
    with Session(engine) as session:
        # 1. Leer el archivo maestro de grupos
        master_file = os.path.join(JSON_FOLDER, "grupos_uceva.json")
        if not os.path.exists(master_file):
            print(f"No se encontró el archivo {master_file}")
            return
            
        with open(master_file, 'r', encoding='utf-8') as f:
            grupos_maestros = json.load(f)
            
        for grupo_data in grupos_maestros:
            codigo = grupo_data.get("codigo_grupo")
            
            # Verificar si el grupo ya existe
            grupo_existente = session.exec(
                select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_minciencias == codigo)
            ).first()
            
            if not grupo_existente:
                print(f"Insertando grupo: {grupo_data.get('nombre_grupo')} ({codigo})")
                nuevo_grupo = GrupoInvestigacion(
                    codigo_minciencias=codigo,
                    nombre_grupo=grupo_data.get("nombre_grupo"),
                    url_grupo=grupo_data.get("url_gruplac")
                )
                session.add(nuevo_grupo)
        
        # Guardar grupos maestros
        session.commit()
        
        # 2. Leer detalles de cada grupo (COL*.json)
        print("\nProcesando detalles de grupos e integrantes...")
        for grupo_data in grupos_maestros:
            codigo = grupo_data.get("codigo_grupo")
            detalle_file = os.path.join(JSON_FOLDER, f"{codigo}.json")
            
            if os.path.exists(detalle_file):
                with open(detalle_file, 'r', encoding='utf-8') as f:
                    detalle = json.load(f)
                
                # Obtener el grupo de la BD
                grupo_db = session.exec(
                    select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_minciencias == codigo)
                ).first()
                
                # Actualizar líneas de investigación
                lineas = detalle.get("lineas_investigacion", [])
                grupo_db.lineas_investigacion = lineas
                session.add(grupo_db)
                
                # Procesar integrantes
                integrantes = detalle.get("integrantes", [])
                for integrante in integrantes:
                    nombre_completo = integrante.get("nombre", "")
                    # Lógica simple para dividir nombres (En la vida real usarías un mejor parser o cruce con el Excel)
                    partes = nombre_completo.split(" ", 2)
                    nombres = partes[0] if len(partes) > 0 else "Desconocido"
                    apellidos = partes[1] if len(partes) > 1 else ""
                    
                    # Buscar si el investigador ya existe (por link_cvlac para evitar duplicados)
                    link_cvlac = integrante.get("link_cvlac")
                    investigador_db = session.exec(
                        select(Investigador).where(Investigador.link_cvlac == link_cvlac)
                    ).first() if link_cvlac else None
                    
                    if not investigador_db:
                        investigador_db = Investigador(
                            nombres=nombres,
                            apellidos=apellidos,
                            link_cvlac=link_cvlac,
                            tipo_vinculacion=integrante.get("vinculacion")
                        )
                        session.add(investigador_db)
                        session.commit() # Commitear para obtener el ID
                        session.refresh(investigador_db)
                    
                    # Crear el enlace en la tabla intermedia (Histórico)
                    link_existente = session.exec(
                        select(InvestigadorGrupoLink).where(
                            InvestigadorGrupoLink.investigador_id == investigador_db.id,
                            InvestigadorGrupoLink.grupo_id == grupo_db.id
                        )
                    ).first()
                    
                    if not link_existente:
                        nuevo_link = InvestigadorGrupoLink(
                            investigador_id=investigador_db.id,
                            grupo_id=grupo_db.id,
                            vinculacion=integrante.get("vinculacion"),
                            horas_dedicacion=integrante.get("horas_dedicacion"),
                            periodo_vinculacion=integrante.get("periodo_vinculacion")
                        )
                        session.add(nuevo_link)
                
        session.commit()
        print("\n¡ETL Completado! Datos cargados exitosamente.")

if __name__ == "__main__":
    cargar_datos_iniciales()
