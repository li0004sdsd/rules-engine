from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


class ConditionNode(BaseModel):
    type: str
    field: Optional[str] = None
    operator: Optional[str] = None
    value: Optional[Any] = None
    logic: Optional[str] = None
    children: Optional[List["ConditionNode"]] = None


ConditionNode.model_rebuild()


class ActionItem(BaseModel):
    type: str
    params: Dict[str, Any] = {}


class RuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    priority: int = 0
    condition_tree: ConditionNode
    actions: List[ActionItem]
    is_active: bool = True


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[int] = None
    condition_tree: Optional[ConditionNode] = None
    actions: Optional[List[ActionItem]] = None
    is_active: Optional[bool] = None


class RuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    priority: int
    condition_tree: ConditionNode
    actions: List[ActionItem]
    is_active: bool
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EvaluationRequest(BaseModel):
    context: Dict[str, Any]


class EvaluationResponse(BaseModel):
    matched_rules: List[RuleResponse]
    executed_actions: List[Any]
    evaluation_time_ms: float


class EvaluationLogResponse(BaseModel):
    id: int
    input_context: Dict[str, Any]
    matched_rule_ids: List[int]
    executed_actions: List[Any]
    timestamp: datetime
    user_id: int
    evaluation_time_ms: float

    model_config = {"from_attributes": True}


class AnalyticsResponse(BaseModel):
    total_rules: int
    active_rules: int
    total_evaluations: int
    total_matches: int
    match_rate: float
    top_triggered_rules: List[Dict[str, Any]]
    action_execution_counts: Dict[str, int]
    conflicts: List[Dict[str, Any]]
