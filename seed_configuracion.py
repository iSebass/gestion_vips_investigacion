from database import engine
from sqlmodel import Session
from models import ConfiguracionSistema
from sqlalchemy.exc import IntegrityError

def seed_config():
    with Session(engine) as session:
        configs = [
            ConfiguracionSistema(
                clave="drive_root_folder_id",
                valor="17msgBoaY49P_2SmocCwmKnu14OfxZuAZ", # ID temporal, el admin lo cambiará
                descripcion="ID de la carpeta o Unidad Compartida raíz en Google Drive"
            ),
            ConfiguracionSistema(
                clave="drive_folder_template",
                valor="{tipologia}/{anio}",
                descripcion="Plantilla para subcarpetas. Variables disponibles: {tipologia}, {anio}"
            )
        ]
        
        for config in configs:
            try:
                session.add(config)
                session.commit()
                print(f"Configuración '{config.clave}' añadida exitosamente.")
            except IntegrityError:
                session.rollback()
                print(f"La configuración '{config.clave}' ya existe en la base de datos.")

if __name__ == "__main__":
    seed_config()
