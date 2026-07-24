import sqlalchemy
from sqlmodel import create_engine

# URL de Postgres
DATABASE_URI = "postgresql://postgres.zvknwqhtmgtdlblrtfmp:L3VCN6%2Cwrumn%2B%24k@aws-1-us-east-1.pooler.supabase.com:5432/postgres"

def apply_patch():
    engine = create_engine(DATABASE_URI)
    
    columns_to_add = [
        ("tipo", "VARCHAR"),
        ("facultad_lider", "VARCHAR"),
        ("facultades_articuladas", "VARCHAR"),
        ("programa_lider", "VARCHAR"),
        ("programas_articulados", "VARCHAR"),
        ("grupo_investigacion_lider", "VARCHAR"),
        ("grupos_investigacion_articulados", "VARCHAR"),
        ("linea_investigacion", "VARCHAR"),
        ("fecha_inicio", "VARCHAR"),
        ("fecha_fin", "VARCHAR"),
        ("tipo_investigacion", "VARCHAR"),
        ("presupuesto_total", "FLOAT")
    ]
    
    print("Adding columns to proyectos_internos...")
    for col_name, col_type in columns_to_add:
        try:
            with engine.begin() as conn:
                conn.execute(sqlalchemy.text(f"ALTER TABLE proyectos_internos ADD COLUMN {col_name} {col_type};"))
            print(f"Added column {col_name}")
        except sqlalchemy.exc.ProgrammingError as e:
            if "already exists" in str(e).lower():
                print(f"Column {col_name} already exists.")
            else:
                print(f"Error adding {col_name}: {e}")
        except Exception as e:
            print(f"Error adding {col_name}: {e}")

    print("Creating table proyectos_investigadores...")
    try:
        with engine.begin() as conn:
            conn.execute(sqlalchemy.text("""
                CREATE TABLE IF NOT EXISTS proyectos_investigadores (
                    id SERIAL PRIMARY KEY,
                    proyecto_id INTEGER REFERENCES proyectos_internos(id) ON DELETE CASCADE,
                    investigador_nombre VARCHAR,
                    investigador_cc VARCHAR,
                    investigador_correo VARCHAR,
                    rol VARCHAR,
                    vinculacion VARCHAR,
                    horas_dedicacion_semanal FLOAT,
                    semanas_dedicacion INTEGER,
                    horas_dedicacion_total FLOAT
                );
            """))
        print("Created table proyectos_investigadores")
    except Exception as e:
        print(f"Error creating table: {e}")

    print("Patch applied successfully.")

if __name__ == "__main__":
    apply_patch()
