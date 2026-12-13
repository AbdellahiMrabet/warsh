from db import app, db
import models  # registers all tables
from candidates import (
    candidates_bp, fields_of_study_bp, exam_attempts_bp, course_enrollments_bp,
    classifications_bp, teacher_choices_bp, orientations_bp,
)
from teachers import teachers_bp
from branches import branches_bp, branch_needs_bp
from auth import auth_bp, users_bp
from gevent.pywsgi import WSGIServer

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

if __name__ == '__main__':
    http_server = WSGIServer(('localhost', 4500), app)
    http_server.serve_forever()
