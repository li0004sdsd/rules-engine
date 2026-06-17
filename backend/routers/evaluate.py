import json
import time
from typing import Any, Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter()


def evaluate_condition(node: Dict[str, Any], context: Dict[str, Any]) -> bool:
    node_type = node.get("type")

    if node_type == "group":
        logic = node.get("logic", "AND").upper()
        children = node.get("children", [])
        if not children:
            return True
        results = [evaluate_condition(child, context) for child in children]
        if logic == "AND":
            return all(results)
        elif logic == "OR":
            return any(results)
        return True

    elif node_type == "condition":
        field = node.get("field")
        operator = node.get("operator")
        expected = node.get("value")

        actual = context.get(field)

        if operator == "eq":
            return actual == expected
        elif operator == "neq":
            return actual != expected
        elif operator == "gt":
            try:
                return float(actual) > float(expected)
            except (TypeError, ValueError):
                return False
        elif operator == "lt":
            try:
                return float(actual) < float(expected)
            except (TypeError, ValueError):
                return False
        elif operator == "gte":
            try:
                return float(actual) >= float(expected)
            except (TypeError, ValueError):
                return False
        elif operator == "lte":
            try:
                return float(actual) <= float(expected)
            except (TypeError, ValueError):
                return False
        elif operator == "contains":
            if actual is None:
                return False
            return str(expected) in str(actual)
        elif operator == "not_contains":
            if actual is None:
                return True
            return str(expected) not in str(actual)
        elif operator == "in":
            if isinstance(expected, list):
                return actual in expected
            return False
        elif operator == "not_in":
            if isinstance(expected, list):
                return actual not in expected
            return True
        return False

    return False


def rule_to_response(rule: models.Rule) -> schemas.RuleResponse:
    condition_tree = schemas.ConditionNode(**json.loads(rule.condition_tree))
    actions = [schemas.ActionItem(**a) for a in json.loads(rule.actions)]
    return schemas.RuleResponse(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        priority=rule.priority,
        condition_tree=condition_tree,
        actions=actions,
        is_active=rule.is_active,
        user_id=rule.user_id,
        created_at=rule.created_at,
        updated_at=rule.updated_at
    )


@router.post("/evaluate", response_model=schemas.EvaluationResponse)
def evaluate_context(
    evaluation_request: schemas.EvaluationRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    start_time = time.time()
    context = evaluation_request.context

    active_rules = db.query(models.Rule).filter(
        models.Rule.user_id == current_user.id,
        models.Rule.is_active == True
    ).order_by(models.Rule.priority.asc()).all()

    matched_rules = []
    matched_rule_ids = []
    all_executed_actions = []

    for rule in active_rules:
        condition_tree = json.loads(rule.condition_tree)
        if evaluate_condition(condition_tree, context):
            matched_rules.append(rule)
            matched_rule_ids.append(rule.id)
            actions = json.loads(rule.actions)
            all_executed_actions.extend(actions)

    elapsed_ms = (time.time() - start_time) * 1000

    log = models.EvaluationLog(
        input_context=json.dumps(context),
        matched_rule_ids=json.dumps(matched_rule_ids),
        executed_actions=json.dumps(all_executed_actions),
        user_id=current_user.id,
        evaluation_time_ms=elapsed_ms
    )
    db.add(log)
    db.commit()

    return schemas.EvaluationResponse(
        matched_rules=[rule_to_response(r) for r in matched_rules],
        executed_actions=all_executed_actions,
        evaluation_time_ms=elapsed_ms
    )
