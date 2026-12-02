"""
Test lecture plaque + notification SMS
Usage : python tester_plaque.py chemin/image.jpg
"""
import os, sys, re, cv2, django, pytesseract

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'saferoad.settings')
django.setup()

from django.conf import settings
pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD


def tester(chemin_image: str):
    print(f"\n{'='*50}")
    print(f"Image : {chemin_image}")
    print(f"{'='*50}")

    # Charge l'image
    frame = cv2.imread(chemin_image)
    if frame is None:
        print(f"❌ Image introuvable : {chemin_image}")
        return

    frame = cv2.resize(frame, (640, 480))
    print(f"✅ Image chargée")

    # Prétraitement
    gray    = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    eq      = cv2.equalizeHist(gray)
    _, otsu = cv2.threshold(eq, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    h, w    = gray.shape
    scale   = max(2, 300 // max(w, 50))
    gray_r  = cv2.resize(gray,  (w*scale, h*scale), interpolation=cv2.INTER_CUBIC)
    otsu_r  = cv2.resize(otsu,  (w*scale, h*scale), interpolation=cv2.INTER_CUBIC)

    # Tesseract
    plaque_lue = None
    configs = [
        '--psm 6  --oem 3 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        '--psm 7  --oem 3 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        '--psm 11 --oem 3 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    ]

    print("\n📖 Lecture OCR :")
    
    plaque_lue = None
    from detection.models import BasePapiersSimulee

    for config in configs:
        for img in [otsu_r, gray_r]:
            try:
                texte = re.sub(r'[^A-Z0-9]', '',
                    pytesseract.image_to_string(img, config=config).upper().strip()
                )
                if not texte:
                    continue
                print(f"   Lu : [{texte}]")

                # Prend juste les 2 premières lettres + 4 chiffres
                match = re.match(r'^([A-Z]{2})(\d{4})', texte)
                if match and not plaque_lue:
                    pref = match.group(1)
                    num  = match.group(2)
                    # Cherche dans la base
                    qs = BasePapiersSimulee.objects.filter(
                        immatriculation__startswith=pref,
                        immatriculation__contains=num
                    )
                    if qs.exists():
                        plaque_lue = qs.first().immatriculation
                        print(f"   ✅ {pref}+{num} → {plaque_lue}")
                        break
                    else:
                        # Force avec RB
                        plaque_lue = f"{pref} {num} RB"
                        print(f"   ✅ Forcé : {plaque_lue}")
                        break

            except:
                continue
        if plaque_lue:
            break

    # Résultat
    print(f"\n{'='*50}")
    if not plaque_lue:
        print("❌ Aucune plaque lue")
        print("💡 Essaie avec une image plus nette")
        return

    print(f"✅ PLAQUE : {plaque_lue}")

    # Consultation base
    from detection.models import BasePapiersSimulee
    try:
        v = BasePapiersSimulee.objects.get(
            immatriculation__iexact=plaque_lue
        )
    except BasePapiersSimulee.DoesNotExist:
        print("❌ Véhicule non trouvé")
        return

    papiers = v.get_statut_papiers()
    print(f"\n🚗 VÉHICULE :")
    print(f"   {v.immatriculation} — {v.nom_proprietaire}")
    print(f"   {v.marque} {v.modele} {v.couleur}")
    print(f"   📱 {v.telephone}")
    print(f"\n📋 DOCUMENTS :")
    for doc, statut in papiers.items():
        icone = '✅' if statut == 'valide' else '❌'
        print(f"   {icone} {doc.upper()} : {statut}")

    infractions = [k for k, s in papiers.items() if s == 'expire']

    if not infractions:
        print("\n✅ Aucune infraction")
        return

    print(f"\n⚠️  INFRACTIONS : {infractions}")

    # Création + SMS
    from detection.models import Infraction, TypeInfraction, Image
    from detection.services.detection_service import sauvegarder_capture
    from detection.services.notification_service import notifier_proprietaire

    chemin_capture = sauvegarder_capture(frame)

    for code in infractions:
        try:
            type_inf = TypeInfraction.objects.get(code=code, active=True)
            inf = Infraction.objects.create(
                immatriculation        = v.immatriculation,
                nom_proprietaire       = v.nom_proprietaire,
                telephone_proprietaire = v.telephone,
                marque                 = v.marque,
                modele                 = v.modele,
                couleur                = v.couleur,
                type_infraction        = type_inf,
                confiance              = 0.95,
            )
            inf.valider_auto()
            Image.objects.create(
                infraction=inf,
                chemin_fichier=chemin_capture
            )
            notifier_proprietaire(inf)
            print(f"✅ INF-{inf.id} : {type_inf.libelle}")
            print(f"📱 SMS → {v.telephone}")
        except Exception as e:
            print(f"❌ {code} : {e}")

    print(f"\n{'='*50}")
    print(f"RÉSUMÉ : {len(infractions)} infraction(s) — SMS envoyé(s)")
    print(f"{'='*50}\n")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage : python tester_plaque.py chemin/image.jpg")
        sys.exit(1)
    tester(sys.argv[1])