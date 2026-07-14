import sys

append_content = """
from datetime import date, datetime

# ==========================================
# MÓDULO DE PROYECTOS Y SEGUIMIENTO
# ==========================================

class ConvocatoriaProyecto(SQLModel, table=True):
    __tablename__ = "convocatorias_proyectos"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre_proyecto: str
    anio_apertura: int
    fecha_cierre: Optional[date] = Field(default=None)
    origen_fondos: Optional[str] = Field(default=None)
    
    # Relación: Una convocatoria tiene muchos entregables
    entregables: List["EntregableEsperado"] = Relationship(back_populates="convocatoria")
    # Relación: Una convocatoria genera muchos productos
    productos: List["ProductoBase"] = Relationship(back_populates="convocatoria")


class EntregableEsperado(SQLModel, table=True):
    __tablename__ = "entregables_esperados"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    convocatoria_id: Optional[int] = Field(default=None, foreign_key="convocatorias_proyectos.id")
    descripcion_compromiso: str
    fecha_vencimiento: Optional[date] = Field(default=None)
    estado_cumplimiento: str = Field(default="Pendiente")
    
    convocatoria: Optional[ConvocatoriaProyecto] = Relationship(back_populates="entregables")
    
    # Relación N:M con Productos que satisfacen este entregable
    productos_asociados: List["ProductoBase"] = Relationship(
        back_populates="entregables_asociados",
        link_model="EntregableProductoLink"
    )


# ==========================================
# TABLAS INTERMEDIAS PARA PRODUCCIÓN
# ==========================================

class AutorProductoLink(SQLModel, table=True):
    __tablename__ = "autores_productos"
    
    producto_id: int = Field(default=None, foreign_key="productos_base.id", primary_key=True)
    investigador_id: int = Field(default=None, foreign_key="investigadores.id", primary_key=True)
    rol_autor: Optional[str] = Field(default=None)


class EntregableProductoLink(SQLModel, table=True):
    __tablename__ = "entregables_productos"
    
    entregable_id: int = Field(default=None, foreign_key="entregables_esperados.id", primary_key=True)
    producto_id: int = Field(default=None, foreign_key="productos_base.id", primary_key=True)


# ==========================================
# MÓDULO DE PRODUCCIÓN (HÍBRIDO JSONB)
# ==========================================

class ProductoBase(SQLModel, table=True):
    __tablename__ = "productos_base"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    titulo: str
    tipologia: str = Field(index=True) # Ej: PASC, GNC, FRH, DP, DTEI
    subtipologia: Optional[str] = Field(default=None)
    
    # Referencias foráneas
    convocatoria_id: Optional[int] = Field(default=None, foreign_key="convocatorias_proyectos.id")
    grupo_id: Optional[int] = Field(default=None, foreign_key="grupos_investigacion.id")
    facultad_id: Optional[int] = Field(default=None, foreign_key="facultades.id")
    programa_id: Optional[int] = Field(default=None, foreign_key="programas.id")
    pais: Optional[str] = Field(default=None)
    
    # Archivos: Enfoque Híbrido, guardamos solo URL
    url_soporte: Optional[str] = Field(default=None, description="Enlace al Drive del PDF de soporte")
    estado: str = Field(default="Registrado")
    
    # METADATA ESPECÍFICA DE LA TIPOLOGÍA
    metadata_json: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))
    
    # Relaciones
    convocatoria: Optional[ConvocatoriaProyecto] = Relationship(back_populates="productos")
    
    autores: List["Investigador"] = Relationship(
        link_model=AutorProductoLink
    )
    
    entregables_asociados: List["EntregableEsperado"] = Relationship(
        back_populates="productos_asociados",
        link_model=EntregableProductoLink
    )
"""

with open("models.py", "a", encoding="utf-8") as f:
    f.write(append_content)
print("Models appended successfully.")
