from sqlmodel import create_engine, text
engine = create_engine('postgresql://postgres.zvknwqhtmgtdlblrtfmp:L3VCN6%2Cwrumn%2B%24k@aws-1-us-east-1.pooler.supabase.com:5432/postgres')
with engine.begin() as conn:
    res = conn.execute(text("UPDATE investigadores SET institucion_id = 1 WHERE nombres ILIKE '%isebass%'"))
    print('Updated rows:', res.rowcount)
