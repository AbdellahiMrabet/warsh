from sqlalchemy.orm import selectinload

from crud import make_crud_blueprint
from models import Branch, BranchNeed, branch_schema, branch_need_schema

branches_bp = make_crud_blueprint(
    'branches', 'branches', Branch, branch_schema,
    options=(selectinload(Branch.needs),),
    order_by=Branch.name,
)

branch_needs_bp = make_crud_blueprint(
    'branch_needs', 'branch-needs', BranchNeed, branch_need_schema,
    order_by=BranchNeed.id,
)
