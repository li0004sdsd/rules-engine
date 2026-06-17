from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any, List, Dict


class ExecutionLogOut(BaseModel):
    id: int
    rule_id: Optional[int]
    input_context: Dict[str, Any]
    matched: bool
    executed_actions: Optional[List[Dict[str, Any]]]
    evaluation_id: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True


class EvaluateRequest(BaseModel):
    context: Dict[str, Any]


class MatchedRule(BaseModel):
    rule_id: int
    rule_name: str
    priority: int
    actions: List[Dict[str, Any]]


class EvaluateResponse(BaseModel):
    evaluation_id: str
    context: Dict[str, Any]
    matched_rules: List[MatchedRule]
    total_evaluated: int
    total_matched: int
