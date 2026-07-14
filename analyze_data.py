import pandas as pd
import os

def analyze_excel(filepath):
    print(f"--- Analyzing {filepath} ---")
    try:
        xls = pd.ExcelFile(filepath)
        print(f"Sheets: {xls.sheet_names}")
        for sheet_name in xls.sheet_names:
            df = pd.read_excel(filepath, sheet_name=sheet_name, nrows=5)
            print(f"\nSheet: {sheet_name}")
            print(f"Columns: {list(df.columns)}")
    except Exception as e:
        print(f"Error: {e}")
    print("\n" + "="*50 + "\n")

analyze_excel("datasets/BD_VIPS_Investigacion_MVP.xlsx")
analyze_excel("datasets/Reporte_Produccion_Pares_2020_2025_Final.xlsx")
