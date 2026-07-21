from sqlmodel import SQLModel
from database import engine
from models import GrupoFacultad

def apply_migrations():
    print("Creando tabla grupos_facultades...")
    SQLModel.metadata.create_all(engine, tables=[GrupoFacultad.__table__])
    print("Migración completada exitosamente.")

if __name__ == "__main__":
    apply_migrations()
