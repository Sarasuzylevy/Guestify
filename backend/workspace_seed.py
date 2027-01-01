from supabase import Client


DEFAULT_WEDDING_TASKS = [
    {"title": "Choose wedding date and guest estimate", "category": "Planning", "sort_order": 1},
    {"title": "Book ceremony and reception venue", "category": "Venue", "sort_order": 2},
    {"title": "Select catering menu and tasting", "category": "Catering", "sort_order": 3},
    {"title": "Reserve photographer and videographer", "category": "Photography", "sort_order": 4},
    {"title": "Send save-the-date invitations", "category": "Invitations", "sort_order": 5},
]


def seed_user_workspace(supabase: Client, user_id: str) -> int:
    """Create an isolated copy of default wedding tasks owned strictly by user_id."""
    if not user_id:
        return 0

    existing = (
        supabase.table("user_tasks")
        .select("id")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if existing.data:
        return 0

    templates_res = (
        supabase.table("task_templates")
        .select("title, category, sort_order")
        .order("sort_order")
        .execute()
    )
    templates = templates_res.data or DEFAULT_WEDDING_TASKS

    rows = [
        {
            "user_id": user_id,
            "title": item["title"],
            "category": item.get("category", "General"),
            "is_completed": False,
            "sort_order": item.get("sort_order", idx + 1),
        }
        for idx, item in enumerate(templates)
    ]
    supabase.table("user_tasks").insert(rows).execute()
    return len(rows)
