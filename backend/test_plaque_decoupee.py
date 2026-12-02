import cv2
import pytesseract

img = cv2.imread("plaque_crop.jpg")

print("Dimensions :", img.shape)

# Agrandissement x5
img = cv2.resize(img, None, fx=5, fy=5)

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

cv2.imwrite("plaque_zoom.jpg", gray)

texte = pytesseract.image_to_string(
    gray,
    config='--psm 7'
)

print("RESULTAT :")
print(repr(texte))