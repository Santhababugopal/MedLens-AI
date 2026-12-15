
import requests

url = "http://127.0.0.1:5000/api/upload"

image_path = input("Enter the full path of your chest X-ray image: ")

try:
    with open(image_path, "rb") as image:
        response = requests.post(
            url,
            files={
                "image": (
                    "chest_xray.jpg",
                    image,
                    "image/jpeg"
                )
            }
        )

    print("Status Code:", response.status_code)
    print("Server Response:", response.json())

except FileNotFoundError:
    print("Error: Image file not found.")

except requests.exceptions.ConnectionError:
    print("Error: Flask server is not running.")
