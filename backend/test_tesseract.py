import cv2
import pytesseract

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

img = cv2.imread("plaque_crop.jpg")

img = cv2.resize(
    img,
    None,
    fx=10,
    fy=10,
    interpolation=cv2.INTER_CUBIC
)

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

_, thresh = cv2.threshold(
    gray,
    0,
    255,
    cv2.THRESH_BINARY + cv2.THRESH_OTSU
)

text = pytesseract.image_to_string(
    thresh,
    config="--psm 6"
)

print("RESULTAT :")
print(repr(text))