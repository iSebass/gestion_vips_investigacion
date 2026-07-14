from sqlmodel import Session, select, func
from database import engine
from models import Investigador, GrupoInvestigacion

with Session(engine) as session:
    # Count total researchers
    total_investigadores = session.scalar(select(func.count(Investigador.id)))
    print(f"Total researchers in DB (investigadores table): {total_investigadores}")
    
    # Let's see if we can do a quick raw query to get counts per group
    from sqlmodel import text
    try:
        res = session.exec(text("SELECT g.nombre, COUNT(i.id) FROM grupos_investigacion g JOIN investigadores_grupos gi ON g.id = gi.grupo_id JOIN investigadores i ON i.id = gi.investigador_id GROUP BY g.nombre"))
        print("\nCounts by group in DB:")
        for row in res:
            print(f"{row[0]}: {row[1]}")
    except Exception as e:
        print("Could not group by group (maybe schema is different):", e)
