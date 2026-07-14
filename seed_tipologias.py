import pandas as pd
from sqlmodel import Session, select
from database import engine
from models import Tipologia, Subtipologia

FILE_PATH = "datasets/Reporte_Produccion_Pares_2020_2025_Final.xlsx"

MAPPING = {
    "GNC": {
        "nombre": "Generación de Nuevo Conocimiento",
        "columna": "Tipo de registro"
    },
    "FRH": {
        "nombre": "Formación de Recurso Humano",
        "columna": "Trabajo dirigido"
    },
    "DTeI": {
        "nombre": "Desarrollo Tecnológico e Innovación",
        "columna": "Subtipo"
    },
    "PASC": {
        "nombre": "Apropiación Social del Conocimiento",
        "columna": "Subtipo"
    },
    "DP": {
        "nombre": "Divulgación Pública",
        "columna": "Subtipo"
    }
}

def poblar_tipologias():
    print("Leyendo Excel...")
    xls = pd.ExcelFile(FILE_PATH)
    
    with Session(engine) as session:
        for codigo, config in MAPPING.items():
            if codigo not in xls.sheet_names:
                continue
                
            # Crear o recuperar tipologia
            tipologia = session.exec(select(Tipologia).where(Tipologia.codigo == codigo)).first()
            if not tipologia:
                tipologia = Tipologia(codigo=codigo, nombre=config["nombre"])
                session.add(tipologia)
                session.commit()
                session.refresh(tipologia)
                
            print(f"Procesando subtipologías de {codigo}...")
            
            # Leer subtipologías de la hoja
            df = pd.read_excel(xls, sheet_name=codigo)
            columna_objetivo = config["columna"]
            
            if columna_objetivo in df.columns:
                subtipos = df[columna_objetivo].dropna().unique()
                
                for sub in subtipos:
                    sub_limpio = str(sub).strip()
                    
                    if not sub_limpio:
                        continue
                        
                    # Verificar si existe
                    sub_db = session.exec(
                        select(Subtipologia).where(
                            Subtipologia.nombre == sub_limpio, 
                            Subtipologia.tipologia_id == tipologia.id
                        )
                    ).first()
                    
                    if not sub_db:
                        nuevo_sub = Subtipologia(nombre=sub_limpio, tipologia_id=tipologia.id)
                        session.add(nuevo_sub)
                
        session.commit()
        print("Tipologías y subtipologías cargadas con éxito.")

if __name__ == "__main__":
    poblar_tipologias()
