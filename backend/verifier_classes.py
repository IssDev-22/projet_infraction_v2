from pathlib import Path

train_labels = Path("dataset/labels/train")
classes = {0: 0, 1: 0, 2: 0}

for f in train_labels.glob("*.txt"):
    for ligne in f.read_text().splitlines():
        if ligne.strip():
            cls = int(ligne.split()[0])
            if cls in classes:
                classes[cls] += 1

print("Annotations par classe dans train :")
print(f"  Classe 0 - NoSeatBelt    : {classes[0]}")
print(f"  Classe 1 - phone         : {classes[1]}")
print(f"  Classe 2 - License_Plate : {classes[2]}")