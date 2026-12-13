from flask import Blueprint, jsonify
from sqlalchemy.orm import selectinload

from crud import error
from db import db
from security import require_login_hook
from models import Candidate, candidate_schema, candidates_schema

# "Teachers" are the candidates who passed the recruitment exam (or are exempt)
# and completed the qualifying course. They are not stored separately: this
# read-only route simply lists those candidates.
teachers_bp = Blueprint('teachers', __name__, url_prefix='/api/teachers')
teachers_bp.before_request(require_login_hook)


@teachers_bp.get('')
def list_teachers():
    candidates = db.session.execute(
        db.select(Candidate)
        .options(
            selectinload(Candidate.fields_of_study),
            selectinload(Candidate.exam_attempts),
            selectinload(Candidate.course_enrollment),
            selectinload(Candidate.classification),
            selectinload(Candidate.teacher_choices),
            selectinload(Candidate.orientation),
        )
        .order_by(Candidate.name)
    ).scalars().all()
    return jsonify(candidates_schema.dump([c for c in candidates if c.is_teacher]))


@teachers_bp.get('/<int:candidate_id>')
def get_teacher(candidate_id):
    candidate = db.session.get(Candidate, candidate_id)
    if candidate is None or not candidate.is_teacher:
        return error('Teacher not found', 404)
    return jsonify(candidate_schema.dump(candidate))
