from database import engine
from sqlmodel import SQLModel
# Import the new model so SQLModel knows about it
import models

def update_db():
    print("Creando tablas nuevas en la base de datos...")
    SQLModel.metadata.create_all(engine)
    print("¡Tablas creadas exitosamente!")

if __name__ == "__main__":
    update_db()
