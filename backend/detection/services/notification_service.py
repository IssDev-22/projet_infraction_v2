from django.conf import settings
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException


def composer_message(infraction):
    types = {
        'ceinture':  'Non-port de ceinture de sécurité',
        'telephone': 'Usage du téléphone au volant',
        'assurance': 'Assurance expirée',
        'vt':        'Visite technique expirée',
        'tvm':       'Taxe sur véhicule motorisé impayée',
    }
    code    = infraction.type_infraction.code if infraction.type_infraction else 'inconnu'
    libelle = types.get(code, infraction.type_infraction.libelle if infraction.type_infraction else 'Infraction')
    plaque  = infraction.immatriculation or 'Non identifiée'
    date    = infraction.date_heure.strftime('%d/%m/%Y')
    heure   = infraction.date_heure.strftime('%Hh%M')

    return (
        f"SAFEROAD - INFRACTION ROUTIERE\n"
        f"Votre vehicule {plaque} a ete implique "
        f"dans une infraction le {date} a {heure}.\n"
        f"Type : {libelle}.\n"
        f"Veuillez-vous conformer au Code de la Route.\n"
        f"Reference : INF-{infraction.id}"
    )


def envoyer_sms(telephone: str, message: str) -> dict:
    """
    Envoie un SMS via l'API Twilio
    Retourne: { succes: bool, sid: str|None, erreur: str|None }
    """
    try:
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        msg = client.messages.create(
            body=message,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=telephone
        )
        return {'succes': True, 'sid': msg.sid, 'erreur': None}

    except TwilioRestException as e:
        print(f"[NotificationService] Erreur Twilio : {e}")
        return {'succes': False, 'sid': None, 'erreur': str(e)}
    except Exception as e:
        print(f"[NotificationService] Erreur inattendue : {e}")
        return {'succes': False, 'sid': None, 'erreur': str(e)}


def notifier_proprietaire(infraction) -> bool:
    """
    Orchestre la notification complète :
    1. Compose le message
    2. Envoie le SMS
    3. Enregistre le NotificationMessage
    4. Met à jour le statut SMS de l'infraction
    Retourne True si succès
    """
    from detection.models import NotificationMessage

    telephone = infraction.telephone_proprietaire
    if not telephone:
        infraction.statut_sms = 'inconnu'
        infraction.save()
        return False

    message = composer_message(infraction)
    resultat = envoyer_sms(telephone, message)

    # Enregistrer la notification
    notif = NotificationMessage.objects.create(
        infraction=infraction,
        contenu=message,
        telephone=telephone,
        statut='envoye' if resultat['succes'] else 'echec',
        erreur=resultat['erreur']
    )

    # Mettre à jour l'infraction
    infraction.statut_sms = 'envoye' if resultat['succes'] else 'echec'
    infraction.save()

    return resultat['succes']


def notifier_admin(sujet: str, message: str):
    """Notification admin en cas d'erreur critique (optionnel)"""
    print(f"[ADMIN NOTIFICATION] {sujet}: {message}")