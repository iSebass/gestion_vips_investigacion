from sqlmodel import SQLModel, create_engine, Session
from fastapi import Depends
from typing import Annotated

# URI de Supabase proporcionado en main.py (Asegúrate de usar variables de entorno en producción)
DATABASE_URI = "postgresql://postgres.zvknwqhtmgtdlblrtfmp:L3VCN6%2Cwrumn%2B%24k@aws-1-us-east-1.pooler.supabase.com:5432/postgres"

# Motor de conexión a la base de datos
engine = create_engine(DATABASE_URI, echo=True)

def init_db():
    # Esta función crea las tablas en Supabase si no existen (Basado en models.py)
    # ATENCIÓN: Solo crear tablas aquí si estás en desarrollo. En prod usa Alembic.
    SQLModel.metadata.create_all(engine)

def get_session():
    # Dependencia de FastAPI para obtener la sesión de base de datos en cada petición
    with Session(engine) as session:
        yield session

# Inyección de dependencia útil para usar en las rutas de FastAPI
SessionDep = Annotated[Session, Depends(get_session)]
