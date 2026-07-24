import re
import sqlalchemy
from sqlmodel import create_engine

# 1. Update main.py
with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

content = re.sub(r'\s*fecha_apertura=[\w\.]+,?\s*\n', '\n', content)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)

print("main.py updated")

# 2. Update Database
DATABASE_URI = "postgresql://postgres.zvknwqhtmgtdlblrtfmp:L3VCN6%2Cwrumn%2B%24k@aws-1-us-east-1.pooler.supabase.com:5432/postgres"

def apply_patch():
    engine = create_engine(DATABASE_URI)
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("ALTER TABLE proyectos_internos DROP COLUMN IF EXISTS fecha_apertura;"))
        print("Database updated")
    except Exception as e:
        print(f"Error updating DB: {e}")

if __name__ == "__main__":
    apply_patch()
