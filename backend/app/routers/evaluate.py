import json
import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..models.rule import Rule
from ..models.execution_log import ExecutionLog
from ..schemas.execution_log import EvaluateRequest, EvaluateResponse, MatchedRule
from ..services.auth import get_current_user
from ..services.rule_engine import evaluate_condition_tree

router = APIRouter(prefix="/api/evaluate", tags=["evaluate"])


@router.post("", response_model=EvaluateResponse)
def evaluate(
    request: EvaluateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    evaluation_id = str(uuid.uuid4())
    context = request.context

    active_rules = db.query(Rule).filter(
        Rule.owner_id == current_user.id,
        Rule.is_active == True
    ).order_by(Rule.priority.desc()).all()

    matched_rules = []
    context_str = json.dumps(context)

    for rule in active_rules:
        condition_tree = json.loads(rule.condition_tree)
        matched = evaluate_condition_tree(condition_tree, context)
        actions = json.loads(rule.actions)

        log = ExecutionLog(
            rule_id=rule.id,
            input_context=context_str,
            matched=matched,
            executed_actions=json.dumps(actions) if matched else None,
            evaluation_id=evaluation_id,
        )
        db.add(log)

        if matched:
            matched_rules.append(MatchedRule(
                rule_id=rule.id,
                rule_name=rule.name,
                priority=rule.priority,
                actions=actions,
            ))

    db.commit()

    return EvaluateResponse(
        evaluation_id=evaluation_id,
        context=context,
        matched_rules=matched_rules,
        total_evaluated=len(active_rules),
        total_matched=len(matched_rules),
    )
