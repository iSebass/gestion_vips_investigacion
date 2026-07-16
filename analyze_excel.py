import pandas as pd
import json

def analyze_excel():
    file_path = 'datasets/convocatoria_interna_2026_gestor.xlsx'
    try:
        df = pd.read_excel(file_path)
        info = {
            'columns': df.columns.tolist(),
            'first_row': df.head(1).to_dict('records')[0] if not df.empty else None,
            'total_rows': len(df)
        }
        print(json.dumps(info, indent=2, ensure_ascii=False))
    except Exception as e:
        print(f"Error reading file: {e}")

if __name__ == '__main__':
    analyze_excel()
