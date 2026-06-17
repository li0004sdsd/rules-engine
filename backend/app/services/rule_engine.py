from typing import Any, Dict


def evaluate_condition(condition: Dict, context: Dict) -> bool:
    node_type = condition.get("type", "").upper()

    if node_type == "AND":
        sub_conditions = condition.get("conditions", [])
        return all(evaluate_condition(c, context) for c in sub_conditions)

    if node_type == "OR":
        sub_conditions = condition.get("conditions", [])
        return any(evaluate_condition(c, context) for c in sub_conditions)

    if node_type == "NOT":
        sub_conditions = condition.get("conditions", [])
        if not sub_conditions:
            return True
        return not evaluate_condition(sub_conditions[0], context)

    if node_type in ("CONDITION", "LEAF", "RULE"):
        field = condition.get("field", "")
        operator = condition.get("operator", "").lower()
        expected = condition.get("value")
        actual = _get_nested_value(context, field)
        return _apply_operator(actual, operator, expected)

    return False


def _get_nested_value(context: Dict, field: str) -> Any:
    parts = field.split(".")
    current = context
    for part in parts:
        if isinstance(current, dict):
            current = current.get(part)
        else:
            return None
    return current


def _apply_operator(actual: Any, operator: str, expected: Any) -> bool:
    try:
        if operator in ("eq", "equals", "==", "="):
            return actual == expected
        if operator in ("neq", "not_equals", "!=", "<>"):
            return actual != expected
        if operator in ("gt", ">"):
            return float(actual) > float(expected)
        if operator in ("gte", ">="):
            return float(actual) >= float(expected)
        if operator in ("lt", "<"):
            return float(actual) < float(expected)
        if operator in ("lte", "<="):
            return float(actual) <= float(expected)
        if operator in ("contains",):
            return str(expected).lower() in str(actual).lower()
        if operator in ("not_contains",):
            return str(expected).lower() not in str(actual).lower()
        if operator in ("starts_with",):
            return str(actual).lower().startswith(str(expected).lower())
        if operator in ("ends_with",):
            return str(actual).lower().endswith(str(expected).lower())
        if operator in ("in",):
            if isinstance(expected, list):
                return actual in expected
            return actual in str(expected).split(",")
        if operator in ("not_in",):
            if isinstance(expected, list):
                return actual not in expected
            return actual not in str(expected).split(",")
        if operator in ("is_null", "is null"):
            return actual is None
        if operator in ("is_not_null", "is not null"):
            return actual is not None
        if operator in ("between",):
            if isinstance(expected, list) and len(expected) == 2:
                return float(expected[0]) <= float(actual) <= float(expected[1])
        return False
    except (TypeError, ValueError):
        return False


def evaluate_condition_tree(condition_tree: Dict, context: Dict) -> bool:
    if not condition_tree:
        return False
    return evaluate_condition(condition_tree, context)
