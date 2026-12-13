from flask import Blueprint, jsonify, request
from marshmallow import ValidationError
from sqlalchemy.exc import IntegrityError

from db import db
from security import require_login_hook


def error(message, status):
    return jsonify({'message': message}), status


def make_crud_blueprint(name, resource, model, schema, options=(), order_by=None,
                        validate_create=None):
    """Build a blueprint with list / get / create / update / delete routes
    under /api/<resource>.

    options         SQLAlchemy loader options for the list query (selectinload, ...)
    order_by        column used to sort the list
    validate_create function(instance) -> error message or None, for business rules
    """
    bp = Blueprint(name, __name__, url_prefix=f'/api/{resource}')
    bp.before_request(require_login_hook)  # every route needs a logged-in, active user
    many_schema = type(schema)(many=True, only=schema.only, exclude=schema.exclude)

    def payload_or_none():
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return None
        payload.pop('id', None)  # the id always comes from the URL
        return payload

    def commit():
        try:
            db.session.commit()
            return None
        except IntegrityError:
            db.session.rollback()
            return error('Operation violates a database constraint '
                         '(duplicate record or record still in use)', 409)

    @bp.get('')
    def list_items():
        query = db.select(model)
        if options:
            query = query.options(*options)
        if order_by is not None:
            query = query.order_by(order_by)
        items = db.session.execute(query).scalars().all()
        return jsonify(many_schema.dump(items))

    @bp.get('/<int:item_id>')
    def get_item(item_id):
        obj = db.session.get(model, item_id)
        if obj is None:
            return error(f'{model.__name__} not found', 404)
        return jsonify(schema.dump(obj))

    @bp.post('')
    def create_item():
        payload = payload_or_none()
        if payload is None:
            return error('A JSON object body is required', 400)
        try:
            obj = schema.load(payload)
        except ValidationError as err:
            db.session.rollback()
            return jsonify(err.messages), 400
        if validate_create:
            message = validate_create(obj)
            if message:
                db.session.rollback()
                return error(message, 400)
        db.session.add(obj)
        failure = commit()
        if failure:
            return failure
        return jsonify(schema.dump(obj)), 201

    @bp.put('/<int:item_id>')
    def update_item(item_id):
        obj = db.session.get(model, item_id)
        if obj is None:
            return error(f'{model.__name__} not found', 404)
        payload = payload_or_none()
        if payload is None:
            return error('A JSON object body is required', 400)
        try:
            schema.load(payload, instance=obj, partial=True)
        except ValidationError as err:
            db.session.rollback()
            return jsonify(err.messages), 400
        failure = commit()
        if failure:
            return failure
        return jsonify(schema.dump(obj))

    @bp.delete('/<int:item_id>')
    def delete_item(item_id):
        obj = db.session.get(model, item_id)
        if obj is None:
            return error(f'{model.__name__} not found', 404)
        db.session.delete(obj)
        failure = commit()
        if failure:
            return failure
        return '', 204

    return bp
