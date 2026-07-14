from database import engine
from sqlmodel import Session, select, text
from models import Institucion

def clean():
    with Session(engine) as session:
        session.execute(text("DELETE FROM autores_productos"))
        session.execute(text("DELETE FROM productos_base"))
        
        uceva = session.exec(select(Institucion).where(Institucion.nombre == "UCEVA - Unidad Central del Valle del Cauca")).first()
        if uceva:
            session.execute(text(f"DELETE FROM investigadores WHERE institucion_id != {uceva.id}"))
            session.execute(text(f"DELETE FROM instituciones WHERE id != {uceva.id}"))
            
        session.commit()
        print("Limpieza completada")

if __name__ == "__main__":
    clean()
