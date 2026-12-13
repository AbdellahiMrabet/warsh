from db import app, db
from flask import jsonify
import models  # registers all tables
from auth import auth_bp, users_bp
from candidates import (
    candidates_bp, fields_of_study_bp, exam_attempts_bp, course_enrollments_bp,
    classifications_bp, teacher_choices_bp, orientations_bp,
)
from teachers import teachers_bp
from branches import branches_bp, branch_needs_bp
from web import register_frontend
from gevent.pywsgi import WSGIServer
import os
import threading
import webbrowser

# Run once to create the tables, then comment it out again
# app.app_context().push()
# db.create_all()

# login, registration and user management
app.register_blueprint(auth_bp)
app.register_blueprint(users_bp)
# candidates and the steps of their journey
app.register_blueprint(candidates_bp)
app.register_blueprint(fields_of_study_bp)
app.register_blueprint(exam_attempts_bp)
app.register_blueprint(course_enrollments_bp)
app.register_blueprint(classifications_bp)
app.register_blueprint(teacher_choices_bp)
app.register_blueprint(orientations_bp)
# teachers (read-only list of candidates who passed the exam and completed the course)
app.register_blueprint(teachers_bp)
# branches and their needs
app.register_blueprint(branches_bp)
app.register_blueprint(branch_needs_bp)

# used by hosting platforms (Render) to know the server is alive; needs no login
@app.get('/api/health')
def health():
    return jsonify({'status': 'ok'})


# production: the built frontend (backend/static) is served by this same server
register_frontend(app)

# HOST=127.0.0.1 : only this computer. HOST=0.0.0.0 : other computers on the network too.
# On Render (it sets RENDER=true) the default is 0.0.0.0, otherwise the platform cannot reach the app.
HOST = os.getenv('HOST') or ('0.0.0.0' if os.getenv('RENDER') else '127.0.0.1')
PORT = int(os.getenv('PORT', '4500'))  # Render provides PORT

if __name__ == '__main__':
    url = f'http://{"localhost" if HOST in ("127.0.0.1", "0.0.0.0") else HOST}:{PORT}'
    print(f'Orientation system running at {url}')
    print('Close this window to stop it.')
    if os.getenv('OPEN_BROWSER') == '1':
        threading.Timer(1.5, webbrowser.open, args=[url]).start()
    http_server = WSGIServer((HOST, PORT), app)
    http_server.serve_forever()