# Task & Project Management (FastAPI + React)

מערכת ניהול משימות, פרויקטים והערות: שרת FastAPI עם PostgreSQL, SQLAlchemy, Alembic ואימות JWT עם הרשאות לפי תפקידים (RBAC), וצד לקוח ב-React.

## מבנה המאגר

```
FastAPIProject/
├── server/        צד השרת (FastAPI)
├── client/        צד הלקוח (React + Vite)
└── commits.txt    רשימת הודעות הקומיטים
```

## טכנולוגיות מרכזיות

- **FastAPI** – בניית ממשק ה-REST API ותיעוד אוטומטי ב-Swagger (`/docs`)
- **PostgreSQL & SQLAlchemy** – מסד נתונים רלציוני ומיפוי ORM
- **Alembic** – ניהול מיגרציות של סכמת מסד הנתונים
- **JWT & Password Hashing** – הרשמה, התחברות, access token ו-refresh token
- **RBAC** – בקרת הרשאות לפי תפקידים
- **React** – צד לקוח עם הרשאות לפי התפקיד שבטוקן

## תפקידים והרשאות (RBAC)

- **manager** – גישה מלאה לכל הפעולות והנתונים, כולל שינוי תפקיד של משתמשים.
- **secretary** – קריאה בלבד לכל הנתונים (ניסיון כתיבה מחזיר 403 Forbidden).
- **user** – יצירה, צפייה, עדכון ומחיקה של הנתונים השייכים לו בלבד.

## הוראות התקנה והרצה מקומית

### 1. שכפול המאגר

```bash
git clone https://github.com/Michal-Rosner/FastAPIProject.git
cd FastAPIProject
```

### 2. השרת (בתיקיית `server`)

```powershell
cd server
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

הגדרת משתני סביבה: מעתיקים את `.env.example` לקובץ `.env` וממלאים את פרטי החיבור ל-PostgreSQL ואת המפתח הסודי:

```powershell
Copy-Item .env.example .env
```

הרצת מיגרציות (ודאו ששירות PostgreSQL פעיל ומסד הנתונים קיים):

```bash
alembic upgrade head
```

הרצת השרת:

```bash
uvicorn main:app --reload
```

השרת זמין בכתובת http://127.0.0.1:8000 וממשק ה-Swagger בכתובת http://127.0.0.1:8000/docs.

### 3. הלקוח (בתיקיית `client`, בטרמינל נוסף)

```bash
cd client
npm install
npm run dev
```

ופותחים את http://localhost:5173.
צד הלקוח כולל התחברות עם JWT, refresh token, הרשאות לפי תפקיד, התנתקות אוטומטית אחרי 15 דקות ללא פעילות, ודפי 401/403/404. פרטים נוספים ב-`client/README.md`.
