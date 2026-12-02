from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import (
    Utilisateur, TypeInfraction, Camera,
    Infraction, Image, NotificationMessage,
    BasePapiersSimulee, ParametreSysteme
)


@admin.register(Utilisateur)
class UtilisateurAdmin(UserAdmin):
    list_display  = ['username', 'email', 'role', 'is_active']
    list_filter   = ['role', 'is_active']
    fieldsets     = UserAdmin.fieldsets + (
        ('SafeRoad', {'fields': ('role',)}),
    )


@admin.register(TypeInfraction)
class TypeInfractionAdmin(admin.ModelAdmin):
    list_display  = ['icone', 'code', 'libelle', 'categorie', 'montant_amende', 'delai_paiement', 'active']
    list_filter   = ['categorie', 'active']
    list_editable = ['montant_amende', 'delai_paiement', 'active']


@admin.register(Camera)
class CameraAdmin(admin.ModelAdmin):
    list_display = ['nom', 'localisation', 'statut', 'utilisee']
    list_editable = ['statut', 'utilisee']


@admin.register(Infraction)
class InfractionAdmin(admin.ModelAdmin):
    list_display  = ['id', 'immatriculation', 'type_infraction', 'confiance', 'auto_valide', 'valide', 'statut_sms', 'date_heure']
    list_filter   = ['type_infraction__categorie', 'auto_valide', 'valide', 'statut_sms']
    search_fields = ['immatriculation', 'nom_proprietaire']
    readonly_fields = ['date_heure', 'date_validation']


@admin.register(Image)
class ImageAdmin(admin.ModelAdmin):
    list_display = ['id', 'infraction', 'date_capture']


@admin.register(NotificationMessage)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'telephone', 'statut', 'date_envoi']
    list_filter  = ['statut']


@admin.register(BasePapiersSimulee)
class BasePapiersAdmin(admin.ModelAdmin):
    list_display  = ['immatriculation', 'nom_proprietaire', 'marque', 'assurance_valide', 'vt_valide', 'tvm_valide', 'carte_grise_valide']
    list_filter   = ['assurance_valide', 'vt_valide', 'tvm_valide', 'carte_grise_valide']
    list_editable = ['assurance_valide', 'vt_valide', 'tvm_valide', 'carte_grise_valide']
    search_fields = ['immatriculation', 'nom_proprietaire']


@admin.register(ParametreSysteme)
class ParametreAdmin(admin.ModelAdmin):
    list_display = ['cle', 'valeur', 'description']