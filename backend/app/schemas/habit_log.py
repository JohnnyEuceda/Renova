from datetime import date
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


# Auth schemas
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: UUID
    email: str
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# Habit schemas
class HabitCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None


class HabitUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class HabitOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: Optional[str] = None
    is_active: bool
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# Habit log schemas
class HabitLogCreate(BaseModel):
    date: date
    completed: bool = True
    comment: Optional[str] = None


class HabitLogUpdate(BaseModel):
    completed: Optional[bool] = None
    comment: Optional[str] = None


class HabitLogOut(BaseModel):
    id: UUID
    habit_id: UUID
    date: date
    completed: bool
    comment: Optional[str] = None
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# Stats schemas
class StatsOut(BaseModel):
    xp: int
    level: int
    current_streak: int
    best_streak: int
    total_completed: int
    completion_rate: float


class AchievementOut(BaseModel):
    id: str
    name: str
    description: str
    unlocked: bool
    icon: str


class GamificationOut(BaseModel):
    xp: int
    level: int
    xp_to_next_level: int
    progress_percent: float
    current_streak: int
    best_streak: int
    achievements: list[AchievementOut]
