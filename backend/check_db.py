"""Quick test of the Supabase connection:  python check_db.py"""
from sqlalchemy import text

from db import app, db

with app.app_context():
    version = db.session.execute(text('select version()')).scalar()
    print('Connected to:', version)
