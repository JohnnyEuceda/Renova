from fastapi import APIRouter, Depends, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from app.db.session import get_db
from app.schemas.habit_log import HabitCreate, HabitUpdate, HabitOut
from app.services import habit_service
from app.services import auth_service
from app.core.security import decode_token

router = APIRouter(prefix="/habits", tags=["Habits"])
security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> str:
    """Get current user ID from token."""
    payload = decode_token(credentials.credentials)
    return payload["sub"]


@router.post("", response_model=HabitOut)
async def create_habit(
    habit_data: HabitCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Create a new habit."""
    user = await auth_service.get_current_user(db, user_id)
    return await habit_service.create_habit(db, user, habit_data)


@router.get("", response_model=list[HabitOut])
async def get_habits(
    active_only: bool = False,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get all habits for current user."""
    user = await auth_service.get_current_user(db, user_id)
    habits = await habit_service.get_user_habits(db, user, active_only)
    return [
        HabitOut(
            id=h.id,
            user_id=h.user_id,
            title=h.title,
            description=h.description,
            is_active=h.is_active,
            created_at=str(h.created_at) if h.created_at else None,
        )
        for h in habits
    ]


@router.get("/{habit_id}", response_model=HabitOut)
async def get_habit(
    habit_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific habit."""
    user = await auth_service.get_current_user(db, user_id)
    habit = await habit_service.get_habit(db, habit_id, user)
    return HabitOut(
        id=habit.id,
        user_id=habit.user_id,
        title=habit.title,
        description=habit.description,
        is_active=habit.is_active,
        created_at=str(habit.created_at) if habit.created_at else None,
    )


@router.patch("/{habit_id}", response_model=HabitOut)
async def update_habit(
    habit_id: UUID,
    habit_data: HabitUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Update a habit."""
    user = await auth_service.get_current_user(db, user_id)
    habit = await habit_service.get_habit(db, habit_id, user)
    updated = await habit_service.update_habit(db, habit, habit_data)
    return HabitOut(
        id=updated.id,
        user_id=updated.user_id,
        title=updated.title,
        description=updated.description,
        is_active=updated.is_active,
        created_at=str(updated.created_at) if updated.created_at else None,
    )


@router.delete("/{habit_id}", status_code=204)
async def delete_habit(
    habit_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Delete a habit."""
    user = await auth_service.get_current_user(db, user_id)
    habit = await habit_service.get_habit(db, habit_id, user)
    await habit_service.delete_habit(db, habit)


@router.post("/{habit_id}/toggle", response_model=HabitOut)
async def toggle_habit(
    habit_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Toggle habit active status (pause/unpause)."""
    user = await auth_service.get_current_user(db, user_id)
    habit = await habit_service.get_habit(db, habit_id, user)
    toggled = await habit_service.toggle_habit_active(db, habit)
    return HabitOut(
        id=toggled.id,
        user_id=toggled.user_id,
        title=toggled.title,
        description=toggled.description,
        is_active=toggled.is_active,
        created_at=str(toggled.created_at) if toggled.created_at else None,
    )
