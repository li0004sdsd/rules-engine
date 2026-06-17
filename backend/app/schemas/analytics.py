from pydantic import BaseModel
from typing import List, Dict, Any


class RuleMatchRate(BaseModel):
    rule_id: int
    rule_name: str
    total_evaluations: int
    matched_count: int
    match_rate: float


class ActionExecutionCount(BaseModel):
    action_type: str
    count: int


class ConflictRule(BaseModel):
    rule_id_1: int
    rule_name_1: str
    rule_id_2: int
    rule_name_2: str
    conflict_reason: str


class AnalyticsOut(BaseModel):
    total_rules: int
    active_rules: int
    total_evaluations: int
    total_matches: int
    overall_match_rate: float
    top_triggered_rules: List[RuleMatchRate]
    rule_match_rates: List[RuleMatchRate]
    action_execution_counts: List[ActionExecutionCount]
    conflicts: List[ConflictRule]
    daily_evaluations: List[Dict[str, Any]]
