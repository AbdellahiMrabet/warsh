from flask_sqlalchemy import SQLAlchemy
from flask_marshmallow import Marshmallow
from flask import Flask, jsonify
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool
import datetime
import os

# Load environment variables from the .env file
load_dotenv()

app = Flask(__name__)

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    raise RuntimeError('DATABASE_URL is not set. Copy .env.example to .env and fill it in.')

# Supabase shows "postgresql://..." (some tools give "postgres://"); SQLAlchemy needs "postgresql://"
if DATABASE_URL.startswith('postgres://'):
    DATABASE_URL = 'postgresql://' + DATABASE_URL[len('postgres://'):]

url = make_url(DATABASE_URL)
engine_options = {'pool_pre_ping': True}
connect_args = {}
if 'sslmode' not in url.query:
    connect_args['sslmode'] = 'require'  # Supabase requires SSL
engine_options['connect_args'] = connect_args

if url.port == 6543:
    # Supabase transaction pooler: let the pooler manage the connections
    engine_options['poolclass'] = NullPool
else:
    # direct connection or session pooler (port 5432): normal SQLAlchemy pool
    engine_options.update(pool_size=5, max_overflow=5, pool_recycle=280)

app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = engine_options
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

jwt_secret_key = os.getenv('JWT_SECRET_KEY')
if not jwt_secret_key:
    raise RuntimeError('JWT_SECRET_KEY is not set. See .env.example.')
app.config['JWT_SECRET_KEY'] = jwt_secret_key
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = datetime.timedelta(hours=8)

db = SQLAlchemy(app)
ma = Marshmallow(app)
jwt = JWTManager(app)


# JSON errors in the same {"message": ...} shape as the rest of the API
@jwt.unauthorized_loader
def _missing_token(reason):
    return jsonify({'message': 'Authentication required'}), 401


@jwt.invalid_token_loader
def _invalid_token(reason):
    return jsonify({'message': 'Invalid token'}), 401


@jwt.expired_token_loader
def _expired_token(header, payload):
    return jsonify({'message': 'Session expired, please log in again'}), 401
