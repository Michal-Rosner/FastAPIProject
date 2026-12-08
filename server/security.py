import os
import uuid
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "dev-fallback-secret-key")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

# מזהי refresh tokens (jti) שבוטלו: בהתנתקות או אחרי שהוחלפו בטוקן חדש.
# נשמר בזיכרון ומתאפס כשהשרת עולה מחדש. במערכת אמיתית שומרים את זה במסד הנתונים.
revoked_refresh_tokens: set[str] = set()


def hash_password(password: str) -> str:
    """מגבב סיסמה עם bcrypt ומחזיר מחרוזת לשמירה בטבלה."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """משווה סיסמה בהירה ל-hash שמור. מחזיר True אם תואם."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(
    subject: str,
    role: str,
    username: str,
    expires_delta: timedelta | None = None,
) -> str:
    """יוצר access token קצר מועד. התפקיד נשמר בטוקן כדי שהלקוח יוכל להציג רק את מה שמותר."""
    expire = datetime.now(timezone.utc) + (
        expires_delta if expires_delta is not None else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {
        "sub": subject,
        "role": role,
        "username": username,
        "type": "access",
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(subject: str) -> str:
    """יוצר refresh token ארוך מועד עם מזהה ייחודי (jti), כדי שאפשר יהיה לבטל אותו."""
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": subject,
        "type": "refresh",
        "jti": str(uuid.uuid4()),
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def _decode(token: str, expected_type: str) -> dict | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    if payload.get("type") != expected_type:
        return None
    return payload


def decode_access_token(token: str) -> dict | None:
    """מפענח ומאמת access token. מחזיר את ה-payload או None אם לא תקין/פג תוקף."""
    return _decode(token, "access")


def decode_refresh_token(token: str) -> dict | None:
    """מפענח ומאמת refresh token. מחזיר None אם לא תקין, פג תוקף או בוטל."""
    payload = _decode(token, "refresh")
    if payload is None or payload.get("jti") in revoked_refresh_tokens:
        return None
    return payload


def revoke_refresh_token(payload: dict) -> None:
    revoked_refresh_tokens.add(payload["jti"])
