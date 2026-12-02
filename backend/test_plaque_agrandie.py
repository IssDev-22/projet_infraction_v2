

import cv2
import pytesseract

img = cv2.imread("plaque_crop.jpg")

# Agrandissement x8
img = cv2.resize(
    img,
    None,
    fx=8,
    fy=8,
    interpolation=cv2.INTER_CUBIC
)

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

text = pytesseract.image_to_string(
    gray,
    config="--psm 6"
)

print("RESULTAT :")
print(repr(text))