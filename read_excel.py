import pandas as pd
import json

file_path = "d:/LABORAL/VIPS-DESARROLLO/Investigacion/Desarrollo_GoogleCloud_Supabase/datasets/convocatorias_semilleros_completitud_gestor.xlsx"

# Leer todas las hojas
xls = pd.ExcelFile(file_path)

print("Hojas encontradas:", xls.sheet_names)
print("="*50)

for sheet in xls.sheet_names:
    print(f"\n--- HOJA: {sheet} ---")
    df = pd.read_excel(xls, sheet_name=sheet)
    print("Columnas:", df.columns.tolist())
    print("Primeras 3 filas:")
    print(df.head(3).to_string(index=False))
