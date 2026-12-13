from functools import wraps

from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from db import db
from models import User


def _error(message, status):
    return jsonify({'message': message}), status


def authenticate(admin=False):
    """Check the token and the account. Returns an error response, or None when
    the request is allowed (the user is then available as current_user())."""
    verify_jwt_in_request()
    user = db.session.execute(
        db.select(User).where(User.public_id == get_jwt_identity())
    ).scalar_one_or_none()
    if user is None or not user.is_active:
        return _error('Account disabled or not found', 401)
    if admin and not user.is_admin():
        return _error('Administrator access required', 403)
    g.current_user = user
    return None


def current_user():
    return g.current_user


def require_login_hook():
    """Use with blueprint.before_request to protect a whole blueprint."""
    return authenticate()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        failure = authenticate()
        if failure:
            return failure
        return fn(*args, **kwargs)
    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        failure = authenticate(admin=True)
        if failure:
            return failure
        return fn(*args, **kwargs)
    return wrapper
