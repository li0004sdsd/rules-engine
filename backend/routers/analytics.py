import json
from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter()


@router.get("/analytics", response_model=schemas.AnalyticsResponse)
def get_analytics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    total_rules = db.query(models.Rule).filter(
        models.Rule.user_id == current_user.id
    ).count()

    active_rules = db.query(models.Rule).filter(
        models.Rule.user_id == current_user.id,
        models.Rule.is_active == True
    ).count()

    logs = db.query(models.EvaluationLog).filter(
        models.EvaluationLog.user_id == current_user.id
    ).all()

    total_evaluations = len(logs)
    total_matches = 0
    rule_match_counts = defaultdict(int)
    action_execution_counts = defaultdict(int)

    for log in logs:
        matched_ids = json.loads(log.matched_rule_ids)
        total_matches += len(matched_ids)
        for rule_id in matched_ids:
            rule_match_counts[rule_id] += 1

        executed_actions = json.loads(log.executed_actions)
        for action in executed_actions:
            action_type = action.get("type", "unknown")
            action_execution_counts[action_type] += 1

    match_rate = total_matches / total_evaluations if total_evaluations > 0 else 0.0

    top_rule_ids = sorted(rule_match_counts.keys(), key=lambda x: rule_match_counts[x], reverse=True)[:10]
    top_triggered_rules = []
    for rule_id in top_rule_ids:
        rule = db.query(models.Rule).filter(
            models.Rule.id == rule_id,
            models.Rule.user_id == current_user.id
        ).first()
        rule_name = rule.name if rule else f"Rule {rule_id}"
        top_triggered_rules.append({
            "rule_id": rule_id,
            "rule_name": rule_name,
            "match_count": rule_match_counts[rule_id]
        })

    all_rules = db.query(models.Rule).filter(
        models.Rule.user_id == current_user.id
    ).all()
    priority_map = defaultdict(list)
    for rule in all_rules:
        priority_map[rule.priority].append(rule.name)

    conflicts = []
    for priority, rule_names in priority_map.items():
        if len(rule_names) > 1:
            conflicts.append({
                "priority": priority,
                "rules": rule_names
            })

    return schemas.AnalyticsResponse(
        total_rules=total_rules,
        active_rules=active_rules,
        total_evaluations=total_evaluations,
        total_matches=total_matches,
        match_rate=match_rate,
        top_triggered_rules=top_triggered_rules,
        action_execution_counts=dict(action_execution_counts),
        conflicts=conflicts
    )
