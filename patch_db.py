from database import engine
from sqlmodel import SQLModel, text
import models

def patch():
    SQLModel.metadata.create_all(engine)
    with engine.begin() as conn:
        try:
            conn.execute(text("ALTER TABLE investigadores ADD COLUMN institucion_id INTEGER"))
            conn.execute(text("ALTER TABLE investigadores ADD CONSTRAINT fk_institucion FOREIGN KEY(institucion_id) REFERENCES instituciones(id)"))
            print("Patched successfully")
        except Exception as e:
            print(f"Already patched or error: {e}")
        try:
            conn.execute(text("INSERT INTO instituciones (nombre, tipo, ubicacion) VALUES ('UCEVA - Unidad Central del Valle del Cauca', 'Nacional', 'Valle del Cauca') ON CONFLICT DO NOTHING"))
            conn.execute(text("UPDATE investigadores SET institucion_id = (SELECT id FROM instituciones WHERE nombre = 'UCEVA - Unidad Central del Valle del Cauca') WHERE institucion_id IS NULL"))
            print("UCEVA data seeded successfully")
        except Exception as e:
            print(f"Seed error: {e}")

if __name__ == "__main__":
    patch()
