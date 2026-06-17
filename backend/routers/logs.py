import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter()


def log_to_response(log: models.EvaluationLog) -> schemas.EvaluationLogResponse:
    return schemas.EvaluationLogResponse(
        id=log.id,
        input_context=json.loads(log.input_context),
        matched_rule_ids=json.loads(log.matched_rule_ids),
        executed_actions=json.loads(log.executed_actions),
        timestamp=log.timestamp,
        user_id=log.user_id,
        evaluation_time_ms=log.evaluation_time_ms
    )


@router.get("/logs", response_model=List[schemas.EvaluationLogResponse])
def list_logs(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    logs = db.query(models.EvaluationLog).filter(
        models.EvaluationLog.user_id == current_user.id
    ).order_by(models.EvaluationLog.timestamp.desc()).offset(skip).limit(limit).all()
    return [log_to_response(l) for l in logs]


@router.get("/logs/{log_id}", response_model=schemas.EvaluationLogResponse)
def get_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    log = db.query(models.EvaluationLog).filter(
        models.EvaluationLog.id == log_id,
        models.EvaluationLog.user_id == current_user.id
    ).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    return log_to_response(log)
