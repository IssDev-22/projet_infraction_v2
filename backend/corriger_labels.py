# backend/corriger_labels.py
"""
Corrige les numéros de classes dans les fichiers .txt
pour que tout soit cohérent entre les datasets.

Classes finales SafeRoad :
  0 → NoSeatBelt      (ceinture non portée)
  1 → phone           (téléphone au volant)
  2 → License_Plate   (plaque)
"""
from pathlib import Path


def corriger_labels(dossier_labels: str, ancien_id: int, nouveau_id: int, exclure_ids=None):
    """
    Parcourt tous les .txt et remplace ancien_id par nouveau_id.
    Si exclure_ids est fourni, supprime les lignes avec ces IDs.
    """
    dossier = Path(dossier_labels)
    if not dossier.exists():
        print(f"❌ Dossier introuvable : {dossier}")
        return

    modifies = 0
    supprimes = 0

    for fichier in dossier.glob("*.txt"):
        lignes = fichier.read_text().splitlines()
        nouvelles_lignes = []

        for ligne in lignes:
            if not ligne.strip():
                continue
            parts = ligne.split()
            cls_id = int(parts[0])

            # Supprimer les classes non voulues
            if exclure_ids and cls_id in exclure_ids:
                supprimes += 1
                continue

            # Remplacer l'ID de classe
            if cls_id == ancien_id:
                parts[0] = str(nouveau_id)
                modifies += 1

            nouvelles_lignes.append(' '.join(parts))

        fichier.write_text('\n'.join(nouvelles_lignes))

    print(f"✅ {dossier_labels} : {modifies} annotations modifiées, {supprimes} supprimées")


if __name__ == "__main__":
    print("🔧 Correction des classes SafeRoad...")
    print()

    # ── Dataset Ceinture ────────────────────────────────────
    # classe 0 = NoSeatBelt → reste 0      ✅ rien à faire
    # classe 1 = SeatBelt   → à supprimer  ❌ pas une infraction
    print("Dataset Ceinture :")
    corriger_labels(
        "dataset/labels/train",
        ancien_id=1,       # SeatBelt
        nouveau_id=1,      # inutile car on le supprime
        exclure_ids=[1]    # supprime toutes les lignes SeatBelt
    )
    corriger_labels(
        "dataset/labels/val",
        ancien_id=1,
        nouveau_id=1,
        exclure_ids=[1]
    )

    # ── Dataset Téléphone ───────────────────────────────────
    # classe 0 = phone → devient classe 1
    print("Dataset Téléphone :")
    corriger_labels(
        "dataset/labels/train",
        ancien_id=0,
        nouveau_id=1,
        exclure_ids=None
    )
    corriger_labels(
        "dataset/labels/val",
        ancien_id=0,
        nouveau_id=1,
        exclure_ids=None
    )

    # ── Dataset Plaque ──────────────────────────────────────
    # classe 0 = License_Plate → devient classe 2
    print("Dataset Plaque :")
    corriger_labels(
        "dataset/labels/train",
        ancien_id=0,
        nouveau_id=2,
        exclure_ids=None
    )
    corriger_labels(
        "dataset/labels/val",
        ancien_id=0,
        nouveau_id=2,
        exclure_ids=None
    )

    print()
    print("✅ Correction terminée !")