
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
            "Fecha Pactada": ent.fecha_pactada or "",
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
