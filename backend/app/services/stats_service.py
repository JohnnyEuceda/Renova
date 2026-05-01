from datetime import date, timedelta
from typing import Optional
from uuid import UUID
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.habit_log import Habit, HabitLog, UserStats, User
from app.core.config import get_settings

settings = get_settings()


async def get_or_create_user_stats(db: AsyncSession, user_id: UUID) -> UserStats:
    """Get or create user stats."""
    result = await db.execute(select(UserStats).where(UserStats.user_id == user_id))
    stats = result.scalar_one_or_none()
    if not stats:
        stats = UserStats(user_id=user_id)
        db.add(stats)
        await db.commit()
        await db.refresh(stats)
    return stats


async def calculate_streak(db: AsyncSession, user_id: UUID) -> int:
    """Calculate current streak from today backwards."""
    result = await db.execute(
        select(Habit.id).where(Habit.user_id == user_id, Habit.is_active == True)
    )
    active_habit_ids = list(result.scalars().all())

    if not active_habit_ids:
        return 0

    streak = 0
    current_date = date.today()

    while True:
        log_result = await db.execute(
            select(func.count(HabitLog.id)).where(
                and_(
                    HabitLog.habit_id.in_(active_habit_ids),
                    HabitLog.date == current_date,
                    HabitLog.completed == True,
                )
            )
        )
        completed_count = log_result.scalar()

        if completed_count > 0:
            streak += 1
            current_date -= timedelta(days=1)
        else:
            break

    return streak


async def update_stats_on_completion(db: AsyncSession, user_id: UUID) -> None:
    """Update user stats after a habit completion."""
    stats = await get_or_create_user_stats(db, user_id)

    # Award XP
    stats.xp += settings.XP_PER_COMPLETION

    # Calculate level (every 100 XP = 1 level)
    stats.level = (stats.xp // 100) + 1

    # Update streak
    new_streak = await calculate_streak(db, user_id)
    stats.current_streak = new_streak
    if new_streak > stats.best_streak:
        stats.best_streak = new_streak

    # Award bonus XP for streak milestones (every 7 days)
    if new_streak > 0 and new_streak % 7 == 0:
        stats.xp += settings.XP_PER_STREAK_MILESTONE
        stats.level = (stats.xp // 100) + 1

    await db.commit()


async def remove_stats_on_uncompletion(db: AsyncSession, user_id: UUID) -> None:
    """Remove XP and update stats when a habit is unchecked."""
    stats = await get_or_create_user_stats(db, user_id)

    # Remove XP
    stats.xp = max(0, stats.xp - settings.XP_PER_COMPLETION)

    # Recalculate level
    stats.level = (stats.xp // 100) + 1

    # Recalculate streak
    new_streak = await calculate_streak(db, user_id)
    stats.current_streak = new_streak

    await db.commit()


async def get_user_stats(db: AsyncSession, user_id: UUID) -> dict:
    """Get comprehensive user stats."""
    stats = await get_or_create_user_stats(db, user_id)

    # Get total completed logs
    result = await db.execute(
        select(func.count(HabitLog.id)).join(Habit).where(
            Habit.user_id == user_id,
            HabitLog.completed == True,
        )
    )
    total_completed = result.scalar()

    # Calculate completion rate (last 30 days)
    thirty_days_ago = date.today() - timedelta(days=30)
    total_logs_result = await db.execute(
        select(func.count(HabitLog.id)).join(Habit).where(
            Habit.user_id == user_id,
            HabitLog.date >= thirty_days_ago,
        )
    )
    total_logs = total_logs_result.scalar()

    completed_logs_result = await db.execute(
        select(func.count(HabitLog.id)).join(Habit).where(
            Habit.user_id == user_id,
            HabitLog.date >= thirty_days_ago,
            HabitLog.completed == True,
        )
    )
    completed_logs = completed_logs_result.scalar()

    completion_rate = round((completed_logs / total_logs * 100), 1) if total_logs > 0 else 0.0

    return {
        "xp": stats.xp,
        "level": stats.level,
        "current_streak": stats.current_streak,
        "best_streak": stats.best_streak,
        "total_completed": total_completed,
        "completion_rate": completion_rate,
    }


async def get_achievements(db: AsyncSession, user_id: UUID) -> list[dict]:
    """Get user achievements based on stats."""
    stats = await get_or_create_user_stats(db, user_id)

    result = await db.execute(
        select(func.count(HabitLog.id)).join(Habit).where(
            Habit.user_id == user_id,
            HabitLog.completed == True,
        )
    )
    total_completed = result.scalar()

    habit_count_result = await db.execute(
        select(func.count(Habit.id)).where(Habit.user_id == user_id)
    )
    total_habits_created = habit_count_result.scalar()

    achievements = [
        {"id": "first_habit", "name": "Primer Paso", "description": "Crea tu primer hábito", "icon": "🌱"},
        {"id": "streak_3", "name": "En Racha", "description": "Alcanza una racha de 3 días", "icon": "🔥"},
        {"id": "streak_7", "name": "Semana Perfecta", "description": "Alcanza una racha de 7 días", "icon": "⚡"},
        {"id": "streak_14", "name": "Quincena de Oro", "description": "Alcanza una racha de 14 días", "icon": "🥇"},
        {"id": "streak_30", "name": "Mes de Acero", "description": "Alcanza una racha de 30 días", "icon": "🏆"},
        {"id": "streak_60", "name": "Doble Mes", "description": "Alcanza una racha de 60 días", "icon": "💪"},
        {"id": "streak_90", "name": "Trimestre de Hierro", "description": "Alcanza una racha de 90 días", "icon": "⛓️"},
        {"id": "streak_180", "name": "Medio Año", "description": "Alcanza una racha de 180 días", "icon": "🌟"},
        {"id": "streak_365", "name": "Año Completo", "description": "Alcanza una racha de 365 días", "icon": "👑"},
        {"id": "best_streak_7", "name": "Semana de Oro", "description": "Tu mejor racha alcanza 7 días", "icon": "🏅"},
        {"id": "best_streak_30", "name": "Leyenda del Mes", "description": "Tu mejor racha alcanza 30 días", "icon": "🎖️"},
        {"id": "best_streak_100", "name": "Cien Días Sagrados", "description": "Tu mejor racha alcanza 100 días", "icon": "🔱"},
        {"id": "level_5", "name": "Renovado", "description": "Alcanza el nivel 5", "icon": "⭐"},
        {"id": "level_10", "name": "Maestro", "description": "Alcanza el nivel 10", "icon": "💎"},
        {"id": "level_25", "name": "Gran Maestro", "description": "Alcanza el nivel 25", "icon": "🌠"},
        {"id": "level_50", "name": "Leyenda", "description": "Alcanza el nivel 50", "icon": "🐉"},
        {"id": "level_100", "name": "Inmortal", "description": "Alcanza el nivel 100", "icon": "♾️"},
        {"id": "xp_500", "name": "Coleccionista", "description": "Acumula 500 XP totales", "icon": "💰"},
        {"id": "xp_1000", "name": "Millonario XP", "description": "Acumula 1,000 XP totales", "icon": "🤑"},
        {"id": "xp_5000", "name": "Rico en Progreso", "description": "Acumula 5,000 XP totales", "icon": "🏦"},
        {"id": "completed_50", "name": "Constante", "description": "Completa 50 hábitos en total", "icon": "📊"},
        {"id": "completed_100", "name": "Imparable", "description": "Completa 100 hábitos en total", "icon": "🚀"},
        {"id": "completed_500", "name": "Maratonista", "description": "Completa 500 hábitos en total", "icon": "🏃"},
        {"id": "completed_1000", "name": "Imparable II", "description": "Completa 1,000 hábitos en total", "icon": "🛸"},
        {"id": "completed_5000", "name": "Dios de los Hábitos", "description": "Completa 5,000 hábitos en total", "icon": "🌌"},
        {"id": "habits_5", "name": "Explorador", "description": "Crea 5 hábitos", "icon": "🧭"},
        {"id": "habits_10", "name": "Coleccionista de Hábitos", "description": "Crea 10 hábitos", "icon": "📚"},
        {"id": "habits_25", "name": "Arquitecto de Vida", "description": "Crea 25 hábitos", "icon": "🏗️"},
    ]

    unlocked_conditions = {
        "first_habit": total_habits_created >= 1,
        "streak_3": stats.current_streak >= 3,
        "streak_7": stats.current_streak >= 7,
        "streak_14": stats.current_streak >= 14,
        "streak_30": stats.current_streak >= 30,
        "streak_60": stats.current_streak >= 60,
        "streak_90": stats.current_streak >= 90,
        "streak_180": stats.current_streak >= 180,
        "streak_365": stats.current_streak >= 365,
        "best_streak_7": stats.best_streak >= 7,
        "best_streak_30": stats.best_streak >= 30,
        "best_streak_100": stats.best_streak >= 100,
        "level_5": stats.level >= 5,
        "level_10": stats.level >= 10,
        "level_25": stats.level >= 25,
        "level_50": stats.level >= 50,
        "level_100": stats.level >= 100,
        "xp_500": stats.xp >= 500,
        "xp_1000": stats.xp >= 1000,
        "xp_5000": stats.xp >= 5000,
        "completed_50": total_completed >= 50,
        "completed_100": total_completed >= 100,
        "completed_500": total_completed >= 500,
        "completed_1000": total_completed >= 1000,
        "completed_5000": total_completed >= 5000,
        "habits_5": total_habits_created >= 5,
        "habits_10": total_habits_created >= 10,
        "habits_25": total_habits_created >= 25,
    }

    for achievement in achievements:
        achievement["unlocked"] = unlocked_conditions.get(achievement["id"], False)

    return achievements
