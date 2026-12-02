# backend/reduire_dataset.py
"""
Réduit le dataset à un nombre raisonnable d'images
pour un entraînement rapide sur CPU.
"""
import shutil
import random
from pathlib import Path

# Nombre max d'images par split
MAX_TRAIN = 1500
MAX_VAL   = 300

def reduire(split: str, max_images: int):
    img_dir = Path(f"dataset/images/{split}")
    lbl_dir = Path(f"dataset/labels/{split}")

    # Liste toutes les images
    images = list(img_dir.glob("*.[jJpP][pPnN][gG]"))
    print(f"\n{split} : {len(images)} images → réduction à {max_images}")

    if len(images) <= max_images:
        print(f"  Déjà sous la limite, rien à faire.")
        return

    # Sélection aléatoire
    random.seed(42)
    garder    = set(img.stem for img in random.sample(images, max_images))
    supprimer = [img for img in images if img.stem not in garder]

    # Suppression des images et labels non sélectionnés
    for img in supprimer:
        img.unlink()
        lbl = lbl_dir / (img.stem + ".txt")
        if lbl.exists():
            lbl.unlink()

    print(f"  ✅ {len(supprimer)} images supprimées")
    print(f"  ✅ {max_images} images conservées")


if __name__ == "__main__":
    print("🔧 Réduction du dataset pour entraînement rapide...")
    reduire("train", MAX_TRAIN)
    reduire("val",   MAX_VAL)
    print("\n✅ Dataset réduit !")

    # Vérification finale
    from pathlib import Path
    train_img = list(Path('dataset/images/train').glob('*'))
    val_img   = list(Path('dataset/images/val').glob('*'))
    print(f"\nTotal train : {len(train_img)} images")
    print(f"Total val   : {len(val_img)} images")