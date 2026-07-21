from sqlmodel import Session, text
from database import engine

def clean():
    with Session(engine) as session:
        session.exec(text("DELETE FROM proyectos_investigadores"))
        session.exec(text("DELETE FROM entregables WHERE proyecto_id IS NOT NULL"))
        session.exec(text("DELETE FROM proyectos_internos"))
        session.exec(text("DELETE FROM convocatorias"))
        session.commit()
        print("Todas las convocatorias y sus dependencias han sido eliminadas con éxito.")

if __name__ == "__main__":
    clean()
