import sys

# --- 1. PATCH schemas.py ---
schemas_code = """

# ==========================================
# SCHEMAS: REPORTES Y DASHBOARD
# ==========================================
class KPIsRead(BaseModel):
    total_proyectos: int
    total_productos: int
    presupuesto_global: float
    total_investigadores: int

class AgrupacionRead(BaseModel):
    nombre: str
    cantidad: int

class DashboardReportRead(BaseModel):
    kpis: KPIsRead
    proyectos_por_facultad: list[AgrupacionRead]
    productos_por_tipologia: list[AgrupacionRead]
"""

with open("schemas.py", "a", encoding="utf-8") as f:
    f.write(schemas_code)

print("schemas.py patched successfully")

# --- 2. PATCH main.py ---
main_code = """

# ==========================================
# ENDPOINTS: REPORTES
# ==========================================
from sqlalchemy import func
from schemas import DashboardReportRead, KPIsRead, AgrupacionRead
from models import ProyectoInterno, ProductoBase, ProyectoInvestigador, Investigador

@app.get("/api/reportes/dashboard", response_model=DashboardReportRead, tags=["Reportes"])
def obtener_dashboard(session: SessionDep):
    # 1. KPIs
    total_proyectos = session.exec(select(func.count(ProyectoInterno.id))).first() or 0
    total_productos = session.exec(select(func.count(ProductoBase.id))).first() or 0
    
    presupuesto_result = session.exec(select(func.sum(ProyectoInterno.presupuesto_total))).first()
    presupuesto_global = float(presupuesto_result) if presupuesto_result else 0.0
    
    # Contar investigadores únicos vinculados a proyectos
    total_investigadores = session.exec(select(func.count(func.distinct(ProyectoInvestigador.investigador_id)))).first() or 0
    
    kpis = KPIsRead(
        total_proyectos=total_proyectos,
        total_productos=total_productos,
        presupuesto_global=presupuesto_global,
        total_investigadores=total_investigadores
    )
    
    # 2. Proyectos por Facultad
    query_facultad = select(
        ProyectoInterno.facultad_lider, 
        func.count(ProyectoInterno.id)
    ).group_by(ProyectoInterno.facultad_lider)
    
    res_facultad = session.exec(query_facultad).all()
    proyectos_por_facultad = []
    for fac, cant in res_facultad:
        proyectos_por_facultad.append(AgrupacionRead(
            nombre=fac if fac else "No definida", 
            cantidad=cant
        ))
        
    # 3. Productos por Tipología
    query_tipologia = select(
        ProductoBase.tipo,
        func.count(ProductoBase.id)
    ).group_by(ProductoBase.tipo)
    
    res_tipologia = session.exec(query_tipologia).all()
    productos_por_tipologia = []
    for tipo, cant in res_tipologia:
        productos_por_tipologia.append(AgrupacionRead(
            nombre=tipo if tipo else "No definida",
            cantidad=cant
        ))
        
    return DashboardReportRead(
        kpis=kpis,
        proyectos_por_facultad=proyectos_por_facultad,
        productos_por_tipologia=productos_por_tipologia
    )
"""

with open("main.py", "a", encoding="utf-8") as f:
    f.write(main_code)

print("main.py patched successfully")
