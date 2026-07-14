import pandas as pd

file_path = 'datasets/dp_EventosCientificos.xlsx'
df = pd.read_excel(file_path)

print("Columnas:", df.columns.tolist())

subtipo_col = next((col for col in df.columns if 'subtipo' in str(col).lower()), None)
if subtipo_col:
    print(f"\nValores únicos en '{subtipo_col}':")
    print(df[subtipo_col].dropna().unique())
else:
    print("\nNo se encontró columna para Subtipo.")
