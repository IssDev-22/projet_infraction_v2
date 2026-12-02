from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv
import os

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.getenv('SECRET_KEY', 'django-insecure-change-me')
DEBUG = os.getenv('DEBUG', 'True') == 'True'
ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost').split(',')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'detection',
]

# CRITIQUE : doit être juste après INSTALLED_APPS
AUTH_USER_MODEL = 'detection.Utilisateur'

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'saferoad.urls'

TEMPLATES = [{
    'BACKEND': 'django.template.backends.django.DjangoTemplates',
    'DIRS': [],
    'APP_DIRS': True,
    'OPTIONS': {
        'context_processors': [
            'django.template.context_processors.debug',
            'django.template.context_processors.request',
            'django.contrib.auth.context_processors.auth',
            'django.contrib.messages.context_processors.messages',
        ],
    },
}]

WSGI_APPLICATION = 'saferoad.wsgi.application'

# ===== BASE DE DONNÉES =====
DATABASES = {
    'default': {
        'ENGINE':   os.getenv('DB_ENGINE',   'django.db.backends.sqlite3'),
        'NAME':     os.getenv('DB_NAME',     str(BASE_DIR / 'db.sqlite3')),
        'USER':     os.getenv('DB_USER',     ''),
        'PASSWORD': os.getenv('DB_PASSWORD', ''),
        'HOST':     os.getenv('DB_HOST',     ''),
        'PORT':     os.getenv('DB_PORT',     ''),
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'fr-fr'
TIME_ZONE = 'Africa/Porto-Novo'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ===== DRF =====
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'detection.pagination.SafeRoadPagination',
    'PAGE_SIZE': 20,
}

# ===== JWT =====

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':  timedelta(minutes=30),
    'REFRESH_TOKEN_LIFETIME': timedelta(hours=8),
    'ROTATE_REFRESH_TOKENS':  True,
}

# ===== CORS =====
CORS_ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://localhost:5173',
]
CORS_ALLOW_CREDENTIALS = True

# ===== TWILIO =====
TWILIO_ACCOUNT_SID  = os.getenv('TWILIO_ACCOUNT_SID',  '')
TWILIO_AUTH_TOKEN   = os.getenv('TWILIO_AUTH_TOKEN',    '')
TWILIO_PHONE_NUMBER = os.getenv('TWILIO_PHONE_NUMBER',  '')

# ===== IA =====
MODEL_PATH      = BASE_DIR / os.getenv('MODEL_PATH', 'dataset/models/saferoad_yolov8.pt')
CAPTURES_DIR    = BASE_DIR / os.getenv('CAPTURES_DIR', 'media/captures')
SEUIL_CONFIANCE = float(os.getenv('SEUIL_CONFIANCE', '0.05'))

# Timeout pour les requêtes longues
DATA_UPLOAD_MAX_MEMORY_SIZE = 10485760  # 10MB

MEDIAMTX_URL = os.getenv(
    'MEDIAMTX_URL',
    'rtsp://saferoad:saferoad2024@localhost:8554/hikvision'
)

TESSERACT_CMD = r"C:\Program Files\Tesseract-OCR\tesseract.exe"