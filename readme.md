Task & Project Management API (FastAPI)

מערכת ניהול משימות, פרויקטים והערות מבוססת FastAPI, PostgreSQL, SQLAlchemy, Alembic ואימות JWT עם ניהול הרשאות מבוסס תפקידים (RBAC).

טכנולוגיות מרכזיות

FastAPI – בניית ממשק ה-REST API ותיעוד אוטומטי ב-Swagger (/docs)

PostgreSQL & SQLAlchemy – מסד נתונים רלציוני ומיפוי ORM

Alembic – ניהול מיגרציות של סכמת מסד הנתונים

JWT (JSON Web Tokens) & Password Hashing – הרשמה, התחברות ואימות בקשות

RBAC (Role-Based Access Control) – בקרת הרשאות לפי תפקידים

תפקידים והרשאות (RBAC)

manager – גישה מלאה לכל הפעולות והנתונים במערכת (GET, POST, PUT, DELETE).

secretary – הרשאת קריאה בלבד (GET) לכלל הנתונים במערכת (ניסיון כתיבה מחזיר 403 Forbidden).

user – גישה ליצירה, צפייה, עדכון ומחיקה של הנתונים השייכים לו בלבד.

הוראות התקנה והרצה מקומית

שכפול המאגר ומעבר לתיקיית הפרויקט:

git clone https://github.com/Michal-Rosner/FastAPIProject.git
cd FastAPIProject


יצירת סביבה וירטואלית והתקנת חבילות:

python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt


הגדרת משתני סביבה (.env):
העתיקו את .env.example לקובץ .env ומלאו את פרטי החיבור ל-PostgreSQL ואת המפתח הסודי:

# Windows (PowerShell):
Copy-Item .env.example .env


הרצת מיגרציות מסד הנתונים (Alembic):
ודאו ששירות PostgreSQL פעיל ומסד הנתונים קיים, ואז הריצו:

alembic upgrade head


הרצת השרת בטרמינל:

uvicorn main:app --reload


לאחר ההרצה, השרת זמין בכתובת http://127.0.0.1:8000 וממשק ה-Swagger בכתובת http://127.0.0.1:8000/docs.

צד לקוח (React)

בתיקיית client נמצא צד הלקוח: התחברות עם JWT, refresh token, הרשאות לפי תפקיד, התנתקות אוטומטית אחרי 15 דקות ללא פעילות, ודפי 401/403/404.
כשהשרת פועל, מריצים בטרמינל נוסף:

cd client
npm install
npm run dev


ופותחים את http://localhost:5173. פרטים נוספים ב-client/README.md.
