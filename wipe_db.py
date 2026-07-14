from database import engine
from sqlalchemy import text

def drop_all():
    with engine.begin() as conn:
        try:
            conn.execute(text("DROP SCHEMA public CASCADE;"))
            conn.execute(text("CREATE SCHEMA public;"))
            conn.execute(text("GRANT ALL ON SCHEMA public TO postgres;"))
            conn.execute(text("GRANT ALL ON SCHEMA public TO public;"))
            print("Base de datos completamente en blanco.")
        except Exception as e:
            print(f"Error dropping schema: {e}")

if __name__ == "__main__":
    drop_all()
