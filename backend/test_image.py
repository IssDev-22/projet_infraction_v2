import cv2

img = cv2.imread(r"C:\Users\BG\Documents\plaque.jpeg")

print("Image chargée :", img is not None)

if img is not None:
    print("Dimensions :", img.shape)