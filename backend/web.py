"""Serves the built frontend (backend/static) from the same server as the API,
so that in production a single program is all that has to run."""
import os

from flask import jsonify, send_from_directory

STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static')


def register_frontend(app):
    if not os.path.isfile(os.path.join(STATIC_DIR, 'index.html')):
        return False  # development: the Vite dev server serves the frontend instead

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/'):
            return jsonify({'message': 'Not found'}), 404
        if path and os.path.isfile(os.path.join(STATIC_DIR, path)):
            # files in assets/ have hashed names: let the browser keep them
            max_age = 31536000 if path.startswith('assets/') else None
            return send_from_directory(STATIC_DIR, path, max_age=max_age)
        # any other address belongs to the React router
        response = send_from_directory(STATIC_DIR, 'index.html', max_age=0)
        response.headers['Cache-Control'] = 'no-cache'
        return response

    return True