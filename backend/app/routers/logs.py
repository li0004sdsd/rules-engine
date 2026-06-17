import json
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..models.execution_log import ExecutionLog
from ..models.rule import Rule
from ..schemas.execution_log import ExecutionLogOut
from ..services.auth import get_current_user

router = APIRouter(prefix="/api/logs", tags=["logs"])


def log_to_out(log: ExecutionLog) -> ExecutionLogOut:
    return ExecutionLogOut(
        id=log.id,
        rule_id=log.rule_id,
        input_context=json.loads(log.input_context),
        matched=log.matched,
        executed_actions=json.loads(log.executed_actions) if log.executed_actions else None,
        evaluation_id=log.evaluation_id,
        timestamp=log.timestamp,
    )


@router.get("", response_model=List[ExecutionLogOut])
def list_logs(
    skip: int = 0,
    limit: int = 50,
    rule_id: Optional[int] = None,
    matched_only: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_rule_ids = [r.id for r in db.query(Rule.id).filter(Rule.owner_id == current_user.id).all()]

    query = db.query(ExecutionLog).filter(ExecutionLog.rule_id.in_(user_rule_ids))
    if rule_id is not None:
        query = query.filter(ExecutionLog.rule_id == rule_id)
    if matched_only is not None:
        query = query.filter(ExecutionLog.matched == matched_only)

    logs = query.order_by(ExecutionLog.timestamp.desc()).offset(skip).limit(limit).all()
    return [log_to_out(l) for l in logs]


@router.get("/by-evaluation/{evaluation_id}", response_model=List[ExecutionLogOut])
def get_logs_by_evaluation(
    evaluation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_rule_ids = [r.id for r in db.query(Rule.id).filter(Rule.owner_id == current_user.id).all()]
    logs = db.query(ExecutionLog).filter(
        ExecutionLog.evaluation_id == evaluation_id,
        ExecutionLog.rule_id.in_(user_rule_ids)
    ).all()
    return [log_to_out(l) for l in logs]
