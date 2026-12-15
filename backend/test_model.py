
from services.prediction_service import predict_xray

image1 = r"C:\Users\admin\Downloads\x ray.jpg"
image2 = r"C:\Users\admin\Downloads\xray2.jpg"

print("\n--- IMAGE 1 PREDICTIONS ---")
result1 = predict_xray(image1)
for name, score in result1.items():
    print(name, score)

print("\n--- IMAGE 2 PREDICTIONS ---")
result2 = predict_xray(image2)
for name, score in result2.items():
    print(name, score)
