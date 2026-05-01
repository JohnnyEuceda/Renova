from datetime import date
from fastapi import APIRouter, Depends, Security, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from uuid import UUID

from app.db.session import get_db
from app.schemas.habit_log import HabitLogCreate, HabitLogUpdate, HabitLogOut
from app.models.habit_log import Habit, HabitLog
from app.services import habit_service, auth_service, stats_service
from app.core.security import decode_token

router = APIRouter(prefix="/habits/{habit_id}/logs", tags=["Habit Logs"])
security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> str:
    """Get current user ID from token."""
    payload = decode_token(credentials.credentials)
    return payload["sub"]


@router.post("", response_model=HabitLogOut)
async def create_log(
    habit_id: UUID,
    log_data: HabitLogCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Create or update a daily log for a habit."""
    user = await auth_service.get_current_user(db, user_id)
    habit = await habit_service.get_habit(db, habit_id, user)

    # Check for existing log on this date
    existing = await db.execute(
        select(HabitLog).where(
            and_(
                HabitLog.habit_id == habit_id,
                HabitLog.date == log_data.date,
            )
        )
    )
    existing_log = existing.scalar_one_or_none()

    if existing_log:
        was_completed = existing_log.completed
        existing_log.completed = log_data.completed
        existing_log.comment = log_data.comment
        await db.commit()
        await db.refresh(existing_log)

        # Only update stats if the completion status actually changed
        if log_data.completed and not was_completed:
            await stats_service.update_stats_on_completion(db, user_id)
        elif not log_data.completed and was_completed:
            await stats_service.remove_stats_on_uncompletion(db, user_id)

        return HabitLogOut(
            id=existing_log.id,
            habit_id=existing_log.habit_id,
            date=existing_log.date,
            completed=existing_log.completed,
            comment=existing_log.comment,
            created_at=str(existing_log.created_at) if existing_log.created_at else None,
        )

    # Create new log
    new_log = HabitLog(
        habit_id=habit_id,
        date=log_data.date,
        completed=log_data.completed,
        comment=log_data.comment,
    )
    db.add(new_log)
    await db.commit()
    await db.refresh(new_log)

    # Update stats if completing
    if log_data.completed:
        await stats_service.update_stats_on_completion(db, user_id)

    return HabitLogOut(
        id=new_log.id,
        habit_id=new_log.habit_id,
        date=new_log.date,
        completed=new_log.completed,
        comment=new_log.comment,
        created_at=str(new_log.created_at) if new_log.created_at else None,
    )


@router.get("", response_model=list[HabitLogOut])
async def get_logs(
    habit_id: UUID,
    start_date: date | None = None,
    end_date: date | None = None,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get logs for a habit, optionally filtered by date range."""
    user = await auth_service.get_current_user(db, user_id)
    await habit_service.get_habit(db, habit_id, user)

    query = select(HabitLog).where(HabitLog.habit_id == habit_id)
    if start_date:
        query = query.where(HabitLog.date >= start_date)
    if end_date:
        query = query.where(HabitLog.date <= end_date)
    query = query.order_by(HabitLog.date.desc())

    result = await db.execute(query)
    logs = result.scalars().all()

    return [
        HabitLogOut(
            id=log.id,
            habit_id=log.habit_id,
            date=log.date,
            completed=log.completed,
            comment=log.comment,
            created_at=str(log.created_at) if log.created_at else None,
        )
        for log in logs
    ]


@router.patch("/{log_id}", response_model=HabitLogOut)
async def update_log(
    habit_id: UUID,
    log_id: UUID,
    log_data: HabitLogUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Update a specific log entry."""
    user = await auth_service.get_current_user(db, user_id)
    await habit_service.get_habit(db, habit_id, user)

    result = await db.execute(select(HabitLog).where(HabitLog.id == log_id))
    log = result.scalar_one_or_none()

    if not log or log.habit_id != habit_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Log not found")

    update_data = log_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(log, key, value)

    await db.commit()
    await db.refresh(log)

    return HabitLogOut(
        id=log.id,
        habit_id=log.habit_id,
        date=log.date,
        completed=log.completed,
        comment=log.comment,
        created_at=str(log.created_at) if log.created_at else None,
    )


@router.delete("/{log_id}", status_code=204)
async def delete_log(
    habit_id: UUID,
    log_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Delete a log entry."""
    user = await auth_service.get_current_user(db, user_id)
    await habit_service.get_habit(db, habit_id, user)

    result = await db.execute(select(HabitLog).where(HabitLog.id == log_id))
    log = result.scalar_one_or_none()

    if not log or log.habit_id != habit_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Log not found")

    await db.delete(log)
    await db.commit()
