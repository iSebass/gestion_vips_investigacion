from sqlmodel import Session, select
from database import engine
from models import Investigador, AutorProducto, ProductoBase, Tipologia, Subtipologia
from sqlalchemy.orm import selectinload
from schemas import InvestigadorDashboardResponse, InvestigadorRead, ProductoRead, TipologiaStatsRead, ProduccionAnoRead
from datetime import datetime

def test_dashboard():
    with Session(engine) as session:
        investigador_id = 33
        db_autores = session.exec(select(AutorProducto).where(AutorProducto.investigador_id == investigador_id)).all()
        producto_ids = [ap.producto_id for ap in db_autores]
        
        db_productos = []
        if producto_ids:
            db_productos = session.exec(
                select(ProductoBase)
                .where(ProductoBase.id.in_(producto_ids))
                .options(selectinload(ProductoBase.subtipologia).selectinload(Subtipologia.tipologia))
            ).all()

        for p in db_productos:
            try:
                ProductoRead(
                    id=p.id,
                    titulo=p.titulo,
                    fecha_publicacion=p.fecha_publicacion,
                    url_soporte=p.url_soporte,
                    subtipologia_id=p.subtipologia_id,
                    estado="Registrado",
                    fecha_registro=datetime.now(),
                    tipologia="Test",
                    subtipologia="Test"
                )
            except Exception as e:
                print(f"Error for product {p.id}: {e}")
                return

        print("Success mapping all products.")

if __name__ == "__main__":
    test_dashboard()
