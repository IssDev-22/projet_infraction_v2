import os
import io
import csv
from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Q
from django.http import HttpResponse
from django.contrib.auth import get_user_model
from django.conf import settings
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    TypeInfraction, Camera, Infraction,
    Image, NotificationMessage, BasePapiersSimulee
)
from .serializers import (
    UtilisateurSerializer, TypeInfractionSerializer, CameraSerializer,
    InfractionSerializer, InfractionListSerializer,
    BasePapiersSerializer, DashboardSerializer
)
from .permissions import IsAdmin, IsAdminOrOperateur
from .services.detection_service import (
    decode_image, sauvegarder_capture, analyser_frame_complet
)
from .services.notification_service import notifier_proprietaire

User = get_user_model()


# ─── AUTH ────────────────────────────────────────────────
class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response(
                {'error': 'Identifiant et mot de passe requis'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'error': 'Identifiants incorrects'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.check_password(password):
            return Response(
                {'error': 'Identifiants incorrects'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {'error': 'Compte désactivé'},
                status=status.HTTP_403_FORBIDDEN
            )

        refresh = RefreshToken.for_user(user)

        # Log pour debug
        print(f"[LOGIN] {username} → role={user.role} | is_staff={user.is_staff} | is_superuser={user.is_superuser}")

        return Response({
            'token':    str(refresh.access_token),
            'refresh':  str(refresh),
            'username': user.username,
            'email':    user.email,
            'role':     user.role,  # 'admin' ou 'operateur'
        }, status=status.HTTP_200_OK)



# ─── DASHBOARD ───────────────────────────────────────────
class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        types_comport = TypeInfraction.objects.filter(categorie='comportementale').values_list('id', flat=True)
        types_admin = TypeInfraction.objects.filter(categorie='administrative').values_list('id', flat=True)

        total   = Infraction.objects.count()
        comport = Infraction.objects.filter(type_infraction__in=types_comport).count()
        admin   = Infraction.objects.filter(type_infraction__in=types_admin).count()
        sms     = Infraction.objects.filter(statut_sms='envoye').count()
        auto    = Infraction.objects.filter(auto_valide=True).count()
        manuel  = Infraction.objects.filter(valide=True, auto_valide=False).count()
        attente = Infraction.objects.filter(valide=False).count()

        nb_ceinture  = Infraction.objects.filter(type_infraction__code='ceinture').count()
        nb_telephone = Infraction.objects.filter(type_infraction__code='telephone').count()
        nb_assurance = Infraction.objects.filter(type_infraction__code='assurance').count()
        nb_vt        = Infraction.objects.filter(type_infraction__code='vt').count()
        nb_tvm       = Infraction.objects.filter(type_infraction__code='tvm').count()
        

        notifs = NotificationMessage.objects.select_related(
            'infraction__type_infraction'
        ).order_by('-date_envoi')[:5]

        notifs_data = [{
            'id':           n.id,
            'proprietaire': n.infraction.nom_proprietaire or '—',
            'plaque':       n.infraction.immatriculation  or '—',
            'type':         n.infraction.type_infraction.code,
            'statut':       n.statut,
            'heure':        n.date_envoi.strftime('%H:%M'),
            'telephone':    n.telephone,
        } for n in notifs]

        dernieres = Infraction.objects.select_related(
            'type_infraction'
        ).order_by('-date_heure')[:5]

        dernieres_data = [{
            'id':           inf.id,
            'type':         inf.type_infraction.code,
            'plaque':       inf.immatriculation or '—',
            'marque':       f"{inf.marque or ''} {inf.modele or ''}".strip() or '—',
            'couleur':      inf.couleur or '—',
            'proprietaire': inf.nom_proprietaire or '—',
            'confiance':    inf.confiance,
            'auto_valide':  inf.auto_valide,
            'valide':       inf.valide,
            'date':         inf.date_heure.strftime('%d/%m %H:%M'),
        } for inf in dernieres]


        graphique = []
        for t in TypeInfraction.objects.filter(active=True).exclude(code='carte_grise'):
            count = Infraction.objects.filter(type_infraction=t).count()
            graphique.append({'type': t.libelle, 'count': count})

        return Response({
            'total_infractions':            total,
            'infractions_comportementales': comport,
            'infractions_administratives':  admin,
            'sms_envoyes':                  sms,
            'validees_auto':                auto,
            'validees_manuel':              manuel,
            'en_attente':                   attente,
            'nb_ceinture':                  nb_ceinture,
            'nb_telephone':                 nb_telephone,
            'nb_assurance_vt':              nb_assurance + nb_vt,
            'nb_tvm':                       nb_tvm,
            'notifications_recentes':       notifs_data,
            'dernieres_infractions':        dernieres_data,
            'graphique':                    graphique,
        })

# ─── INFRACTIONS ─────────────────────────────────────────
class InfractionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class   = InfractionSerializer

    def get_queryset(self):
        qs = Infraction.objects.select_related(
            'type_infraction', 'valide_par', 'camera'
        ).prefetch_related('notifications')

        # Filtres
        cat = self.request.query_params.get('categorie')
        if cat == 'comportementales':
            qs = qs.filter(type_infraction__categorie='comportementale')
        elif cat == 'administratives':
            qs = qs.filter(type_infraction__categorie='administrative')

        type_code = self.request.query_params.get('type')
        if type_code:
            qs = qs.filter(type_infraction__code=type_code)

        debut = self.request.query_params.get('debut')
        fin   = self.request.query_params.get('fin')
        if debut:
            qs = qs.filter(date_heure__date__gte=debut)
        if fin:
            qs = qs.filter(date_heure__date__lte=fin)

        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(immatriculation__icontains=search) |
                Q(nom_proprietaire__icontains=search)
            )

        return qs.order_by('-date_heure')

    def get_serializer_class(self):
        if self.action == 'list':
            return InfractionListSerializer
        return InfractionSerializer

    @action(detail=False, methods=['post'], url_path='analyser')
    def analyser(self, request):
        """
        Pipeline de détection SafeRoad.

        Source vidéo par priorité :
        1. Flux MediaMTX (caméra Hikvision) si caméra active
        2. Image base64 webcam si pas de caméra
        """
        from detection.services.detection_service import (
            decode_image, sauvegarder_capture,
            analyser_frame_complet, lire_frame_mediamtx
        )

        frame        = None
        source_video = 'Webcam'

        # ── Source 1 : Caméra Hikvision via MediaMTX ─────────
        camera_active = Camera.objects.filter(
            utilisee=True, statut=True
        ).first()

        if camera_active:
            print(f"[Analyser] Caméra active : {camera_active.nom}")
            frame = lire_frame_mediamtx()
            if frame is not None:
                source_video = f"MediaMTX ({camera_active.nom})"
                print(f"[Analyser] Source : {source_video} ✅")
            else:
                print(f"[Analyser] MediaMTX indisponible → fallback webcam")

        # ── Source 2 : Webcam (fallback) ─────────────────────
        if frame is None:
            image_data = request.data.get('image')
            if image_data:
                frame = decode_image(image_data)
                source_video = 'Webcam'
                print(f"[Analyser] Source : Webcam")

        if frame is None:
            return Response(
                {'error': 'Aucune source vidéo disponible'},
                status=400
            )

        # ── Pipeline IA ───────────────────────────────────────
       # ── Pipeline IA ───────────────────────────────────────
        try:
            import concurrent.futures
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                future    = executor.submit(analyser_frame_complet, frame)
                try:
                    resultats = future.result(timeout=8)
                except concurrent.futures.TimeoutError:
                    print("[Analyser] Timeout → résultat vide retourné")
                    return Response({
                        'ceinture':                 'non_detecte',
                        'telephone':                'non_detecte',
                        'confiance_comportemental': 0.0,
                        'plaque':                   None,
                        'papiers':                  None,
                        'proprietaire':             None,
                        'telephone_proprietaire':   None,
                        'marque':                   None,
                        'couleur':                  None,
                        'infraction_detectee':      False,
                        'infractions_types':        [],
                        'infractions_ids':          [],
                        'source_video':             source_video,
                        'sms_envoye':               False,
                        'capture_url':              None,
                    })
        except Exception as e:
            print(f"[Analyser] Erreur pipeline : {e}")
            return Response({'error': str(e)}, status=500)

        # ── Enregistrement ────────────────────────────────────
        infractions_creees = []
        chemin_capture     = None

        if resultats['infractions_detectees']:
            chemin_capture = sauvegarder_capture(frame)

            for code in resultats['infractions_detectees']:
                try:
                    type_inf = TypeInfraction.objects.get(
                        code=code, active=True
                    )
                except TypeInfraction.DoesNotExist:
                    continue

                confiance = (
                    resultats['confiance_comportemental']
                    if code in ['ceinture', 'telephone']
                    else 0.95
                )

                infraction = Infraction.objects.create(
                    immatriculation        = resultats['plaque'],
                    nom_proprietaire       = resultats['nom_proprietaire'],
                    telephone_proprietaire = resultats['telephone_proprietaire'],
                    marque                 = resultats['marque'],
                    modele                 = resultats['modele'],
                    couleur                = resultats['couleur'],
                    type_infraction        = type_inf,
                    confiance              = confiance,
                    camera                 = camera_active,
                )

                infraction.valider_auto()

                if chemin_capture:
                    Image.objects.create(
                        infraction     = infraction,
                        chemin_fichier = chemin_capture
                    )

                notifier_proprietaire(infraction)
                infractions_creees.append(infraction.id)

        return Response({
            # Résultats comportementaux
            'ceinture':                 resultats['ceinture'],
            'telephone':                resultats['telephone'],
            'confiance_comportemental': resultats['confiance_comportemental'],
            'auto_valide':              resultats.get('confiance_comportemental', 0) >= settings.SEUIL_CONFIANCE,
            # Résultats administratifs
            'plaque':                   resultats['plaque'],
            'papiers':                  resultats['papiers'],
            'proprietaire':             resultats['nom_proprietaire'],
            'telephone_proprietaire':   resultats['telephone_proprietaire'],
            'marque':                   resultats['marque'],
            'couleur':                  resultats['couleur'],
            # Synthèse
            # Dans le return Response({...}) final ajoute :
            # Dans le return Response({...})
           
            'infraction_detectee':      len(resultats['infractions_detectees']) > 0,
            'infractions_types':        resultats['infractions_detectees'],
            'infractions_ids':          infractions_creees,
            'source_video':             source_video,
            'sms_envoye': Infraction.objects.filter(
                id__in=infractions_creees,
                statut_sms='envoye'
            ).exists() if infractions_creees else False,
             'capture_url': f"http://localhost:8000/{chemin_capture.replace(os.sep, '/')}" if chemin_capture else None,
        })
    @action(detail=True, methods=['post'], url_path='valider')
    def valider(self, request, pk=None):
        """Validation manuelle d'une infraction"""
        infraction = self.get_object()
        infraction.valider_manuellement(request.user)
        return Response({'success': True, 'message': 'Infraction validée'})

    @action(detail=False, methods=['get'], url_path='export')
    def export(self, request):
        """Export PDF ou Excel des infractions filtrées"""
        format_export = request.query_params.get('format', 'excel')
        qs = self.get_queryset()

        if format_export == 'excel':
            return self._export_excel(qs)
        else:
            return self._export_csv(qs)

    def _export_excel(self, qs):
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = 'Infractions SafeRoad'

            headers = [
                'ID', 'Type', 'Catégorie', 'Immatriculation',
                'Propriétaire', 'Téléphone', 'Marque', 'Couleur',
                'Confiance', 'Validation', 'SMS', 'Date'
            ]

            for col, h in enumerate(headers, 1):
                cell = ws.cell(row=1, column=col, value=h)
                cell.font      = Font(bold=True, color='FFFFFF')
                cell.fill      = PatternFill(fill_type='solid', fgColor='2d6a9f')
                cell.alignment = Alignment(horizontal='center')

            for row, inf in enumerate(qs, 2):
                try:
                    validation = (
                        'Auto'      if inf.auto_valide else
                        'Manuel'    if inf.valide      else
                        'En attente'
                    )
                    ws.append([
                        inf.id,
                        inf.type_infraction.libelle     if inf.type_infraction else '—',
                        inf.type_infraction.categorie   if inf.type_infraction else '—',
                        inf.immatriculation             or '—',
                        inf.nom_proprietaire            or '—',
                        inf.telephone_proprietaire      or '—',
                        f"{inf.marque or ''} {inf.modele or ''}".strip() or '—',
                        inf.couleur                     or '—',
                        f"{int((inf.confiance or 0) * 100)}%",
                        validation,
                        inf.statut_sms                  or '—',
                        inf.date_heure.strftime('%d/%m/%Y %H:%M') if inf.date_heure else '—',
                    ])
                except Exception as row_err:
                    print(f"[Export] Erreur ligne {row} : {row_err}")
                    continue

            import io
            buffer = io.BytesIO()
            wb.save(buffer)
            buffer.seek(0)

            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            response['Content-Disposition'] = (
                'attachment; filename=infractions_saferoad.xlsx'
            )
            return response

        except Exception as e:
            print(f"[Export Excel] Erreur : {e}")
            import traceback
            traceback.print_exc()
            return HttpResponse(
                f"Erreur export : {str(e)}",
                status=500
            )
    def _export_csv(self, qs):
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename=infractions_saferoad.csv'
        response.write('\ufeff')  # BOM UTF-8

        writer = csv.writer(response, delimiter=';')
        writer.writerow(['ID', 'Type', 'Immatriculation', 'Propriétaire', 'Confiance', 'SMS', 'Date'])
        for inf in qs:
            writer.writerow([
                inf.id, inf.type_infraction.libelle,
                inf.immatriculation or '—', inf.nom_proprietaire or '—',
                f"{int(inf.confiance * 100)}%", inf.statut_sms,
                inf.date_heure.strftime('%d/%m/%Y %H:%M'),
            ])
        return response


# ─── STATISTIQUES ────────────────────────────────────────
class StatistiquesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        types_comport = TypeInfraction.objects.filter(categorie='comportementale').values_list('id', flat=True)
        types_admin   = TypeInfraction.objects.filter(categorie='administrative').values_list('id', flat=True)

        total   = Infraction.objects.count()
        sms     = Infraction.objects.filter(statut_sms='envoye').count()
        auto    = Infraction.objects.filter(auto_valide=True).count()
        manuel  = Infraction.objects.filter(valide=True, auto_valide=False).count()
        attente = Infraction.objects.filter(valide=False).count()
        taux    = round((sms / total * 100) if total > 0 else 0)
        taux_auto = round((auto / total * 100) if total > 0 else 0)

        # Évolution mensuelle (4 semaines)
        evolution = []
        for i in range(4, 0, -1):
            debut_sem = timezone.now() - timedelta(weeks=i)
            fin_sem   = timezone.now() - timedelta(weeks=i-1)
            evolution.append({
                'semaine': f"Sem {5-i}",
                'comportementales': Infraction.objects.filter(
                    date_heure__range=[debut_sem, fin_sem],
                    type_infraction__in=types_comport
                ).count(),
                'administratives': Infraction.objects.filter(
                    date_heure__range=[debut_sem, fin_sem],
                    type_infraction__in=types_admin
                ).count(),
            })

        # SMS suivi 7 jours
        sms_evolution = []
        for i in range(6, -1, -1):
            jour = (timezone.now() - timedelta(days=i)).date()
            sms_evolution.append({
                'jour': ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][jour.weekday()],
                'envoyes': NotificationMessage.objects.filter(date_envoi__date=jour, statut='envoye').count(),
                'echecs':  NotificationMessage.objects.filter(date_envoi__date=jour, statut='echec').count(),
            })

        # Radar types
        radar = []
        for t in TypeInfraction.objects.filter(active=True):
            radar.append({'type': t.libelle, 'valeur': Infraction.objects.filter(type_infraction=t).count()})

        # Heures de pointe
        heures = []
        for h in range(24):
            count = Infraction.objects.filter(date_heure__hour=h).count()
            heures.append({'heure': f"{str(h).zfill(2)}h", 'count': count})

        # Top récidivistes
        top_vehicules = (
            Infraction.objects
            .exclude(immatriculation=None)
            .values('immatriculation', 'nom_proprietaire')
            .annotate(nb=Count('id'))
            .order_by('-nb')[:5]
        )

        top_data = []
        for v in top_vehicules:
            derniere = Infraction.objects.filter(
                immatriculation=v['immatriculation']
            ).latest('date_heure')
            top_data.append({
                'plaque':       v['immatriculation'],
                'proprietaire': v['nom_proprietaire'] or '—',
                'nb':           v['nb'],
                'dernier':      derniere.date_heure.strftime('%d/%m'),
            })

        return Response({
            'total': total, 'sms': sms, 'taux_sms': taux,
            'validees_auto': auto, 'validees_manuel': manuel,
            'en_attente': attente, 'taux_auto': taux_auto,
            'evolution_mensuelle': evolution,
            'sms_evolution': sms_evolution,
            'radar_data': radar,
            'heures': heures,
            'top_vehicules': top_data,
        })


# ─── VEHICULES (Base Papiers Simulée) ────────────────────
class VehiculeViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class   = BasePapiersSerializer
    queryset           = BasePapiersSimulee.objects.all()

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(immatriculation__icontains=search) |
                Q(nom_proprietaire__icontains=search)
            )
        return qs

    def list(self, request, *args, **kwargs):
        """Liste avec statut calculé"""
        qs = self.get_queryset()
        data = []
        for v in qs:
            nb = Infraction.objects.filter(immatriculation__iexact=v.immatriculation).count()
            if nb >= 3:
                statut = 'recidiviste'
            elif Infraction.objects.filter(immatriculation__iexact=v.immatriculation, type_infraction__categorie='administrative').exists():
                statut = 'administratif'
            elif Infraction.objects.filter(immatriculation__iexact=v.immatriculation, type_infraction__categorie='comportementale').exists():
                statut = 'comportemental'
            else:
                statut = 'regulier'

            data.append({
                'id':              v.id,
                'immatriculation': v.immatriculation,
                'marque':          v.marque,
                'modele':          v.modele,
                'couleur':         v.couleur,
                'proprietaire':    v.nom_proprietaire,
                'telephone':       v.telephone,
                'nb_infractions':  nb,
                'statut':          statut,
                'papiers':         v.get_statut_papiers(),
            })
        return Response(data)


# ─── CAMERAS ─────────────────────────────────────────────
class CameraViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class   = CameraSerializer
    queryset           = Camera.objects.all().order_by('-utilisee', 'nom')


# ─── UTILISATEURS ────────────────────────────────────────
class UtilisateurViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class   = UtilisateurSerializer
    queryset           = User.objects.all().order_by('username')

    @action(detail=True, methods=['post'], url_path='reset-password')
    def reset_password(self, request, pk=None):
        """Réinitialise le mot de passe d'un utilisateur"""
        user = self.get_object()
        new_password = request.data.get('password', 'saferoad2024')
        user.set_password(new_password)
        user.save()
        return Response({'success': True, 'message': f'Mot de passe réinitialisé pour {user.username}'})


# ─── TYPE INFRACTIONS ────────────────────────────────────
class TypeInfractionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class   = TypeInfractionSerializer
    queryset           = TypeInfraction.objects.all().order_by('categorie', 'code')


class StockageView(APIView):
    permission_classes = [IsAdmin]

   


    def get(self, request):

        import subprocess
        action = request.query_params.get('action')
        if action == 'parcourir':
            chemin = str(settings.CAPTURES_DIR)
            subprocess.Popen(f'explorer "{chemin}"')
            return Response({'message': 'Dossier ouvert'})
        # ... reste du code existant

        """Retourne les infos du dossier de captures"""
        import os
        captures_dir = settings.CAPTURES_DIR

        nb_fichiers   = 0
        taille_totale = 0

        if os.path.exists(str(captures_dir)):
            for root, dirs, files in os.walk(str(captures_dir)):
                for f in files:
                    if f.lower().endswith(('.jpg', '.jpeg', '.png')):
                        nb_fichiers   += 1
                        taille_totale += os.path.getsize(os.path.join(root, f))

        # Convertir en Mo ou Go
        if taille_totale < 1024 * 1024:
            espace = f"{taille_totale // 1024} Ko"
        elif taille_totale < 1024 * 1024 * 1024:
            espace = f"{taille_totale / (1024*1024):.1f} Mo"
        else:
            espace = f"{taille_totale / (1024*1024*1024):.2f} Go"

        return Response({
            'dossier':        str(captures_dir),
            'nb_fichiers':    nb_fichiers,
            'espace_utilise': espace,
        })

    def post(self, request):
        """Purge les captures de plus de 90 jours"""
        import os
        from datetime import timedelta

        captures_dir = settings.CAPTURES_DIR
        seuil        = timezone.now() - timedelta(days=90)
        supprimes    = 0

        if os.path.exists(str(captures_dir)):
            for root, dirs, files in os.walk(str(captures_dir)):
                for f in files:
                    chemin = os.path.join(root, f)
                    if os.path.getmtime(chemin) < seuil.timestamp():
                        os.remove(chemin)
                        supprimes += 1

        return Response({
            'message':   f'{supprimes} fichiers supprimés',
            'supprimes': supprimes,
        })


class ExportInfractionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, fmt=None):
        format_export = fmt or request.query_params.get('format', 'excel')
        qs = Infraction.objects.select_related('type_infraction').order_by('-date_heure')
        if format_export == 'excel':
            return self._excel(qs)
        return self._csv(qs)

    

    def _excel(self, qs):
        import openpyxl, io
        from openpyxl.styles import Font, PatternFill, Alignment

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Infractions SafeRoad'

        headers = [
            'ID','Type','Immatriculation','Propriétaire',
            'Téléphone','Marque','Couleur',
            'Confiance','Validation','SMS','Date'
        ]
        for col, h in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=h)
            cell.font      = Font(bold=True, color='FFFFFF')
            cell.fill      = PatternFill(fill_type='solid', fgColor='1a3c5e')
            cell.alignment = Alignment(horizontal='center')

        for row, inf in enumerate(qs, 2):
            try:
                val = 'Auto' if inf.auto_valide else ('Manuel' if inf.valide else 'Attente')
                ws.append([
                    inf.id,
                    inf.type_infraction.libelle if inf.type_infraction else '—',
                    inf.immatriculation or '—',
                    inf.nom_proprietaire or '—',
                    inf.telephone_proprietaire or '—',
                    f"{inf.marque or ''} {inf.modele or ''}".strip() or '—',
                    inf.couleur or '—',
                    f"{int((inf.confiance or 0)*100)}%",
                    val,
                    inf.statut_sms or '—',
                    inf.date_heure.strftime('%d/%m/%Y %H:%M') if inf.date_heure else '—',
                ])
            except Exception as e:
                print(f"[Export] Ligne {row} erreur : {e}")
                continue

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)

        res = HttpResponse(
            buf.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        res['Content-Disposition'] = 'attachment; filename=infractions_saferoad.xlsx'
        return res

    def _csv(self, qs):
        import csv
        res = HttpResponse(content_type='text/csv; charset=utf-8')
        res['Content-Disposition'] = 'attachment; filename=infractions_saferoad.csv'
        res.write('\ufeff')
        writer = csv.writer(res, delimiter=';')
        writer.writerow([
            'ID','Type','Immatriculation','Propriétaire',
            'Confiance','SMS','Date'
        ])
        for inf in qs:
            try:
                writer.writerow([
                    inf.id,
                    inf.type_infraction.libelle if inf.type_infraction else '—',
                    inf.immatriculation or '—',
                    inf.nom_proprietaire or '—',
                    f"{int((inf.confiance or 0)*100)}%",
                    inf.statut_sms or '—',
                    inf.date_heure.strftime('%d/%m/%Y %H:%M') if inf.date_heure else '—',
                ])
            except Exception as e:
                print(f"[CSV] Erreur : {e}")
                continue
        return res

