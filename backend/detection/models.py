from django.db import models
from django.contrib.auth.models import AbstractUser


class Utilisateur(AbstractUser):
    """Utilisateur du système SafeRoad"""
    ROLES = [('admin', 'Administrateur'), ('operateur', 'Opérateur')]
    role = models.CharField(max_length=20, choices=ROLES, default='operateur')

    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'

    def __str__(self):
        return f"{self.username} ({self.role})"


class TypeInfraction(models.Model):
    """Types d'infractions disponibles dans le système"""
    CATEGORIES = [
        ('comportementale', 'Comportementale'),
        ('administrative', 'Administrative'),
    ]
    code     = models.CharField(max_length=30, unique=True)
    libelle  = models.CharField(max_length=100)
    categorie = models.CharField(max_length=20, choices=CATEGORIES)
    montant_amende = models.IntegerField(default=25000, help_text='Montant en FCFA')
    delai_paiement = models.IntegerField(default=30, help_text='Délai en jours')
    active   = models.BooleanField(default=True)
    icone    = models.CharField(max_length=10, default='⚠️')

    class Meta:
        verbose_name = 'Type d\'infraction'
        verbose_name_plural = 'Types d\'infractions'
        ordering = ['categorie', 'code']

    def __str__(self):
        return f"{self.icone} {self.libelle}"


class Camera(models.Model):
    """Caméras IP connectées au système"""
    nom         = models.CharField(max_length=100)
    localisation = models.CharField(max_length=200)
    url_stream  = models.CharField(max_length=300)
    statut      = models.BooleanField(default=False, help_text='Active ou inactive')
    utilisee    = models.BooleanField(default=False, help_text='Caméra utilisée pour la détection')
    date_ajout  = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Caméra'
        verbose_name_plural = 'Caméras'
        ordering = ['-utilisee', 'nom']

    def __str__(self):
        return f"{self.nom} — {self.localisation}"


class Infraction(models.Model):
    """Infraction détectée par le système"""
    STATUT_SMS = [
        ('en_attente', 'En attente'),
        ('envoye', 'Envoyé'),
        ('echec', 'Échec'),
        ('inconnu', 'Propriétaire inconnu'),
    ]

    # Données véhicule (récupérées de la base externe simulée)
    immatriculation        = models.CharField(max_length=30, blank=True, null=True)
    nom_proprietaire       = models.CharField(max_length=200, blank=True, null=True)
    telephone_proprietaire = models.CharField(max_length=20, blank=True, null=True)
    marque                 = models.CharField(max_length=100, blank=True, null=True)
    modele                 = models.CharField(max_length=100, blank=True, null=True)
    couleur                = models.CharField(max_length=50, blank=True, null=True)

    # Type d'infraction
    type_infraction = models.ForeignKey(
        TypeInfraction, on_delete=models.PROTECT, related_name='infractions'
    )

    # Détection IA
    confiance   = models.FloatField(default=0.0, help_text='Score de confiance IA (0-1)')
    auto_valide = models.BooleanField(default=False, help_text='Validé automatiquement par IA')
    valide      = models.BooleanField(default=False, help_text='Validé (auto ou manuellement)')
    valide_par  = models.ForeignKey(
        Utilisateur, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='infractions_validees'
    )
    date_validation = models.DateTimeField(null=True, blank=True)

    # Notification
    statut_sms = models.CharField(max_length=20, choices=STATUT_SMS, default='en_attente')

    # Métadonnées
    date_heure = models.DateTimeField(auto_now_add=True)
    camera     = models.ForeignKey(
        Camera, on_delete=models.SET_NULL, null=True, blank=True, related_name='infractions'
    )

    class Meta:
        verbose_name = 'Infraction'
        verbose_name_plural = 'Infractions'
        ordering = ['-date_heure']

    def __str__(self):
        return f"{self.type_infraction.code} — {self.immatriculation or 'Plaque inconnue'} — {self.date_heure:%d/%m/%Y %H:%M}"

    def valider_auto(self):
        """Valide automatiquement si seuil de confiance élevé"""
        from django.conf import settings
        if self.confiance >= settings.SEUIL_CONFIANCE:
            self.auto_valide = True
            self.valide = True
            self.save()

    def valider_manuellement(self, user):
        """Validation manuelle par un opérateur"""
        from django.utils import timezone
        self.valide = True
        self.valide_par = user
        self.date_validation = timezone.now()
        self.save()


class Image(models.Model):
    """Capture photo associée à une infraction"""
    infraction    = models.OneToOneField(
        Infraction, on_delete=models.CASCADE, related_name='image'
    )
    chemin_fichier = models.ImageField(upload_to='captures/%Y/%m/%d/')
    date_capture   = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Image'
        verbose_name_plural = 'Images'

    def __str__(self):
        return f"Image — {self.infraction}"


class NotificationMessage(models.Model):
    """Message SMS envoyé au propriétaire"""
    STATUTS = [
        ('en_attente', 'En attente'),
        ('envoye', 'Envoyé'),
        ('echec', 'Échec'),
    ]
    infraction  = models.ForeignKey(
        Infraction, on_delete=models.CASCADE, related_name='notifications'
    )
    contenu     = models.TextField()
    telephone   = models.CharField(max_length=20)
    statut      = models.CharField(max_length=20, choices=STATUTS, default='en_attente')
    date_envoi  = models.DateTimeField(auto_now_add=True)
    erreur      = models.TextField(blank=True, null=True, help_text='Message d\'erreur si échec')

    class Meta:
        verbose_name = 'Notification SMS'
        verbose_name_plural = 'Notifications SMS'
        ordering = ['-date_envoi']

    def __str__(self):
        return f"SMS {self.statut} → {self.telephone}"


class BasePapiersSimulee(models.Model):
    """Base de données simulée des papiers véhicules (remplace API Police)"""
    immatriculation = models.CharField(max_length=30, unique=True)
    nom_proprietaire = models.CharField(max_length=200)
    telephone        = models.CharField(max_length=20)
    marque           = models.CharField(max_length=100)
    modele           = models.CharField(max_length=100)
    couleur          = models.CharField(max_length=50)

    # Documents administratifs
    assurance_valide    = models.BooleanField(default=True)
    assurance_expiry    = models.DateField(null=True, blank=True)
    vt_valide           = models.BooleanField(default=True)
    vt_expiry           = models.DateField(null=True, blank=True)
    tvm_valide          = models.BooleanField(default=True)
    tvm_expiry          = models.DateField(null=True, blank=True)
    carte_grise_valide  = models.BooleanField(default=True)

    class Meta:
        verbose_name = 'Véhicule (Base Papiers)'
        verbose_name_plural = 'Véhicules (Base Papiers)'

    def __str__(self):
        return f"{self.immatriculation} — {self.nom_proprietaire}"

    def get_statut_papiers(self):
        return {
            'assurance':   'valide' if self.assurance_valide   else 'expire',
            'vt':          'valide' if self.vt_valide          else 'expire',
            'tvm':         'valide' if self.tvm_valide         else 'expire',
            'carte_grise': 'valide' if self.carte_grise_valide else 'expire',
        }

    def a_infraction_administrative(self):
        return not all([
            self.assurance_valide,
            self.vt_valide,
            self.tvm_valide,
            self.carte_grise_valide,
        ])


class ParametreSysteme(models.Model):
    """Paramètres globaux du système"""
    cle     = models.CharField(max_length=100, unique=True)
    valeur  = models.TextField()
    description = models.CharField(max_length=200, blank=True)

    class Meta:
        verbose_name = 'Paramètre système'
        verbose_name_plural = 'Paramètres système'

    def __str__(self):
        return f"{self.cle} = {self.valeur}"