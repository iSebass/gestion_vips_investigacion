import os
import json

JSON_FOLDER = "informacion_grupos_uceva"
invius_code = "COL0017905"

unique_investigadores = set()
total_without_invius = 0
total_with_invius = 0
invius_count = 0

for filename in os.listdir(JSON_FOLDER):
    if filename.startswith("COL") and filename.endswith(".json"):
        codigo = filename.replace(".json", "")
        
        with open(os.path.join(JSON_FOLDER, filename), 'r', encoding='utf-8') as f:
            detalle = json.load(f)
            
        integrantes = detalle.get("integrantes", [])
        
        for integrante in integrantes:
            # Prefer link_cvlac for uniqueness, fallback to name if missing
            cvlac = integrante.get("link_cvlac")
            nombre = integrante.get("nombre", "")
            
            identifier = cvlac if cvlac else nombre
            
            total_with_invius += 1
            if codigo != invius_code:
                unique_investigadores.add(identifier)
                total_without_invius += 1
            else:
                invius_count += 1

print(f"Total registros en crudo (todos los grupos): {total_with_invius}")
print(f"Registros del grupo INVIUS ({invius_code}): {invius_count}")
print(f"Registros en crudo sin contar INVIUS: {total_without_invius}")
print(f"Investigadores ÚNICOS sin contar INVIUS: {len(unique_investigadores)}")
