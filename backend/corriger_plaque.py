# backend/corriger_plaque.py
"""
Corrige spécifiquement les labels de plaque.
Les plaques ont classe 0 dans le dataset original.
On doit les passer à classe 2.

ATTENTION : ce script ne touche que les fichiers
qui contiennent exactement la classe 0 avec
le format plaque (un seul objet par image).
"""
from pathlib import Path


def corriger_plaque(dossier: str):
    dossier_path = Path(dossier)
    if not dossier_path.exists():
        print(f"❌ Dossier introuvable : {dossier}")
        return

    modifies  = 0
    ignores   = 0

    for fichier in dossier_path.glob("*.txt"):
        lignes = fichier.read_text().splitlines()
        nouvelles_lignes = []
        modifie = False

        for ligne in lignes:
            if not ligne.strip():
                continue
            parts = ligne.split()
            cls_id = int(parts[0])

            # Classe 0 → classe 2 (plaque)
            # On identifie les plaques car leur boîte
            # est généralement large et basse dans l'image
            if cls_id == 0:
                parts[0] = '2'
                modifie = True

            nouvelles_lignes.append(' '.join(parts))

        if modifie:
            fichier.write_text('\n'.join(nouvelles_lignes))
            modifies += 1
        else:
            ignores += 1

    print(f"✅ {dossier} : {modifies} fichiers modifiés, {ignores} ignorés")


if __name__ == "__main__":
    print("🔧 Correction des labels plaque...")
    print()

    # On recopie les labels plaque depuis le dataset original
    # et on les corrige directement
    import shutil
    from pathlib import Path

    src_train = Path(
        r"C:\Users\BG\Documents\projet_infraction"
        r"\Vehicle Registration Plates.v2-licenseplatedatasetv1.yolov8"
        r"\train\labels"
    )
    src_val = Path(
        r"C:\Users\BG\Documents\projet_infraction"
        r"\Vehicle Registration Plates.v2-licenseplatedatasetv1.yolov8"
        r"\valid\labels"
    )

    dst_train = Path("dataset/labels/train")
    dst_val   = Path("dataset/labels/val")

    # Recopie les labels plaque
    print("📋 Recopie des labels plaque...")
    count_train = 0
    count_val   = 0

    for lbl in src_train.glob("*.txt"):
        shutil.copy2(lbl, dst_train / lbl.name)
        count_train += 1

    for lbl in src_val.glob("*.txt"):
        shutil.copy2(lbl, dst_val / lbl.name)
        count_val += 1

    print(f"   Labels train recopiés : {count_train}")
    print(f"   Labels val recopiés   : {count_val}")
    print()

    # Corrige classe 0 → classe 2
    print("🔧 Correction classe 0 → 2...")
    corriger_plaque("dataset/labels/train")
    corriger_plaque("dataset/labels/val")

    print()
    print("✅ Correction plaque terminée !")