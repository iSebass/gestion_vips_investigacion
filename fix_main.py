import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Fix ConvocatoriaListRead
content = content.replace(
"""        result.append(ConvocatoriaListRead(
            id=c.id,
            nombre=c.nombre,
            anio=c.anio,
            activa=c.activa,""",
"""        result.append(ConvocatoriaListRead(
            id=c.id,
            nombre=c.nombre,
            anio=c.anio,
            fecha_inicio=c.fecha_inicio,
            fecha_fin=c.fecha_fin,
            activa=c.activa,""")

# Fix ConvocatoriaBase construction
content = content.replace(
"""    db_conv = ConvocatoriaBase(
        nombre=convocatoria.nombre,
        anio=convocatoria.anio,
        activa=convocatoria.activa
    )""",
"""    db_conv = ConvocatoriaBase(
        nombre=convocatoria.nombre,
        anio=convocatoria.anio,
        fecha_inicio=convocatoria.fecha_inicio,
        fecha_fin=convocatoria.fecha_fin,
        activa=convocatoria.activa
    )""")

# Fix ConvocatoriaRead
content = content.replace(
"""    return ConvocatoriaRead(
        id=db_conv_full.id,
        nombre=db_conv_full.nombre,
        anio=db_conv_full.anio,
        activa=db_conv_full.activa,""",
"""    return ConvocatoriaRead(
        id=db_conv_full.id,
        nombre=db_conv_full.nombre,
        anio=db_conv_full.anio,
        fecha_inicio=db_conv_full.fecha_inicio,
        fecha_fin=db_conv_full.fecha_fin,
        activa=db_conv_full.activa,""")

content = content.replace(
"""    return ConvocatoriaRead(
        id=db_conv.id,
        nombre=db_conv.nombre,
        anio=db_conv.anio,
        activa=db_conv.activa,""",
"""    return ConvocatoriaRead(
        id=db_conv.id,
        nombre=db_conv.nombre,
        anio=db_conv.anio,
        fecha_inicio=db_conv.fecha_inicio,
        fecha_fin=db_conv.fecha_fin,
        activa=db_conv.activa,""")

# Fix EntregableRead
content = content.replace("fecha_pactada=e.fecha_pactada,", "fecha_inicio=e.fecha_inicio,\n                fecha_entrega=e.fecha_entrega,")
content = content.replace("fecha_pactada=entregable.fecha_pactada,", "fecha_inicio=entregable.fecha_inicio,\n        fecha_entrega=entregable.fecha_entrega,")

# Fix Excel export
content = content.replace(
"""            "Fecha Pactada": ent.fecha_pactada or "",
""",
"""            "Fecha de Inicio": ent.fecha_inicio or "",
            "Fecha de Entrega": ent.fecha_entrega or "",
""")

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
