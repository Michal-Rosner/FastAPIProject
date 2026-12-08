from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
import crud, models, schemas
from database import get_db
from security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    revoke_refresh_token,
)

app = FastAPI(title="Task Manager API")
# models.Base.metadata.create_all(bind=engine)
bearer_scheme = HTTPBearer(auto_error=False)


# ---------- Auth Dependency ----------
def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise credentials_exception

    payload = decode_access_token(credentials.credentials)
    if payload is None:
        raise credentials_exception

    subject = payload.get("sub")
    if subject is None:
        raise credentials_exception

    try:
        user_id = int(subject)
    except ValueError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user is None:
        raise credentials_exception

    return user


# ---------- RBAC Helpers ----------  # <-- חדש: פונקציות עזר להרשאות
def require_write_permission(current_user: models.User):  # <-- חדש
    if current_user.role == "secretary":  # <-- חדש: מזכיר מורשה לקריאה בלבד
        raise HTTPException(  # <-- חדש
            status_code=status.HTTP_403_FORBIDDEN,  # <-- חדש
            detail="Secretary has read-only access",  # <-- חדש
        )  # <-- חדש


def require_manager(current_user: models.User):  # <-- חדש
    if current_user.role != "manager":  # <-- חדש: פעולה למנהל בלבד
        raise HTTPException(  # <-- חדש
            status_code=status.HTTP_403_FORBIDDEN,  # <-- חדש
            detail="Manager access required",  # <-- חדש
        )  # <-- חדש


def check_owner_or_staff(current_user: models.User, owner_id: int | None):  # <-- חדש
    if current_user.role in ("manager", "secretary"):  # <-- חדש: מנהל ומזכיר רואים הכול
        return  # <-- חדש
    if current_user.role == "user" and owner_id == current_user.id:  # <-- חדש: משתמש רגיל רק לשלו
        return  # <-- חדש
    raise HTTPException(  # <-- חדש
        status_code=status.HTTP_403_FORBIDDEN,  # <-- חדש
        detail="Not allowed to access this resource",  # <-- חדש
    )  # <-- חדש


# ---------- Auth ----------
@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(credentials: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, credentials.email)
    if user is None or not verify_password(credentials.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return issue_tokens(user)


def issue_tokens(user: models.User) -> dict:
    return {
        "access_token": create_access_token(subject=str(user.id), role=user.role, username=user.username),
        "refresh_token": create_refresh_token(subject=str(user.id)),
        "token_type": "bearer",
    }


@app.post("/auth/refresh", response_model=schemas.TokenResponse)
def refresh(body: schemas.RefreshRequest, db: Session = Depends(get_db)):
    invalid_refresh = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
    )
    payload = decode_refresh_token(body.refresh_token)
    if payload is None:
        raise invalid_refresh

    user = db.query(models.User).filter(models.User.id == int(payload["sub"])).first()
    if user is None or not user.is_active:
        raise invalid_refresh

    # Rotation: כל refresh token משמש פעם אחת בלבד.
    revoke_refresh_token(payload)
    return issue_tokens(user)


@app.post("/auth/logout", status_code=204)
def logout(body: schemas.RefreshRequest):
    payload = decode_refresh_token(body.refresh_token)
    if payload is not None:
        revoke_refresh_token(payload)


# ---------- Users ----------
@app.post("/users", response_model=schemas.UserResponse, status_code=201)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    return crud.create_user(db, user)


@app.get("/users/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@app.get("/users", response_model=list[schemas.UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role in ("manager", "secretary"):  # <-- שונה: מנהל ומזכיר רואים את כולם
        return crud.get_users(db)  # <-- שונה
    return [current_user]  # <-- שונה: משתמש רגיל רואה רק את עצמו


@app.get("/users/{user_id}", response_model=schemas.UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    check_owner_or_staff(current_user, user_id)  # <-- חדש: בדיקת הרשאה לצפייה במשתמש
    return crud.get_user(db, user_id)


@app.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_manager(current_user)  # <-- חדש: רק מנהל יכול למחוק משתמש
    return crud.delete_user(db, user_id)


@app.put("/users/{user_id}/role", response_model=schemas.UserResponse)
def update_user_role(
    user_id: int,
    body: schemas.RoleUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_manager(current_user)  # רק מנהל יכול לשנות תפקיד
    if user_id == current_user.id:
        # מונע ממנהל להוריד לעצמו את ההרשאות בטעות
        raise HTTPException(status_code=400, detail="You cannot change your own role")
    user = crud.get_user(db, user_id)
    user.role = body.role
    db.commit()
    db.refresh(user)
    return user


# ---------- Projects ----------
@app.post("/projects", response_model=schemas.ProjectResponse, status_code=201)
def create_project(
    project: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לכתיבה
    if current_user.role == "user":  # <-- חדש: משתמש רגיל לא יוצר פרויקט
        raise HTTPException(status_code=403, detail="Only manager can create projects")  # <-- חדש
    return crud.create_project(db, project)


@app.get("/projects", response_model=list[schemas.ProjectResponse])
def get_projects(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return crud.get_projects(db)


@app.get("/projects/{project_id}", response_model=schemas.ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return crud.get_project(db, project_id)


@app.put("/projects/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int,
    project: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לעדכון
    if current_user.role == "user":  # <-- חדש: משתמש רגיל לא מעדכן פרויקט
        raise HTTPException(status_code=403, detail="Only manager can update projects")  # <-- חדש
    return crud.update_project(db, project_id, project)


@app.delete("/projects/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר למחיקה
    if current_user.role == "user":  # <-- חדש: משתמש רגיל לא מוחק פרויקט
        raise HTTPException(status_code=403, detail="Only manager can delete projects")  # <-- חדש
    return crud.delete_project(db, project_id)


# ---------- Tasks ----------
@app.post("/tasks", response_model=schemas.TaskResponse, status_code=201)
def create_task(
    task: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לכתיבה
    owner_id = current_user.id if current_user.role == "user" else None  # <-- חדש: שיוך למשתמש רגיל
    return crud.create_task(db, task, owner_user_id=owner_id)  # <-- שונה


@app.get("/tasks", response_model=list[schemas.TaskResponse])
def get_tasks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role in ("manager", "secretary"):  # <-- שונה: מנהל ומזכיר רואים הכול
        return crud.get_tasks(db)  # <-- שונה
    return db.query(models.Task).filter(models.Task.user_id == current_user.id).all()  # <-- שונה: רק משימות שלו


@app.get("/tasks/{task_id}", response_model=schemas.TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = crud.get_task(db, task_id)  # <-- שונה
    check_owner_or_staff(current_user, task.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return task  # <-- שונה


@app.put("/tasks/{task_id}", response_model=schemas.TaskResponse)
def update_task(
    task_id: int,
    task: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לעדכון
    existing_task = crud.get_task(db, task_id)  # <-- חדש
    check_owner_or_staff(current_user, existing_task.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return crud.update_task(db, task_id, task)


@app.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר למחיקה
    existing_task = crud.get_task(db, task_id)  # <-- חדש
    check_owner_or_staff(current_user, existing_task.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return crud.delete_task(db, task_id)


# ---------- Notes ----------
@app.post("/notes", response_model=schemas.NoteResponse, status_code=201)
def create_note(
    note: schemas.NoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לכתיבה
    owner_id = current_user.id if current_user.role == "user" else None  # <-- חדש: שיוך למשתמש רגיל
    return crud.create_note(db, note, owner_user_id=owner_id)  # <-- שונה


@app.get("/notes", response_model=list[schemas.NoteResponse])
def get_notes(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role in ("manager", "secretary"):  # <-- שונה: מנהל ומזכיר רואים הכול
        return crud.get_notes(db)  # <-- שונה
    return db.query(models.Note).filter(models.Note.user_id == current_user.id).all()  # <-- שונה: רק הערות שלו


@app.get("/notes/{note_id}", response_model=schemas.NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    note = crud.get_note(db, note_id)  # <-- שונה
    check_owner_or_staff(current_user, note.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return note  # <-- שונה


@app.put("/notes/{note_id}", response_model=schemas.NoteResponse)
def update_note(
    note_id: int,
    note: schemas.NoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר לעדכון
    existing_note = crud.get_note(db, note_id)  # <-- חדש
    check_owner_or_staff(current_user, existing_note.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return crud.update_note(db, note_id, note)


@app.delete("/notes/{note_id}")
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_write_permission(current_user)  # <-- חדש: חסימת מזכיר למחיקה
    existing_note = crud.get_note(db, note_id)  # <-- חדש
    check_owner_or_staff(current_user, existing_note.user_id)  # <-- חדש: בדיקת בעלות/תפקיד
    return crud.delete_note(db, note_id)