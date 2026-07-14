import os
import json
from sqlmodel import Session, select
from database import engine
from models import GrupoInvestigacion

JSON_FOLDER = "informacion_grupos_uceva"

def update():
    with Session(engine) as session:
        # Update url_minciencias
        master_file = os.path.join(JSON_FOLDER, "grupos_uceva.json")
        if os.path.exists(master_file):
            with open(master_file, 'r', encoding='utf-8') as f:
                grupos_maestros = json.load(f)
                
            for grupo_data in grupos_maestros:
                codigo = grupo_data.get("codigo_grupo")
                grupo = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_grupo == codigo)).first()
                if grupo:
                    grupo.url_minciencias = grupo_data.get("url_gruplac")
                    session.add(grupo)
            session.commit()
            
        # Update lineas_de_investigacion
        for filename in os.listdir(JSON_FOLDER):
            if filename.startswith("COL") and filename.endswith(".json"):
                codigo = filename.replace(".json", "")
                with open(os.path.join(JSON_FOLDER, filename), 'r', encoding='utf-8') as f:
                    detalle = json.load(f)
                    lineas = detalle.get("lineas_de_investigacion", [])
                    
                    grupo = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.codigo_col == codigo)).first()
                    if grupo:
                        grupo.lineas_de_investigacion = lineas
                        session.add(grupo)
        session.commit()
        print("Grupos actualizados correctamente.")

if __name__ == "__main__":
    update()
