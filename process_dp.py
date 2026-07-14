import pandas as pd
import numpy as np

def normalize_month(val):
    if pd.isna(val):
        return val
    val_str = str(val).strip().lower()
    
    # Try to map numeric values to month names
    month_map = {
        '1': 'Enero', '1.0': 'Enero', '01': 'Enero',
        '2': 'Febrero', '2.0': 'Febrero', '02': 'Febrero',
        '3': 'Marzo', '3.0': 'Marzo', '03': 'Marzo',
        '4': 'Abril', '4.0': 'Abril', '04': 'Abril',
        '5': 'Mayo', '5.0': 'Mayo', '05': 'Mayo',
        '6': 'Junio', '6.0': 'Junio', '06': 'Junio',
        '7': 'Julio', '7.0': 'Julio', '07': 'Julio',
        '8': 'Agosto', '8.0': 'Agosto', '08': 'Agosto',
        '9': 'Septiembre', '9.0': 'Septiembre', '09': 'Septiembre',
        '10': 'Octubre', '10.0': 'Octubre',
        '11': 'Noviembre', '11.0': 'Noviembre',
        '12': 'Diciembre', '12.0': 'Diciembre'
    }
    
    if val_str in month_map:
        return month_map[val_str]
    
    # Capitalize first letter if it's already a text month (e.g. 'enero' -> 'Enero')
    if val_str.isalpha():
        return val_str.capitalize()
    
    return val

def process_dataset():
    input_file = 'datasets/dp_EventosCientificos.xlsx'
    output_file = 'datasets/dp_DataSetEventosCientificos.xlsx'
    
    print(f"Leyendo archivo: {input_file}")
    df = pd.read_excel(input_file)
    
    if 'Mes' in df.columns:
        print("Normalizando columna 'Mes'...")
        df['Mes'] = df['Mes'].apply(normalize_month)
    else:
        print("Advertencia: No se encontró la columna 'Mes'.")
        
    if 'Subtipo' not in df.columns:
        print("Error: No se encontró la columna 'Subtipo'.")
        return
        
    subtipos = df['Subtipo'].unique()
    print(f"Se encontraron {len(subtipos)} subtipos.")
    
    print(f"Creando archivo de salida: {output_file}")
    with pd.ExcelWriter(output_file, engine='openpyxl') as writer:
        for subtipo in subtipos:
            if pd.isna(subtipo):
                continue
            
            # Filtramos el dataframe por este subtipo
            df_sub = df[df['Subtipo'] == subtipo].copy()
            
            # Eliminamos las columnas que estén completamente vacías
            df_sub = df_sub.dropna(axis=1, how='all')
            
            # Creamos un nombre de hoja válido (max 31 caracteres, sin caracteres no válidos)
            sheet_name = str(subtipo)
            invalid_chars = ['[', ']', ':', '*', '?', '/', '\\']
            for char in invalid_chars:
                sheet_name = sheet_name.replace(char, '')
            sheet_name = sheet_name[:31]
            
            print(f" - Procesando hoja '{sheet_name}' (columnas conservadas: {len(df_sub.columns)})")
            df_sub.to_excel(writer, sheet_name=sheet_name, index=False)
            
    print("¡Proceso completado exitosamente!")

if __name__ == '__main__':
    process_dataset()
