import re

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError

from db import db
from models import ADMIN, STAFF, User, Usertype, user_schema, users_schema
from security import admin_required, current_user, login_required

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
users_bp = Blueprint('users', __name__, url_prefix='/api/users')

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
USERNAME_RE = re.compile(r'^[\w.\-]{3,50}$')


def error(message, status):
    return jsonify({'message': message}), status


def _usertype(name):
    """Get a user type by name, creating it the first time it is needed."""
    usertype = db.session.execute(
        db.select(Usertype).where(Usertype.name == name)
    ).scalar_one_or_none()
    if usertype is None:
        usertype = Usertype(name)
        db.session.add(usertype)
        db.session.flush()
    return usertype


@auth_bp.post('/register')
def register():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error('A JSON object body is required', 400)

    username = str(data.get('username') or '').strip()
    email = str(data.get('email') or '').strip().lower()
    phone = str(data.get('phone') or '').strip() or None
    password = str(data.get('password') or '')

    if not USERNAME_RE.match(username):
        return error('Username must be 3 to 50 characters (letters, digits, . _ -)', 400)
    if len(email) > 120 or not EMAIL_RE.match(email):
        return error('Invalid email address', 400)
    if phone and len(phone) > 25:
        return error('Phone number is too long', 400)
    if len(password) < 8 or len(password) > 128:
        return error('Password must be at least 8 characters', 400)

    if db.session.execute(
        db.select(User.id).where(func.lower(User.username) == username.lower())
    ).first():
        return error('Username already taken', 409)
    if db.session.execute(db.select(User.id).where(User.email == email)).first():
        return error('Email already registered', 409)

    # the very first account becomes the administrator and is active at once;
    # every other account is a staff member waiting for an administrator's approval
    first_account = db.session.execute(db.select(func.count(User.id))).scalar() == 0
    usertype = _usertype(ADMIN if first_account else STAFF)
    user = User(username, email, usertype.id, phone=phone, is_active=first_account)
    user.set_password(password)
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error('Username or email already registered', 409)

    body = {'user': user_schema.dump(user), 'active': user.is_active}
    if user.is_active:
        body['access_token'] = create_access_token(identity=user.public_id)
    return jsonify(body), 201


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error('A JSON object body is required', 400)
    identifier = str(data.get('identifier') or '').strip().lower()
    password = str(data.get('password') or '')

    user = db.session.execute(
        db.select(User).where(or_(func.lower(User.username) == identifier, User.email == identifier))
    ).scalar_one_or_none()
    if user is None or not user.verify_password(password):
        return error('Invalid username or password', 401)
    if not user.is_active:
        return error('Your account is awaiting administrator approval', 403)

    return jsonify({
        'access_token': create_access_token(identity=user.public_id),
        'user': user_schema.dump(user),
    })


@auth_bp.get('/me')
@login_required
def me():
    return jsonify(user_schema.dump(current_user()))


# ---- user management (administrators only) ----

@users_bp.get('')
@admin_required
def list_users():
    users = db.session.execute(db.select(User).order_by(User.id)).scalars().all()
    return jsonify(users_schema.dump(users))


@users_bp.put('/<int:user_id>')
@admin_required
def update_user(user_id):
    user = db.session.get(User, user_id)
    if user is None:
        return error('User not found', 404)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error('A JSON object body is required', 400)

    new_active = data.get('is_active', user.is_active)
    new_type = data.get('usertype', user.usertype.name)
    if not isinstance(new_active, bool):
        return error('Invalid value for is_active', 400)
    if new_type not in (ADMIN, STAFF):
        return error('Unknown user type', 400)

    # an administrator cannot lock himself out
    if user.id == current_user().id and (not new_active or new_type != ADMIN):
        return error('You cannot change your own role or deactivate your own account', 400)

    user.is_active = new_active
    user.usertype_id = _usertype(new_type).id
    db.session.commit()
    return jsonify(user_schema.dump(user))
