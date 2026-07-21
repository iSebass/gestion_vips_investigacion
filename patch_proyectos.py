import sqlite3

def apply_patch():
    conn = sqlite3.connect('vips_database.db')
    cursor = conn.cursor()

    print("Adding columns to proyectos_internos...")
    columns_to_add = [
        ("tipo", "VARCHAR"),
        ("facultad_lider", "VARCHAR"),
        ("facultades_articuladas", "VARCHAR"),
        ("programa_lider", "VARCHAR"),
        ("programas_articulados", "VARCHAR"),
        ("grupo_investigacion_lider", "VARCHAR"),
        ("grupos_investigacion_articulados", "VARCHAR"),
        ("linea_investigacion", "VARCHAR"),
        ("duracion_proyecto", "VARCHAR"),
        ("tipo_investigacion", "VARCHAR"),
        ("presupuesto_total", "FLOAT")
    ]

    for col_name, col_type in columns_to_add:
        try:
            cursor.execute(f"ALTER TABLE proyectos_internos ADD COLUMN {col_name} {col_type}")
            print(f"Added column {col_name}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print(f"Column {col_name} already exists.")
            else:
                print(f"Error adding {col_name}: {e}")

    print("Creating table proyectos_investigadores...")
    try:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS proyectos_investigadores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                proyecto_id INTEGER REFERENCES proyectos_internos(id) ON DELETE CASCADE,
                investigador_nombre VARCHAR,
                investigador_cc VARCHAR,
                investigador_correo VARCHAR,
                rol VARCHAR,
                vinculacion VARCHAR,
                horas_dedicacion_semanal FLOAT,
                semanas_dedicacion INTEGER,
                horas_dedicacion_total FLOAT
            )
        """)
        print("Created table proyectos_investigadores")
    except Exception as e:
        print(f"Error creating table: {e}")

    conn.commit()
    conn.close()
    print("Patch applied successfully.")

if __name__ == "__main__":
    apply_patch()
