from database import engine
from sqlalchemy import text

def add_col():
    with engine.connect() as conn:
        conn.execute(text('ALTER TABLE grupos_investigacion ADD COLUMN IF NOT EXISTS categoria VARCHAR;'))
        conn.commit()
        print('Columna agregada')

if __name__ == '__main__':
    add_col()
