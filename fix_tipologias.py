from sqlmodel import Session, select, delete
from database import engine
from models import Tipologia, Subtipologia

DATA = {
    "GNC": {
        "nombre": "Generación de Nuevo Conocimiento",
        "subtipos": [
            "Artículos",
            "Libros",
            "Capítulos de libro",
            "Patentes",
            "Variedades vegetales",
            "Nuevas creaciones artísticas"
        ]
    },
    "FRH": {
        "nombre": "Formación de Recurso Humano",
        "subtipos": [
            "Dirección de tesis doctorado",
            "Dirección de tesis de maestría o de especialidad clínica",
            "Dirección de tesis pregrado",
            "Monografía de conclusión de curso de perfeccionamiento / especialización",
            "Iniciación científica",
            "Trabajos dirigidos / Tutorías de otro tipo"
        ]
    },
    "PASC": {
        "nombre": "Apropiación Social del Conocimiento",
        "subtipos": [
            "Talleres de Creación",
            "Estrategias de comunicación (libros, doc)",
            "Apropiación social en salud",
            "Proyectos pedagógicos"
        ]
    },
    "DTeI": {
        "nombre": "Desarrollo Tecnológico e Innovación",
        "subtipos": [
            "Productos tecnológicos certificados",
            "Regulaciones o normas técnicas",
            "Empresas de base tecnológica (Spin-Off)",
            "Innovaciones en gestión o procesos"
        ]
    }
}

def fix_tipologias():
    print("Limpiando tipologias y subtipologias antiguas...")
    with Session(engine) as session:
        # Primero borramos todas las subtipologias (dependen de tipologias)
        session.exec(delete(Subtipologia))
        session.commit()
        
        # Luego borramos las tipologias
        session.exec(delete(Tipologia))
        session.commit()
        
        print("Insertando datos limpios...")
        
        for codigo, info in DATA.items():
            # Crear tipologia
            tipologia = Tipologia(codigo=codigo, nombre=info["nombre"])
            session.add(tipologia)
            session.commit()
            session.refresh(tipologia)
            
            # Crear subtipologias
            for sub in info["subtipos"]:
                subtipologia = Subtipologia(nombre=sub, tipologia_id=tipologia.id)
                session.add(subtipologia)
            
            session.commit()
            print(f"- {codigo} insertada con {len(info['subtipos'])} subtipos.")
            
    print("¡Base de datos depurada y lista!")

if __name__ == "__main__":
    fix_tipologias()
