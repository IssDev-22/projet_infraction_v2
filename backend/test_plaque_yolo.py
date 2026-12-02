from ultralytics import YOLO
import cv2

model = YOLO("dataset/models/saferoad_yolov8.pt")

img = cv2.imread(r"C:\Users\BG\Documents\plaque.jpg")

results = model(img, conf=0.25)

for r in results:
    for box in r.boxes:
        cls_id = int(box.cls[0])
        cls_name = model.names[cls_id]

        print("Classe :", cls_name)

        x1, y1, x2, y2 = map(int, box.xyxy[0])

        plaque = img[y1:y2, x1:x2]

        cv2.imwrite("plaque_decoupee.jpg", plaque)

        print("Plaque sauvegardée")