from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Literal, Optional


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


# ---------- Users ----------
class UserBase(BaseModel):
    name: str
    email: EmailStr
    username: str


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    role: str

    class Config:
        from_attributes = True


class RoleUpdate(BaseModel):
    role: Literal["manager", "secretary", "user"]


# ---------- Projects ----------
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectResponse(ProjectBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Tasks ----------
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: str = "todo"
    priority: str = "medium"
    user_id: Optional[int] = None
    project_id: Optional[int] = None


class TaskCreate(TaskBase):
    pass


class TaskResponse(TaskBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Notes ----------
class NoteBase(BaseModel):
    content: str
    task_id: Optional[int] = None
    user_id: Optional[int] = None


class NoteCreate(NoteBase):
    pass


class NoteResponse(NoteBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True