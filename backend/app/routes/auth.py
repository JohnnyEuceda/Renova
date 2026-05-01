from fastapi import APIRouter, Depends, HTTPException, status, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.habit_log import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserOut,
    RefreshTokenRequest,
)
from app.services import auth_service
from app.core.security import decode_token

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBearer()


async def get_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> str:
    """Extract token from Authorization header."""
    return credentials.credentials


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserRegister, db: AsyncSession = Depends(get_db)):
    """Register a new user."""
    return await auth_service.register_user(db, user_data)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    """Login and get tokens."""
    return await auth_service.login_user(db, credentials.email, credentials.password)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_tokens(
    request: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """Refresh access and refresh tokens."""
    return await auth_service.refresh_tokens(db, request.refresh_token)


@router.get("/me", response_model=UserOut)
async def get_me(
    token: str = Security(get_token),
    db: AsyncSession = Depends(get_db),
):
    """Get current user profile."""
    payload = decode_token(token)
    user = await auth_service.get_current_user(db, payload["sub"])
    return UserOut(
        id=user.id,
        email=user.email,
        created_at=str(user.created_at) if user.created_at else None,
    )
