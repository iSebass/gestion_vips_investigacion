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

class InvestigadorCreate(InvestigadorBase):
    grupos_ids: List[int] = []

class InvestigadorRead(InvestigadorBase):
    id: int
    grupos: List[str] = []
    grupos_ids: List[int] = []
    institucion: Optional[str] = None

# ==========================================
# SCHEMAS PARA GRUPOS DE INVESTIGACIÓN
# ==========================================
class GrupoInvestigacionBase(BaseModel):
    codigo_minciencias: str
    nombre_grupo: str
    categoria_grupo: Optional[str] = None
    convocatoria_minciencias: Optional[str] = None
    url_grupo: Optional[str] = None
    lineas_investigacion: Optional[List[str]] = []
    id_lider: Optional[int] = None

class GrupoInvestigacionCreate(GrupoInvestigacionBase):
    pass

class GrupoInvestigacionRead(GrupoInvestigacionBase):
    id: int

# ==========================================
# SCHEMAS PARA PRODUCTOS (HERENCIA DE TABLAS)
# ==========================================
class ProductoBaseSchema(BaseModel):
    titulo: str
    fecha_publicacion: Optional[str] = None
    url_soporte: Optional[str] = None
    subtipologia_id: Optional[int] = None
    estado: str = "Registrado"

class ProductoCreate(ProductoBaseSchema):
    grupos: List[int] = []
    autores: List[int] = []
    detalles_especificos: Dict[str, Any] = {}

class ProductoRead(ProductoBaseSchema):
    id: int
    tipologia: Optional[str] = None
    subtipologia: Optional[str] = None
    fecha_registro: datetime

class ProductoDetailRead(ProductoRead):
    grupos: List[int] = []
    autores: List[int] = []
    detalles_especificos: Dict[str, Any] = {}

# ==========================================
# SCHEMAS PARA TIPOLOGÍAS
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
