import os
from datetime import datetime
import sqlalchemy
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, BackgroundTasks
from typing import List, Optional, Dict
from sqlmodel import select, func

# Importaciones de nuestra base de datos y modelos
from database import SessionDep
from models import Investigador, GrupoInvestigacion, ProductoBase, Tipologia, Subtipologia, InvestigadorGrupo, GrupoProducto, AutorProducto, ProyectoInterno, Entregable, ConvocatoriaBase, ProyectoInvestigador, Facultad, Programa, ConfiguracionSistema
import pandas as pd
import io
from fastapi.responses import StreamingResponse
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from schemas import (
    InvestigadorCreate, InvestigadorRead,
    GrupoInvestigacionCreate, GrupoInvestigacionRead,
    ProductoCreate, ProductoRead, ProductoDetailRead, TipologiaRead,
    InvestigadorTopRead, TipologiaStatsRead, ProduccionAnoRead, GrupoDashboardResponse, InvestigadorDashboardResponse,
    ProyectoInternoCreate, ProyectoInternoRead, ProyectoInternoUpdate, EntregableCreate, EntregableRead,
    ConvocatoriaCreate, ConvocatoriaRead, ConvocatoriaListRead, ConvocatoriaUpdate, EntregableUpdate,
    ProyectoInvestigadorCreate, ProyectoInvestigadorRead, ProyectoInternoBasicRead,
    FacultadCreate, FacultadResponse, ProgramaCreate, ProgramaResponse, ConfiguracionResponse
)

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="API Gestión Investigativa VIPS",
    description="API para la gestión de investigadores, grupos y producción científica en la plataforma VIPS",
    version="1.0.0"
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"mensaje": "API VIPS en línea. Ve a /docs para ver la documentación interactiva."}

# ==========================================
# RUTAS DE INVESTIGADORES
# ==========================================

@app.post("/api/investigadores", response_model=InvestigadorRead, tags=["Investigadores"])
def crear_investigador(investigador: InvestigadorCreate, session: SessionDep):
    db_investigador = Investigador(
        nombres=investigador.nombres,
        apellidos=investigador.apellidos,
        categoria=investigador.categoria_minciencias,
        tipo_vinculacion_ie=investigador.tipo_vinculacion,
        estado=investigador.activo,
        link_cvlac=investigador.link_cvlac,
        institucion_id=1  # Default to UCEVA for locally created investigators
    )
    
    session.add(db_investigador)
    session.commit()
    session.refresh(db_investigador)

    if investigador.grupos_detalle is not None:
        for det in investigador.grupos_detalle:
            new_link = InvestigadorGrupo(
                investigador_id=db_investigador.id,
                grupo_id=det.grupo_id,
                estado_en_grupo=det.estado_en_grupo,
                fecha_inicio=det.fecha_inicio,
                fecha_fin=det.fecha_fin
            )
            session.add(new_link)
        session.commit()
    elif investigador.grupos_ids:
        grupos_db = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.id.in_(investigador.grupos_ids))).all()
        db_investigador.grupos = list(grupos_db)
        session.commit()

    return obtener_investigador_por_id(db_investigador.id, session)

# ==========================================
# ENDPOINTS: ESTADISTICAS
# ==========================================

@app.get("/api/estadisticas/productos-tipologia", response_model=List[TipologiaStatsRead], tags=["Estadisticas"])
def obtener_estadisticas_tipologia(session: SessionDep):
    statement = (
        select(Tipologia.codigo, func.count(ProductoBase.id))
        .join(Subtipologia, ProductoBase.subtipologia_id == Subtipologia.id, isouter=True)
        .join(Tipologia, Subtipologia.tipologia_id == Tipologia.id, isouter=True)
        .group_by(Tipologia.codigo)
    )
    results = session.exec(statement).all()
    
    stats = []
    for row in results:
        tipo = row[0] if row[0] else "Otros"
        stats.append(TipologiaStatsRead(tipologia=tipo, cantidad=row[1]))
        
    return stats

from sqlalchemy.orm import selectinload

@app.get("/api/investigadores", response_model=List[InvestigadorRead], tags=["Investigadores"])
def obtener_investigadores(session: SessionDep):
    query = select(Investigador).where(Investigador.institucion_id != None).options(
        selectinload(Investigador.grupos),
        selectinload(Investigador.institucion)
    )
    db_investigadores = session.exec(query).all()
    
    # Optimización: evitar N+1 queries al cargar los links (InvestigadorGrupo)
    inv_ids = [inv.id for inv in db_investigadores]
    
    from collections import defaultdict
    links_by_inv = defaultdict(list)
    if inv_ids:
        links = session.exec(select(InvestigadorGrupo).where(InvestigadorGrupo.investigador_id.in_(inv_ids))).all()
        for link in links:
            links_by_inv[link.investigador_id].append(link)

    result = []
    for inv in db_investigadores:
        # Pre-construir un mapa rápido de los grupos ya precargados
        grupo_dict = {g.id: g for g in inv.grupos}
        
        grupos_detalle = []
        for link in links_by_inv.get(inv.id, []):
            g = grupo_dict.get(link.grupo_id)
            if g:
                grupos_detalle.append({
                    "grupo_id": link.grupo_id,
                    "grupo_nombre": g.nombre,
                    "estado_en_grupo": link.estado_en_grupo,
                    "fecha_inicio": link.fecha_inicio,
                    "fecha_fin": link.fecha_fin
                })

        result.append(InvestigadorRead(
            id=inv.id,
            nombres=inv.nombres,
            apellidos=inv.apellidos,
            categoria_minciencias=inv.categoria,
            tipo_vinculacion=inv.tipo_vinculacion_ie,
            link_cvlac=inv.link_cvlac,
            activo=inv.estado,
            grupos=[g.nombre for g in inv.grupos],
            grupos_ids=[g.id for g in inv.grupos if g.id is not None],
            grupos_detalle=grupos_detalle,
            institucion=inv.institucion.nombre if inv.institucion else None
        ))
    return result

@app.get("/api/investigadores/{investigador_id}", response_model=InvestigadorRead, tags=["Investigadores"])
def obtener_investigador_por_id(investigador_id: int, session: SessionDep):
    db_investigador = session.get(Investigador, investigador_id)
    if not db_investigador:
        raise HTTPException(status_code=404, detail="Investigador no encontrado")
    links = session.exec(select(InvestigadorGrupo).where(InvestigadorGrupo.investigador_id == db_investigador.id)).all()
    grupos_detalle = []
    for link in links:
        g = session.get(GrupoInvestigacion, link.grupo_id)
        if g:
            grupos_detalle.append({
                "grupo_id": link.grupo_id,
                "grupo_nombre": g.nombre,
                "estado_en_grupo": link.estado_en_grupo,
                "fecha_inicio": link.fecha_inicio,
                "fecha_fin": link.fecha_fin
            })

    return InvestigadorRead(
        id=db_investigador.id,
        nombres=db_investigador.nombres,
        apellidos=db_investigador.apellidos,
        categoria_minciencias=db_investigador.categoria,
        tipo_vinculacion=db_investigador.tipo_vinculacion_ie,
        link_cvlac=db_investigador.link_cvlac,
        activo=db_investigador.estado,
        grupos=[g.nombre for g in db_investigador.grupos],
        grupos_ids=[g.id for g in db_investigador.grupos if g.id is not None],
        grupos_detalle=grupos_detalle,
        institucion=db_investigador.institucion.nombre if db_investigador.institucion else None
    )

@app.get("/api/investigadores/{investigador_id}/dashboard", tags=["Investigadores"])
def obtener_dashboard_investigador(
    investigador_id: int, 
    session: SessionDep,
    year_start: Optional[int] = None,
    year_end: Optional[int] = None
):
    import traceback
    try:
        from sqlalchemy.orm import selectinload
        db_investigador = session.exec(
            select(Investigador)
            .where(Investigador.id == investigador_id)
            .options(
                selectinload(Investigador.institucion),
                selectinload(Investigador.grupos)
            )
        ).first()

        if not db_investigador:
            raise HTTPException(status_code=404, detail="Investigador no encontrado")
            
        investigador_info = InvestigadorRead(
            id=db_investigador.id,
            nombres=db_investigador.nombres,
            apellidos=db_investigador.apellidos,
            categoria_minciencias=db_investigador.categoria,
            tipo_vinculacion=db_investigador.tipo_vinculacion_ie,
            link_cvlac=db_investigador.link_cvlac,
            activo=(db_investigador.estado == "Activo" if hasattr(db_investigador, "estado") else True),
            grupos=[g.nombre for g in db_investigador.grupos],
            grupos_ids=[g.id for g in db_investigador.grupos if g.id is not None],
            institucion=db_investigador.institucion.nombre if db_investigador.institucion else None
        )

        db_autores = session.exec(select(AutorProducto).where(AutorProducto.investigador_id == investigador_id)).all()
        producto_ids = [ap.producto_id for ap in db_autores]

        db_productos = []
        if producto_ids:
            db_productos = session.exec(
                select(ProductoBase)
                .where(ProductoBase.id.in_(producto_ids))
                .options(selectinload(ProductoBase.subtipologia).selectinload(Subtipologia.tipologia))
            ).all()

        productos_filtrados = []
        for p in db_productos:
            year = None
            if p.fecha_publicacion:
                try:
                    year = int(str(p.fecha_publicacion)[:4])
                except ValueError:
                    pass
            
            if year_start and year and year < year_start:
                continue
            if year_end and year and year > year_end:
                continue
            
            p._extracted_year = str(year) if year else "Sin Año"
            productos_filtrados.append(p)

        productos_leidos = []
        for p in productos_filtrados:
            tipologia_nombre = "Sin clasificar"
            subtipologia_nombre = None
            if p.subtipologia:
                subtipologia_nombre = p.subtipologia.nombre
                if p.subtipologia.tipologia:
                    tipologia_nombre = p.subtipologia.tipologia.nombre
            
            from datetime import datetime
            productos_leidos.append(ProductoRead(
                id=p.id,
                titulo=p.titulo,
                fecha_publicacion=p.fecha_publicacion,
                url_soporte=p.url_soporte,
                subtipologia_id=p.subtipologia_id,
                estado="Registrado",
                fecha_registro=datetime.now(),
                tipologia=tipologia_nombre,
                subtipologia=subtipologia_nombre
            ))

        from collections import defaultdict
        tipo_count = defaultdict(int)
        for p in productos_leidos:
            tipo = p.tipologia or "Sin clasificar"
            tipo_count[tipo] += 1
            
        estadisticas_tipologias = [
            TipologiaStatsRead(tipologia=k, cantidad=v)
            for k, v in tipo_count.items()
        ]
        estadisticas_tipologias.sort(key=lambda x: x.cantidad, reverse=True)

        year_count = defaultdict(int)
        for p in productos_filtrados:
            year_count[p._extracted_year] += 1
            
        produccion_por_ano = [
            ProduccionAnoRead(anio=k, cantidad=v)
            for k, v in sorted(year_count.items()) if k != "Sin Año"
        ]
        if "Sin Año" in year_count:
            produccion_por_ano.append(ProduccionAnoRead(anio="Sin Año", cantidad=year_count["Sin Año"]))

        return InvestigadorDashboardResponse(
            investigador=investigador_info,
            total_productos=len(productos_filtrados),
            estadisticas_tipologias=estadisticas_tipologias,
            produccion_por_ano=produccion_por_ano,
            productos=productos_leidos
        )
    except Exception as e:
        return {"detail": traceback.format_exc()}

@app.delete("/api/investigadores/{investigador_id}", tags=["Investigadores"])
def eliminar_investigador(investigador_id: int, session: SessionDep):
    db_investigador = session.get(Investigador, investigador_id)
    if not db_investigador:
        raise HTTPException(status_code=404, detail="Investigador no encontrado")
    
    session.delete(db_investigador)
    session.commit()
    return {"message": "Investigador eliminado exitosamente"}

@app.put("/api/investigadores/{investigador_id}", response_model=InvestigadorRead, tags=["Investigadores"])
def actualizar_investigador(investigador_id: int, investigador_in: InvestigadorCreate, session: SessionDep):
    db_investigador = session.get(Investigador, investigador_id)
    if not db_investigador:
        raise HTTPException(status_code=404, detail="Investigador no encontrado")
    
    db_investigador.nombres = investigador_in.nombres
    db_investigador.apellidos = investigador_in.apellidos
    db_investigador.categoria = investigador_in.categoria_minciencias
    db_investigador.tipo_vinculacion_ie = investigador_in.tipo_vinculacion
    db_investigador.estado = investigador_in.activo
    db_investigador.link_cvlac = investigador_in.link_cvlac
    
    session.add(db_investigador)
    session.commit()
    session.refresh(db_investigador)

    if investigador_in.grupos_detalle is not None:
        # Get existing links
        existing_links = session.exec(select(InvestigadorGrupo).where(InvestigadorGrupo.investigador_id == db_investigador.id)).all()
        for link in existing_links:
            session.delete(link)
        
        for det in investigador_in.grupos_detalle:
            new_link = InvestigadorGrupo(
                investigador_id=db_investigador.id,
                grupo_id=det.grupo_id,
                estado_en_grupo=det.estado_en_grupo,
                fecha_inicio=det.fecha_inicio,
                fecha_fin=det.fecha_fin
            )
            session.add(new_link)
        session.commit()
    elif investigador_in.grupos_ids is not None:
        grupos_db = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.id.in_(investigador_in.grupos_ids))).all()
        db_investigador.grupos = list(grupos_db)
        session.commit()
    
    return obtener_investigador_por_id(db_investigador.id, session)

# ==========================================
# ENDPOINTS: GRUPOS DE INVESTIGACIÓN
# ==========================================

@app.post("/api/grupos", tags=["Grupos"])
def crear_grupo(grupo: GrupoInvestigacionCreate, session: SessionDep):
    db_grupo = GrupoInvestigacion(
        codigo_grupo=grupo.codigo_minciencias,
        nombre=grupo.nombre_grupo,
        categoria=grupo.categoria_grupo,
        convocatoria=grupo.convocatoria_minciencias,
        url_minciencias=grupo.url_grupo,
        lineas_de_investigacion=grupo.lineas_investigacion
    )
    if grupo.facultades_ids:
        facultades = session.exec(select(Facultad).where(Facultad.id.in_(grupo.facultades_ids))).all()
        db_grupo.facultades = list(facultades)
        
    session.add(db_grupo)
    session.commit()
    session.refresh(db_grupo)
    return db_grupo

@app.get("/api/grupos", response_model=List[GrupoInvestigacionRead], tags=["Grupos"])
def obtener_grupos(session: SessionDep):
    db_grupos = session.exec(select(GrupoInvestigacion).options(selectinload(GrupoInvestigacion.facultades))).all()
    result = []
    for g in db_grupos:
        result.append(GrupoInvestigacionRead(
            id=g.id,
            codigo_minciencias=g.codigo_grupo,
            nombre_grupo=g.nombre,
            categoria_grupo=g.categoria,
            convocatoria_minciencias=g.convocatoria,
            url_grupo=g.url_minciencias,
            lineas_investigacion=g.lineas_de_investigacion or [],
            facultades_ids=[f.id for f in g.facultades],
            facultades_nombres=[f.nombre for f in g.facultades]
        ))
    return result

@app.get("/api/grupos/{grupo_id}", response_model=GrupoInvestigacionRead, tags=["Grupos"])
def obtener_grupo_por_id(grupo_id: int, session: SessionDep):
    db_grupo = session.exec(
        select(GrupoInvestigacion)
        .where(GrupoInvestigacion.id == grupo_id)
        .options(selectinload(GrupoInvestigacion.facultades))
    ).first()
    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    return GrupoInvestigacionRead(
        id=db_grupo.id,
        codigo_minciencias=db_grupo.codigo_grupo,
        nombre_grupo=db_grupo.nombre,
        categoria_grupo=db_grupo.categoria,
        convocatoria_minciencias=db_grupo.convocatoria,
        url_grupo=db_grupo.url_minciencias,
        lineas_investigacion=db_grupo.lineas_de_investigacion or [],
        facultades_ids=[f.id for f in db_grupo.facultades],
        facultades_nombres=[f.nombre for f in db_grupo.facultades]
    )

from typing import Optional

@app.get("/api/grupos/{grupo_id}/dashboard", response_model=GrupoDashboardResponse, tags=["Grupos"])
def obtener_dashboard_grupo(
    grupo_id: int, 
    session: SessionDep,
    year_start: Optional[int] = None,
    year_end: Optional[int] = None
):
    db_grupo = session.exec(
        select(GrupoInvestigacion)
        .where(GrupoInvestigacion.id == grupo_id)
        .options(
            selectinload(GrupoInvestigacion.investigadores).selectinload(Investigador.institucion),
            selectinload(GrupoInvestigacion.investigadores).selectinload(Investigador.grupos),
            selectinload(GrupoInvestigacion.facultades)
        )
    ).first()

    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    
    grupo_info = GrupoInvestigacionRead(
        id=db_grupo.id,
        codigo_minciencias=db_grupo.codigo_grupo,
        nombre_grupo=db_grupo.nombre,
        categoria_grupo=db_grupo.categoria,
        convocatoria_minciencias=db_grupo.convocatoria,
        url_grupo=db_grupo.url_minciencias,
        lineas_investigacion=db_grupo.lineas_de_investigacion or [],
        facultades_ids=[f.id for f in db_grupo.facultades],
        facultades_nombres=[f.nombre for f in db_grupo.facultades]
    )

    # Investigadores del grupo
    investigadores = []
    investigadores_top_dict = {}
    for inv in db_grupo.investigadores:
        institucion = inv.institucion.nombre if inv.institucion else None
        
        grupos_ids = [g.id for g in inv.grupos if g.id is not None]
        grupos_names = [g.nombre for g in inv.grupos]

        # Fetch links
        links = session.exec(select(InvestigadorGrupo).where(InvestigadorGrupo.investigador_id == inv.id)).all()
        grupos_detalle = []
        for link in links:
            g = session.get(GrupoInvestigacion, link.grupo_id)
            if g:
                grupos_detalle.append({
                    "grupo_id": link.grupo_id,
                    "grupo_nombre": g.nombre,
                    "estado_en_grupo": link.estado_en_grupo,
                    "fecha_inicio": link.fecha_inicio,
                    "fecha_fin": link.fecha_fin
                })
        
        investigadores.append(InvestigadorRead(
            id=inv.id,
            nombres=inv.nombres,
            apellidos=inv.apellidos,
            categoria_minciencias=inv.categoria,
            tipo_vinculacion=inv.tipo_vinculacion_ie,
            link_cvlac=inv.link_cvlac,
            activo=inv.estado,
            institucion=institucion,
            grupos=grupos_names,
            grupos_ids=grupos_ids,
            grupos_detalle=grupos_detalle
        ))
        investigadores_top_dict[inv.id] = {
            "id": inv.id,
            "nombres": inv.nombres,
            "apellidos": inv.apellidos,
            "total_productos": 0
        }

    # Productos del grupo (que están asociados vía GrupoProducto)
    db_grupo_productos = session.exec(select(GrupoProducto).where(GrupoProducto.grupo_id == grupo_id)).all()
    producto_ids = [gp.producto_id for gp in db_grupo_productos]
    
    total_productos = 0
    
    # Calcular Tipologías y contar productos por investigador
    tipologias_dict = {}
    produccion_ano_dict = {}
    
    if producto_ids:
        # Eager load relationships to avoid N+1
        all_productos = session.exec(
            select(ProductoBase)
            .where(ProductoBase.id.in_(producto_ids))
            .options(
                selectinload(ProductoBase.subtipologia).selectinload(Subtipologia.tipologia)
            )
        ).all()
        
        # Filtrar por año si es necesario
        productos = []
        for p in all_productos:
            year_str = p.fecha_publicacion[:4] if p.fecha_publicacion else None
            p_year = int(year_str) if year_str and year_str.isdigit() else None
            
            if year_start is not None and (p_year is None or p_year < year_start):
                continue
            if year_end is not None and (p_year is None or p_year > year_end):
                continue
                
            productos.append(p)
            
        total_productos = len(productos)
        
        # Batch load all authors only for filtered products
        filtered_p_ids = [p.id for p in productos]
        if filtered_p_ids:
            all_autores = session.exec(select(AutorProducto).where(AutorProducto.producto_id.in_(filtered_p_ids))).all()
            autores_por_producto = {}
            for ap in all_autores:
                if ap.producto_id not in autores_por_producto:
                    autores_por_producto[ap.producto_id] = []
                autores_por_producto[ap.producto_id].append(ap.investigador_id)

            for prod in productos:
                # Tipología
                if prod.subtipologia and prod.subtipologia.tipologia:
                    tipo_nombre = prod.subtipologia.tipologia.codigo
                else:
                    tipo_nombre = "Otros"
                tipologias_dict[tipo_nombre] = tipologias_dict.get(tipo_nombre, 0) + 1
                
                # Año
                if prod.fecha_publicacion:
                    year = prod.fecha_publicacion[:4]
                    if year.isdigit():
                        produccion_ano_dict[year] = produccion_ano_dict.get(year, 0) + 1
                
                # Autores del producto (from memory mapping)
                autores_ids = autores_por_producto.get(prod.id, [])
                for a_id in autores_ids:
                    if a_id in investigadores_top_dict:
                        investigadores_top_dict[a_id]["total_productos"] += 1

    estadisticas_tipologias = [{"tipologia": k, "cantidad": v} for k, v in tipologias_dict.items()]
    
    # Sort and map produccion por año
    produccion_por_ano = [{"anio": k, "cantidad": v} for k, v in sorted(produccion_ano_dict.items())]
    
    # Sort top investigadores
    top_list = list(investigadores_top_dict.values())
    top_list.sort(key=lambda x: x["total_productos"], reverse=True)
    top_10 = top_list[:10]

    return GrupoDashboardResponse(
        grupo=grupo_info,
        total_investigadores=len(investigadores),
        total_productos=total_productos,
        investigadores=investigadores,
        top_investigadores=top_10,
        estadisticas_tipologias=estadisticas_tipologias,
        produccion_por_ano=produccion_por_ano
    )


@app.put("/api/grupos/{grupo_id}", response_model=GrupoInvestigacionRead, tags=["Grupos"])
def actualizar_grupo(grupo_id: int, grupo_in: GrupoInvestigacionCreate, session: SessionDep):
    db_grupo = session.exec(
        select(GrupoInvestigacion)
        .where(GrupoInvestigacion.id == grupo_id)
        .options(selectinload(GrupoInvestigacion.facultades))
    ).first()
    
    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    
    db_grupo.codigo_grupo = grupo_in.codigo_minciencias
    db_grupo.nombre = grupo_in.nombre_grupo
    db_grupo.categoria = grupo_in.categoria_grupo
    db_grupo.convocatoria = grupo_in.convocatoria_minciencias
    db_grupo.url_minciencias = grupo_in.url_grupo
    db_grupo.lineas_de_investigacion = grupo_in.lineas_investigacion
    
    # Actualizar facultades
    if grupo_in.facultades_ids is not None:
        facultades = session.exec(select(Facultad).where(Facultad.id.in_(grupo_in.facultades_ids))).all()
        db_grupo.facultades = list(facultades)
    
    session.add(db_grupo)
    session.commit()
    session.refresh(db_grupo)
    return GrupoInvestigacionRead(
        id=db_grupo.id,
        codigo_minciencias=db_grupo.codigo_grupo,
        nombre_grupo=db_grupo.nombre,
        categoria_grupo=db_grupo.categoria,
        convocatoria_minciencias=db_grupo.convocatoria,
        url_grupo=db_grupo.url_minciencias,
        lineas_investigacion=db_grupo.lineas_de_investigacion or [],
        facultades_ids=[f.id for f in db_grupo.facultades],
        facultades_nombres=[f.nombre for f in db_grupo.facultades]
    )

@app.delete("/api/grupos/{grupo_id}", tags=["Grupos"])
def eliminar_grupo(grupo_id: int, session: SessionDep):
    db_grupo = session.get(GrupoInvestigacion, grupo_id)
    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    
    session.delete(db_grupo)
    session.commit()
    return {"message": "Grupo eliminado exitosamente"}

# ==========================================
# ENDPOINTS: PRODUCTOS (HERENCIA DE TABLAS)
# ==========================================

from datetime import datetime
from models import (
    Subtipologia, Tipologia, AutorProducto, GrupoProducto,
    GncArticulo, GncLibro, GncCapitulo,
    FrhTrabajoGrado, DteiProducto,
    PascProducto, DpProducto, DpEventoCientifico
)

@app.get("/api/productos", response_model=List[ProductoRead], tags=["Productos"])
def obtener_productos(session: SessionDep, tipologia: str = None):
    # Perform a join to get subtipologia and tipologia names
    query = select(ProductoBase, Subtipologia, Tipologia).join(
        Subtipologia, ProductoBase.subtipologia_id == Subtipologia.id, isouter=True
    ).join(
        Tipologia, Subtipologia.tipologia_id == Tipologia.id, isouter=True
    )
    
    if tipologia:
        query = query.where(Tipologia.codigo == tipologia)
        
    db_results = session.exec(query).all()
    
    result = []
    for prod, sub, tip in db_results:
        result.append(ProductoRead(
            id=prod.id,
            titulo=prod.titulo,
            tipologia=tip.codigo if tip else "Otros",
            subtipologia=sub.nombre if sub else None,
            url_soporte=prod.url_soporte,
            estado="Publicado", # Default
            fecha_registro=datetime.strptime(prod.fecha_publicacion, "%Y") if prod.fecha_publicacion and prod.fecha_publicacion.isdigit() else datetime.now()
        ))
    return result

@app.post("/api/productos", tags=["Productos"])
def crear_producto(producto: ProductoCreate, session: SessionDep):
    # 1. Crear registro base
    db_producto = ProductoBase(
        titulo=producto.titulo,
        fecha_publicacion=producto.fecha_publicacion,
        url_soporte=producto.url_soporte,
        subtipologia_id=producto.subtipologia_id,
        presupuesto_ejecutado=producto.presupuesto_ejecutado,
        pais=producto.pais,
        ambito=producto.ambito
    )
    session.add(db_producto)
    session.commit()
    session.refresh(db_producto)

    # 1.5 Vincular a entregable si existe o crear uno adicional si hay proyecto
    if producto.entregable_id:
        db_entregable = session.get(Entregable, producto.entregable_id)
        if db_entregable:
            db_entregable.estado = "Entregado"
            db_entregable.producto_id = db_producto.id
            session.add(db_entregable)
    elif producto.proyecto_id:
        nuevo_entregable = Entregable(
            descripcion="Producto Adicional (Fuera de los compromisos)",
            estado="Entregado",
            proyecto_id=producto.proyecto_id,
            producto_id=db_producto.id
        )
        session.add(nuevo_entregable)
        session.commit()
        session.refresh(db_producto)

    # 2. Relaciones con Grupos
    for grupo_id in producto.grupos:
        rel_grupo = GrupoProducto(producto_id=db_producto.id, grupo_id=grupo_id)
        session.add(rel_grupo)

    # 3. Relaciones con Autores
    for investigador_id in producto.autores:
        rel_autor = AutorProducto(producto_id=db_producto.id, investigador_id=investigador_id, rol_autoria="Autor")
        session.add(rel_autor)

    # 4. Inserción en tabla hija
    detalles = producto.detalles_especificos
    tipo = detalles.get("tipo")
    if tipo == "gnc_articulo":
        hijo = GncArticulo(
            producto_id=db_producto.id,
            revista_nombre=detalles.get("revista_nombre", ""),
            revista_issn=detalles.get("revista_issn", ""),
            categoria_publindex=detalles.get("categoria_publindex", "N/A"),
            categoria_sjr=detalles.get("categoria_sjr"),
            cuartil_jcr=detalles.get("cuartil_jcr"),
            fuente_categorizacion=detalles.get("fuente_categorizacion"),
            doi_url=detalles.get("doi_url")
        )
        session.add(hijo)
    elif tipo == "gnc_libro":
        hijo = GncLibro(
            producto_id=db_producto.id,
            sello_editorial=detalles.get("sello_editorial", ""),
            isbn=detalles.get("isbn", ""),
            categoria=detalles.get("categoria"),
            url_libro=detalles.get("url_libro")
        )
        session.add(hijo)
    elif tipo == "gnc_capitulo":
        hijo = GncCapitulo(
            producto_id=db_producto.id,
            nombre_libro_editorial=detalles.get("nombre_libro_editorial", ""),
            isbn_mayor=detalles.get("isbn_mayor", ""),
            url_capitulo=detalles.get("url_capitulo")
        )
        session.add(hijo)
    elif tipo == "frh_trabajo_grado":
        hijo = FrhTrabajoGrado(
            producto_id=db_producto.id,
            institucion_nombre=detalles.get("institucion_nombre", "")
        )
        session.add(hijo)
    elif tipo == "dtei_producto":
        hijo = DteiProducto(
            producto_id=db_producto.id,
            pais=detalles.get("pais"),
            disponibilidad=detalles.get("disponibilidad"),
            institucion_financiadora=detalles.get("institucion_financiadora"),
            nombre_comercial=detalles.get("nombre_comercial"),
            sitio_web=detalles.get("sitio_web"),
            soporte_textual=detalles.get("soporte_textual")
        )
        session.add(hijo)
    elif tipo == "pasc_producto":
        hijo = PascProducto(
            producto_id=db_producto.id,
            pais=detalles.get("pais"),
            mes=detalles.get("mes"),
            medio_verificacion=detalles.get("medio_verificacion"),
            tipo_formato=detalles.get("tipo_formato"),
            tipo_licencia=detalles.get("tipo_licencia"),
            soporte_textual_complementario=detalles.get("soporte_textual_complementario")
        )
        session.add(hijo)
    elif tipo == "dp_producto":
        hijo = DpProducto(
            producto_id=db_producto.id,
            pais=detalles.get("pais"),
            ciudad=detalles.get("ciudad"),
            idioma=detalles.get("idioma"),
            mes=detalles.get("mes"),
            disponibilidad=detalles.get("disponibilidad"),
            medio_divulgacion=detalles.get("medio_divulgacion"),
            medio_circulacion=detalles.get("medio_circulacion"),
            medio_verificacion=detalles.get("medio_verificacion"),
            sitio_web=detalles.get("sitio_web"),
            instituciones_participantes=detalles.get("instituciones_participantes"),
            ambito=detalles.get("ambito"),
            soporte_textual_complementario=detalles.get("soporte_textual_complementario"),
            doi=detalles.get("doi"),
            isbn=detalles.get("isbn")
        )
        session.add(hijo)
    elif tipo == "dp_evento":
        hijo = DpEventoCientifico(
            producto_id=db_producto.id,
            pais=detalles.get("pais"),
            ciudad=detalles.get("ciudad"),
            idioma=detalles.get("idioma"),
            mes=detalles.get("mes"),
            disponibilidad=detalles.get("disponibilidad"),
            medio_divulgacion=detalles.get("medio_divulgacion"),
            medio_circulacion=detalles.get("medio_circulacion"),
            medio_verificacion=detalles.get("medio_verificacion"),
            sitio_web=detalles.get("sitio_web"),
            instituciones_participantes=detalles.get("instituciones_participantes"),
            ambito=detalles.get("ambito"),
            soporte_textual_complementario=detalles.get("soporte_textual_complementario"),
            doi=detalles.get("doi"),
            isbn=detalles.get("isbn")
        )
        session.add(hijo)
    
    session.commit()
    
    return {"mensaje": "Producto creado con éxito", "producto_id": db_producto.id}

@app.get("/api/productos/{producto_id}", response_model=ProductoDetailRead, tags=["Productos"])
def obtener_producto_por_id(producto_id: int, session: SessionDep):
    from sqlalchemy.orm import selectinload
    
    # Obtener el producto base
    query = select(ProductoBase, Subtipologia, Tipologia).join(
        Subtipologia, ProductoBase.subtipologia_id == Subtipologia.id, isouter=True
    ).join(
        Tipologia, Subtipologia.tipologia_id == Tipologia.id, isouter=True
    ).where(ProductoBase.id == producto_id)
    
    db_result = session.exec(query).first()
    if not db_result:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
        
    prod, sub, tip = db_result
    
    # Obtener autores y grupos vinculados
    autores_db = session.exec(select(AutorProducto).where(AutorProducto.producto_id == producto_id)).all()
    grupos_db = session.exec(select(GrupoProducto).where(GrupoProducto.producto_id == producto_id)).all()
    
    autores_ids = [a.investigador_id for a in autores_db]
    grupos_ids = [g.grupo_id for g in grupos_db]
    
    # Construir Detalles Específicos basado en tipología y subtipología
    detalles = {}
    if tip and tip.codigo == "GNC":
        if sub.nombre == "Artículos":
            hijo = session.exec(select(GncArticulo).where(GncArticulo.producto_id == producto_id)).first()
            if hijo:
                detalles = {
                    "tipo": "gnc_articulo",
                    "revista_nombre": hijo.revista_nombre,
                    "revista_issn": hijo.revista_issn,
                    "categoria_publindex": hijo.categoria_publindex,
                    "categoria_sjr": hijo.categoria_sjr,
                    "cuartil_jcr": hijo.cuartil_jcr,
                    "fuente_categorizacion": hijo.fuente_categorizacion,
                    "doi_url": hijo.doi_url
                }
        elif sub.nombre == "Libros":
            hijo = session.exec(select(GncLibro).where(GncLibro.producto_id == producto_id)).first()
            if hijo:
                detalles = {
                    "tipo": "gnc_libro",
                    "sello_editorial": hijo.sello_editorial,
                    "isbn": hijo.isbn,
                    "categoria": hijo.categoria,
                    "url_libro": hijo.url_libro
                }
        elif sub.nombre == "Capítulos de libro":
            hijo = session.exec(select(GncCapitulo).where(GncCapitulo.producto_id == producto_id)).first()
            if hijo:
                detalles = {
                    "tipo": "gnc_capitulo",
                    "nombre_libro_editorial": hijo.nombre_libro_editorial,
                    "isbn_mayor": hijo.isbn_mayor,
                    "url_capitulo": hijo.url_capitulo
                }
    # Obtener Entregable, Proyecto y Convocatoria asociados
    entregable_id_val = None
    proyecto_id_val = None
    convocatoria_id_val = None
    
    entregable = session.exec(select(Entregable).where(Entregable.producto_id == producto_id)).first()
    if entregable:
        proyecto_id_val = entregable.proyecto_id
        if entregable.descripcion == "Producto Adicional (Fuera de los compromisos)":
            entregable_id_val = "adicional"
        else:
            entregable_id_val = str(entregable.id)
            
        if proyecto_id_val:
            proyecto = session.get(ProyectoInterno, proyecto_id_val)
            if proyecto:
                convocatoria_id_val = proyecto.convocatoria_id
                
    return ProductoDetailRead(
        id=prod.id,
        titulo=prod.titulo,
        tipologia=tip.codigo if tip else "Otros",
        subtipologia=sub.nombre if sub else None,
        subtipologia_id=prod.subtipologia_id,
        fecha_publicacion=prod.fecha_publicacion,
        url_soporte=prod.url_soporte,
        estado="Publicado",
        presupuesto_ejecutado=prod.presupuesto_ejecutado,
        fecha_registro=datetime.strptime(prod.fecha_publicacion, "%Y") if prod.fecha_publicacion and prod.fecha_publicacion.isdigit() else datetime.now(),
        grupos=grupos_ids,
        autores=autores_ids,
        detalles_especificos=detalles,
        entregable_id=entregable_id_val,
        proyecto_id=proyecto_id_val,
        convocatoria_id=convocatoria_id_val
    )

@app.post("/api/productos/{producto_id}/evidencia", tags=["Productos"])
async def subir_evidencia_producto(
    producto_id: int, 
    background_tasks: BackgroundTasks,
    session: SessionDep,
    file: UploadFile = File(...)
):
    try:
        db_producto = session.get(ProductoBase, producto_id)
        if not db_producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        # Obtener tipologia y proyecto para el nombre
        subtipologia = session.get(Subtipologia, db_producto.subtipologia_id)
        tipologia = session.get(Tipologia, subtipologia.tipologia_id) if subtipologia else None
        
        radicado = "SIN_RADICADO"
        entregable = session.exec(select(Entregable).where(Entregable.producto_id == producto_id)).first()
        if entregable and entregable.proyecto_id:
            proyecto = session.get(ProyectoInterno, entregable.proyecto_id)
            if proyecto:
                radicado = proyecto.radicado

        tipo_codigo = tipologia.codigo if tipologia else "DOC"
        anio = db_producto.fecha_publicacion or datetime.now().year
        
        # Extraer extension del archivo original
        ext = file.filename.split('.')[-1] if '.' in file.filename else "pdf"
        
        # Formato: TIPOLOGIA-RADICADO-AÑO.ext
        # Reemplazar caracteres problemáticos en el radicado si los hay
        safe_radicado = radicado.replace("/", "_").replace("\\", "_")
        new_filename = f"{tipo_codigo}-{safe_radicado}-{anio}.{ext}"
        
        # Guardar archivo temporalmente
        temp_dir = os.path.join(os.getcwd(), "temp_uploads")
        os.makedirs(temp_dir, exist_ok=True)
        temp_file_path = os.path.join(temp_dir, new_filename)
        
        content = await file.read()
        with open(temp_file_path, "wb") as f:
            f.write(content)
            
        # Obtener configuración de Drive desde la BD o fallback
        db_root = session.get(ConfiguracionSistema, "drive_root_folder_id")
        folder_oficial = db_root.valor if db_root else os.getenv("DRIVE_FOLDER_OFICIAL", "")
        
        db_template = session.get(ConfiguracionSistema, "drive_folder_template")
        template_str = db_template.valor if db_template else "{tipologia}/{anio}"
        
        # Reemplazar variables en la plantilla
        ruta_parseada = template_str.format(
            tipologia=tipo_codigo,
            anio=str(anio)
        )
        # Convertir "A/B/C" en lista ["A", "B", "C"]
        path_parts = [p.strip() for p in ruta_parseada.split("/") if p.strip()]
    except Exception as e:
        import traceback
        raise HTTPException(status_code=500, detail=str(traceback.format_exc()))
    
    def process_drive_upload():
        try:
            from drive_service import upload_to_drive
            from database import engine
            from sqlmodel import Session
            
            link = upload_to_drive(temp_file_path, new_filename, root_folder_id=folder_oficial, path_parts=path_parts)
            if link:
                # Actualizamos la URL en un nuevo contexto de sesión usando el engine global (Supabase)
                with Session(engine) as bg_session:
                    prod = bg_session.get(ProductoBase, producto_id)
                    if prod:
                        prod.url_soporte = link
                        bg_session.add(prod)
                        bg_session.commit()
            # Limpieza del archivo temporal
            if os.path.exists(temp_file_path):
                os.remove(temp_file_path)
        except Exception as e:
            print(f"Error en background task de Drive: {e}")

    background_tasks.add_task(process_drive_upload)
    
    return {"mensaje": "Archivo recibido. Subiendo a Google Drive en segundo plano...", "filename_esperado": new_filename}

@app.put("/api/productos/{producto_id}", tags=["Productos"])
def actualizar_producto(producto_id: int, producto: ProductoCreate, session: SessionDep):
    # 1. Actualizar registro base
    db_producto = session.get(ProductoBase, producto_id)
    if not db_producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
        
    db_producto.titulo = producto.titulo
    db_producto.fecha_publicacion = producto.fecha_publicacion
    db_producto.url_soporte = producto.url_soporte
    db_producto.subtipologia_id = producto.subtipologia_id
    if hasattr(producto, "presupuesto_ejecutado"):
        db_producto.presupuesto_ejecutado = producto.presupuesto_ejecutado
    if hasattr(producto, "pais"):
        db_producto.pais = producto.pais
    if hasattr(producto, "ambito"):
        db_producto.ambito = producto.ambito
        
    # 1.5 Actualizar Entregable / Proyecto
    entregables_actuales = session.exec(select(Entregable).where(Entregable.producto_id == producto_id)).all()
    necesita_nuevo = True
    
    # Check if we already have the EXACT link we need
    for e in entregables_actuales:
        if producto.entregable_id and e.id == producto.entregable_id:
            necesita_nuevo = False
            break
        elif not producto.entregable_id and producto.proyecto_id and e.proyecto_id == producto.proyecto_id and e.descripcion == "Producto Adicional (Fuera de los compromisos)":
            necesita_nuevo = False
            break

    # Unlink everything that is NOT the correct one
    for e in entregables_actuales:
        if not necesita_nuevo:
            # If we don't need a new one, we must keep the correct one and unlink the rest
            if producto.entregable_id and e.id == producto.entregable_id:
                continue
            if not producto.entregable_id and producto.proyecto_id and e.proyecto_id == producto.proyecto_id and e.descripcion == "Producto Adicional (Fuera de los compromisos)":
                continue
                
        e.producto_id = None
        if e.descripcion == "Producto Adicional (Fuera de los compromisos)":
            session.delete(e)
        else:
            e.estado = "Pendiente"
            session.add(e)
            
    if necesita_nuevo:
        if producto.entregable_id:
            db_entregable = session.get(Entregable, producto.entregable_id)
            if db_entregable:
                db_entregable.estado = "Entregado"
                db_entregable.producto_id = db_producto.id
                session.add(db_entregable)
        elif producto.proyecto_id:
            nuevo_entregable = Entregable(
                descripcion="Producto Adicional (Fuera de los compromisos)",
                estado="Entregado",
                proyecto_id=producto.proyecto_id,
                producto_id=db_producto.id
            )
            session.add(nuevo_entregable)
    
    # 2. Actualizar Relaciones con Grupos (Borrar y Reinsertar)
    session.exec(select(GrupoProducto).where(GrupoProducto.producto_id == producto_id))
    grupos_actuales = session.exec(select(GrupoProducto).where(GrupoProducto.producto_id == producto_id)).all()
    for g in grupos_actuales:
        session.delete(g)
    
    for grupo_id in producto.grupos:
        rel_grupo = GrupoProducto(producto_id=db_producto.id, grupo_id=grupo_id)
        session.add(rel_grupo)

    # 3. Actualizar Relaciones con Autores (Borrar y Reinsertar)
    autores_actuales = session.exec(select(AutorProducto).where(AutorProducto.producto_id == producto_id)).all()
    for a in autores_actuales:
        session.delete(a)
        
    for investigador_id in producto.autores:
        rel_autor = AutorProducto(producto_id=db_producto.id, investigador_id=investigador_id, rol_autoria="Autor")
        session.add(rel_autor)

    # 4. Actualización en tabla hija
    detalles = producto.detalles_especificos
    tipo = detalles.get("tipo")
    if tipo == "gnc_articulo":
        hijo = session.exec(select(GncArticulo).where(GncArticulo.producto_id == producto_id)).first()
        if hijo:
            hijo.revista_nombre = detalles.get("revista_nombre", "")
            hijo.revista_issn = detalles.get("revista_issn", "")
            hijo.categoria_publindex = detalles.get("categoria_publindex", "N/A")
            hijo.categoria_sjr = detalles.get("categoria_sjr")
            hijo.cuartil_jcr = detalles.get("cuartil_jcr")
            hijo.fuente_categorizacion = detalles.get("fuente_categorizacion")
            hijo.doi_url = detalles.get("doi_url")
        else:
            # Si no existía, crearlo
            hijo = GncArticulo(producto_id=producto_id, **detalles)
            session.add(hijo)
    elif tipo == "gnc_libro":
        hijo = session.exec(select(GncLibro).where(GncLibro.producto_id == producto_id)).first()
        if hijo:
            hijo.sello_editorial = detalles.get("sello_editorial", "")
            hijo.isbn = detalles.get("isbn", "")
            hijo.categoria = detalles.get("categoria")
            hijo.url_libro = detalles.get("url_libro")
        else:
            hijo = GncLibro(producto_id=producto_id, **detalles)
            session.add(hijo)
    elif tipo == "gnc_capitulo":
        hijo = session.exec(select(GncCapitulo).where(GncCapitulo.producto_id == producto_id)).first()
        if hijo:
            hijo.nombre_libro_editorial = detalles.get("nombre_libro_editorial", "")
            hijo.isbn_mayor = detalles.get("isbn_mayor", "")
            hijo.url_capitulo = detalles.get("url_capitulo")
        else:
            hijo = GncCapitulo(producto_id=producto_id, **detalles)
            session.add(hijo)
            
    session.add(db_producto)
    session.commit()
    
    return {"mensaje": "Producto actualizado con éxito"}

@app.delete("/api/productos/{producto_id}", tags=["Productos"])
def eliminar_producto(producto_id: int, session: SessionDep):
    db_producto = session.get(ProductoBase, producto_id)
    if not db_producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
        
    # Borrar relaciones
    grupos_actuales = session.exec(select(GrupoProducto).where(GrupoProducto.producto_id == producto_id)).all()
    for g in grupos_actuales: session.delete(g)
        
    autores_actuales = session.exec(select(AutorProducto).where(AutorProducto.producto_id == producto_id)).all()
    for a in autores_actuales: session.delete(a)
        
    # Borrar posibles hijos (solo GNC por ahora para el prototipo, se puede extender)
    for model in [GncArticulo, GncLibro, GncCapitulo]:
        hijo = session.exec(select(model).where(model.producto_id == producto_id)).first()
        if hijo: session.delete(hijo)
            
    # Actualizar o borrar el Entregable asociado
    entregables_actuales = session.exec(select(Entregable).where(Entregable.producto_id == producto_id)).all()
    for e in entregables_actuales:
        e.producto_id = None
        if e.descripcion == "Producto Adicional (Fuera de los compromisos)":
            session.delete(e)
        else:
            e.estado = "Pendiente"
            session.add(e)
            
    # Borrar registro base
    session.delete(db_producto)
    session.commit()
    
    return {"mensaje": "Producto eliminado exitosamente"}

@app.get("/api/tipologias", response_model=List[TipologiaRead], tags=["Tipologias"])
def obtener_tipologias(session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(Tipologia).options(selectinload(Tipologia.subtipologias))
    return session.exec(query).all()

# ==========================================
# ENDPOINTS: GESTIÓN INTERNA (CONVOCATORIAS)
# ==========================================

@app.get("/api/convocatorias", response_model=List[ConvocatoriaListRead], tags=["Convocatorias"])
def obtener_convocatorias(session: SessionDep):
    from sqlalchemy.orm import selectinload
    # Sólo cargamos los proyectos, no sus entregables o investigadores, para la vista de lista
    query = select(ConvocatoriaBase).options(selectinload(ConvocatoriaBase.proyectos))
    db_convs = session.exec(query).all()
    result = []
    for c in db_convs:
        result.append(ConvocatoriaListRead(
            id=c.id,
            nombre=c.nombre,
            anio=c.anio,
            fecha_inicio=c.fecha_inicio,
            fecha_fin=c.fecha_fin,
            activa=c.activa,
            proyectos=[ProyectoInternoBasicRead(id=p.id, radicado=p.radicado, convocatoria_id=p.convocatoria_id) for p in c.proyectos]
        ))
    return result

@app.post("/api/convocatorias", tags=["Convocatorias"])
def crear_convocatoria(convocatoria: ConvocatoriaCreate, session: SessionDep):
    db_conv = ConvocatoriaBase(
        nombre=convocatoria.nombre,
        anio=convocatoria.anio,
        fecha_inicio=convocatoria.fecha_inicio,
        fecha_fin=convocatoria.fecha_fin,
        activa=convocatoria.activa
    )
    session.add(db_conv)
    session.commit()
    session.refresh(db_conv)
    return db_conv

@app.put("/api/convocatorias/{convocatoria_id}", response_model=ConvocatoriaRead, tags=["Convocatorias"])
def actualizar_convocatoria(convocatoria_id: int, convocatoria: ConvocatoriaUpdate, session: SessionDep):
    db_conv = session.get(ConvocatoriaBase, convocatoria_id)
    if not db_conv:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    
    update_data = convocatoria.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_conv, key, value)
        
    session.add(db_conv)
    session.commit()
    session.refresh(db_conv)
    
    # Return it populated
    from sqlalchemy.orm import selectinload
    query = select(ConvocatoriaBase).where(ConvocatoriaBase.id == convocatoria_id).options(selectinload(ConvocatoriaBase.proyectos).selectinload(ProyectoInterno.entregables))
    db_conv_full = session.exec(query).first()
    
    return ConvocatoriaRead(
        id=db_conv_full.id,
        nombre=db_conv_full.nombre,
        anio=db_conv_full.anio,
        fecha_inicio=db_conv_full.fecha_inicio,
        fecha_fin=db_conv_full.fecha_fin,
        activa=db_conv_full.activa,
        proyectos=[ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            convocatoria_id=p.convocatoria_id,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
                estado=e.estado,
                producto_id=e.producto_id
            ) for e in p.entregables]
        ) for p in db_conv_full.proyectos]
    )

@app.delete("/api/convocatorias/{convocatoria_id}", tags=["Convocatorias"])
def eliminar_convocatoria(convocatoria_id: int, session: SessionDep):
    db_conv = session.get(ConvocatoriaBase, convocatoria_id)
    if not db_conv:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    session.delete(db_conv)
    session.commit()
    return {"ok": True}

@app.get("/api/convocatorias/{convocatoria_id}", response_model=ConvocatoriaRead, tags=["Convocatorias"])
def obtener_convocatoria_por_id(convocatoria_id: int, session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ConvocatoriaBase).where(ConvocatoriaBase.id == convocatoria_id).options(selectinload(ConvocatoriaBase.proyectos).selectinload(ProyectoInterno.entregables))
    db_conv = session.exec(query).first()
    if not db_conv:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
        
    return ConvocatoriaRead(
        id=db_conv.id,
        nombre=db_conv.nombre,
        anio=db_conv.anio,
        fecha_inicio=db_conv.fecha_inicio,
        fecha_fin=db_conv.fecha_fin,
        activa=db_conv.activa,
        proyectos=[ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            convocatoria_id=p.convocatoria_id,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
                estado=e.estado,
                producto_id=e.producto_id
            ) for e in p.entregables]
        ) for p in db_conv.proyectos]
    )

@app.get("/api/proyectos", response_model=List[ProyectoInternoRead], tags=["Convocatorias"])
def obtener_proyectos(session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).options(selectinload(ProyectoInterno.entregables), selectinload(ProyectoInterno.investigadores))
    db_proyectos = session.exec(query).all()
    result = []
    for p in db_proyectos:
        result.append(ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            convocatoria_id=p.convocatoria_id,
            tipo=p.tipo,
            facultad_lider=p.facultad_lider,
            facultades_articuladas=p.facultades_articuladas,
            programa_lider=p.programa_lider,
            programas_articulados=p.programas_articulados,
            grupo_investigacion_lider=p.grupo_investigacion_lider,
            grupos_investigacion_articulados=p.grupos_investigacion_articulados,
            linea_investigacion=p.linea_investigacion,
            fecha_inicio=p.fecha_inicio,
            fecha_fin=p.fecha_fin,
            tipo_investigacion=p.tipo_investigacion,
            presupuesto_total=p.presupuesto_total,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
                estado=e.estado,
                producto_id=e.producto_id
            ) for e in p.entregables],
            investigadores=[ProyectoInvestigadorRead(
                id=i.id,
                proyecto_id=i.proyecto_id,
                investigador_nombre=i.investigador_nombre,
                investigador_cc=i.investigador_cc,
                investigador_correo=i.investigador_correo,
                rol=i.rol,
                vinculacion=i.vinculacion,
                horas_dedicacion_semanal=i.horas_dedicacion_semanal,
                semanas_dedicacion=i.semanas_dedicacion,
                horas_dedicacion_total=i.horas_dedicacion_total
            ) for i in p.investigadores]
        ))
    return result

@app.post("/api/proyectos", tags=["Convocatorias"])
def crear_proyecto(proyecto: ProyectoInternoCreate, session: SessionDep):
    db_proyecto = ProyectoInterno(
        radicado=proyecto.radicado,
        nombre_proyecto=proyecto.nombre_proyecto,
        convocatoria_id=proyecto.convocatoria_id,
        tipo=proyecto.tipo,
        facultad_lider=proyecto.facultad_lider,
        facultades_articuladas=proyecto.facultades_articuladas,
        programa_lider=proyecto.programa_lider,
        programas_articulados=proyecto.programas_articulados,
        grupo_investigacion_lider=proyecto.grupo_investigacion_lider,
        grupos_investigacion_articulados=proyecto.grupos_investigacion_articulados,
        linea_investigacion=proyecto.linea_investigacion,
        fecha_inicio=proyecto.fecha_inicio,
        fecha_fin=proyecto.fecha_fin,
        tipo_investigacion=proyecto.tipo_investigacion,
        presupuesto_total=proyecto.presupuesto_total
    )
    session.add(db_proyecto)
    session.commit()
    session.refresh(db_proyecto)
    
    if proyecto.investigadores:
        for inv in proyecto.investigadores:
            db_inv = ProyectoInvestigador(
                proyecto_id=db_proyecto.id,
                investigador_nombre=inv.investigador_nombre,
                investigador_cc=inv.investigador_cc,
                investigador_correo=inv.investigador_correo,
                rol=inv.rol,
                vinculacion=inv.vinculacion,
                horas_dedicacion_semanal=inv.horas_dedicacion_semanal,
                semanas_dedicacion=inv.semanas_dedicacion,
                horas_dedicacion_total=inv.horas_dedicacion_total
            )
            session.add(db_inv)
        session.commit()
        
    return db_proyecto

@app.get("/api/proyectos/{proyecto_id}", response_model=ProyectoInternoRead, tags=["Convocatorias"])
def obtener_proyecto_por_id(proyecto_id: int, session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).where(ProyectoInterno.id == proyecto_id).options(selectinload(ProyectoInterno.entregables), selectinload(ProyectoInterno.investigadores))
    db_proyecto = session.exec(query).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
        
    presupuesto_ejecutado_total = 0.0
    for e in db_proyecto.entregables:
        if e.producto_id:
            db_prod = session.get(ProductoBase, e.producto_id)
            if db_prod and db_prod.presupuesto_ejecutado:
                presupuesto_ejecutado_total += db_prod.presupuesto_ejecutado

    return ProyectoInternoRead(
        id=db_proyecto.id,
        radicado=db_proyecto.radicado,
        nombre_proyecto=db_proyecto.nombre_proyecto,
        convocatoria_id=db_proyecto.convocatoria_id,
        tipo=db_proyecto.tipo,
        facultad_lider=db_proyecto.facultad_lider,
        facultades_articuladas=db_proyecto.facultades_articuladas,
        programa_lider=db_proyecto.programa_lider,
        programas_articulados=db_proyecto.programas_articulados,
        grupo_investigacion_lider=db_proyecto.grupo_investigacion_lider,
        grupos_investigacion_articulados=db_proyecto.grupos_investigacion_articulados,
        linea_investigacion=db_proyecto.linea_investigacion,
        fecha_inicio=db_proyecto.fecha_inicio,
        fecha_fin=db_proyecto.fecha_fin,
        tipo_investigacion=db_proyecto.tipo_investigacion,
        presupuesto_total=db_proyecto.presupuesto_total,
        presupuesto_ejecutado=presupuesto_ejecutado_total,
        entregables=[EntregableRead(
            id=e.id,
            proyecto_id=e.proyecto_id,
            descripcion=e.descripcion,
            fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
            estado=e.estado,
            producto_id=e.producto_id
        ) for e in db_proyecto.entregables],
        investigadores=[ProyectoInvestigadorRead(
            id=i.id,
            proyecto_id=i.proyecto_id,
            investigador_nombre=i.investigador_nombre,
            investigador_cc=i.investigador_cc,
            investigador_correo=i.investigador_correo,
            rol=i.rol,
            vinculacion=i.vinculacion,
            horas_dedicacion_semanal=i.horas_dedicacion_semanal,
            semanas_dedicacion=i.semanas_dedicacion,
            horas_dedicacion_total=i.horas_dedicacion_total
        ) for i in db_proyecto.investigadores]
    )

@app.put("/api/proyectos/{proyecto_id}", response_model=ProyectoInternoRead, tags=["Convocatorias"])
def actualizar_proyecto(proyecto_id: int, proyecto: ProyectoInternoUpdate, session: SessionDep):
    db_proyecto = session.get(ProyectoInterno, proyecto_id)
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
    
    update_data = proyecto.dict(exclude_unset=True, exclude={"investigadores"})
    for key, value in update_data.items():
        setattr(db_proyecto, key, value)
        
    if proyecto.investigadores is not None:
        # Delete existing investigadores
        session.exec(sqlalchemy.delete(ProyectoInvestigador).where(ProyectoInvestigador.proyecto_id == proyecto_id))
        
        # Add new ones
        for inv in proyecto.investigadores:
            db_inv = ProyectoInvestigador(
                proyecto_id=proyecto_id,
                investigador_nombre=inv.investigador_nombre,
                investigador_cc=inv.investigador_cc,
                investigador_correo=inv.investigador_correo,
                rol=inv.rol,
                vinculacion=inv.vinculacion,
                horas_dedicacion_semanal=inv.horas_dedicacion_semanal,
                semanas_dedicacion=inv.semanas_dedicacion,
                horas_dedicacion_total=inv.horas_dedicacion_total
            )
            session.add(db_inv)
            
    session.add(db_proyecto)
    session.commit()
    session.refresh(db_proyecto)
    
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).where(ProyectoInterno.id == proyecto_id).options(selectinload(ProyectoInterno.entregables), selectinload(ProyectoInterno.investigadores))
    db_proyecto_full = session.exec(query).first()
    
    presupuesto_ejecutado_total = 0.0
    if db_proyecto_full:
        for e in db_proyecto_full.entregables:
            if e.producto_id:
                db_prod = session.get(ProductoBase, e.producto_id)
                if db_prod and db_prod.presupuesto_ejecutado:
                    presupuesto_ejecutado_total += db_prod.presupuesto_ejecutado
    
    return ProyectoInternoRead(
        id=db_proyecto_full.id,
        radicado=db_proyecto_full.radicado,
        nombre_proyecto=db_proyecto_full.nombre_proyecto,
        convocatoria_id=db_proyecto_full.convocatoria_id,
        tipo=db_proyecto_full.tipo,
        facultad_lider=db_proyecto_full.facultad_lider,
        facultades_articuladas=db_proyecto_full.facultades_articuladas,
        programa_lider=db_proyecto_full.programa_lider,
        programas_articulados=db_proyecto_full.programas_articulados,
        grupo_investigacion_lider=db_proyecto_full.grupo_investigacion_lider,
        grupos_investigacion_articulados=db_proyecto_full.grupos_investigacion_articulados,
        linea_investigacion=db_proyecto_full.linea_investigacion,
        fecha_inicio=db_proyecto_full.fecha_inicio,
        fecha_fin=db_proyecto_full.fecha_fin,
        tipo_investigacion=db_proyecto_full.tipo_investigacion,
        presupuesto_total=db_proyecto_full.presupuesto_total,
        presupuesto_ejecutado=presupuesto_ejecutado_total,
        entregables=[EntregableRead(
            id=e.id,
            proyecto_id=e.proyecto_id,
            descripcion=e.descripcion,
            fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
            estado=e.estado,
            producto_id=e.producto_id
        ) for e in db_proyecto_full.entregables],
        investigadores=[ProyectoInvestigadorRead(
            id=i.id,
            proyecto_id=i.proyecto_id,
            investigador_nombre=i.investigador_nombre,
            investigador_cc=i.investigador_cc,
            investigador_correo=i.investigador_correo,
            rol=i.rol,
            vinculacion=i.vinculacion,
            horas_dedicacion_semanal=i.horas_dedicacion_semanal,
            semanas_dedicacion=i.semanas_dedicacion,
            horas_dedicacion_total=i.horas_dedicacion_total
        ) for i in db_proyecto_full.investigadores]
    )

@app.delete("/api/proyectos/{proyecto_id}", tags=["Convocatorias"])
def eliminar_proyecto(proyecto_id: int, session: SessionDep):
    db_proyecto = session.get(ProyectoInterno, proyecto_id)
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
    session.delete(db_proyecto)
    session.commit()
    return {"ok": True}

@app.post("/api/entregables", tags=["Convocatorias"])
def crear_entregable(entregable: EntregableCreate, session: SessionDep):
    db_entregable = Entregable(
        proyecto_id=entregable.proyecto_id,
        descripcion=entregable.descripcion,
        fecha_inicio=entregable.fecha_inicio,
        fecha_entrega=entregable.fecha_entrega,
        estado=entregable.estado,
        producto_id=entregable.producto_id
    )
    session.add(db_entregable)
    session.commit()
    session.refresh(db_entregable)
    return db_entregable

@app.put("/api/entregables/{entregable_id}", response_model=EntregableRead, tags=["Convocatorias"])
def actualizar_entregable(entregable_id: int, entregable: EntregableUpdate, session: SessionDep):
    db_entregable = session.get(Entregable, entregable_id)
    if not db_entregable:
        raise HTTPException(status_code=404, detail="Entregable no encontrado")
    
    update_data = entregable.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_entregable, key, value)
        
    session.add(db_entregable)
    session.commit()
    session.refresh(db_entregable)
    return db_entregable

@app.delete("/api/entregables/{entregable_id}", tags=["Convocatorias"])
def eliminar_entregable(entregable_id: int, session: SessionDep):
    db_entregable = session.get(Entregable, entregable_id)
    if not db_entregable:
        raise HTTPException(status_code=404, detail="Entregable no encontrado")
    session.delete(db_entregable)
    session.commit()
    return {"ok": True}

@app.get("/api/entregables", response_model=List[EntregableRead], tags=["Convocatorias"])
def obtener_entregables(session: SessionDep):
    db_entregables = session.exec(select(Entregable)).all()
    return [EntregableRead(
        id=e.id,
        proyecto_id=e.proyecto_id,
        descripcion=e.descripcion,
        fecha_inicio=e.fecha_inicio,
                fecha_entrega=e.fecha_entrega,
        estado=e.estado,
        producto_id=e.producto_id
    ) for e in db_entregables]


# ==========================================
# RUTAS DE CONFIGURACIÓN GLOBAL (SISTEMA)
# ==========================================

@app.get('/api/configuracion', response_model=List[ConfiguracionResponse], tags=['Configuracion'])
def obtener_configuracion(session: SessionDep):
    return session.exec(select(ConfiguracionSistema)).all()

@app.put('/api/configuracion', tags=['Configuracion'])
def actualizar_configuracion(configs: Dict[str, str], session: SessionDep):
    """
    Recibe un diccionario con pares {clave: valor} y actualiza la configuración.
    """
    for clave, nuevo_valor in configs.items():
        db_conf = session.get(ConfiguracionSistema, clave)
        if db_conf:
            db_conf.valor = nuevo_valor
            session.add(db_conf)
    session.commit()
    return {"mensaje": "Configuraciones actualizadas exitosamente"}


# ==========================================
# RUTAS DE FACULTADES Y PROGRAMAS
# ==========================================

@app.get('/api/facultades', response_model=List[FacultadResponse], tags=['Configuracion'])
def obtener_facultades(session: SessionDep):
    return session.exec(select(Facultad)).all()

@app.post('/api/facultades', response_model=FacultadResponse, tags=['Configuracion'])
def crear_facultad(fac: FacultadCreate, session: SessionDep):
    db_fac = Facultad(**fac.model_dump())
    session.add(db_fac)
    session.commit()
    session.refresh(db_fac)
    return db_fac

@app.put('/api/facultades/{facultad_id}', response_model=FacultadResponse, tags=['Configuracion'])
def actualizar_facultad(facultad_id: int, fac: FacultadCreate, session: SessionDep):
    db_fac = session.get(Facultad, facultad_id)
    if not db_fac:
        raise HTTPException(status_code=404, detail='Facultad no encontrada')
    db_fac.nombre = fac.nombre
    db_fac.activa = fac.activa
    session.commit()
    session.refresh(db_fac)
    return db_fac

@app.get('/api/programas', response_model=List[ProgramaResponse], tags=['Configuracion'])
def obtener_programas(session: SessionDep):
    return session.exec(select(Programa)).all()

@app.post('/api/programas', response_model=ProgramaResponse, tags=['Configuracion'])
def crear_programa(prog: ProgramaCreate, session: SessionDep):
    db_prog = Programa(**prog.model_dump())
    session.add(db_prog)
    session.commit()
    session.refresh(db_prog)
    return db_prog

@app.put('/api/programas/{programa_id}', response_model=ProgramaResponse, tags=['Configuracion'])
def actualizar_programa(programa_id: int, prog: ProgramaCreate, session: SessionDep):
    db_prog = session.get(Programa, programa_id)
    if not db_prog:
        raise HTTPException(status_code=404, detail='Programa no encontrado')
    db_prog.nombre = prog.nombre
    db_prog.facultad_id = prog.facultad_id
    db_prog.activa = prog.activa
    session.commit()
    session.refresh(db_prog)
    return db_prog
@app.delete('/api/facultades/{facultad_id}', tags=['Configuracion'])
def eliminar_facultad(facultad_id: int, session: SessionDep):
    db_fac = session.get(Facultad, facultad_id)
    if not db_fac:
        raise HTTPException(status_code=404, detail='Facultad no encontrada')
    session.delete(db_fac)
    session.commit()
    return {'ok': True}

@app.delete('/api/programas/{programa_id}', tags=['Configuracion'])
def eliminar_programa(programa_id: int, session: SessionDep):
    db_prog = session.get(Programa, programa_id)
    if not db_prog:
        raise HTTPException(status_code=404, detail='Programa no encontrado')
    session.delete(db_prog)
    session.commit()
    return {'ok': True}

# ==========================================
# EXPORTACIÓN A EXCEL
# ==========================================

@app.get("/api/exportar/productos", tags=["Exportar"])
def exportar_productos(
    session: SessionDep,
    tipologias: Optional[str] = None,
    convocatoria_id: Optional[int] = None
):
    query = select(
        ProductoBase.id,
        ProductoBase.titulo,
        ProductoBase.fecha_publicacion,
        ProductoBase.estado,
        ProductoBase.pais,
        ProductoBase.ambito,
        ProductoBase.presupuesto_ejecutado,
        Tipologia.nombre.label("tipologia"),
        Subtipologia.nombre.label("subtipologia"),
        ProyectoInterno.nombre.label("proyecto_nombre"),
        ProyectoInterno.radicado.label("proyecto_radicado"),
        ConvocatoriaBase.nombre.label("convocatoria")
    ).outerjoin(Subtipologia).outerjoin(Tipologia, Subtipologia.tipologia_id == Tipologia.id) \
     .outerjoin(Entregable, ProductoBase.id == Entregable.producto_id) \
     .outerjoin(ProyectoInterno, Entregable.proyecto_id == ProyectoInterno.id) \
     .outerjoin(ConvocatoriaBase, ProyectoInterno.convocatoria_id == ConvocatoriaBase.id)

    if tipologias:
        lista_tipologias = tipologias.split(",")
        query = query.where(Tipologia.id.in_(lista_tipologias))
        
    if convocatoria_id:
        query = query.where(ProyectoInterno.convocatoria_id == convocatoria_id)

    resultados = session.exec(query).all()

    data = []
    for r in resultados:
        data.append({
            "Título": r.titulo,
            "Fecha/Año Publicación": r.fecha_publicacion,
            "Estado": r.estado,
            "País": r.pais,
            "Ámbito": r.ambito,
            "Presupuesto Ejecutado": r.presupuesto_ejecutado,
            "Tipología": r.tipologia,
            "Subtipología": r.subtipologia,
            "Nombre Proyecto": r.proyecto_nombre if r.proyecto_nombre else "Sin Proyecto",
            "Radicado Proyecto": r.proyecto_radicado if r.proyecto_radicado else "N/A",
            "Convocatoria": r.convocatoria if r.convocatoria else "N/A"
        })

    df = pd.DataFrame(data)
    if df.empty:
        df = pd.DataFrame(columns=["Título", "Fecha/Año Publicación", "Estado", "País", "Ámbito", "Presupuesto Ejecutado", "Tipología", "Subtipología", "Nombre Proyecto", "Radicado Proyecto", "Convocatoria"])

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name="Productos", startrow=3)
        worksheet = writer.sheets["Productos"]
        
        # Estilo del Título Principal
        last_col_letter = chr(64 + len(df.columns)) if len(df.columns) <= 26 else 'K' # Aproximación para K columnas (11)
        worksheet.merge_cells(f'A1:{last_col_letter}1')
        worksheet['A1'] = 'REPORTE DE PRODUCCIÓN CIENTÍFICA - VIPS'
        worksheet['A1'].font = Font(size=16, bold=True, color="FFFFFF")
        worksheet['A1'].fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid") # Slate 900
        worksheet['A1'].alignment = Alignment(horizontal="center", vertical="center")
        
        # Fecha de generación
        worksheet.merge_cells(f'A2:{last_col_letter}2')
        worksheet['A2'] = f'Generado el: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}'
        worksheet['A2'].font = Font(size=11, italic=True)
        
        # Estilos de cabecera
        for col_num, value in enumerate(df.columns.values):
            cell = worksheet.cell(row=4, column=col_num + 1)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid") # Blue 500
            cell.alignment = Alignment(horizontal="center", vertical="center")
            
        # Ajustar anchos
        for col_idx, col in enumerate(worksheet.columns, 1):
            max_length = 0
            column = get_column_letter(col_idx)
            for cell in col:
                if hasattr(cell, 'row') and cell.row > 2: # Skip title rows for width calculation
                    try:
                        if cell.value and len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
            adjusted_width = (max_length + 2)
            worksheet.column_dimensions[column].width = min(adjusted_width, 60)
    
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=productos.xlsx"}
    )

@app.get("/api/exportar/convocatorias", tags=["Exportar"])
def exportar_convocatorias(
    session: SessionDep
):
    convocatorias = session.exec(select(ConvocatoriaBase)).all()
    
    data = []
    for conv in convocatorias:
        proyectos = session.exec(select(ProyectoInterno).where(ProyectoInterno.convocatoria_id == conv.id)).all()
        for proy in proyectos:
            entregables = session.exec(select(Entregable).where(Entregable.proyecto_id == proy.id)).all()
            for ent in entregables:
                producto = session.get(ProductoBase, ent.producto_id) if ent.producto_id else None
                
                data.append({
                    "Nombre Convocatoria": conv.nombre,
                    "Año": conv.anio,
                    "Estado Convocatoria": "Activa" if conv.activa else "Inactiva",
                    "Nombre Proyecto": proy.nombre_proyecto,
                    "Radicado": proy.radicado,
                    "Presupuesto Proyecto": proy.presupuesto_total,
                    "Entregable Descripción": ent.descripcion,
                    "Estado Entregable": ent.estado,
                    "Producto Vinculado": producto.titulo if producto else "No vinculado aún",
                    "Presupuesto Prod. Ejecutado": producto.presupuesto_ejecutado if producto else 0.0,
                })
        
        # If no projects, still show the convocatoria
        if not proyectos:
            data.append({
                "Nombre Convocatoria": conv.nombre,
                "Año": conv.anio,
                "Estado Convocatoria": "Activa" if conv.activa else "Inactiva",
                "Nombre Proyecto": "Sin Proyectos",
                "Radicado": "",
                "Presupuesto Proyecto": 0.0,
                "Entregable Descripción": "",
                "Estado Entregable": "",
                "Producto Vinculado": "",
                "Presupuesto Prod. Ejecutado": 0.0,
            })

    df = pd.DataFrame(data)
    if df.empty:
        df = pd.DataFrame(columns=["Nombre Convocatoria", "Año", "Estado Convocatoria", "Nombre Proyecto", "Radicado", "Presupuesto Proyecto", "Entregable Descripción", "Estado Entregable", "Producto Vinculado", "Presupuesto Prod. Ejecutado"])

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name="Convocatorias", startrow=3)
        worksheet = writer.sheets["Convocatorias"]
        
        # Estilo del Título Principal
        last_col_letter = chr(64 + len(df.columns)) if len(df.columns) <= 26 else 'J' # J para 10 columnas
        worksheet.merge_cells(f'A1:{last_col_letter}1')
        worksheet['A1'] = 'REPORTE DE GESTIÓN Y CONVOCATORIAS - VIPS'
        worksheet['A1'].font = Font(size=16, bold=True, color="FFFFFF")
        worksheet['A1'].fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
        worksheet['A1'].alignment = Alignment(horizontal="center", vertical="center")
        
        # Fecha de generación
        worksheet.merge_cells(f'A2:{last_col_letter}2')
        worksheet['A2'] = f'Generado el: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}'
        worksheet['A2'].font = Font(size=11, italic=True)
        
        # Estilos de cabecera
        for col_num, value in enumerate(df.columns.values):
            cell = worksheet.cell(row=4, column=col_num + 1)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid") # Emerald 500 para convocatorias
            cell.alignment = Alignment(horizontal="center", vertical="center")
            
        # Ajustar anchos
        for col_idx, col in enumerate(worksheet.columns, 1):
            max_length = 0
            column = get_column_letter(col_idx)
            for cell in col:
                if hasattr(cell, 'row') and cell.row > 2:
                    try:
                        if cell.value and len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
            adjusted_width = (max_length + 2)
            worksheet.column_dimensions[column].width = min(adjusted_width, 60)
    
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=convocatorias.xlsx"}
    )

@app.get("/api/exportar/proyectos", tags=["Exportar"])
def exportar_proyectos(
    session: SessionDep
):
    proyectos = session.exec(select(ProyectoInterno)).all()
    
    data = []
    for proy in proyectos:
        conv = session.get(ConvocatoriaBase, proy.convocatoria_id) if proy.convocatoria_id else None
        
        data.append({
            "Nombre Proyecto": proy.nombre_proyecto,
            "Radicado": proy.radicado,
            "Presupuesto Total": proy.presupuesto_total,
            "Aporte UCEVA": proy.aporte_uceva,
            "Aporte Contrapartida": proy.aporte_contrapartida,
            "Soporte Aprobación": proy.soporte_aprobacion or "",
            "Convocatoria": conv.nombre if conv else "Sin Convocatoria",
            "Año Convocatoria": conv.anio if conv else ""
        })
        
    df = pd.DataFrame(data)
    if df.empty:
        df = pd.DataFrame(columns=["Nombre Proyecto", "Radicado", "Presupuesto Total", "Aporte UCEVA", "Aporte Contrapartida", "Soporte Aprobación", "Convocatoria", "Año Convocatoria"])

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name="Proyectos", startrow=3)
        worksheet = writer.sheets["Proyectos"]
        
        # Estilo del Título Principal
        last_col_letter = chr(64 + len(df.columns)) if len(df.columns) <= 26 else 'H'
        worksheet.merge_cells(f'A1:{last_col_letter}2')
        title_cell = worksheet['A1']
        title_cell.value = "Listado de Proyectos de Investigación VIPS"
        title_cell.font = Font(size=18, bold=True, color="1E293B") # Slate 800
        title_cell.alignment = Alignment(horizontal="center", vertical="center")
        
        # Estilo de Cabeceras
        for col_num in range(len(df.columns)):
            cell = worksheet.cell(row=4, column=col_num + 1)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid") # Blue 500
            cell.alignment = Alignment(horizontal="center", vertical="center")
            
        # Ajustar anchos
        for col_idx, col in enumerate(worksheet.columns, 1):
            max_length = 0
            column = get_column_letter(col_idx)
            for cell in col:
                if hasattr(cell, 'row') and cell.row > 2:
                    try:
                        if cell.value and len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
            adjusted_width = (max_length + 2)
            worksheet.column_dimensions[column].width = min(adjusted_width, 60)
    
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=proyectos.xlsx"}
    )

@app.get("/api/exportar/proyectos/{id}", tags=["Exportar"])
def exportar_proyecto_consolidado(
    id: int,
    session: SessionDep
):
    proy = session.get(ProyectoInterno, id)
    if not proy:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
        
    conv = session.get(ConvocatoriaBase, proy.convocatoria_id) if proy.convocatoria_id else None
    
    # 1. Info básica del proyecto
    data_proy = [{
        "Atributo": "Nombre Proyecto",
        "Valor": proy.nombre_proyecto
    }, {
        "Atributo": "Radicado",
        "Valor": proy.radicado
    }, {
        "Atributo": "Convocatoria",
        "Valor": conv.nombre if conv else "Sin Convocatoria"
    }, {
        "Atributo": "Presupuesto Total",
        "Valor": proy.presupuesto_total
    }, {
        "Atributo": "Aporte UCEVA",
        "Valor": proy.aporte_uceva
    }, {
        "Atributo": "Aporte Contrapartida",
        "Valor": proy.aporte_contrapartida
    }]
    
    # 2. Investigadores
    investigadores = session.exec(select(ProyectoInvestigador).where(ProyectoInvestigador.proyecto_id == id)).all()
    data_inv = []
    for inv in investigadores:
        data_inv.append({
            "Nombre Investigador": inv.investigador_nombre,
            "Cédula": inv.investigador_cc,
            "Correo": inv.investigador_correo,
            "Rol": inv.rol,
            "Vinculación": inv.vinculacion
        })
        
    # 3. Entregables
    entregables = session.exec(select(Entregable).where(Entregable.proyecto_id == id)).all()
    data_ent = []
    for ent in entregables:
        producto = session.get(ProductoBase, ent.producto_id) if ent.producto_id else None
        data_ent.append({
            "Descripción": ent.descripcion,
            "Tipología Esperada": ent.tipologia_esperada or "",
            "Subtipología Esperada": ent.subtipologia_esperada or "",
            "Fecha de Inicio": ent.fecha_inicio or "",
            "Fecha de Entrega": ent.fecha_entrega or "",
            "Estado": ent.estado,
            "Producto Vinculado": producto.titulo if producto else "No vinculado"
        })
        
    df_proy = pd.DataFrame(data_proy)
    df_inv = pd.DataFrame(data_inv)
    df_ent = pd.DataFrame(data_ent)
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df_proy.to_excel(writer, index=False, sheet_name="Información General", startrow=3)
        worksheet = writer.sheets["Información General"]
        worksheet.merge_cells('A1:B2')
        title_cell = worksheet['A1']
        title_cell.value = "Consolidado de Proyecto VIPS"
        title_cell.font = Font(size=18, bold=True, color="1E293B")
        title_cell.alignment = Alignment(horizontal="center", vertical="center")
        
        for col_num in range(len(df_proy.columns)):
            cell = worksheet.cell(row=4, column=col_num + 1)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")
            cell.alignment = Alignment(horizontal="center", vertical="center")
            worksheet.column_dimensions[get_column_letter(col_num+1)].width = 40
            
        if not df_inv.empty:
            df_inv.to_excel(writer, index=False, sheet_name="Investigadores", startrow=1)
            worksheet = writer.sheets["Investigadores"]
            for col_num in range(len(df_inv.columns)):
                cell = worksheet.cell(row=2, column=col_num + 1)
                cell.font = Font(bold=True, color="FFFFFF")
                cell.fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid") # Emerald
                worksheet.column_dimensions[get_column_letter(col_num+1)].width = 30
                
        if not df_ent.empty:
            df_ent.to_excel(writer, index=False, sheet_name="Entregables", startrow=1)
            worksheet = writer.sheets["Entregables"]
            for col_num in range(len(df_ent.columns)):
                cell = worksheet.cell(row=2, column=col_num + 1)
                cell.font = Font(bold=True, color="FFFFFF")
                cell.fill = PatternFill(start_color="F59E0B", end_color="F59E0B", fill_type="solid") # Amber
                worksheet.column_dimensions[get_column_letter(col_num+1)].width = 30

    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=consolidado_proyecto_{id}.xlsx"}
    )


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
    total_investigadores = session.exec(select(func.count(func.distinct(ProyectoInvestigador.investigador_cc)))).first() or 0
    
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
        Tipologia.nombre,
        func.count(ProductoBase.id)
    ).join(
        Subtipologia, ProductoBase.subtipologia_id == Subtipologia.id, isouter=True
    ).join(
        Tipologia, Subtipologia.tipologia_id == Tipologia.id, isouter=True
    ).group_by(Tipologia.nombre)
    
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
