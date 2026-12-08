from security import hash_password
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException
from models import User, Project, Task, Note
import schemas


# ---------- Users ----------
def get_users(db: Session):
    return db.query(User).all()


def get_user(db: Session, user_id: int):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()


def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = hash_password(user.password)

    db_user = User(
        name=user.name,
        email=user.email,
        username=user.username,
        password=hashed_password,
        role="user",
    )
    db.add(db_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Username or Email already exists")
    db.refresh(db_user)
    return db_user


def delete_user(db: Session, user_id: int):
    user = get_user(db, user_id)
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}


# ---------- Projects ----------
def get_projects(db: Session):
    return db.query(Project).all()


def get_project(db: Session, project_id: int):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def create_project(db: Session, project: schemas.ProjectCreate):
    db_project = Project(name=project.name, description=project.description)
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project


def update_project(db: Session, project_id: int, project_update: schemas.ProjectCreate):
    project = get_project(db, project_id)
    data = project_update.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return project


def delete_project(db: Session, project_id: int):
    project = get_project(db, project_id)
    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}


# ---------- Tasks ----------
def get_tasks(db: Session):
    return db.query(Task).all()


def get_task(db: Session, task_id: int):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def create_task(db: Session, task: schemas.TaskCreate, owner_user_id: int | None = None):
    target_user_id = owner_user_id if owner_user_id is not None else task.user_id
    if target_user_id is not None:
        get_user(db, target_user_id)
    if task.project_id is not None:
        get_project(db, task.project_id)

    data = task.model_dump()
    if owner_user_id is not None:
        data["user_id"] = owner_user_id

    db_task = Task(**data)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def update_task(db: Session, task_id: int, task_update: schemas.TaskCreate):
    task = get_task(db, task_id)
    data = task_update.model_dump(exclude_unset=True)

    new_status = data.get("status")
    if new_status and new_status not in ["todo", "in_progress", "done"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    new_priority = data.get("priority")
    if new_priority and new_priority not in ["low", "medium", "high"]:
        raise HTTPException(status_code=400, detail="Invalid priority")

    if data.get("user_id") is not None:
        get_user(db, data["user_id"])
    if data.get("project_id") is not None:
        get_project(db, data["project_id"])

    for key, value in data.items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task_id: int):
    task = get_task(db, task_id)
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}


# ---------- Notes ----------
def get_notes(db: Session):
    return db.query(Note).all()


def get_note(db: Session, note_id: int):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


def create_note(db: Session, note: schemas.NoteCreate, owner_user_id: int | None = None):
    target_user_id = owner_user_id if owner_user_id is not None else note.user_id
    if note.task_id is not None:
        get_task(db, note.task_id)
    if target_user_id is not None:
        get_user(db, target_user_id)

    data = note.model_dump()
    if owner_user_id is not None:
        data["user_id"] = owner_user_id

    db_note = Note(**data)
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note

def update_note(db: Session, note_id: int, note_update: schemas.NoteCreate):
    note = get_note(db, note_id)
    data = note_update.model_dump(exclude_unset=True)

    if data.get("task_id") is not None:
        get_task(db, data["task_id"])
    if data.get("user_id") is not None:
        get_user(db, data["user_id"])

    for key, value in data.items():
        setattr(note, key, value)
    db.commit()
    db.refresh(note)
    return note


def delete_note(db: Session, note_id: int):
    note = get_note(db, note_id)
    db.delete(note)
    db.commit()
    return {"message": "Note deleted"}