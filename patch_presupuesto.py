from sqlalchemy import text
from database import engine

def patch_db():
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE productos ADD COLUMN presupuesto_ejecutado FLOAT DEFAULT 0.0"))
            conn.commit()
            print("Successfully added presupuesto_ejecutado to productos.")
    except Exception as e:
        print(f"Error patching database or column already exists: {e}")

if __name__ == "__main__":
    patch_db()
