import cv2

img = cv2.imread("plaque_crop.jpg")

print("Dimensions :", img.shape)

cv2.imshow("Plaque", img)
cv2.waitKey(0)
cv2.destroyAllWindows()