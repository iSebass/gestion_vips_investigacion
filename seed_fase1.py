import os
import json
from sqlmodel import Session, select
from database import engine
from models import Institucion, Investigador, GrupoInvestigacion, InvestigadorGrupo

JSON_FOLDER = "informacion_grupos_uceva"

def cargar_datos_iniciales():
    print("Conectando a la base de datos...")
    
    with Session(engine) as session:
        # 1. Crear Institucion UCEVA por defecto
        print("Poblando Institución UCEVA...")
        nombre_uceva = "UCEVA - Unidad Central del Valle del Cauca"
        uceva = session.exec(select(Institucion).where(Institucion.nombre == nombre_uceva)).first()
        if not uceva:
            uceva = Institucion(
                nombre=nombre_uceva,
                pais="Colombia",
                departamento="Valle del Cauca",
                ciudad="Tuluá"
            )
            session.add(uceva)
            session.commit()
            session.refresh(uceva)
            
        # 2. Leer el archivo maestro de grupos
        master_file = os.path.join(JSON_FOLDER, "grupos_uceva.json")
        if not os.path.exists(master_file):
            print(f"No se encontró el archivo {master_file}")
            return
            
        with open(master_file, 'r', encoding='utf-8') as f:
            grupos_maestros = json.load(f)
            
        print("Poblando Grupos de Investigación...")
        for grupo_data in grupos_maestros:
            codigo = grupo_data.get("codigo_grupo")
            grupo_existente = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo)).first()
            if not grupo_existente:
                nuevo_grupo = GrupoInvestigacion(
                    codigo_grupo=codigo, 
                    nombre=grupo_data.get("nombre_grupo"),
                    url_minciencias=grupo_data.get("url_gruplac")
                )
                session.add(nuevo_grupo)
        session.commit()
        
        # 3. Leer detalles de cada grupo para extraer investigadores
        print("Procesando investigadores y vinculaciones...")
        for grupo_data in grupos_maestros:
            codigo = grupo_data.get("codigo_grupo")
            detalle_file = os.path.join(JSON_FOLDER, f"{codigo}.json")
            
            if os.path.exists(detalle_file):
                with open(detalle_file, 'r', encoding='utf-8') as f:
                    detalle = json.load(f)
                
                grupo_db = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo)).first()
                if not grupo_db: continue
                
                # Actualizar lineas de investigacion si estan vacias
                lineas = detalle.get("lineas_de_investigacion", [])
                if lineas and not grupo_db.lineas_de_investigacion:
                    grupo_db.lineas_de_investigacion = lineas
                    session.add(grupo_db)
                    
                integrantes = detalle.get("integrantes", [])
                for integrante in integrantes:
                    nombre_completo = integrante.get("nombre", "").strip()
                    partes = nombre_completo.split()
                    
                    if len(partes) >= 4:
                        nombres = " ".join(partes[:2])
                        apellidos = " ".join(partes[2:])
                    elif len(partes) == 3:
                        nombres = partes[0]
                        apellidos = " ".join(partes[1:])
                    elif len(partes) == 2:
                        nombres = partes[0]
                        apellidos = partes[1]
                    elif len(partes) == 1:
                        nombres = partes[0]
                        apellidos = ""
                    else:
                        nombres = "Desconocido"
                        apellidos = ""
                        
                    link_cvlac = integrante.get("link_cvlac")
                    estado_str = integrante.get("estado", "Activo").strip().lower()
                    es_activo = True if estado_str == "activo" else False
                    categoria = integrante.get("categoria_investigador", None)
                    
                    # Buscar si el investigador ya existe (por cvlac, o por nombre si no tiene cvlac)
                    investigador_db = None
                    if link_cvlac:
                        investigador_db = session.exec(select(Investigador).where(Investigador.link_cvlac == link_cvlac)).first()
                    else:
                        investigador_db = session.exec(select(Investigador).where(Investigador.nombres == nombres, Investigador.apellidos == apellidos)).first()
                    
                    if not investigador_db:
                        investigador_db = Investigador(
                            nombres=nombres,
                            apellidos=apellidos,
                            link_cvlac=link_cvlac,
                            estado=es_activo,
                            categoria=categoria,
                            institucion_id=uceva.id
                        )
                        session.add(investigador_db)
                        session.commit()
                        session.refresh(investigador_db)
                    else:
                        updated = False
                        if es_activo and not investigador_db.estado:
                            investigador_db.estado = True
                            updated = True
                        if categoria and (investigador_db.categoria is None or categoria != investigador_db.categoria):
                            investigador_db.categoria = categoria
                            updated = True
                            
                        if updated:
                            session.add(investigador_db)
                            session.commit()
                            
                    # Crear relacion N:M (InvestigadorGrupo)
                    relacion = session.exec(
                        select(InvestigadorGrupo).where(
                            InvestigadorGrupo.investigador_id == investigador_db.id,
                            InvestigadorGrupo.grupo_id == grupo_db.id
                        )
                    ).first()
                    
                    if not relacion:
                        horas_str = integrante.get("horas_dedicacion", "0")
                        horas = int(horas_str) if str(horas_str).isdigit() else 0
                        
                        relacion = InvestigadorGrupo(
                            investigador_id=investigador_db.id,
                            grupo_id=grupo_db.id,
                            rol=integrante.get("vinculacion"),
                            horas_dedicacion=horas,
                            estado_en_grupo=es_activo
                        )
                        session.add(relacion)
                        session.commit()
                        
        print("\n¡Carga finalizada con éxito! Los datos fueron insertados.")

if __name__ == "__main__":
    cargar_datos_iniciales()
