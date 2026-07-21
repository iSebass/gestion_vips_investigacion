from sqlmodel import Session, select, text
from database import engine
from models import Investigador, GrupoInvestigacion, InvestigadorGrupo, Institucion
import json
import glob
import os

def sync():
    with Session(engine) as session:
        # Get UCEVA institution ID
        uceva = session.exec(select(Institucion).where(Institucion.nombre == "UCEVA - Unidad Central del Valle del Cauca")).first()
        if not uceva:
            print("No se encontró la institución UCEVA en la base de datos.")
            return

        print(f"Limpiando institucion_id (marcando todos como externos)...")
        # Marcar todos como externos (institucion_id = NULL)
        session.execute(text("UPDATE investigadores SET institucion_id = NULL"))
        
        print("Limpiando vinculaciones de grupos actuales...")
        # Vaciar tabla intermedia de investigadores_grupos para reconstruirla fiel a los JSON
        session.execute(text("DELETE FROM investigadores_grupos"))

        # Recuperar nombres de los grupos de grupos_uceva.json
        grupos_dict = {}
        try:
            with open("informacion_grupos_uceva/grupos_uceva.json", encoding="utf-8") as f:
                grupos_data = json.load(f)
                for g in grupos_data:
                    grupos_dict[g["codigo_grupo"]] = g["nombre_grupo"]
        except Exception:
            pass
        
        # Procesar todos los archivos COL*.json
        files = glob.glob("informacion_grupos_uceva/COL*.json")
        for file in files:
            codigo = os.path.basename(file).split(".")[0]
            nombre_grupo = grupos_dict.get(codigo, codigo)
            
            # Buscar o crear el grupo
            db_grupo = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo)).first()
            if not db_grupo:
                db_grupo = GrupoInvestigacion(codigo_grupo=codigo, nombre=nombre_grupo)
                session.add(db_grupo)
                session.commit()
                session.refresh(db_grupo)
            
            # Procesar integrantes
            with open(file, encoding="utf-8") as json_file:
                data = json.load(json_file)
                integrantes = data.get("integrantes", [])
                
                for integrante in integrantes:
                    nombre = integrante.get("nombre", "").strip()
                    link_cvlac = integrante.get("link_cvlac", "").strip()
                    estado = integrante.get("estado", "").lower() == "activo"
                    vinculacion = integrante.get("vinculacion", "")
                    periodo = integrante.get("periodo_vinculacion", "")
                    fecha_inicio = None
                    fecha_fin = None
                    if periodo:
                        parts = [p.strip() for p in periodo.split("-")]
                        if len(parts) >= 1:
                            fecha_inicio = parts[0]
                        if len(parts) >= 2:
                            fecha_fin = parts[1] if parts[1].lower() != "actual" else None
                    
                    horas_dedicacion = None
                    try:
                        horas_dedicacion = int(integrante.get("horas_dedicacion", "0"))
                    except:
                        pass
                    
                    # Buscar investigador por link (más seguro) o por nombre exacto
                    db_investigador = None
                    if link_cvlac:
                        db_investigador = session.exec(select(Investigador).where(Investigador.link_cvlac == link_cvlac)).first()
                    
                    if not db_investigador and nombre:
                        # Fallback por nombre ignorando mayúsculas
                        investigadores_nombre = session.exec(select(Investigador).where(Investigador.nombres.ilike(f"%{nombre}%") | Investigador.apellidos.ilike(f"%{nombre}%"))).all()
                        for inv in investigadores_nombre:
                            full_name = f"{inv.nombres} {inv.apellidos}".lower()
                            if nombre.lower() in full_name:
                                db_investigador = inv
                                break
                    
                    if not db_investigador:
                        # Si a pesar de todo no existe, crearlo
                        db_investigador = Investigador(
                            nombres=nombre,
                            apellidos="",
                            link_cvlac=link_cvlac if link_cvlac else None,
                            categoria=integrante.get("categoria_investigador"),
                            estado=True
                        )
                        session.add(db_investigador)
                        session.commit()
                        session.refresh(db_investigador)
                    
                    # Marcar como Propio (UCEVA)
                    db_investigador.institucion_id = uceva.id
                    session.add(db_investigador)
                    
                    # Crear el vínculo Grupo <-> Investigador
                    link = InvestigadorGrupo(
                        investigador_id=db_investigador.id,
                        grupo_id=db_grupo.id,
                        rol=vinculacion,
                        horas_dedicacion=horas_dedicacion,
                        estado_en_grupo=estado,
                        fecha_inicio=fecha_inicio,
                        fecha_fin=fecha_fin
                    )
                    session.add(link)
                    
        session.commit()
        print("Sincronización completada exitosamente.")

if __name__ == "__main__":
    sync()
