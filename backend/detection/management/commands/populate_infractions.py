from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
import random
from detection.models import (
    TypeInfraction, Infraction,
    NotificationMessage, BasePapiersSimulee, Camera
)
from django.contrib.auth import get_user_model

User = get_user_model()


class Command(BaseCommand):
    help = 'Peuple la base avec des infractions de test'

    def add_arguments(self, parser):
        parser.add_argument(
            '--nb',
            type=int,
            default=30,
            help='Nombre d\'infractions à créer'
        )

    def handle(self, *args, **kwargs):
        nb = kwargs['nb']
        self.stdout.write(f'📊 Création de {nb} infractions de test...')

        types     = list(TypeInfraction.objects.filter(active=True))
        vehicules = list(BasePapiersSimulee.objects.all())
        cameras   = list(Camera.objects.all())
        admin     = User.objects.filter(role='admin').first()

        if not types:
            self.stdout.write('❌ Aucun type. Lance d\'abord : python manage.py init_data')
            return

        if not vehicules:
            self.stdout.write('❌ Aucun véhicule. Lance d\'abord : python manage.py init_data')
            return

        for i in range(nb):
            vehicule   = random.choice(vehicules)
            type_inf   = random.choice(types)
            confiance  = round(random.uniform(0.50, 0.98), 2)
            auto_valide = confiance >= 0.75
            jours_avant = random.randint(0, 30)
            heures_avant = random.randint(0, 23)
            date = timezone.now() - timedelta(
                days=jours_avant,
                hours=heures_avant
            )

            infraction = Infraction(
                immatriculation        = vehicule.immatriculation,
                nom_proprietaire       = vehicule.nom_proprietaire,
                telephone_proprietaire = vehicule.telephone,
                marque                 = vehicule.marque,
                modele                 = vehicule.modele,
                couleur                = vehicule.couleur,
                type_infraction        = type_inf,
                confiance              = confiance,
                auto_valide            = auto_valide,
                valide                 = auto_valide,
                camera = random.choice(cameras) if cameras else None,
            )

            if not auto_valide and random.random() > 0.5:
                infraction.valide      = True
                infraction.valide_par  = admin
                infraction.date_validation = date

            sms_statuts = ['envoye','envoye','envoye','echec','inconnu']
            infraction.statut_sms = random.choice(sms_statuts)
            infraction.save()

            # Forcer la date (contourne auto_now_add)
            Infraction.objects.filter(id=infraction.id).update(
                date_heure=date
            )

            # Créer la notification SMS
            if infraction.statut_sms not in ['inconnu']:
                NotificationMessage.objects.create(
                    infraction = infraction,
                    contenu    = f"SAFEROAD - {type_inf.libelle} | {vehicule.immatriculation}",
                    telephone  = vehicule.telephone,
                    statut     = infraction.statut_sms,
                    date_envoi = date,
                )

        self.stdout.write(f'✅ {nb} infractions créées avec succès !')