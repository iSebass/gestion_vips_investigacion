from database import get_session
from models import ProductoBase, PascProducto, Subtipologia, Tipologia

def check_db():
    db = next(get_session())
    
    # Check tipologias
    pasc = db.query(Tipologia).filter(Tipologia.codigo == 'PASC').first()
    if pasc:
        print(f"PASC Tipologia found: {pasc.nombre}")
        subtipologias = db.query(Subtipologia).filter(Subtipologia.tipologia_id == pasc.id).all()
        print(f"Total Subtipologias under PASC: {len(subtipologias)}")
        for sub in subtipologias:
            print(f" - {sub.nombre}")
            
    # Check productos
    pasc_productos = db.query(PascProducto).all()
    print(f"Total PascProductos: {len(pasc_productos)}")
    if pasc_productos:
        print("Sample PascProducto:")
        sample = pasc_productos[0]
        producto = db.query(ProductoBase).filter(ProductoBase.id == sample.producto_id).first()
        print(f" - Titulo: {producto.titulo}")
        print(f" - Pais: {sample.pais}")
        print(f" - Mes: {sample.mes}")
        print(f" - Medio Verificacion: {sample.medio_verificacion}")

if __name__ == '__main__':
    check_db()
