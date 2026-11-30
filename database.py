from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# ברירת מחדל — PostgreSQL:
DATABASE_URL = "postgresql://postgres:michalr2007@localhost:5432/fastapidb"
engine = create_engine(DATABASE_URL)

# תיעוד עבודה מקומית עם SQLite (לשימוש זמני להסיר את ה-# ולהעיר את PostgreSQL):
# DATABASE_URL = "sqlite:///./app.db"
# engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()