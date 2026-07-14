from sqlmodel import SQLModel
from database import engine
# Importamos todo desde models para asegurarnos de que SQLAlchemy conoce todas las tablas
import models

print("Eliminando tablas antiguas...")
SQLModel.metadata.drop_all(engine)

print("Creando tablas con la nueva estructura (correo_institucional opcional)...")
SQLModel.metadata.create_all(engine)

print("¡Listo! Base de datos reiniciada.")
