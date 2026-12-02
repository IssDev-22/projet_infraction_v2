# backend/detection/apps.py
from django.apps import AppConfig

class DetectionConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'detection'

    def ready(self):
        """Précharge les modèles au démarrage du serveur"""
        from detection.services.detection_service import precharger_modeles
        precharger_modeles()