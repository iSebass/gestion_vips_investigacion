from sqlmodel import create_engine, Session
from sqlalchemy import text
import os
from dotenv import load_dotenv

load_dotenv()
database_url = os.getenv("DATABASE_URL")
if database_url and database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

engine = create_engine(database_url)

with Session(engine) as session:
    try:
        session.exec(text('ALTER TABLE entregables ADD COLUMN tipologia_esperada VARCHAR'))
        print('tipologia_esperada added')
    except Exception as e:
        print(e)
    try:
        session.exec(text('ALTER TABLE entregables ADD COLUMN subtipologia_esperada VARCHAR'))
        print('subtipologia_esperada added')
    except Exception as e:
        print(e)
    session.commit()
