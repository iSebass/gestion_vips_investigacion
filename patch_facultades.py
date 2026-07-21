import asyncio
from sqlmodel import Session, select, SQLModel, text
from database import engine
from models import Facultad, Programa

# Create tables
SQLModel.metadata.create_all(engine)

FACULTADES_DATA = [
    {
        "nombre": "Facultad de Ciencias Jurídicas y Humanísticas",
        "programas": [
            "Comunicación Transmedia",
            "Derecho",
            "Psicología",
            "Especialización en Derecho Constitucional",
            "Especialización en Derecho Administrativo"
        ]
    },
    {
        "nombre": "Facultad de Ciencias de la Salud",
        "programas": [
            "Medicina",
            "Enfermería",
            "Tecnología en Regencia de Farmacia",
            "Curso de Premédico"
        ]
    },
    {
        "nombre": "Facultad de Ingeniería",
        "programas": [
            "Ingeniería en Energías",
            "Ingeniería de Sistemas",
            "Ingeniería Agropecuaria",
            "Ingeniería Electrónica",
            "Ingeniería Ambiental",
            "Ingeniería Industrial",
            "Ingeniería Biomédica",
            "Tecnología en Obras Civiles",
            "Tecnología en Abastecimiento y Logística",
            "Especialización en Gestión Ambiental",
            "Especialización en Seguridad y Salud en el Trabajo",
            "Especialización en Sistemas Telemáticos"
        ]
    },
    {
        "nombre": "Facultad de Ciencias Administrativas, Económicas y Contables",
        "programas": [
            "Comercio Internacional",
            "Contaduría Pública",
            "Administración de Empresas",
            "Administración de Servicios de Salud",
            "Especialización en Operaciones Bursátiles",
            "Especialización en Gerencia Logística Internacional",
            "Especialización en Gestión Pública"
        ]
    },
    {
        "nombre": "Facultad de Ciencias de la Educación",
        "programas": [
            "Licenciatura en Educación Infantil",
            "Licenciatura en Educación Física, Recreación y Deportes",
            "Licenciatura en Lenguas Extranjeras",
            "Licenciatura en Ciencias Sociales",
            "Departamento de Idiomas",
            "Maestría en Bilingüismo y Educación",
            "Maestría en Pedagogía",
            "Maestría en Pedagogía de la Cultura Física"
        ]
    }
]

def seed_data():
    with Session(engine) as session:
        # Limpiar datos anteriores
        session.exec(text("TRUNCATE TABLE programas_academicos CASCADE"))
        session.exec(text("TRUNCATE TABLE facultades CASCADE"))
        session.commit()

        for fac_data in FACULTADES_DATA:
            fac = session.exec(select(Facultad).where(Facultad.nombre == fac_data["nombre"])).first()
            if not fac:
                fac = Facultad(nombre=fac_data["nombre"], activa=True)
                session.add(fac)
                session.commit()
                session.refresh(fac)
            
            for prog_name in fac_data["programas"]:
                prog = session.exec(select(Programa).where(Programa.nombre == prog_name, Programa.facultad_id == fac.id)).first()
                if not prog:
                    prog = Programa(nombre=prog_name, facultad_id=fac.id, activa=True)
                    session.add(prog)
        session.commit()
        print("Data seeded successfully with updated structure!")

if __name__ == "__main__":
    seed_data()
