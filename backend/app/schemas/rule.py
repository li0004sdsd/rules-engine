from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any, List, Dict


class ConditionNode(BaseModel):
    type: str
    field: Optional[str] = None
    operator: Optional[str] = None
    value: Optional[Any] = None
    conditions: Optional[List["ConditionNode"]] = None


class ActionItem(BaseModel):
    type: str
    params: Optional[Dict[str, Any]] = None


class RuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    priority: int = 0
    condition_tree: Dict[str, Any]
    actions: List[Dict[str, Any]]
    is_active: bool = True


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[int] = None
    condition_tree: Optional[Dict[str, Any]] = None
    actions: Optional[List[Dict[str, Any]]] = None
    is_active: Optional[bool] = None


class RuleOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    priority: int
    condition_tree: Dict[str, Any]
    actions: List[Dict[str, Any]]
    is_active: bool
    owner_id: int
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
