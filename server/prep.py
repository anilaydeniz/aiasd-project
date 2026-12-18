"""server/prep.py: dish portion preparation and stock depletion route (REQ-002)."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from server.course_login import current_user
from server.storage import load_db, save_state

router = APIRouter()

# Persistent stock inventory backed by server/data/kitchenops_db.json (§5.2):
_initial_db = load_db()
INVENTORY: dict[str, float] = _initial_db.get(
    "inventory",
    {
        "pasta": 50.0,
        "tomato_sauce": 30.0,
        "cooking_cream": 3.5,
    },
)
_TX_COUNTER: dict[str, int] = {"next": int(_initial_db.get("next_tx_number", 9042))}

RECIPES: dict[str, dict] = {
    "rigatoni_pomodoro": {
        "name": "Rigatoni Pomodoro",
        "bill_of_materials": {
            "pasta": 0.120,  # 120g per portion
            "tomato_sauce": 0.080,  # 80g per portion
        },
    },
    "penne_arrabbiata": {
        "name": "Penne Arrabbiata",
        "bill_of_materials": {
            "pasta": 0.110,  # 110g per portion
            "tomato_sauce": 0.090,  # 90g per portion
        },
    },
    "creamy_fettuccine": {
        "name": "Creamy Fettuccine",
        "bill_of_materials": {
            "pasta": 0.130,  # 130g per portion
            "cooking_cream": 0.050,  # 50ml per portion
        },
    },
}


class PrepPortionsRequest(BaseModel):
    recipe_id: str
    portions: int = Field(gt=0, description="Number of portions prepared")


@router.post("/prep/portions")
def log_prep_portions(body: PrepPortionsRequest, user: str = Depends(current_user)) -> dict:
    """REQ-002: deducts raw ingredient stocks based on the recipe bill of materials."""
    if body.recipe_id not in RECIPES:
        raise HTTPException(status_code=404, detail="Recipe not found")

    recipe = RECIPES[body.recipe_id]
    depleted = []

    # Check stock availability
    for ingredient, amount_per_portion in recipe["bill_of_materials"].items():
        required = round(amount_per_portion * body.portions, 3)
        if INVENTORY.get(ingredient, 0.0) < required:
            unit = "L" if ingredient == "cooking_cream" else "kg"
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Insufficient stock for {ingredient}: "
                    f"needed {required}{unit}, available {INVENTORY.get(ingredient, 0.0)}{unit}"
                ),
            )

    # Deduct stock and persist to storage (§5.2) with a unique incrementing audit reference
    for ingredient, amount_per_portion in recipe["bill_of_materials"].items():
        required = round(amount_per_portion * body.portions, 3)
        INVENTORY[ingredient] = round(INVENTORY[ingredient] - required, 3)
        depleted.append({"ingredient": ingredient, "amount_kg": required})

    tx_num = _TX_COUNTER["next"]
    _TX_COUNTER["next"] = tx_num + 1
    audit_log_id = f"TX-{tx_num}"
    save_state(inventory=INVENTORY, next_tx_number=_TX_COUNTER["next"])

    return {
        "success": True,
        "recipe_id": body.recipe_id,
        "portions": body.portions,
        "depleted": depleted,
        "audit_log_id": audit_log_id,
        "inventory": dict(INVENTORY),
    }


@router.get("/inventory/levels")
def get_inventory_levels(user: str = Depends(current_user)) -> dict:
    """REQ-002: returns current raw ingredient inventory stock levels."""
    return {"items": INVENTORY, "total_ingredients": len(INVENTORY)}
