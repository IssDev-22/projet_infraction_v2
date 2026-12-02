import cv2
import base64
import numpy as np
import os
import uuid
from datetime import datetime
from django.conf import settings

import pytesseract
import re
pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD

# Préchargement des modèles au démarrage du serveur
import threading

def precharger_modeles():
    """Charge tous les modèles en arrière-plan au démarrage"""
    def _charger():
        print("[SafeRoad] Préchargement des modèles IA...")
        try:
            get_yolo()
            print("[SafeRoad] YOLOv8 OK")
        except Exception as e:
            print(f"[SafeRoad] Erreur YOLOv8 : {e}")
        try:
            get_ocr()
            print("[SafeRoad] EasyOCR OK")
        except Exception as e:
            print(f"[SafeRoad] Erreur EasyOCR : {e}")
        print("[SafeRoad] Modèles prêts !")
    
    t = threading.Thread(target=_charger, daemon=True)
    t.start()

# Chargement paresseux des modèles IA
_yolo_model     = None
_mp_hands       = None
_easyocr_reader = None


def get_yolo():
    global _yolo_model
    if _yolo_model is None:
        from ultralytics import YOLO
        model_path = str(settings.MODEL_PATH)
        if os.path.exists(model_path):
            _yolo_model = YOLO(model_path)
            print(f"[DetectionService] Modèle chargé : {model_path}")
            print(f"[DetectionService] Classes : {_yolo_model.names}")
        else:
            print(f"[DetectionService] Modèle introuvable : {model_path}")
            _yolo_model = YOLO('yolov8n.pt')
    return _yolo_model


def get_mediapipe_hands():
    global _mp_hands
    if _mp_hands is None:
        import mediapipe as mp
        _mp_hands = mp.solutions.hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.5
        )
    return _mp_hands


def _easyocr_plaque(img: np.ndarray) -> dict | None:
    """EasyOCR désactivé temporairement — trop lent sur CPU"""
    return None


def decode_image(image_base64: str) -> np.ndarray:
    """Décode une image base64 en tableau NumPy"""
    if ',' in image_base64:
        image_base64 = image_base64.split(',')[1]
    img_bytes = base64.b64decode(image_base64)
    img_array = np.frombuffer(img_bytes, dtype=np.uint8)
    frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
    if frame is not None:
        frame = cv2.resize(frame, (640, 480))
    return frame


def sauvegarder_capture(frame: np.ndarray) -> str:
    """Sauvegarde la frame et retourne le chemin relatif depuis BASE_DIR"""
    captures_dir = settings.CAPTURES_DIR
    os.makedirs(str(captures_dir), exist_ok=True)
    date_str = datetime.now().strftime('%Y/%m/%d')
    dossier  = os.path.join(str(captures_dir), date_str)
    os.makedirs(dossier, exist_ok=True)
    nom_fichier = f"{uuid.uuid4().hex}.jpg"
    chemin      = os.path.join(dossier, nom_fichier)
    cv2.imwrite(chemin, frame)

    # Retourne uniquement le chemin relatif à partir de media/
    # Ex: media/captures/2026/06/04/abc123.jpg
    chemin_relatif = os.path.relpath(chemin, str(settings.BASE_DIR))
    chemin_relatif = chemin_relatif.replace(os.sep, '/')
    print(f"[Capture] Sauvegardée : {chemin_relatif}")
    return chemin_relatif

def lire_frame_mediamtx(url_rtsp: str = None) -> np.ndarray | None:
    """
    Lit une frame depuis MediaMTX.
    MediaMTX reçoit le flux Hikvision et le redistribue.
    """
    try:
        if url_rtsp is None:
            from django.conf import settings
            url_rtsp = settings.MEDIAMTX_URL

        print(f"[MediaMTX] Connexion à : {url_rtsp}")
        
        cap = cv2.VideoCapture(url_rtsp, cv2.CAP_FFMPEG)

        if not cap.isOpened():
            print(f"[MediaMTX] Impossible d'ouvrir le flux")
            return None

        # Lit 5 frames pour stabiliser
        frame = None
        for i in range(5):
            ret, f = cap.read()
            if ret:
                frame = f

        cap.release()

        if frame is not None:
            frame = cv2.resize(frame, (640, 480))
            print(f"[MediaMTX] Frame lue avec succès ✅")
            return frame

        print(f"[MediaMTX] Aucune frame reçue")
        return None

    except Exception as e:
        print(f"[MediaMTX] Erreur : {e}")
        return None

def detecter_telephone(frame):
    try:
        from ultralytics import YOLO

        model = YOLO("yolov8n.pt")

        results = model(frame, conf=0.25, verbose=False)

        for result in results:
            for box in result.boxes:

                cls_id = int(box.cls[0])
                nom = model.names[cls_id]

                if nom == "cell phone":
                    return {
                        "detecte": True,
                        "confiance": float(box.conf[0])
                    }

        return {
            "detecte": False,
            "confiance": 0.0
        }

    except Exception as e:
        print(e)

        return {
            "detecte": False,
            "confiance": 0.0
        }


def detecter_plaque(frame):
    """
    Détection plaque :
    - YOLO détecte la plaque
    - agrandissement important de la zone
    - Tesseract lit le texte
    """

    print("===== DETECTER_PLAQUE APPELE =====")

    try:
        model = get_yolo()

        results = model(frame, verbose=False)

        print("===== RESULTATS YOLO =====")

        for result in results:

            print(f"Nombre de boxes : {len(result.boxes)}")

            for box in result.boxes:

                classe = model.names[int(box.cls[0])]
                confiance = float(box.conf[0])

                print(
                    f"Classe : {classe} Confiance : {confiance:.2f}"
                )

                if classe != "License_Plate":
                    continue

                if confiance < 0.25:
                    continue

                x1, y1, x2, y2 = map(int, box.xyxy[0])

                # grande marge
                marge = 80

                x1 = max(0, x1 - marge)
                y1 = max(0, y1 - marge)
                x2 = min(frame.shape[1], x2 + marge)
                y2 = min(frame.shape[0], y2 + marge)

                plaque = frame[y1:y2, x1:x2]

                if plaque.size == 0:
                    continue

                # sauvegarde debug
                cv2.imwrite("debug_plaque.jpg", plaque)

                h, w = plaque.shape[:2]

                print(
                    f"Taille avant agrandissement : {plaque.shape}"
                )

                # agrandissement x5
                plaque = cv2.resize(
                    plaque,
                    (w * 5, h * 5),
                    interpolation=cv2.INTER_CUBIC
                )

                print(
                    f"Taille après agrandissement : {plaque.shape}"
                )

                # niveaux de gris
             

                gray = cv2.cvtColor(
                    plaque,
                    cv2.COLOR_BGR2GRAY
                )

                gray = cv2.equalizeHist(gray)

                thresh = cv2.adaptiveThreshold(
                    gray,
                    255,
                    cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                    cv2.THRESH_BINARY,
                    11,
                    2
                )

                cv2.imwrite(
                    "debug_plaque_ocr.jpg",
                    thresh
                )
                cv2.imwrite(
                    "debug_plaque_final.jpg",
                    thresh
                )
                texte = pytesseract.image_to_string(
                    thresh,
                    config=(
                        '--psm 6 '
                        '--oem 3 '
                        '-c tessedit_char_whitelist='
                        'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
                    )
                )

                print(f"[OCR] Brut : {repr(texte)}")

                texte = re.sub(
                    r'[^A-Z0-9]',
                    '',
                    texte.upper()
                )

                print(f"[OCR] Nettoyé : {texte}")
                

                # Tentative 1 — Format exact AB1234RB
                match = re.search(r'([A-Z]{2})(\d{3,4})([A-Z]{2})', texte)
                if match:
                    pref, num, suf = match.groups()
                    immatriculation = f"{pref} {num} {suf}"
                    print(f"[PLAQUE] Exacte : {immatriculation}")
                    return {'plaque': immatriculation, 'confiance': confiance}

                # Tentative 2 — Extrait les 4 chiffres et cherche en base
                chiffres = re.findall(r'\d{3,4}', texte)
                if chiffres:
                    num = chiffres[0]
                    print(f"[PLAQUE] Chiffres extraits : {num} → recherche en base")
                    from detection.models import BasePapiersSimulee
                    qs = BasePapiersSimulee.objects.filter(
                        immatriculation__contains=num
                    )
                    if qs.exists():
                        v = qs.first()
                        print(f"[PLAQUE] Trouvée en base : {v.immatriculation}")
                        return {'plaque': v.immatriculation, 'confiance': confiance * 0.8}

        return {
            "plaque": None,
            "confiance": 0.0
        }

    except Exception as e:

        print(
            f"[ERREUR DETECTION PLAQUE] {e}"
        )

        return {
            "plaque": None,
            "confiance": 0.0
        }
def detecter_ceinture(frame: np.ndarray) -> dict:
    """
    Détecte non-port de ceinture via deux méthodes :
    1. Notre modèle entraîné (NoSeatBelt)
    2. MediaPipe Pose (analyse posture)
    """
    seuil = settings.SEUIL_CONFIANCE

    # Méthode 1 — Notre modèle entraîné
    try:
        model   = get_yolo()
        results = model(frame, verbose=False)
        for result in results:
            for box in result.boxes:
                cls_name = model.names[int(box.cls[0])].lower()
                conf     = float(box.conf[0])
                if 'noseatbelt' in cls_name and conf >= seuil:
                    print(f"[Ceinture] Absente (modèle entraîné) conf={conf:.2f}")
                    return {'absente': True, 'confiance': conf}
    except Exception as e:
        print(f"[Ceinture] Erreur modèle : {e}")

    # Méthode 2 — MediaPipe Pose
    try:
        import mediapipe as mp
        pose = mp.solutions.pose.Pose(
            static_image_mode=True,
            model_complexity=1,
            min_detection_confidence=0.5
        )
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        res       = pose.process(frame_rgb)
        pose.close()

        if res.pose_landmarks:
            lm     = res.pose_landmarks.landmark
            PL     = mp.solutions.pose.PoseLandmark
            epaule = lm[PL.RIGHT_SHOULDER]
            hanche = lm[PL.LEFT_HIP]

            if epaule.visibility > 0.5 and hanche.visibility > 0.5:
                h, w = frame.shape[:2]
                x1 = int(epaule.x * w)
                y1 = int(epaule.y * h)
                x2 = int(hanche.x * w)
                y2 = int(hanche.y * h)
                m  = 25
                region = frame[
                    max(0, min(y1,y2)-m):min(h, max(y1,y2)+m),
                    max(0, min(x1,x2)-m):min(w, max(x1,x2)+m)
                ]
                if region.size > 0:
                    gray  = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY)
                    _, thr = cv2.threshold(
                        gray, 80, 255, cv2.THRESH_BINARY_INV
                    )
                    ratio = np.sum(thr > 0) / thr.size
                    if ratio < 0.08:
                        conf = min(0.92, 0.65 + (0.08 - ratio) * 5)
                        print(f"[Ceinture] Absente (MediaPipe) conf={conf:.2f}")
                        return {'absente': True, 'confiance': conf}
    except Exception as e:
        print(f"[Ceinture] Erreur MediaPipe : {e}")

    return {'absente': False, 'confiance': 0.0}
        
def consulter_base_papiers(immatriculation: str) -> dict | None:
    """
    Consulte la base simulée.
    Recherche exacte puis approximative.
    """
    if not immatriculation:
        return None

    try:
        from detection.models import BasePapiersSimulee
        import re

        # Nettoyage
        immat = immatriculation.strip().upper()
        print(f"[Base] Recherche : '{immat}'")

        # Recherche exacte
        try:
            v = BasePapiersSimulee.objects.get(
                immatriculation__iexact=immat
            )
            print(f"[Base] Exact : {v.immatriculation}")
            return _format_vehicule(v)
        except BasePapiersSimulee.DoesNotExist:
            pass

        # Recherche par chiffres
        chiffres = re.findall(r'\d+', immat)
        if chiffres:
            qs = BasePapiersSimulee.objects.filter(
                immatriculation__contains=chiffres[0]
            )
            if qs.exists():
                v = qs.first()
                print(f"[Base] Approx chiffres : {v.immatriculation}")
                return _format_vehicule(v)

        # Recherche par 2 premières lettres
        lettres = re.findall(r'[A-Z]+', immat)
        if lettres and len(lettres[0]) >= 2:
            qs = BasePapiersSimulee.objects.filter(
                immatriculation__istartswith=lettres[0][:2]
            )
            if qs.exists():
                v = qs.first()
                print(f"[Base] Approx lettres : {v.immatriculation}")
                return _format_vehicule(v)

        print(f"[Base] Aucun véhicule pour : {immat}")
        return None

    except Exception as e:
        print(f"[Base] Erreur : {e}")
        return None


def _format_vehicule(v) -> dict:
    return {
        'nom_proprietaire':   v.nom_proprietaire,
        'telephone':          v.telephone,
        'marque':             v.marque,
        'modele':             v.modele,
        'couleur':            v.couleur,
        'papiers':            v.get_statut_papiers(),
        'a_infraction_admin': v.a_infraction_administrative(),
    }

def analyser_frame_complet(frame: np.ndarray) -> dict:
    """
    Pipeline principal de détection SafeRoad.

    Deux branches INDÉPENDANTES exécutées pour chaque frame :

    BRANCHE 1 — Comportementale :
        detecter_ceinture()  → YOLOv8 (NoSeatBelt)
        detecter_telephone() → YOLOv8 (phone)

    BRANCHE 2 — Administrative :
        detecter_plaque()         → YOLOv8 + EasyOCR
        consulter_base_papiers()  → Base simulée PostgreSQL
                                    (Assurance, VT, TVM)

    Les deux branches s'exécutent TOUJOURS, qu'il y ait
    infraction comportementale ou non.
    """
    resultats = {
        # Comportemental
        'ceinture':                 'non_detecte',
        'telephone':                'non_detecte',
        'confiance_comportemental': 0.0,
        # Administratif
        'plaque':                   None,
        'papiers':                  None,
        'nom_proprietaire':         None,
        'telephone_proprietaire':   None,
        'marque':                   None,
        'modele':                   None,
        'couleur':                  None,
        'a_infraction_admin':       False,
        # Synthèse
        'infractions_detectees':    [],
    }

    # ── BRANCHE 1 : Comportementale ──────────────────────────
    print("[DetectionService] Branche 1 : analyse comportementale...")
    res_telephone = detecter_telephone(frame)
    res_ceinture  = detecter_ceinture(frame)

    if res_telephone['detecte']:
        resultats['telephone'] = 'detecte'
        resultats['confiance_comportemental'] = res_telephone['confiance']

    if res_ceinture['absente']:
        resultats['ceinture'] = 'absente'
        resultats['confiance_comportemental'] = max(
            resultats['confiance_comportemental'],
            res_ceinture['confiance']
        )

    # ── BRANCHE 2 : Administrative ───────────────────────────
    print("[DetectionService] Branche 2 : vérification administrative...")
    res_plaque = detecter_plaque(frame)
    resultats['plaque'] = res_plaque['plaque']

    if res_plaque['plaque']:
        infos = consulter_base_papiers(res_plaque['plaque'])
        if infos:
            resultats['nom_proprietaire']       = infos['nom_proprietaire']
            resultats['telephone_proprietaire'] = infos['telephone']
            resultats['marque']                 = infos['marque']
            resultats['modele']                 = infos['modele']
            resultats['couleur']                = infos['couleur']
            resultats['papiers']                = infos['papiers']
            resultats['a_infraction_admin']     = infos['a_infraction_admin']

    # ── Synthèse des infractions détectées ───────────────────
    if resultats['ceinture'] == 'absente':
        resultats['infractions_detectees'].append('ceinture')

    if resultats['telephone'] == 'detecte':
        resultats['infractions_detectees'].append('telephone')

    if resultats['a_infraction_admin'] and resultats['papiers']:
        for doc, statut in resultats['papiers'].items():
            if statut == 'expire':
                resultats['infractions_detectees'].append(doc)

    print(f"[DetectionService] Infractions détectées : {resultats['infractions_detectees']}")
    return resultats