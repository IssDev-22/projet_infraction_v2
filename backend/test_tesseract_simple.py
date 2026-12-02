import cv2
import pytesseract

# Adapter si nécessaire
pytesseract.pytesseract.tesseract_cmd = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe"
)

img = cv2.imread(r"C:\Users\BG\Documents\plaque.jpg")

texte = pytesseract.image_to_string(img)

print("TEXTE LU :")
print(repr(texte))