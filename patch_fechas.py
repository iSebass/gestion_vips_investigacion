import sqlalchemy
from sqlmodel import create_engine

DATABASE_URI = "postgresql://postgres.zvknwqhtmgtdlblrtfmp:L3VCN6%2Cwrumn%2B%24k@aws-1-us-east-1.pooler.supabase.com:5432/postgres"

def apply_patch():
    engine = create_engine(DATABASE_URI)
    
    print("Modifying entregables table...")
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE entregables DROP COLUMN IF EXISTS fecha_pactada;"))
    except Exception as e:
        print(f"Error dropping fecha_pactada: {e}")
        
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE entregables ADD COLUMN IF NOT EXISTS fecha_inicio VARCHAR;"))
    except Exception as e:
        print(f"Error adding fecha_inicio to entregables: {e}")
        
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE entregables ADD COLUMN IF NOT EXISTS fecha_entrega VARCHAR;"))
    except Exception as e:
        print(f"Error adding fecha_entrega to entregables: {e}")

    print("Modifying convocatorias table...")
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE convocatorias ADD COLUMN IF NOT EXISTS fecha_inicio VARCHAR;"))
    except Exception as e:
        print(f"Error adding fecha_inicio to convocatorias: {e}")

    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE convocatorias ADD COLUMN IF NOT EXISTS fecha_fin VARCHAR;"))
    except Exception as e:
        print(f"Error adding fecha_fin to convocatorias: {e}")
            
    print("Patch applied successfully.")

if __name__ == "__main__":
    apply_patch()
