from db import db, ma
import datetime
import uuid
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy import CheckConstraint, UniqueConstraint
from marshmallow import ValidationError, validate, validates_schema

# MySQL-only options (ignored by PostgreSQL / Supabase, which stores Arabic text natively)
TABLE_OPTS = {
    "mysql_engine": "InnoDB",
    "mysql_charset": "utf8mb4",
    "mysql_collate": "utf8mb4_unicode_ci",
}


class BaseModel(db.Model):
    __abstract__ = True
    __table_args__ = TABLE_OPTS

    def save(self):
        db.session.add(self)
        db.session.commit()

    def delete(self):
        db.session.delete(self)
        db.session.commit()


SEXES = ('male', 'female')
ADMIN = 'admin'
STAFF = 'staff'


class Usertype(BaseModel):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False, unique=True)  # 'admin' or 'staff'
    # no delete cascade: a user type that still has users cannot be deleted
    users = db.relationship('User', backref='usertype', lazy=True)

    def __init__(self, name):
        self.name = name


class User(BaseModel):
    # "user" is a reserved word in PostgreSQL, so the table is named app_user
    __tablename__ = 'app_user'

    id = db.Column(db.Integer, primary_key=True)
    public_id = db.Column(db.String(50), unique=True, nullable=False)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(500), nullable=False)  # hash, never the password itself
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(25), nullable=True)
    # new accounts wait for an administrator's approval (the very first account is the admin)
    is_active = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=datetime.datetime.now)
    usertype_id = db.Column(db.Integer, db.ForeignKey("usertype.id"), nullable=False)

    def __init__(self, username, email, usertype_id, phone=None, is_active=False):
        self.public_id = str(uuid.uuid4())
        self.username = username
        self.email = email
        self.phone = phone
        self.usertype_id = usertype_id
        self.is_active = is_active

    def set_password(self, password):
        self.password = generate_password_hash(password)

    def verify_password(self, password):
        return check_password_hash(self.password, password)

    def is_admin(self):
        return self.usertype is not None and self.usertype.name == ADMIN


def _one_year_after(d):
    try:
        return d.replace(year=d.year + 1)
    except ValueError:  # 29 Feb
        return d + datetime.timedelta(days=365)


class Candidate(BaseModel):
    """A candidate. Once he has passed the recruitment exam (or is exempt from it)
    and completed the qualifying course, he becomes a "teacher" (see is_teacher)."""
    __table_args__ = (
        CheckConstraint(
            "NOT is_institute_graduate OR graduation_date IS NOT NULL",
            name="ck_candidate_graduation_date",
        ),
        CheckConstraint("sex IN ('male', 'female')", name="ck_candidate_sex"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    # identity
    national_id = db.Column(db.String(30), nullable=False, unique=True)  # NNI
    date_of_birth = db.Column(db.Date, nullable=False)
    place_of_birth = db.Column(db.String(150), nullable=False)
    sex = db.Column(db.String(10), nullable=False)  # 'male' or 'female'
    phone = db.Column(db.String(25), nullable=True)
    # academic background
    highest_degree = db.Column(db.String(150), nullable=True)
    degree_graduation_date = db.Column(db.Date, nullable=True)  # when the highest degree was obtained
    graduating_institution = db.Column(db.String(200), nullable=True)
    # graduate of the institute (drives the exam rule): different from the degree above
    is_institute_graduate = db.Column(db.Boolean, nullable=False, default=False)
    graduation_date = db.Column(db.Date, nullable=True)  # graduation date from the institute

    fields_of_study = db.relationship('FieldOfStudy', backref='candidate', lazy=True,
                                      cascade='all, delete-orphan',
                                      order_by='FieldOfStudy.id')
    exam_attempts = db.relationship('ExamAttempt', backref='candidate', lazy=True,
                                    cascade='all, delete-orphan',
                                    order_by='ExamAttempt.attempt_number')
    course_enrollment = db.relationship('CourseEnrollment', backref='candidate', lazy=True,
                                        uselist=False, cascade='all, delete-orphan')
    classification = db.relationship('Classification', backref='candidate', lazy=True,
                                     uselist=False, cascade='all, delete-orphan')
    # the choices (wishes) the teacher expresses among the branches
    teacher_choices = db.relationship('TeacherChoice', backref='candidate', lazy=True,
                                      cascade='all, delete-orphan',
                                      order_by='TeacherChoice.preference_order')
    orientation = db.relationship('Orientation', backref='candidate', lazy=True,
                                  uselist=False, cascade='all, delete-orphan')

    def __init__(self, name, national_id, date_of_birth, place_of_birth, sex, phone=None,
                 highest_degree=None, degree_graduation_date=None, graduating_institution=None,
                 is_institute_graduate=False, graduation_date=None):
        self.name = name
        self.national_id = national_id
        self.date_of_birth = date_of_birth
        self.place_of_birth = place_of_birth
        self.sex = sex
        self.phone = phone
        self.highest_degree = highest_degree
        self.degree_graduation_date = degree_graduation_date
        self.graduating_institution = graduating_institution
        self.is_institute_graduate = is_institute_graduate
        self.graduation_date = graduation_date

    @property
    def more_than_one_year_since_graduation(self):
        if not self.is_institute_graduate or not self.graduation_date:
            return False
        return datetime.date.today() > _one_year_after(self.graduation_date)

    @property
    def requires_exam(self):
        """Non-graduates and graduates of more than a year take the exam;
        graduates of less than a year go straight to the course."""
        if not self.is_institute_graduate:
            return True
        return self.more_than_one_year_since_graduation

    @property
    def passed_exam(self):
        return any(a.passed for a in self.exam_attempts)

    @property
    def is_teacher(self):
        """Passed the recruitment exam (or exempt) AND completed the qualifying course."""
        course = self.course_enrollment
        if course is None or not course.completed:
            return False
        return (not self.requires_exam) or self.passed_exam


class FieldOfStudy(BaseModel):
    """A field the candidate studied during his academic career (a candidate has many)."""
    __table_args__ = (
        UniqueConstraint("candidate_id", "name", name="uq_field_candidate_name"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False)

    def __init__(self, candidate_id, name):
        self.candidate_id = candidate_id
        self.name = name


class ExamAttempt(BaseModel):
    __table_args__ = (
        UniqueConstraint("candidate_id", "attempt_number", name="uq_exam_candidate_attempt"),
        CheckConstraint("attempt_number >= 1", name="ck_exam_attempt_number"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    attempt_number = db.Column(db.Integer, nullable=False, default=1)
    exam_date = db.Column(db.Date, nullable=False)
    score = db.Column(db.Float, nullable=True)
    passed = db.Column(db.Boolean, nullable=False, default=False)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False)

    def __init__(self, candidate_id, exam_date, attempt_number=1, score=None, passed=False):
        self.candidate_id = candidate_id
        self.exam_date = exam_date
        self.attempt_number = attempt_number
        self.score = score
        self.passed = passed


class CourseEnrollment(BaseModel):
    __table_args__ = (
        CheckConstraint("end_date IS NULL OR end_date >= start_date", name="ck_course_dates"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=True)
    self_assessment = db.Column(db.Text, nullable=True)
    # completing the course (after passing the exam) makes the candidate a teacher
    completed = db.Column(db.Boolean, nullable=False, default=False)
    # unique: a candidate has at most one course enrollment (0..1)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False, unique=True)

    def __init__(self, candidate_id, start_date, end_date=None, self_assessment=None,
                 completed=False):
        self.candidate_id = candidate_id
        self.start_date = start_date
        self.end_date = end_date
        self.self_assessment = self_assessment
        self.completed = completed


class Classification(BaseModel):
    """The ranking of a teacher against a branch need. It carries the candidate's
    sex (read from the candidate) and the branch need he is classified for."""
    id = db.Column(db.Integer, primary_key=True)
    # "rank" is a reserved word in MySQL 8, so the column is named rank_position
    rank = db.Column("rank_position", db.Integer, nullable=True)
    score = db.Column(db.Float, nullable=True)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False, unique=True)
    # the branch need the candidate is classified for (a need in use cannot be deleted)
    branch_need_id = db.Column(db.Integer, db.ForeignKey("branch_need.id", ondelete="RESTRICT"),
                               nullable=False)

    def __init__(self, candidate_id, branch_need_id, rank=None, score=None):
        self.candidate_id = candidate_id
        self.branch_need_id = branch_need_id
        self.rank = rank
        self.score = score

    @property
    def sex(self):
        return self.candidate.sex if self.candidate else None


class Branch(BaseModel):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False, unique=True)
    needs = db.relationship('BranchNeed', backref='branch', lazy=True,
                            cascade='all, delete-orphan')
    teacher_choices = db.relationship('TeacherChoice', backref='branch', lazy=True,
                                      cascade='all, delete-orphan')
    orientations = db.relationship('Orientation', backref='branch', lazy=True)

    def __init__(self, name):
        self.name = name


class TeacherChoice(BaseModel):
    """A teacher's wish: the branch he wants, with his order of preference
    (1 = first choice). It is the association between a teacher and a branch."""
    __table_args__ = (
        UniqueConstraint("candidate_id", "branch_id", name="uq_choice_candidate_branch"),
        UniqueConstraint("candidate_id", "preference_order", name="uq_choice_candidate_order"),
        CheckConstraint("preference_order >= 1", name="ck_choice_order"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    preference_order = db.Column(db.Integer, nullable=False, default=1)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False)
    branch_id = db.Column(db.Integer, db.ForeignKey("branch.id", ondelete="CASCADE"),
                          nullable=False)

    def __init__(self, candidate_id, branch_id, preference_order=1):
        self.candidate_id = candidate_id
        self.branch_id = branch_id
        self.preference_order = preference_order


class BranchNeed(BaseModel):
    __table_args__ = (
        CheckConstraint("seats >= 0", name="ck_branch_need_seats"),
        CheckConstraint("sex IS NULL OR sex IN ('male', 'female')", name="ck_branch_need_sex"),
        TABLE_OPTS,
    )

    id = db.Column(db.Integer, primary_key=True)
    required_profile = db.Column(db.String(255), nullable=False)
    seats = db.Column(db.Integer, nullable=False, default=0)
    sex = db.Column(db.String(10), nullable=True)  # sex wanted by the need; NULL = either
    branch_id = db.Column(db.Integer, db.ForeignKey("branch.id", ondelete="CASCADE"),
                          nullable=False)
    classifications = db.relationship('Classification', backref='branch_need', lazy=True)

    def __init__(self, branch_id, required_profile, seats=0, sex=None):
        self.branch_id = branch_id
        self.required_profile = required_profile
        self.seats = seats
        self.sex = sex


class Orientation(BaseModel):
    id = db.Column(db.Integer, primary_key=True)
    decision_date = db.Column(db.Date, nullable=False, default=datetime.date.today)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidate.id", ondelete="CASCADE"),
                             nullable=False, unique=True)
    branch_id = db.Column(db.Integer, db.ForeignKey("branch.id", ondelete="RESTRICT"),
                          nullable=False)

    def __init__(self, candidate_id, branch_id, decision_date=None):
        self.candidate_id = candidate_id
        self.branch_id = branch_id
        self.decision_date = decision_date or datetime.date.today()


# ---------------------------------------------------------------------------
# Schemas (explicit field definition, same style as the old project)
# ---------------------------------------------------------------------------

def _past_date(value):
    if value >= datetime.date.today():
        raise ValidationError('Date must be in the past')


class UsertypeSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Usertype
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field()


class UserSchema(ma.SQLAlchemySchema):
    """Output only: the password hash is never part of the schema."""
    class Meta:
        model = User
        load_instance = True

    id = ma.auto_field(dump_only=True)
    public_id = ma.auto_field(dump_only=True)
    username = ma.auto_field(dump_only=True)
    email = ma.auto_field(dump_only=True)
    phone = ma.auto_field(dump_only=True)
    is_active = ma.auto_field(dump_only=True)
    created_at = ma.auto_field(dump_only=True)
    usertype_id = ma.auto_field(dump_only=True)
    usertype = ma.Function(lambda obj: obj.usertype.name if obj.usertype else None, dump_only=True)


class FieldOfStudySchema(ma.SQLAlchemySchema):
    class Meta:
        model = FieldOfStudy
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field(validate=validate.Length(min=1, max=150))
    candidate_id = ma.auto_field()


class ExamAttemptSchema(ma.SQLAlchemySchema):
    class Meta:
        model = ExamAttempt
        load_instance = True

    id = ma.auto_field()
    attempt_number = ma.auto_field()
    exam_date = ma.auto_field()
    score = ma.auto_field()
    passed = ma.auto_field()
    candidate_id = ma.auto_field()


class CourseEnrollmentSchema(ma.SQLAlchemySchema):
    class Meta:
        model = CourseEnrollment
        load_instance = True

    id = ma.auto_field()
    start_date = ma.auto_field()
    end_date = ma.auto_field()
    self_assessment = ma.auto_field()
    completed = ma.auto_field()
    candidate_id = ma.auto_field()

    @validates_schema
    def check_dates(self, data, **kwargs):
        start, end = data.get('start_date'), data.get('end_date')
        if start and end and end < start:
            raise ValidationError('end_date must be on or after start_date', 'end_date')


class ClassificationSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Classification
        load_instance = True

    id = ma.auto_field()
    rank = ma.auto_field()
    score = ma.auto_field()
    candidate_id = ma.auto_field()
    branch_need_id = ma.auto_field()
    sex = ma.Function(lambda obj: obj.sex, dump_only=True)  # the candidate's sex


class TeacherChoiceSchema(ma.SQLAlchemySchema):
    class Meta:
        model = TeacherChoice
        load_instance = True

    id = ma.auto_field()
    preference_order = ma.auto_field(validate=validate.Range(min=1))
    candidate_id = ma.auto_field()
    branch_id = ma.auto_field()


class BranchNeedSchema(ma.SQLAlchemySchema):
    class Meta:
        model = BranchNeed
        load_instance = True

    id = ma.auto_field()
    required_profile = ma.auto_field()
    seats = ma.auto_field()
    sex = ma.auto_field(validate=validate.OneOf(SEXES), allow_none=True)
    branch_id = ma.auto_field()


class OrientationSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Orientation
        load_instance = True

    id = ma.auto_field()
    decision_date = ma.auto_field()
    candidate_id = ma.auto_field()
    branch_id = ma.auto_field()


class BranchSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Branch
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field()
    needs = ma.Nested(BranchNeedSchema, many=True, exclude=('branch_id',), dump_only=True)


class CandidateSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Candidate
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field(validate=validate.Length(min=1, max=150))
    national_id = ma.auto_field(validate=validate.Length(min=1, max=30))
    date_of_birth = ma.auto_field(validate=_past_date)
    place_of_birth = ma.auto_field(validate=validate.Length(min=1, max=150))
    sex = ma.auto_field(validate=validate.OneOf(SEXES))
    phone = ma.auto_field()
    highest_degree = ma.auto_field()
    degree_graduation_date = ma.auto_field()
    graduating_institution = ma.auto_field()
    is_institute_graduate = ma.auto_field()
    graduation_date = ma.auto_field()
    requires_exam = ma.Boolean(dump_only=True)
    is_teacher = ma.Boolean(dump_only=True)
    fields_of_study = ma.Nested(FieldOfStudySchema, many=True, exclude=('candidate_id',), dump_only=True)
    exam_attempts = ma.Nested(ExamAttemptSchema, many=True, exclude=('candidate_id',), dump_only=True)
    course_enrollment = ma.Nested(CourseEnrollmentSchema, exclude=('candidate_id',), dump_only=True)
    classification = ma.Nested(ClassificationSchema, exclude=('candidate_id',), dump_only=True)
    teacher_choices = ma.Nested(TeacherChoiceSchema, many=True, exclude=('candidate_id',), dump_only=True)
    orientation = ma.Nested(OrientationSchema, exclude=('candidate_id',), dump_only=True)

    @validates_schema
    def check_degree_date(self, data, **kwargs):
        born, degree = data.get('date_of_birth'), data.get('degree_graduation_date')
        if born and degree and degree < born:
            raise ValidationError('degree_graduation_date cannot be before date_of_birth',
                                  'degree_graduation_date')

    @validates_schema
    def check_graduation(self, data, **kwargs):
        if data.get('is_institute_graduate') and not data.get('graduation_date'):
            raise ValidationError('graduation_date is required for institute graduates',
                                  'graduation_date')


candidate_schema = CandidateSchema()
candidates_schema = CandidateSchema(many=True)
user_schema = UserSchema()
users_schema = UserSchema(many=True)
usertype_schema = UsertypeSchema()
field_of_study_schema = FieldOfStudySchema()
exam_attempt_schema = ExamAttemptSchema()
exam_attempts_schema = ExamAttemptSchema(many=True)
course_enrollment_schema = CourseEnrollmentSchema()
classification_schema = ClassificationSchema()
teacher_choice_schema = TeacherChoiceSchema()
branch_schema = BranchSchema()
branches_schema = BranchSchema(many=True)
branch_need_schema = BranchNeedSchema()
orientation_schema = OrientationSchema()
