from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    TypeInfraction, Camera, Infraction,
    Image, NotificationMessage, BasePapiersSimulee
)

User = get_user_model()


class UtilisateurSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'is_active', 'password', 'date_joined']
        read_only_fields = ['date_joined']

    def create(self, validated_data):
        password = validated_data.pop('password', 'saferoad2024')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class TypeInfractionSerializer(serializers.ModelSerializer):
    class Meta:
        model = TypeInfraction
        fields = '__all__'


class CameraSerializer(serializers.ModelSerializer):
    class Meta:
        model = Camera
        fields = '__all__'


class ImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = Image
        fields = ['id', 'chemin_fichier', 'date_capture', 'url']

    def get_url(self, obj):
        request = self.context.get('request')
        if obj.chemin_fichier and request:
            return request.build_absolute_uri(obj.chemin_fichier.url)
        return None


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationMessage
        fields = ['id', 'contenu', 'telephone', 'statut', 'date_envoi', 'erreur']


class InfractionSerializer(serializers.ModelSerializer):
    type_infraction_detail = TypeInfractionSerializer(source='type_infraction', read_only=True)
    image                  = ImageSerializer(read_only=True)
    notifications          = NotificationSerializer(many=True, read_only=True)
    valide_par_username    = serializers.CharField(source='valide_par.username', read_only=True)

    class Meta:
        model = Infraction
        fields = [
            'id', 'immatriculation', 'nom_proprietaire', 'telephone_proprietaire',
            'marque', 'modele', 'couleur',
            'type_infraction', 'type_infraction_detail',
            'confiance', 'auto_valide', 'valide', 'valide_par', 'valide_par_username',
            'date_validation', 'statut_sms', 'date_heure', 'camera',
            'image', 'notifications',
        ]
        read_only_fields = ['date_heure', 'auto_valide', 'valide_par', 'date_validation']


class InfractionListSerializer(serializers.ModelSerializer):
    """Serializer allégé pour les listes"""
    type_code   = serializers.CharField(source='type_infraction.code', read_only=True)
    type_label  = serializers.CharField(source='type_infraction.libelle', read_only=True)
    type_icone  = serializers.CharField(source='type_infraction.icone', read_only=True)
    image_url   = serializers.SerializerMethodField()

    class Meta:
        model = Infraction
        fields = [
            'id', 'immatriculation', 'nom_proprietaire',
            'marque', 'modele', 'couleur',
            'type_code', 'type_label', 'type_icone',
            'confiance', 'auto_valide', 'valide',
            'statut_sms', 'date_heure', 'image_url',
        ]

    def get_image_url(self, obj):
        try:
            img = None
            if hasattr(obj, 'image'):
                img = obj.image
            elif hasattr(obj, 'images'):
                img = obj.images.first()

            if img and img.chemin_fichier:
                chemin = str(img.chemin_fichier).replace('\\', '/')
                # Supprime le préfixe media/ en double
                chemin = chemin.lstrip('/')
                if chemin.startswith('media/'):
                    return f"http://localhost:8000/{chemin}"
                return f"http://localhost:8000/media/{chemin}"
        except Exception as e:
            print(f"[ImageURL] Erreur : {e}")
        return None


class BasePapiersSerializer(serializers.ModelSerializer):
    statut_papiers = serializers.SerializerMethodField()

    class Meta:
        model = BasePapiersSimulee
        fields = [
            'id', 'immatriculation', 'nom_proprietaire', 'telephone',
            'marque', 'modele', 'couleur',
            'assurance_valide', 'assurance_expiry',
            'vt_valide', 'vt_expiry',
            'tvm_valide', 'tvm_expiry',
            'carte_grise_valide', 'statut_papiers'
        ]

    def get_statut_papiers(self, obj):
        return obj.get_statut_papiers()


class DashboardSerializer(serializers.Serializer):
    total_infractions           = serializers.IntegerField()
    infractions_comportementales = serializers.IntegerField()
    infractions_administratives  = serializers.IntegerField()
    sms_envoyes                 = serializers.IntegerField()
    validees_auto               = serializers.IntegerField()
    validees_manuel             = serializers.IntegerField()
    en_attente                  = serializers.IntegerField()
    notifications_recentes      = serializers.ListField()
    dernieres_infractions       = serializers.ListField()
    graphique                   = serializers.ListField()