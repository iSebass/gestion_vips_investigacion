from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import date, datetime

# ==========================================
# SCHEMAS PARA INVESTIGADORES
# ==========================================
class InvestigadorBase(BaseModel):
    nombres: str
    apellidos: str
    correo_institucional: Optional[str] = None
    categoria_minciencias: Optional[str] = None
    tipo_vinculacion: Optional[str] = None
    link_cvlac: Optional[str] = None
    indice_h_scholar: Optional[int] = None
    link_scholar: Optional[str] = None
    indice_h_scopus: Optional[int] = None
    activo: bool = True

class InvestigadorGrupoLink(BaseModel):
    grupo_id: int
    grupo_nombre: Optional[str] = None
    estado_en_grupo: bool = True
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None

class InvestigadorCreate(InvestigadorBase):
    grupos_ids: List[int] = []
    grupos_detalle: Optional[List[InvestigadorGrupoLink]] = None

class InvestigadorRead(InvestigadorBase):
    id: int
    grupos: List[str] = []
    grupos_ids: List[int] = []
    grupos_detalle: List[InvestigadorGrupoLink] = []
    institucion: Optional[str] = None

# ==========================================
# SCHEMAS PARA GRUPOS DE INVESTIGACIÃ“N
# ==========================================
class GrupoInvestigacionBase(BaseModel):
    codigo_minciencias: str
    nombre_grupo: str
    categoria_grupo: Optional[str] = None
    convocatoria_minciencias: Optional[str] = None
    url_grupo: Optional[str] = None
    lineas_investigacion: Optional[List[str]] = []
    id_lider: Optional[int] = None
    facultades_ids: Optional[List[int]] = []

class GrupoInvestigacionCreate(GrupoInvestigacionBase):
    pass

class GrupoInvestigacionRead(GrupoInvestigacionBase):
    id: int
    facultades_nombres: List[str] = []

# ==========================================
# SCHEMAS PARA PRODUCTOS (HERENCIA DE TABLAS)
# ==========================================
class ProductoBaseSchema(BaseModel):
    titulo: str
    fecha_publicacion: Optional[str] = None
    url_soporte: Optional[str] = None
    subtipologia_id: Optional[int] = None
    estado: str = "Registrado"
    presupuesto_ejecutado: Optional[float] = 0.0
    pais: Optional[str] = "Colombia"
    ambito: Optional[str] = "Nacional"

class ProductoCreate(ProductoBaseSchema):
    grupos: List[int] = []
    autores: List[int] = []
    detalles_especificos: Dict[str, Any] = {}
    entregable_id: Optional[int] = None
    proyecto_id: Optional[int] = None

class ProductoRead(ProductoBaseSchema):
    id: int
    tipologia: Optional[str] = None
    subtipologia: Optional[str] = None
    fecha_registro: datetime

class ProductoDetailRead(ProductoRead):
    grupos: List[int] = []
    autores: List[int] = []
    detalles_especificos: Dict[str, Any] = {}
    entregable_id: Optional[str] = None
    proyecto_id: Optional[int] = None
    convocatoria_id: Optional[int] = None

# ==========================================
# SCHEMAS PARA TIPOLOGÃAS
# ==========================================
class SubtipologiaRead(BaseModel):
    id: int
    nombre: str

class TipologiaRead(BaseModel):
    id: int
    codigo: str
    nombre: str
    subtipologias: List[SubtipologiaRead] = []

# ==========================================
# SCHEMAS PARA DASHBOARD DE GRUPO
# ==========================================
class InvestigadorTopRead(BaseModel):
    id: int
    nombres: str
    apellidos: str
    total_productos: int

class TipologiaStatsRead(BaseModel):
    tipologia: str
    cantidad: int

class ProduccionAnoRead(BaseModel):
    anio: str
    cantidad: int

class GrupoDashboardResponse(BaseModel):
    grupo: GrupoInvestigacionRead
    total_investigadores: int
    total_productos: int
    investigadores: List[InvestigadorRead]
    top_investigadores: List[InvestigadorTopRead]
    estadisticas_tipologias: List[TipologiaStatsRead]
    produccion_por_ano: List[ProduccionAnoRead]

class InvestigadorDashboardResponse(BaseModel):
    investigador: InvestigadorRead
    total_productos: int
    estadisticas_tipologias: List[TipologiaStatsRead]
    produccion_por_ano: List[ProduccionAnoRead]
    productos: List[ProductoRead]

# ==========================================
# SCHEMAS PARA PROYECTOS INTERNOS Y ENTREGABLES
# ==========================================
class EntregableBase(BaseModel):
    descripcion: str
    fecha_inicio: Optional[str] = None
    fecha_entrega: Optional[str] = None
    estado: str = "Pendiente"
    tipologia_esperada: Optional[str] = None
    subtipologia_esperada: Optional[str] = None
    producto_id: Optional[int] = None

class EntregableCreate(EntregableBase):
    proyecto_id: int

class EntregableRead(EntregableBase):
    id: int
    proyecto_id: int

class ProyectoInvestigadorBase(BaseModel):
    investigador_nombre: Optional[str] = None
    investigador_cc: Optional[str] = None
    investigador_correo: Optional[str] = None
    rol: Optional[str] = None
    vinculacion: Optional[str] = None
    horas_dedicacion_semanal: Optional[float] = None
    semanas_dedicacion: Optional[int] = None
    horas_dedicacion_total: Optional[float] = None

class ProyectoInvestigadorCreate(ProyectoInvestigadorBase):
    pass

class ProyectoInvestigadorRead(ProyectoInvestigadorBase):
    id: int
    proyecto_id: int

class FacultadBase(BaseModel):
    nombre: str
    activa: bool = True

class FacultadCreate(FacultadBase):
    pass

class FacultadResponse(FacultadBase):
    id: int
    class Config:
        from_attributes = True

class ProgramaBase(BaseModel):
    nombre: str
    facultad_id: int
    activa: bool = True

class ProgramaCreate(ProgramaBase):
    pass

class ProgramaResponse(ProgramaBase):
    id: int
    class Config:
        from_attributes = True

class ProyectoInternoBase(BaseModel):
    radicado: str
    nombre_proyecto: str
    convocatoria_id: int
    tipo: Optional[str] = None
    facultad_lider: Optional[str] = None
    facultades_articuladas: Optional[str] = None
    programa_lider: Optional[str] = None
    programas_articulados: Optional[str] = None
    grupo_investigacion_lider: Optional[str] = None
    grupos_investigacion_articulados: Optional[str] = None
    linea_investigacion: Optional[str] = None
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    tipo_investigacion: Optional[str] = None
    presupuesto_total: Optional[float] = None

class ProyectoInternoCreate(ProyectoInternoBase):
    investigadores: Optional[List[ProyectoInvestigadorCreate]] = []

class ProyectoInternoUpdate(BaseModel):
    radicado: Optional[str] = None
    nombre_proyecto: Optional[str] = None
    convocatoria_id: Optional[int] = None
    tipo: Optional[str] = None
    facultad_lider: Optional[str] = None
    facultades_articuladas: Optional[str] = None
    programa_lider: Optional[str] = None
    programas_articulados: Optional[str] = None
    grupo_investigacion_lider: Optional[str] = None
    grupos_investigacion_articulados: Optional[str] = None
    linea_investigacion: Optional[str] = None
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    tipo_investigacion: Optional[str] = None
    presupuesto_total: Optional[float] = None
    investigadores: Optional[List[ProyectoInvestigadorCreate]] = None

class ProyectoInternoRead(ProyectoInternoBase):
    id: int
    entregables: List[EntregableRead] = []
    investigadores: List[ProyectoInvestigadorRead] = []
    presupuesto_ejecutado: float = 0.0

class ConvocatoriaBase(BaseModel):
    nombre: str
    anio: int
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    activa: bool = True

class ConvocatoriaCreate(ConvocatoriaBase):
    pass

class ConvocatoriaRead(ConvocatoriaBase):
    id: int
    proyectos: List[ProyectoInternoRead] = []

class ProyectoInternoBasicRead(BaseModel):
    id: int
    radicado: str
    convocatoria_id: int

class ConvocatoriaListRead(ConvocatoriaBase):
    id: int
    proyectos: List[ProyectoInternoBasicRead] = []

class ConvocatoriaUpdate(BaseModel):
    nombre: Optional[str] = None
    anio: Optional[int] = None
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    activa: Optional[bool] = None

class EntregableUpdate(BaseModel):
    descripcion: Optional[str] = None
    fecha_inicio: Optional[str] = None
    fecha_entrega: Optional[str] = None
    estado: Optional[str] = None
    producto_id: Optional[int] = None

# ==========================================
# ESQUEMAS PARA CONFIGURACIÓN DEL SISTEMA

# ==========================================
# ESQUEMAS PARA CONFIGURACION DEL SISTEMA
# ==========================================
class ConfiguracionBase(BaseModel):
    clave: str
    valor: str
    descripcion: Optional[str] = None

class ConfiguracionResponse(ConfiguracionBase):
    pass

class ConfiguracionUpdate(BaseModel):
    valor: str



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
