import sqlite3
import sqlalchemy
from database import engine, init_db

def patch():
    with engine.connect() as conn:
        # Create convocatorias table
        conn.execute(sqlalchemy.text("""
        CREATE TABLE IF NOT EXISTS convocatorias (
            id SERIAL PRIMARY KEY,
            nombre VARCHAR NOT NULL,
            anio INTEGER NOT NULL,
            activa BOOLEAN NOT NULL
        );
        """))
        
        # Insert a default Convocatoria so foreign keys don't break
        conn.execute(sqlalchemy.text("""
        INSERT INTO convocatorias (id, nombre, anio, activa) 
        VALUES (1, 'Convocatoria General (Migrada)', 2024, true)
        ON CONFLICT (id) DO NOTHING;
        """))
        
        # Alter proyectos_internos
        try:
            conn.execute(sqlalchemy.text("ALTER TABLE proyectos_internos DROP COLUMN tipo;"))
        except Exception as e:
            print("tipo column might be dropped already:", e)
            
        try:
            conn.execute(sqlalchemy.text("ALTER TABLE proyectos_internos ADD COLUMN convocatoria_id INTEGER DEFAULT 1 REFERENCES convocatorias(id);"))
        except Exception as e:
            print("convocatoria_id column might be added already:", e)
            
        conn.commit()

if __name__ == "__main__":
    patch()
    print("Patch applied")
