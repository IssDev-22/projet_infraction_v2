import cv2
import easyocr

print("Chargement OCR...")

reader = easyocr.Reader(['fr', 'en'])

print("OCR chargé")

img = cv2.imread(r"C:\Users\BG\Documents\plaque.jpeg")

print("Image chargée :", img is not None)

# Réduction de taille
img = cv2.resize(img, (640, 480))

print("Début OCR...")

result = reader.readtext(
    img,
    detail=0,
    paragraph=False
)

print("RESULTAT :", result)