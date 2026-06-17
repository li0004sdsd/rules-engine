import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..models.rule import Rule
from ..schemas.rule import RuleCreate, RuleUpdate, RuleOut
from ..services.auth import get_current_user

router = APIRouter(prefix="/api/rules", tags=["rules"])


def rule_to_out(rule: Rule) -> RuleOut:
    return RuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        priority=rule.priority,
        condition_tree=json.loads(rule.condition_tree),
        actions=json.loads(rule.actions),
        is_active=rule.is_active,
        owner_id=rule.owner_id,
        created_at=rule.created_at,
        updated_at=rule.updated_at,
    )


@router.get("", response_model=List[RuleOut])
def list_rules(
    skip: int = 0,
    limit: int = 100,
    active_only: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Rule).filter(Rule.owner_id == current_user.id)
    if active_only is not None:
        query = query.filter(Rule.is_active == active_only)
    rules = query.order_by(Rule.priority.desc()).offset(skip).limit(limit).all()
    return [rule_to_out(r) for r in rules]


@router.post("", response_model=RuleOut)
def create_rule(
    rule_data: RuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = Rule(
        name=rule_data.name,
        description=rule_data.description,
        priority=rule_data.priority,
        condition_tree=json.dumps(rule_data.condition_tree),
        actions=json.dumps(rule_data.actions),
        is_active=rule_data.is_active,
        owner_id=current_user.id,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule_to_out(rule)


@router.get("/{rule_id}", response_model=RuleOut)
def get_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = db.query(Rule).filter(Rule.id == rule_id, Rule.owner_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule_to_out(rule)


@router.put("/{rule_id}", response_model=RuleOut)
def update_rule(
    rule_id: int,
    rule_data: RuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = db.query(Rule).filter(Rule.id == rule_id, Rule.owner_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    if rule_data.name is not None:
        rule.name = rule_data.name
    if rule_data.description is not None:
        rule.description = rule_data.description
    if rule_data.priority is not None:
        rule.priority = rule_data.priority
    if rule_data.condition_tree is not None:
        rule.condition_tree = json.dumps(rule_data.condition_tree)
    if rule_data.actions is not None:
        rule.actions = json.dumps(rule_data.actions)
    if rule_data.is_active is not None:
        rule.is_active = rule_data.is_active

    db.commit()
    db.refresh(rule)
    return rule_to_out(rule)


@router.delete("/{rule_id}")
def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = db.query(Rule).filter(Rule.id == rule_id, Rule.owner_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    db.delete(rule)
    db.commit()
    return {"message": "Rule deleted"}
