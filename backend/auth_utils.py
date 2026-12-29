from fastapi import HTTPException


def require_user_id(user_id: str | None) -> str:
    cleaned = (user_id or "").strip()
    if not cleaned:
        raise HTTPException(status_code=401, detail="Please sign in first")
    return cleaned


def assert_record_owner(record_user_id: str | None, requester_user_id: str) -> None:
    if not record_user_id or str(record_user_id) != str(requester_user_id):
        raise HTTPException(status_code=403, detail="Access denied")
