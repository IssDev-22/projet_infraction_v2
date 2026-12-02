# backend/organiser_dataset.py
import shutil
import sys
from pathlib import Path


def copy_all_images_labels(src, dst_img, dst_lbl):
    """Copie images et labels d'un dossier source vers destination"""
    if not src.exists():
        print(f"   ⚠️  Dossier introuvable : {src}")
        return 0
    count = 0
    # Images
    img_src = src / "images"
    if img_src.exists():
        for img in img_src.glob("*"):
            if img.suffix.lower() in ['.jpg', '.jpeg', '.png']:
                shutil.copy2(img, dst_img / img.name)
                count += 1
    # Labels
    lbl_src = src / "labels"
    if lbl_src.exists():
        for lbl in lbl_src.glob("*.txt"):
            shutil.copy2(lbl, dst_lbl / lbl.name)
    return count


def organiser(source_dir, reset=False):
    source = Path(source_dir)
    dest   = Path("dataset")

    # Reset uniquement si demandé (premier dataset)
    if reset and dest.exists():
        shutil.rmtree(dest)
        print("🗑️  Ancien dataset supprimé")

    # Crée la structure YOLO
    for d in ["images/train", "images/val", "labels/train", "labels/val"]:
        (dest / d).mkdir(parents=True, exist_ok=True)

    # Copie train
    n_train = copy_all_images_labels(
        source / "train",
        dest / "images/train",
        dest / "labels/train"
    )

    # Copie valid
    n_val = copy_all_images_labels(
        source / "valid",
        dest / "images/val",
        dest / "labels/val"
    )

    print(f"✅ Dataset ajouté depuis : {source.name}")
    print(f"   Images train ajoutées : {n_train}")
    print(f"   Images val ajoutées   : {n_val}")
    print(f"   Total train : {len(list((dest / 'images/train').glob('*')))}")
    print(f"   Total val   : {len(list((dest / 'images/val').glob('*')))}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python organiser_dataset.py chemin/dataset/ [--reset]")
        sys.exit(1)

    source = sys.argv[1]
    reset  = "--reset" in sys.argv
    organiser(source, reset=reset)