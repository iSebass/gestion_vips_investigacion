from typing import Optional, List, Dict, Any
from sqlmodel import Field, SQLModel, Relationship
from sqlalchemy import Column, JSON

# ==========================================
# 1. TABLA INTERMEDIA (HISTORIAL DE VINCULACIÓN)
# ==========================================
class InvestigadorGrupo(SQLModel, table=True):
    __tablename__ = "investigadores_grupos"
    
    investigador_id: int = Field(default=None, foreign_key="investigadores.id", primary_key=True)
    grupo_id: int = Field(default=None, foreign_key="grupos_investigacion.id", primary_key=True)
    
    rol: Optional[str] = Field(default=None)
    horas_dedicacion: Optional[int] = Field(default=None)
    estado_en_grupo: bool = Field(default=True, description="Indica si actualmente está activo en este grupo")


# ==========================================
# 2. INSTITUCIÓN (CATÁLOGO DE UBICACIÓN)
# ==========================================
class Institucion(SQLModel, table=True):
    __tablename__ = "instituciones"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str = Field(unique=True, index=True)
    pais: Optional[str] = Field(default=None)
    departamento: Optional[str] = Field(default=None)
    ciudad: Optional[str] = Field(default=None)
    
    investigadores: List["Investigador"] = Relationship(back_populates="institucion")


# ==========================================
# 3. PERFIL BASE (INVESTIGADOR)
# ==========================================
class Investigador(SQLModel, table=True):
    __tablename__ = "investigadores"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombres: str
    apellidos: str
    categoria: Optional[str] = Field(default=None, description="Categoría Minciencias del investigador")
    tipo_vinculacion_ie: Optional[str] = Field(default=None, description="Ej: Tiempo Completo, Ad Honorem")
    estado: bool = Field(default=True, description="Estado general del investigador en el sistema")
    link_cvlac: Optional[str] = Field(default=None)
    
    institucion_id: Optional[int] = Field(default=None, foreign_key="instituciones.id")
    institucion: Optional[Institucion] = Relationship(back_populates="investigadores")
    
    grupos: List["GrupoInvestigacion"] = Relationship(
        back_populates="investigadores",
        link_model=InvestigadorGrupo
    )


# ==========================================
# 4. GRUPO DE INVESTIGACIÓN
# ==========================================
class GrupoInvestigacion(SQLModel, table=True):
    __tablename__ = "grupos_investigacion"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    codigo_grupo: str = Field(unique=True, index=True)
    nombre: str
    categoria: Optional[str] = Field(default=None, description="Categoría Minciencias del grupo (A1, A, B, C, Reconocido)")
    convocatoria: Optional[str] = Field(default=None, description="Convocatoria Minciencias a la que pertenece el grupo")
    url_minciencias: Optional[str] = Field(default=None)
    lineas_de_investigacion: Optional[List[str]] = Field(default=[], sa_column=Column(JSON))
    
    investigadores: List[Investigador] = Relationship(
        back_populates="grupos",
        link_model=InvestigadorGrupo
    )

# ==========================================
# FASE 2: TIPOLOGÍAS Y SUBTIPOLOGÍAS
# ==========================================

class Tipologia(SQLModel, table=True):
    __tablename__ = "tipologias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    codigo: str = Field(unique=True, index=True, description="Ej: GNC, FRH, ASC")
    nombre: str = Field(description="Ej: Generación de Nuevo Conocimiento")
    
    subtipologias: List["Subtipologia"] = Relationship(back_populates="tipologia")


class Subtipologia(SQLModel, table=True):
    __tablename__ = "subtipologias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str = Field(description="Ej: Artículos de investigación")
    
    tipologia_id: int = Field(default=None, foreign_key="tipologias.id")
    tipologia: Optional[Tipologia] = Relationship(back_populates="subtipologias")

# ==========================================
# 3. TABLA BASE DE PRODUCTOS (Transversal)
# ==========================================
class ProductoBase(SQLModel, table=True):
    __tablename__ = "productos"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    titulo: str = Field(description="Título del Producto")
    fecha_publicacion: Optional[str] = Field(default=None, description="Año o fecha YYYY")
    nombre_proyecto_interno: Optional[str] = Field(default=None)
    url_soporte: Optional[str] = Field(default=None, description="Enlace público Drive")
    
    subtipologia_id: Optional[int] = Field(default=None, foreign_key="subtipologias.id")
    subtipologia: Optional[Subtipologia] = Relationship()

    # Relación inversa a Entregable
    entregable: Optional["Entregable"] = Relationship(
        back_populates="producto",
        sa_relationship_kwargs={"uselist": False}
    )

# ==========================================
# 3.5 TABLA INTERMEDIA GRUPOS X PRODUCTO
# ==========================================
class GrupoProducto(SQLModel, table=True):
    __tablename__ = "grupos_productos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    grupo_id: int = Field(foreign_key="grupos_investigacion.id", primary_key=True)

# ==========================================
# 4. TABLA INTERMEDIA AUTORES X PRODUCTO
# ==========================================
class AutorProducto(SQLModel, table=True):
    __tablename__ = "autores_productos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    investigador_id: int = Field(foreign_key="investigadores.id", primary_key=True)
    
    rol_autoria: Optional[str] = Field(default=None, description="Ej: Principal, Coautor")

# ==========================================
# FASE 2: GNC - TABLAS ESPECÍFICAS
# ==========================================
class GncArticulo(SQLModel, table=True):
    __tablename__ = "gnc_articulos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    revista_nombre: str
    revista_issn: str
    categoria_publindex: str = Field(description="A1, A2, B, C, N/A")
    categoria_sjr: Optional[str] = Field(default=None, description="Q1, Q2, Q3, Q4, N/A")
    cuartil_jcr: Optional[str] = Field(default=None, description="Q1, Q2, Q3, Q4, N/A")
    fuente_categorizacion: Optional[str] = Field(default=None)
    doi_url: Optional[str] = Field(default=None)

class GncLibro(SQLModel, table=True):
    __tablename__ = "gnc_libros"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    sello_editorial: str
    isbn: str
    categoria: Optional[str] = Field(default=None, description="A1, A2, B, C, N/A")
    url_libro: Optional[str] = Field(default=None)

class GncCapitulo(SQLModel, table=True):
    __tablename__ = "gnc_capitulos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    nombre_libro_editorial: str
    isbn_mayor: str
    url_capitulo: Optional[str] = Field(default=None)


# ==========================================
# FASE 3: FRH - TABLAS ESPECÍFICAS
# ==========================================
class FrhTrabajoGrado(SQLModel, table=True):
    __tablename__ = "frh_trabajos_grado"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    institucion_nombre: str = Field(description="Institución donde se dirigió el trabajo")

# ==========================================
# FASE 3: DTeI - TABLAS ESPECÍFICAS
# ==========================================
class DteiProducto(SQLModel, table=True):
    __tablename__ = "dtei_productos"

    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    
    pais: Optional[str] = Field(default=None)
    disponibilidad: Optional[str] = Field(default=None)
    institucion_financiadora: Optional[str] = Field(default=None)
    nombre_comercial: Optional[str] = Field(default=None)
    sitio_web: Optional[str] = Field(default=None)
    soporte_textual: Optional[str] = Field(default=None)

# ==========================================
# FASE 4: PASC - TABLAS ESPECÍFICAS
# ==========================================
class PascProducto(SQLModel, table=True):
    __tablename__ = "pasc_productos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    
    pais: Optional[str] = Field(default=None)
    mes: Optional[str] = Field(default=None)
    medio_verificacion: Optional[str] = Field(default=None)
    tipo_formato: Optional[str] = Field(default=None)
    tipo_licencia: Optional[str] = Field(default=None)
    soporte_textual_complementario: Optional[str] = Field(default=None)

# ==========================================
# FASE 5: DP - TABLAS ESPECÍFICAS
# ==========================================
class DpProducto(SQLModel, table=True):
    __tablename__ = "dp_productos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    
    pais: Optional[str] = Field(default=None)
    ciudad: Optional[str] = Field(default=None)
    idioma: Optional[str] = Field(default=None)
    mes: Optional[str] = Field(default=None)
    disponibilidad: Optional[str] = Field(default=None)
    medio_divulgacion: Optional[str] = Field(default=None)
    medio_circulacion: Optional[str] = Field(default=None)
    medio_verificacion: Optional[str] = Field(default=None)
    sitio_web: Optional[str] = Field(default=None)
    instituciones_participantes: Optional[str] = Field(default=None)
    ambito: Optional[str] = Field(default=None)
    soporte_textual_complementario: Optional[str] = Field(default=None)
    doi: Optional[str] = Field(default=None)
    isbn: Optional[str] = Field(default=None)

# ==========================================
# FASE 5.1: DP - EVENTOS CIENTÍFICOS
# ==========================================
class DpEventoCientifico(SQLModel, table=True):
    __tablename__ = "dp_eventos_cientificos"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    
    pais: Optional[str] = Field(default=None)
    ciudad: Optional[str] = Field(default=None)
    idioma: Optional[str] = Field(default=None)
    mes: Optional[str] = Field(default=None)
    disponibilidad: Optional[str] = Field(default=None)
    medio_divulgacion: Optional[str] = Field(default=None)
    medio_circulacion: Optional[str] = Field(default=None)
    medio_verificacion: Optional[str] = Field(default=None)
    sitio_web: Optional[str] = Field(default=None)
    instituciones_participantes: Optional[str] = Field(default=None)
    ambito: Optional[str] = Field(default=None)
    soporte_textual_complementario: Optional[str] = Field(default=None)
    doi: Optional[str] = Field(default=None)
    isbn: Optional[str] = Field(default=None)

# ==========================================
# FASE 6: GESTIÓN INTERNA (CONVOCATORIAS Y ENTREGABLES)
# ==========================================
class ConvocatoriaBase(SQLModel, table=True):
    __tablename__ = "convocatorias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str = Field(description="Ej: Convocatoria Interna de Semilleros")
    anio: int = Field(description="Ej: 2023")
    activa: bool = Field(default=True)

    proyectos: List["ProyectoInterno"] = Relationship(back_populates="convocatoria")

class ProyectoInterno(SQLModel, table=True):
    __tablename__ = "proyectos_internos"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    radicado: str = Field(unique=True, index=True)
    nombre_proyecto: str
    fecha_apertura: Optional[str] = Field(default=None)
    
    convocatoria_id: int = Field(default=1, foreign_key="convocatorias.id")
    
    convocatoria: Optional[ConvocatoriaBase] = Relationship(back_populates="proyectos")
    entregables: List["Entregable"] = Relationship(back_populates="proyecto")

class Entregable(SQLModel, table=True):
    __tablename__ = "entregables"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    proyecto_id: int = Field(foreign_key="proyectos_internos.id")
    descripcion: str
    fecha_pactada: Optional[str] = Field(default=None)
    estado: str = Field(default="Pendiente", description="Pendiente, Entregado, Vencido")
    
    producto_id: Optional[int] = Field(default=None, foreign_key="productos.id")
    
    proyecto: Optional[ProyectoInterno] = Relationship(back_populates="entregables")
    producto: Optional[ProductoBase] = Relationship(back_populates="entregable")
