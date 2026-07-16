from fastapi import FastAPI, HTTPException
from typing import List
from sqlmodel import select, func

# Importaciones de nuestra base de datos y modelos
from database import SessionDep
from models import Investigador, GrupoInvestigacion, ProductoBase, Tipologia, Subtipologia, InvestigadorGrupo, GrupoProducto, AutorProducto, ProyectoInterno, Entregable, ConvocatoriaBase
from schemas import (
    InvestigadorCreate, InvestigadorRead,
    GrupoInvestigacionCreate, GrupoInvestigacionRead,
    ProductoCreate, ProductoRead, ProductoDetailRead, TipologiaRead,
    InvestigadorTopRead, TipologiaStatsRead, ProduccionAnoRead, GrupoDashboardResponse, InvestigadorDashboardResponse,
    ProyectoInternoCreate, ProyectoInternoRead, ProyectoInternoUpdate, EntregableCreate, EntregableRead,
    ConvocatoriaCreate, ConvocatoriaRead, ConvocatoriaUpdate, EntregableUpdate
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
    
    if investigador.grupos_ids:
        grupos_db = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.id.in_(investigador.grupos_ids))).all()
        db_investigador.grupos = list(grupos_db)
        
    session.add(db_investigador)
    session.commit()
    session.refresh(db_investigador)
    return db_investigador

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
    result = []
    for inv in db_investigadores:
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
            institucion=inv.institucion.nombre if inv.institucion else None
        ))
    return result

@app.get("/api/investigadores/{investigador_id}", response_model=InvestigadorRead, tags=["Investigadores"])
def obtener_investigador_por_id(investigador_id: int, session: SessionDep):
    db_investigador = session.get(Investigador, investigador_id)
    if not db_investigador:
        raise HTTPException(status_code=404, detail="Investigador no encontrado")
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
    
    if investigador_in.grupos_ids is not None:
        grupos_db = session.exec(select(GrupoInvestigacion).where(GrupoInvestigacion.id.in_(investigador_in.grupos_ids))).all()
        db_investigador.grupos = list(grupos_db)
    
    session.add(db_investigador)
    session.commit()
    session.refresh(db_investigador)
    
    return InvestigadorRead(
        id=db_investigador.id,
        nombres=db_investigador.nombres,
        apellidos=db_investigador.apellidos,
        categoria_minciencias=db_investigador.categoria,
        tipo_vinculacion=db_investigador.tipo_vinculacion_ie,
        link_cvlac=db_investigador.link_cvlac,
        activo=db_investigador.estado,
        grupos=[g.nombre for g in db_investigador.grupos]
    )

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
    session.add(db_grupo)
    session.commit()
    session.refresh(db_grupo)
    return db_grupo

@app.get("/api/grupos", response_model=List[GrupoInvestigacionRead], tags=["Grupos"])
def obtener_grupos(session: SessionDep):
    db_grupos = session.exec(select(GrupoInvestigacion)).all()
    result = []
    for g in db_grupos:
        result.append(GrupoInvestigacionRead(
            id=g.id,
            codigo_minciencias=g.codigo_grupo,
            nombre_grupo=g.nombre,
            categoria_grupo=g.categoria,
            convocatoria_minciencias=g.convocatoria,
            url_grupo=g.url_minciencias,
            lineas_investigacion=g.lineas_de_investigacion or []
        ))
    return result

@app.get("/api/grupos/{grupo_id}", response_model=GrupoInvestigacionRead, tags=["Grupos"])
def obtener_grupo_por_id(grupo_id: int, session: SessionDep):
    db_grupo = session.get(GrupoInvestigacion, grupo_id)
    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    return GrupoInvestigacionRead(
        id=db_grupo.id,
        codigo_minciencias=db_grupo.codigo_grupo,
        nombre_grupo=db_grupo.nombre,
        categoria_grupo=db_grupo.categoria,
        convocatoria_minciencias=db_grupo.convocatoria,
        url_grupo=db_grupo.url_minciencias,
        lineas_investigacion=db_grupo.lineas_de_investigacion or []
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
            selectinload(GrupoInvestigacion.investigadores).selectinload(Investigador.grupos)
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
        lineas_investigacion=db_grupo.lineas_de_investigacion or []
    )

    # Investigadores del grupo
    investigadores = []
    investigadores_top_dict = {}
    for inv in db_grupo.investigadores:
        institucion = inv.institucion.nombre if inv.institucion else None
        
        grupos_ids = [g.id for g in inv.grupos if g.id is not None]
        grupos_names = [g.nombre for g in inv.grupos]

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
            grupos_ids=grupos_ids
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
    db_grupo = session.get(GrupoInvestigacion, grupo_id)
    if not db_grupo:
        raise HTTPException(status_code=404, detail="Grupo no encontrado")
    
    db_grupo.codigo_grupo = grupo_in.codigo_minciencias
    db_grupo.nombre = grupo_in.nombre_grupo
    db_grupo.categoria = grupo_in.categoria_grupo
    db_grupo.convocatoria = grupo_in.convocatoria_minciencias
    db_grupo.url_minciencias = grupo_in.url_grupo
    db_grupo.lineas_de_investigacion = grupo_in.lineas_investigacion
    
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
        lineas_investigacion=db_grupo.lineas_de_investigacion or []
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
        subtipologia_id=producto.subtipologia_id
    )
    session.add(db_producto)
    session.commit()
    session.refresh(db_producto)

    # 1.5 Vincular a entregable si existe
    if producto.entregable_id:
        db_entregable = session.get(Entregable, producto.entregable_id)
        if db_entregable:
            db_entregable.estado = "Entregado"
            db_entregable.producto_id = db_producto.id
            session.add(db_entregable)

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
    
    return ProductoDetailRead(
        id=prod.id,
        titulo=prod.titulo,
        tipologia=tip.codigo if tip else "Otros",
        subtipologia=sub.nombre if sub else None,
        subtipologia_id=prod.subtipologia_id,
        fecha_publicacion=prod.fecha_publicacion,
        url_soporte=prod.url_soporte,
        estado="Publicado",
        fecha_registro=datetime.strptime(prod.fecha_publicacion, "%Y") if prod.fecha_publicacion and prod.fecha_publicacion.isdigit() else datetime.now(),
        grupos=grupos_ids,
        autores=autores_ids,
        detalles_especificos=detalles
    )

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

@app.get("/api/convocatorias", response_model=List[ConvocatoriaRead], tags=["Convocatorias"])
def obtener_convocatorias(session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ConvocatoriaBase).options(selectinload(ConvocatoriaBase.proyectos).selectinload(ProyectoInterno.entregables))
    db_convs = session.exec(query).all()
    result = []
    for c in db_convs:
        result.append(ConvocatoriaRead(
            id=c.id,
            nombre=c.nombre,
            anio=c.anio,
            activa=c.activa,
            proyectos=[ProyectoInternoRead(
                id=p.id,
                radicado=p.radicado,
                nombre_proyecto=p.nombre_proyecto,
                fecha_apertura=p.fecha_apertura,
                convocatoria_id=p.convocatoria_id,
                entregables=[EntregableRead(
                    id=e.id,
                    proyecto_id=e.proyecto_id,
                    descripcion=e.descripcion,
                    fecha_pactada=e.fecha_pactada,
                    estado=e.estado,
                    producto_id=e.producto_id
                ) for e in p.entregables]
            ) for p in c.proyectos]
        ))
    return result

@app.post("/api/convocatorias", tags=["Convocatorias"])
def crear_convocatoria(convocatoria: ConvocatoriaCreate, session: SessionDep):
    db_conv = ConvocatoriaBase(
        nombre=convocatoria.nombre,
        anio=convocatoria.anio,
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
        activa=db_conv_full.activa,
        proyectos=[ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            fecha_apertura=p.fecha_apertura,
            convocatoria_id=p.convocatoria_id,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_pactada=e.fecha_pactada,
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
        activa=db_conv.activa,
        proyectos=[ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            fecha_apertura=p.fecha_apertura,
            convocatoria_id=p.convocatoria_id,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_pactada=e.fecha_pactada,
                estado=e.estado,
                producto_id=e.producto_id
            ) for e in p.entregables]
        ) for p in db_conv.proyectos]
    )

@app.get("/api/proyectos", response_model=List[ProyectoInternoRead], tags=["Convocatorias"])
def obtener_proyectos(session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).options(selectinload(ProyectoInterno.entregables))
    db_proyectos = session.exec(query).all()
    result = []
    for p in db_proyectos:
        result.append(ProyectoInternoRead(
            id=p.id,
            radicado=p.radicado,
            nombre_proyecto=p.nombre_proyecto,
            fecha_apertura=p.fecha_apertura,
            convocatoria_id=p.convocatoria_id,
            entregables=[EntregableRead(
                id=e.id,
                proyecto_id=e.proyecto_id,
                descripcion=e.descripcion,
                fecha_pactada=e.fecha_pactada,
                estado=e.estado,
                producto_id=e.producto_id
            ) for e in p.entregables]
        ))
    return result

@app.post("/api/proyectos", tags=["Convocatorias"])
def crear_proyecto(proyecto: ProyectoInternoCreate, session: SessionDep):
    db_proyecto = ProyectoInterno(
        radicado=proyecto.radicado,
        nombre_proyecto=proyecto.nombre_proyecto,
        fecha_apertura=proyecto.fecha_apertura,
        convocatoria_id=proyecto.convocatoria_id
    )
    session.add(db_proyecto)
    session.commit()
    session.refresh(db_proyecto)
    return db_proyecto

@app.get("/api/proyectos/{proyecto_id}", response_model=ProyectoInternoRead, tags=["Convocatorias"])
def obtener_proyecto_por_id(proyecto_id: int, session: SessionDep):
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).where(ProyectoInterno.id == proyecto_id).options(selectinload(ProyectoInterno.entregables))
    db_proyecto = session.exec(query).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
        
    return ProyectoInternoRead(
        id=db_proyecto.id,
        radicado=db_proyecto.radicado,
        nombre_proyecto=db_proyecto.nombre_proyecto,
        fecha_apertura=db_proyecto.fecha_apertura,
        convocatoria_id=db_proyecto.convocatoria_id,
        entregables=[EntregableRead(
            id=e.id,
            proyecto_id=e.proyecto_id,
            descripcion=e.descripcion,
            fecha_pactada=e.fecha_pactada,
            estado=e.estado,
            producto_id=e.producto_id
        ) for e in db_proyecto.entregables]
    )

@app.put("/api/proyectos/{proyecto_id}", response_model=ProyectoInternoRead, tags=["Convocatorias"])
def actualizar_proyecto(proyecto_id: int, proyecto: ProyectoInternoUpdate, session: SessionDep):
    db_proyecto = session.get(ProyectoInterno, proyecto_id)
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
    
    update_data = proyecto.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_proyecto, key, value)
        
    session.add(db_proyecto)
    session.commit()
    session.refresh(db_proyecto)
    
    from sqlalchemy.orm import selectinload
    query = select(ProyectoInterno).where(ProyectoInterno.id == proyecto_id).options(selectinload(ProyectoInterno.entregables))
    db_proyecto_full = session.exec(query).first()
    
    return ProyectoInternoRead(
        id=db_proyecto_full.id,
        radicado=db_proyecto_full.radicado,
        nombre_proyecto=db_proyecto_full.nombre_proyecto,
        fecha_apertura=db_proyecto_full.fecha_apertura,
        convocatoria_id=db_proyecto_full.convocatoria_id,
        entregables=[EntregableRead(
            id=e.id,
            proyecto_id=e.proyecto_id,
            descripcion=e.descripcion,
            fecha_pactada=e.fecha_pactada,
            estado=e.estado,
            producto_id=e.producto_id
        ) for e in db_proyecto_full.entregables]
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
        fecha_pactada=entregable.fecha_pactada,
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
        fecha_pactada=e.fecha_pactada,
        estado=e.estado,
        producto_id=e.producto_id
    ) for e in db_entregables]