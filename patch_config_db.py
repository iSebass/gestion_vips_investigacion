from database import engine
from sqlmodel import SQLModel
import models # Asegura que todos los modelos están cargados

print("Creando nuevas tablas...")
SQLModel.metadata.create_all(engine)
print("Tablas creadas exitosamente.")
