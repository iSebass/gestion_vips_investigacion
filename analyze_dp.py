import pandas as pd

file_path = 'datasets/dp_DataSet + IA.xlsx'
df = pd.read_excel(file_path)

print("Columnas encontradas:")
print(df.columns.tolist())

if 'Subtipo' in df.columns:
    print("\nValores únicos en 'Subtipo':")
    print(df['Subtipo'].unique())
else:
    print("\nNo se encontró la columna 'Subtipo'.")
