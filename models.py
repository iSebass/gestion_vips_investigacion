from typing import Optional, List, Dict, Any
from sqlmodel import Field, SQLModel, Relationship
from sqlalchemy import Column, JSON

# ==========================================
# 1. TABLA INTERMEDIA (HISTORIAL DE VINCULACIÃ“N)
# ==========================================
class InvestigadorGrupo(SQLModel, table=True):
    __tablename__ = "investigadores_grupos"
    
    investigador_id: int = Field(default=None, foreign_key="investigadores.id", primary_key=True)
    grupo_id: int = Field(default=None, foreign_key="grupos_investigacion.id", primary_key=True)
    
    rol: Optional[str] = Field(default=None)
    horas_dedicacion: Optional[int] = Field(default=None)
    estado_en_grupo: bool = Field(default=True, description="Indica si actualmente estÃ¡ activo en este grupo")
    fecha_inicio: Optional[str] = Field(default=None)
    fecha_fin: Optional[str] = Field(default=None)


# ==========================================
# 2. INSTITUCIÃ“N (CATÃLOGO DE UBICACIÃ“N)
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
    categoria: Optional[str] = Field(default=None, description="CategorÃ­a Minciencias del investigador")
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
# 4. GRUPO DE INVESTIGACIÃ“N
# ==========================================
class GrupoFacultad(SQLModel, table=True):
    __tablename__ = "grupos_facultades"
    
    grupo_id: int = Field(default=None, foreign_key="grupos_investigacion.id", primary_key=True)
    facultad_id: int = Field(default=None, foreign_key="facultades.id", primary_key=True)
class GrupoInvestigacion(SQLModel, table=True):
    __tablename__ = "grupos_investigacion"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    codigo_grupo: str = Field(unique=True, index=True)
    nombre: str
    categoria: Optional[str] = Field(default=None, description="CategorÃ­a Minciencias del grupo (A1, A, B, C, Reconocido)")
    convocatoria: Optional[str] = Field(default=None, description="Convocatoria Minciencias a la que pertenece el grupo")
    url_minciencias: Optional[str] = Field(default=None)
    lineas_de_investigacion: Optional[List[str]] = Field(default=[], sa_column=Column(JSON))
    
    investigadores: List[Investigador] = Relationship(
        back_populates="grupos",
        link_model=InvestigadorGrupo
    )
    facultades: List["Facultad"] = Relationship(
        back_populates="grupos",
        link_model=GrupoFacultad
    )

# ==========================================
# FASE 2: TIPOLOGÃAS Y SUBTIPOLOGÃAS
# ==========================================

class Tipologia(SQLModel, table=True):
    __tablename__ = "tipologias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    codigo: str = Field(unique=True, index=True, description="Ej: GNC, FRH, ASC")
    nombre: str = Field(description="Ej: GeneraciÃ³n de Nuevo Conocimiento")
    
    subtipologias: List["Subtipologia"] = Relationship(back_populates="tipologia")


class Subtipologia(SQLModel, table=True):
    __tablename__ = "subtipologias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str = Field(description="Ej: ArtÃ­culos de investigaciÃ³n")
    
    tipologia_id: int = Field(default=None, foreign_key="tipologias.id")
    tipologia: Optional[Tipologia] = Relationship(back_populates="subtipologias")

# ==========================================
# 3. TABLA BASE DE PRODUCTOS (Transversal)
# ==========================================
class ProductoBase(SQLModel, table=True):
    __tablename__ = "productos"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    titulo: str = Field(description="TÃ­tulo del Producto")
    fecha_publicacion: Optional[str] = Field(default=None, description="AÃ±o o fecha YYYY")
    nombre_proyecto_interno: Optional[str] = Field(default=None)
    url_soporte: Optional[str] = Field(default=None, description="Enlace pÃºblico Drive")
    presupuesto_ejecutado: Optional[float] = Field(default=0.0, description="Costo o presupuesto ejecutado de este producto")
    pais: Optional[str] = Field(default="Colombia", description="País donde se realizó o publicó el producto")
    ambito: Optional[str] = Field(default="Nacional", description="Ámbito de impacto: Nacional, Internacional, Regional, etc.")
    
    subtipologia_id: Optional[int] = Field(default=None, foreign_key="subtipologias.id")
    subtipologia: Optional[Subtipologia] = Relationship()

    # RelaciÃ³n inversa a Entregable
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
# FASE 2: GNC - TABLAS ESPECÃFICAS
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
# FASE 3: FRH - TABLAS ESPECÃFICAS
# ==========================================
class FrhTrabajoGrado(SQLModel, table=True):
    __tablename__ = "frh_trabajos_grado"
    
    producto_id: int = Field(foreign_key="productos.id", primary_key=True)
    institucion_nombre: str = Field(description="InstituciÃ³n donde se dirigiÃ³ el trabajo")

# ==========================================
# FASE 3: DTeI - TABLAS ESPECÃFICAS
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
# FASE 4: PASC - TABLAS ESPECÃFICAS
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
# FASE 5: DP - TABLAS ESPECÃFICAS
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
# FASE 5.1: DP - EVENTOS CIENTÃFICOS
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
# FASE 6: GESTIÃ“N INTERNA (CONVOCATORIAS Y ENTREGABLES)
# ==========================================
class ConvocatoriaBase(SQLModel, table=True):
    __tablename__ = "convocatorias"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str = Field(description="Ej: Convocatoria Interna de Semilleros")
    anio: int = Field(description="Ej: 2023")
    fecha_inicio: Optional[str] = Field(default=None)
    fecha_fin: Optional[str] = Field(default=None)
    activa: bool = Field(default=True)

    proyectos: List["ProyectoInterno"] = Relationship(back_populates="convocatoria")

class ProyectoInvestigador(SQLModel, table=True):
    __tablename__ = "proyectos_investigadores"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    proyecto_id: int = Field(foreign_key="proyectos_internos.id")
    investigador_nombre: Optional[str] = Field(default=None)
    investigador_cc: Optional[str] = Field(default=None)
    investigador_correo: Optional[str] = Field(default=None)
    rol: Optional[str] = Field(default=None)
    vinculacion: Optional[str] = Field(default=None)
    horas_dedicacion_semanal: Optional[float] = Field(default=None)
    semanas_dedicacion: Optional[int] = Field(default=None)
    horas_dedicacion_total: Optional[float] = Field(default=None)
    
    proyecto: Optional["ProyectoInterno"] = Relationship(back_populates="investigadores")

class ProyectoInterno(SQLModel, table=True):
    __tablename__ = "proyectos_internos"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    radicado: str = Field(unique=True, index=True)
    nombre_proyecto: str
    
    # Nuevos campos
    tipo: Optional[str] = Field(default=None)
    facultad_lider: Optional[str] = Field(default=None)
    facultades_articuladas: Optional[str] = Field(default=None)
    programa_lider: Optional[str] = Field(default=None)
    programas_articulados: Optional[str] = Field(default=None)
    grupo_investigacion_lider: Optional[str] = Field(default=None)
    grupos_investigacion_articulados: Optional[str] = Field(default=None)
    linea_investigacion: Optional[str] = Field(default=None)
    fecha_inicio: Optional[str] = Field(default=None)
    fecha_fin: Optional[str] = Field(default=None)
    tipo_investigacion: Optional[str] = Field(default=None)
    presupuesto_total: Optional[float] = Field(default=None)
    
    convocatoria_id: int = Field(default=1, foreign_key="convocatorias.id")
    
    convocatoria: Optional[ConvocatoriaBase] = Relationship(back_populates="proyectos")
    entregables: List["Entregable"] = Relationship(back_populates="proyecto")
    investigadores: List["ProyectoInvestigador"] = Relationship(back_populates="proyecto")
    presupuestos: List["PresupuestoRubro"] = Relationship(back_populates="proyecto")

class PresupuestoRubro(SQLModel, table=True):
    __tablename__ = "presupuesto_rubros"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    proyecto_id: int = Field(foreign_key="proyectos_internos.id")
    concepto: str = Field(description="Ej: Equipos, Salidas de campo, Monitores")
    valor: float = Field(default=0.0)
    
    proyecto: Optional[ProyectoInterno] = Relationship(back_populates="presupuestos")

class EntregaRelacion(SQLModel, table=True):
    __tablename__ = "entrega_relaciones"
    id: Optional[int] = Field(default=None, primary_key=True)
    entregable_id: int = Field(foreign_key="entregables.id")
    tipo_relacion: str  # "producto" o "evento"
    referencia_id: int  # ID del producto o evento

class Facultad(SQLModel, table=True):
    __tablename__ = "facultades"
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str
    activa: bool = Field(default=True)
    programas: List["Programa"] = Relationship(back_populates="facultad", cascade_delete=True)
    grupos: List["GrupoInvestigacion"] = Relationship(
        back_populates="facultades", 
        link_model=GrupoFacultad
    )

class Programa(SQLModel, table=True):
    __tablename__ = "programas_academicos"
    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str
    facultad_id: int = Field(foreign_key="facultades.id")
    activa: bool = Field(default=True)
    facultad: Optional[Facultad] = Relationship(back_populates="programas")

class Entregable(SQLModel, table=True):
    __tablename__ = "entregables"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    proyecto_id: int = Field(foreign_key="proyectos_internos.id")
    descripcion: str
    fecha_inicio: Optional[str] = Field(default=None)
    fecha_entrega: Optional[str] = Field(default=None)
    estado: str = Field(default="Pendiente", description="Pendiente, Entregado, Vencido")
    tipologia_esperada: Optional[str] = Field(default=None, description="Tipología de producto esperada (Ej: GNC)")
    subtipologia_esperada: Optional[str] = Field(default=None, description="Subtipología de producto esperada (Ej: Artículo)")
    
    producto_id: Optional[int] = Field(default=None, foreign_key="productos.id")
    
    proyecto: Optional[ProyectoInterno] = Relationship(back_populates="entregables")
    producto: Optional[ProductoBase] = Relationship(back_populates="entregable")

# ==========================================
# 22. CONFIGURACION DEL SISTEMA
# ==========================================
class ConfiguracionSistema(SQLModel, table=True):
    __tablename__ = "configuracion_sistema"
    
    clave: str = Field(primary_key=True)
    valor: str
    descripcion: Optional[str] = Field(default=None)

