from django.core.management.base import BaseCommand
from detection.models import TypeInfraction, BasePapiersSimulee, Camera
from django.contrib.auth import get_user_model

User = get_user_model()


class Command(BaseCommand):
    help = 'Initialise les données de base SafeRoad'

    def handle(self, *args, **kwargs):
        self.stdout.write('🚀 Initialisation des données SafeRoad...')

        # 1. Types d'infractions
        types = [
            {'code': 'ceinture',    'libelle': 'Non-port de ceinture',      'categorie': 'comportementale', 'montant_amende': 25000, 'delai_paiement': 30, 'icone': '🎗️'},
            {'code': 'telephone',   'libelle': 'Usage téléphone au volant', 'categorie': 'comportementale', 'montant_amende': 30000, 'delai_paiement': 30, 'icone': '📱'},
            {'code': 'assurance',   'libelle': 'Assurance expirée',          'categorie': 'administrative',  'montant_amende': 50000, 'delai_paiement': 15, 'icone': '📋'},
            {'code': 'vt',          'libelle': 'Visite technique invalide',  'categorie': 'administrative',  'montant_amende': 20000, 'delai_paiement': 7,  'icone': '🔧'},
            {'code': 'tvm',         'libelle': 'TVM impayée',                'categorie': 'administrative',  'montant_amende': 15000, 'delai_paiement': 30, 'icone': '💳'},
            {'code': 'carte_grise', 'libelle': 'Carte grise invalide',       'categorie': 'administrative',  'montant_amende': 35000, 'delai_paiement': 30, 'icone': '🪪'},
        ]
        for t in types:
            obj, created = TypeInfraction.objects.get_or_create(
                code=t['code'], defaults=t
            )
            status = '✅ Créé' if created else '⏭️  Déjà existant'
            self.stdout.write(f'  {status} : {t["icone"]} {t["libelle"]}')

        # 2. Véhicules base papiers
        vehicules = [
            {'immatriculation': 'AB 1033 RB', 'nom_proprietaire': 'AHOUNOU Kofi',  'telephone': '+2290123456701', 'marque': 'Toyota',  'modele': 'Corolla', 'couleur': 'Blanc', 'assurance_valide': False, 'vt_valide': True,  'tvm_valide': False, 'carte_grise_valide': True},
            {'immatriculation': 'AD 1015 RB', 'nom_proprietaire': 'GBESSI Marie',  'telephone': '+2290165649085', 'marque': 'Peugeot', 'modele': '206',     'couleur': 'Gris',  'assurance_valide': True,  'vt_valide': True,  'tvm_valide': False,  'carte_grise_valide': True},
            {'immatriculation': 'AF 3058 RB', 'nom_proprietaire': 'DOSSOU Paul',   'telephone': '+2290145678922', 'marque': 'Honda',   'modele': 'Civic',   'couleur': 'Rouge', 'assurance_valide': True,  'vt_valide': False, 'tvm_valide': False, 'carte_grise_valide': True},
            {'immatriculation': 'BH 4012 RB', 'nom_proprietaire': 'AGBESSI Luc',   'telephone': '+2290156789044', 'marque': 'Nissan',  'modele': 'Micra',   'couleur': 'Bleu',  'assurance_valide': True,  'vt_valide': True,  'tvm_valide': True,  'carte_grise_valide': True},
            {'immatriculation': 'BJ 5023 RB', 'nom_proprietaire': 'KOFFI Ama',     'telephone': '+2290167890100', 'marque': 'Renault', 'modele': 'Clio',    'couleur': 'Noir',  'assurance_valide': False, 'vt_valide': False, 'tvm_valide': True,  'carte_grise_valide': False},
            {'immatriculation': 'CL 6034 RB', 'nom_proprietaire': 'ZINSOU Felix',  'telephone': '+2290178901211', 'marque': 'Ford',    'modele': 'Focus',   'couleur': 'Blanc', 'assurance_valide': True,  'vt_valide': True,  'tvm_valide': True,  'carte_grise_valide': True},
            {'immatriculation': 'AN 7045 RB', 'nom_proprietaire': 'HOUNKPE Rose',  'telephone': '+2290189012358', 'marque': 'Hyundai', 'modele': 'i20',     'couleur': 'Rouge', 'assurance_valide': True,  'vt_valide': True,  'tvm_valide': False, 'carte_grise_valide': True},
            {'immatriculation': 'BP 8056 RB', 'nom_proprietaire': 'TOSSE Marc',    'telephone': '+2290190123456', 'marque': 'Kia',     'modele': 'Picanto', 'couleur': 'Bleu',  'assurance_valide': True,  'vt_valide': True,  'tvm_valide': True,  'carte_grise_valide': True},
        ]
        self.stdout.write('\n📋 Véhicules base papiers :')
        for v in vehicules:
            obj, created = BasePapiersSimulee.objects.get_or_create(
                immatriculation=v['immatriculation'], defaults=v
            )
            status = '✅ Créé' if created else '⏭️  Déjà existant'
            self.stdout.write(f'  {status} : {v["immatriculation"]} — {v["nom_proprietaire"]}')

        # 3. Caméras
        cameras = [
            {'nom': 'Caméra 01', 'localisation': 'Godomey, Abomey-Calavi',   'url_stream': 'rtsp://192.168.1.10:554/stream1', 'statut': True,  'utilisee': True},
            {'nom': 'Caméra 02', 'localisation': 'Blvd St Michel, Cotonou',  'url_stream': 'rtsp://192.168.1.11:554/stream1', 'statut': False, 'utilisee': False},
            {'nom': 'Caméra 03', 'localisation': 'Akpakpa, Cotonou',          'url_stream': 'rtsp://192.168.1.12:554/stream1', 'statut': False, 'utilisee': False},
            {'nom': 'Caméra 04', 'localisation': 'Cotonou Centre',            'url_stream': 'rtsp://192.168.1.13:554/stream1', 'statut': False, 'utilisee': False},
        ]
        self.stdout.write('\n📡 Caméras :')
        for c in cameras:
            obj, created = Camera.objects.get_or_create(
                nom=c['nom'], defaults=c
            )
            status = '✅ Créée' if created else '⏭️  Déjà existante'
            self.stdout.write(f'  {status} : {c["nom"]} — {c["localisation"]}')

        # 4. Utilisateur admin si absent
        self.stdout.write('\n👤 Utilisateurs :')
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin',
                email='admin@saferoad.bj',
                password='admin2024',
                role='admin'
            )
            self.stdout.write('  ✅ Créé : admin (mot de passe : admin2024)')
        else:
            self.stdout.write('  ⏭️  Déjà existant : admin')

        if not User.objects.filter(username='operateur1').exists():
            User.objects.create_user(
                username='operateur1',
                email='op1@saferoad.bj',
                password='op2024',
                role='operateur'
            )
            self.stdout.write('  ✅ Créé : operateur1 (mot de passe : op2024)')
        else:
            self.stdout.write('  ⏭️  Déjà existant : operateur1')

        self.stdout.write('\n✅ Initialisation terminée !')
        self.stdout.write('\n📌 Comptes disponibles :')
        self.stdout.write('   admin     / admin2024  → Administrateur')
        self.stdout.write('   operateur1 / op2024    → Opérateur')