# SafeRoad — Détection intelligente des infractions routières par vision artificielle

> 🚧 **Projet en cours — Prototype en développement**
> Mémoire de fin d'études, UATM / GASA-Formation, Bénin

## 🎯 Objectif visé

Proposer un système qui aide le contrôle routier au Bénin en détectant automatiquement :
- Non-port de la ceinture de sécurité
- Usage du téléphone au volant
- Irrégularités administratives : Assurance, Visite technique, TVM

## ✅ Ce qui fonctionne réellement en pratique

**À ce jour, seule la détection du téléphone au volant fonctionne.**

Test réalisé lors de la soutenance : avec une caméra, lorsqu'on approche un téléphone, le système le détecte via YOLOv8.

C'est un prototype validé en conditions contrôlées, pas encore en conditions réelles.

## ⚠️ Limites actuelles

Le système n'a pas encore été testé sur une route en circulation en temps réel, car le matériel nécessaire n'est pas encore disponible :
- Pas de caméra IP installée sur un axe routier
- Pas de flux RTSP en conditions réelles (éclairage variable, véhicules en mouvement, angles de capture)
- Pas de test complet en trafic réel

Les autres modules (ceinture avec MediaPipe Pose, lecture de plaque avec EasyOCR, vérification admin, notification SMS) sont présents dans la conception / en cours de développement, mais ne sont pas encore fonctionnels en pratique.

## 🏗️ Technologies

- **Frontend :** React.js 18
- **Backend :** Django 5.0 + Django REST Framework
- **IA :** YOLOv8 (téléphone), MediaPipe Pose (ceinture - en cours), EasyOCR (plaque - en cours), OpenCV
- **Base de données :** PostgreSQL / SQLite

## 📁 Structure
projet_infraction_v2/
├── backend/  -> Django + IA
└── frontend/ -> React


## 🚀 Lancer en local

```bash
# Backend
cd backend
pip install -r requirements.txt
python manage.py runserver

# Frontend
cd frontend
npm install
npm start


Perspectives
Obtenir une caméra IP pour tester en circulation réelle
Stabiliser la détection ceinture + lecture de plaque
Finaliser la vérification admin et la notification SMS
