from database import init_db
from models import * # Asegurarse de que SQLModel registre todas las clases

if __name__ == "__main__":
    print("Iniciando la creación de tablas en Supabase...")
    init_db()
    print("¡Tablas creadas exitosamente!")
