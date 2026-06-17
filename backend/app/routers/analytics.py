import json
from collections import defaultdict
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from ..models.user import User
from ..models.rule import Rule
from ..models.execution_log import ExecutionLog
from ..schemas.analytics import AnalyticsOut, RuleMatchRate, ActionExecutionCount, ConflictRule
from ..services.auth import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsOut)
def get_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rules = db.query(Rule).filter(Rule.owner_id == current_user.id).all()
    rule_ids = [r.id for r in rules]
    rule_map = {r.id: r for r in rules}

    total_rules = len(rules)
    active_rules = sum(1 for r in rules if r.is_active)

    logs = db.query(ExecutionLog).filter(ExecutionLog.rule_id.in_(rule_ids)).all() if rule_ids else []

    total_evaluations = len(set(l.evaluation_id for l in logs if l.evaluation_id))
    total_matches = sum(1 for l in logs if l.matched)

    overall_match_rate = (total_matches / len(logs) * 100) if logs else 0.0

    rule_stats = defaultdict(lambda: {"total": 0, "matched": 0})
    for log in logs:
        if log.rule_id:
            rule_stats[log.rule_id]["total"] += 1
            if log.matched:
                rule_stats[log.rule_id]["matched"] += 1

    rule_match_rates = []
    for rule in rules:
        stats = rule_stats[rule.id]
        rate = (stats["matched"] / stats["total"] * 100) if stats["total"] > 0 else 0.0
        rule_match_rates.append(RuleMatchRate(
            rule_id=rule.id,
            rule_name=rule.name,
            total_evaluations=stats["total"],
            matched_count=stats["matched"],
            match_rate=round(rate, 2),
        ))

    top_triggered = sorted(rule_match_rates, key=lambda x: x.matched_count, reverse=True)[:10]

    action_counts = defaultdict(int)
    for log in logs:
        if log.matched and log.executed_actions:
            try:
                actions = json.loads(log.executed_actions)
                for action in actions:
                    action_type = action.get("type", "unknown")
                    action_counts[action_type] += 1
            except (json.JSONDecodeError, AttributeError):
                pass

    action_execution_counts = [
        ActionExecutionCount(action_type=k, count=v)
        for k, v in sorted(action_counts.items(), key=lambda x: x[1], reverse=True)
    ]

    conflicts = _detect_conflicts(rules)

    daily_evaluations = _get_daily_evaluations(logs)

    return AnalyticsOut(
        total_rules=total_rules,
        active_rules=active_rules,
        total_evaluations=total_evaluations,
        total_matches=total_matches,
        overall_match_rate=round(overall_match_rate, 2),
        top_triggered_rules=top_triggered,
        rule_match_rates=rule_match_rates,
        action_execution_counts=action_execution_counts,
        conflicts=conflicts,
        daily_evaluations=daily_evaluations,
    )


def _detect_conflicts(rules: list) -> list:
    conflicts = []
    active_rules = [r for r in rules if r.is_active]

    for i in range(len(active_rules)):
        for j in range(i + 1, len(active_rules)):
            r1, r2 = active_rules[i], active_rules[j]
            if r1.priority == r2.priority:
                try:
                    a1 = json.loads(r1.actions)
                    a2 = json.loads(r2.actions)
                    types1 = {a.get("type") for a in a1}
                    types2 = {a.get("type") for a in a2}
                    overlap = types1 & types2
                    if overlap:
                        conflicts.append(ConflictRule(
                            rule_id_1=r1.id,
                            rule_name_1=r1.name,
                            rule_id_2=r2.id,
                            rule_name_2=r2.name,
                            conflict_reason=f"Same priority ({r1.priority}) with overlapping action types: {', '.join(overlap)}",
                        ))
                except (json.JSONDecodeError, AttributeError):
                    pass

    return conflicts


def _get_daily_evaluations(logs: list) -> list:
    daily = defaultdict(lambda: {"evaluations": set(), "matches": 0})
    for log in logs:
        if log.timestamp:
            day = log.timestamp.strftime("%Y-%m-%d")
            if log.evaluation_id:
                daily[day]["evaluations"].add(log.evaluation_id)
            if log.matched:
                daily[day]["matches"] += 1

    result = []
    for day in sorted(daily.keys())[-30:]:
        result.append({
            "date": day,
            "evaluations": len(daily[day]["evaluations"]),
            "matches": daily[day]["matches"],
        })
    return result
