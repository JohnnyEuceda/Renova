from fastapi import APIRouter, Depends, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.habit_log import StatsOut, GamificationOut
from app.services import stats_service, auth_service
from app.core.security import decode_token

router = APIRouter(prefix="/stats", tags=["Statistics"])
security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> str:
    """Get current user ID from token."""
    payload = decode_token(credentials.credentials)
    return payload["sub"]


@router.get("", response_model=StatsOut)
async def get_stats(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get user statistics."""
    stats = await stats_service.get_user_stats(db, user_id)
    return StatsOut(**stats)


@router.get("/gamification", response_model=GamificationOut)
async def get_gamification(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get gamification data (XP, level, achievements)."""
    stats_data = await stats_service.get_user_stats(db, user_id)
    achievements = await stats_service.get_achievements(db, user_id)

    xp = stats_data["xp"]
    level = stats_data["level"]
    xp_in_current_level = xp % 100
    xp_to_next = 100 - xp_in_current_level
    progress = (xp_in_current_level / 100) * 100

    return GamificationOut(
        xp=xp,
        level=level,
        xp_to_next_level=xp_to_next,
        progress_percent=round(progress, 1),
        current_streak=stats_data["current_streak"],
        best_streak=stats_data["best_streak"],
        achievements=achievements,
    )
