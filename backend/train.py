from ultralytics import YOLO

model = YOLO('yolov8n.pt')

results = model.train(
    data='dataset/data.yaml',
    epochs=30,
    imgsz=416,
    batch=8,
    patience=5,
    device='cpu',
    project='dataset',
    name='saferoad_model',
    exist_ok=True,
)
print('Entrainement termine !')
print('Modele dans : dataset/saferoad_model/weights/best.pt')