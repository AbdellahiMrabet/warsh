from sqlalchemy.orm import selectinload

from crud import make_crud_blueprint
from db import db
from models import (
    Candidate, BranchNeed, FieldOfStudy, ExamAttempt, CourseEnrollment, Classification, TeacherChoice, Orientation,
    candidate_schema, field_of_study_schema, exam_attempt_schema, course_enrollment_schema,
    classification_schema, teacher_choice_schema, orientation_schema,
)


# ---- business rules from the flowchart (checked when a record is created) ----

def _candidate_of(obj):
    return db.session.get(Candidate, obj.candidate_id)


def _passed_exam(candidate):
    return any(a.passed for a in candidate.exam_attempts)


def _check_new_candidate(obj):
    if db.session.execute(
        db.select(Candidate.id).where(Candidate.national_id == obj.national_id)
    ).first():
        return 'A candidate with this national ID number already exists'


def _check_exam(obj):
    c = _candidate_of(obj)
    if c is None:
        return 'Candidate not found'
    if not c.requires_exam:
        return 'This candidate is exempt from the exam (graduated less than a year ago)'
    if _passed_exam(c):
        return 'This candidate has already passed the exam'


def _check_course(obj):
    c = _candidate_of(obj)
    if c is None:
        return 'Candidate not found'
    if c.requires_exam and not _passed_exam(c):
        return 'The candidate must pass the exam before enrolling in the course'


def _check_teacher(obj):
    """Classification and choices only exist for teachers: candidates who passed
    the exam (or are exempt) and completed the qualifying course."""
    c = _candidate_of(obj)
    if c is None:
        return 'Candidate not found'
    if not c.is_teacher:
        return ('The candidate must pass the exam and complete the qualifying course '
                '(become a teacher) first')


def _check_classification(obj):
    """A teacher is classified against a branch need; the need's sex (if any)
    must match the candidate's sex."""
    message = _check_teacher(obj)
    if message:
        return message
    need = db.session.get(BranchNeed, obj.branch_need_id)
    if need is None:
        return 'Branch need not found'
    candidate = _candidate_of(obj)
    if need.sex and need.sex != candidate.sex:
        return "The candidate's sex does not match the branch need"


def _check_classified(obj):
    c = _candidate_of(obj)
    if c is None:
        return 'Candidate not found'
    if c.classification is None:
        return 'The candidate must be classified before orientation'


candidates_bp = make_crud_blueprint(
    'candidates', 'candidates', Candidate, candidate_schema,
    options=(
        selectinload(Candidate.fields_of_study),
        selectinload(Candidate.exam_attempts),
        selectinload(Candidate.course_enrollment),
        selectinload(Candidate.classification),
        selectinload(Candidate.teacher_choices),
        selectinload(Candidate.orientation),
    ),
    order_by=Candidate.id, validate_create=_check_new_candidate,
)

fields_of_study_bp = make_crud_blueprint(
    'fields_of_study', 'fields-of-study', FieldOfStudy, field_of_study_schema,
    order_by=FieldOfStudy.id,
)

exam_attempts_bp = make_crud_blueprint(
    'exam_attempts', 'exam-attempts', ExamAttempt, exam_attempt_schema,
    order_by=ExamAttempt.id, validate_create=_check_exam,
)

course_enrollments_bp = make_crud_blueprint(
    'course_enrollments', 'course-enrollments', CourseEnrollment, course_enrollment_schema,
    order_by=CourseEnrollment.id, validate_create=_check_course,
)

classifications_bp = make_crud_blueprint(
    'classifications', 'classifications', Classification, classification_schema,
    order_by=Classification.id, validate_create=_check_classification,
)

teacher_choices_bp = make_crud_blueprint(
    'teacher_choices', 'teacher-choices', TeacherChoice, teacher_choice_schema,
    order_by=TeacherChoice.id, validate_create=_check_teacher,
)

orientations_bp = make_crud_blueprint(
    'orientations', 'orientations', Orientation, orientation_schema,
    order_by=Orientation.id, validate_create=_check_classified,
)
