from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from uuid import UUID

from app.models.habit_log import Habit, User
from app.schemas.habit_log import HabitCreate, HabitUpdate


async def create_habit(db: AsyncSession, user: User, habit_data: HabitCreate) -> Habit:
    """Create a new habit for the user."""
    habit = Habit(
        user_id=user.id,
        title=habit_data.title,
        description=habit_data.description,
    )
    db.add(habit)
    await db.commit()
    await db.refresh(habit)
    return habit


async def get_user_habits(db: AsyncSession, user: User, active_only: bool = False) -> list[Habit]:
    """Get all habits for a user."""
    query = select(Habit).where(Habit.user_id == user.id)
    if active_only:
        query = query.where(Habit.is_active == True)
    query = query.order_by(Habit.created_at.desc())
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_habit(db: AsyncSession, habit_id: UUID, user: User) -> Habit:
    """Get a specific habit owned by the user."""
    result = await db.execute(
        select(Habit).where(Habit.id == habit_id, Habit.user_id == user.id)
    )
    habit = result.scalar_one_or_none()
    if not habit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found")
    return habit


async def update_habit(db: AsyncSession, habit: Habit, habit_data: HabitUpdate) -> Habit:
    """Update a habit."""
    update_data = habit_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(habit, key, value)
    await db.commit()
    await db.refresh(habit)
    return habit


async def delete_habit(db: AsyncSession, habit: Habit) -> None:
    """Delete a habit."""
    await db.delete(habit)
    await db.commit()


async def toggle_habit_active(db: AsyncSession, habit: Habit) -> Habit:
    """Toggle habit active status (pause/unpause)."""
    habit.is_active = not habit.is_active
    await db.commit()
    await db.refresh(habit)
    return habit
