from database import engine
from sqlmodel import Session, text, SQLModel
import models

def migrate():
    # Create the new table
    print("Creando tabla grupos_productos...")
    SQLModel.metadata.create_all(engine)
    
    with engine.connect() as conn:
        print("Migrando datos de productos.grupo_id a grupos_productos...")
        try:
            # First insert data
            conn.execute(text("""
                INSERT INTO grupos_productos (producto_id, grupo_id)
                SELECT id, grupo_id FROM productos WHERE grupo_id IS NOT NULL
                ON CONFLICT DO NOTHING;
            """))
            print("Datos migrados exitosamente.")
            
            # Then drop column
            print("Eliminando columna grupo_id de productos...")
            conn.execute(text("ALTER TABLE productos DROP COLUMN grupo_id;"))
            print("Columna eliminada.")
            
            conn.commit()
        except Exception as e:
            print("Error durante la migracion:", e)

if __name__ == "__main__":
    migrate()
