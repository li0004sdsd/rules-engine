import json
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter()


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


@router.get("/rules", response_model=List[schemas.RuleResponse])
def list_rules(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    rules = db.query(models.Rule).filter(
        models.Rule.user_id == current_user.id
    ).order_by(models.Rule.priority.asc()).all()
    return [rule_to_response(r) for r in rules]


@router.post("/rules", response_model=schemas.RuleResponse, status_code=status.HTTP_201_CREATED)
def create_rule(
    rule_create: schemas.RuleCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_rule = models.Rule(
        name=rule_create.name,
        description=rule_create.description,
        priority=rule_create.priority,
        condition_tree=rule_create.condition_tree.model_dump_json(),
        actions=json.dumps([a.model_dump() for a in rule_create.actions]),
        is_active=rule_create.is_active,
        user_id=current_user.id
    )
    db.add(db_rule)
    db.commit()
    db.refresh(db_rule)
    return rule_to_response(db_rule)


@router.get("/rules/{rule_id}", response_model=schemas.RuleResponse)
def get_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    rule = db.query(models.Rule).filter(
        models.Rule.id == rule_id,
        models.Rule.user_id == current_user.id
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule_to_response(rule)


@router.put("/rules/{rule_id}", response_model=schemas.RuleResponse)
def update_rule(
    rule_id: int,
    rule_update: schemas.RuleUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    rule = db.query(models.Rule).filter(
        models.Rule.id == rule_id,
        models.Rule.user_id == current_user.id
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    if rule_update.name is not None:
        rule.name = rule_update.name
    if rule_update.description is not None:
        rule.description = rule_update.description
    if rule_update.priority is not None:
        rule.priority = rule_update.priority
    if rule_update.condition_tree is not None:
        rule.condition_tree = rule_update.condition_tree.model_dump_json()
    if rule_update.actions is not None:
        rule.actions = json.dumps([a.model_dump() for a in rule_update.actions])
    if rule_update.is_active is not None:
        rule.is_active = rule_update.is_active

    rule.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rule)
    return rule_to_response(rule)


@router.delete("/rules/{rule_id}", response_model=schemas.RuleResponse)
def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    rule = db.query(models.Rule).filter(
        models.Rule.id == rule_id,
        models.Rule.user_id == current_user.id
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    rule.is_active = False
    rule.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rule)
    return rule_to_response(rule)
