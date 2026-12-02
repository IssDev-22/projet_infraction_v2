# backend/corriger_ceinture.py
"""
Recopie les labels NoSeatBelt depuis le dataset original
et les ajoute aux labels existants sans écraser.
"""
import shutil
from pathlib import Path


def corriger_ceinture():
    src_train = Path(
        r"C:\Users\BG\Documents\projet_infraction"
        r"\Seat Belt.v2i.yolov8"
        r"\train\labels"
    )
    src_val = Path(
        r"C:\Users\BG\Documents\projet_infraction"
        r"\Seat Belt.v2i.yolov8"
        r"\valid\labels"
    )

    dst_train = Path("dataset/labels/train")
    dst_val   = Path("dataset/labels/val")

    count_train = 0
    count_val   = 0

    print("📋 Recopie et correction labels ceinture...")

    # Train
    for fichier in src_train.glob("*.txt"):
        lignes    = fichier.read_text().splitlines()
        nouvelles = []

        for ligne in lignes:
            if not ligne.strip():
                continue
            parts  = ligne.split()
            cls_id = int(parts[0])

            # Garde seulement NoSeatBelt (classe 0)
            # Ignore SeatBelt (classe 1)
            if cls_id == 0:
                nouvelles.append(' '.join(parts))

        # Écrit seulement si le fichier contient des NoSeatBelt
        if nouvelles:
            dst_file = dst_train / fichier.name
            dst_file.write_text('\n'.join(nouvelles))
            count_train += 1

    # Val
    for fichier in src_val.glob("*.txt"):
        lignes    = fichier.read_text().splitlines()
        nouvelles = []

        for ligne in lignes:
            if not ligne.strip():
                continue
            parts  = ligne.split()
            cls_id = int(parts[0])

            if cls_id == 0:
                nouvelles.append(' '.join(parts))

        if nouvelles:
            dst_file = dst_val / fichier.name
            dst_file.write_text('\n'.join(nouvelles))
            count_val += 1

    print(f"✅ Labels ceinture train : {count_train} fichiers")
    print(f"✅ Labels ceinture val   : {count_val} fichiers")


if __name__ == "__main__":
    print("🔧 Correction labels NoSeatBelt...")
    corriger_ceinture()
    print("✅ Terminé !")