import pandas as pd

file_path = 'datasets/dp_DataSet.xlsx'
xls = pd.ExcelFile(file_path)

all_columns = set()
for sheet_name in xls.sheet_names:
    df = pd.read_excel(xls, sheet_name=sheet_name)
    all_columns.update(df.columns.tolist())

print("Todas las columnas únicas encontradas en DP:")
print(sorted(list(all_columns)))
