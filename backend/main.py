from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import cv2
import numpy as np
import io
from ultralytics import YOLO
from textblob import TextBlob
from googletrans import Translator
from langdetect import detect


app = FastAPI()

translator = Translator()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Load license plate model
model = YOLO("yolov8n-license-plate.pt")

@app.post("/upload")
async def upload_image(
    file: UploadFile = File(...),
    hide: bool = Form(True)
):
    image_bytes = await file.read()
    img = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)

    results = model(img)

    if hide:
        for r in results:
            if r.boxes is None:
                continue

            for box, cls in zip(r.boxes.xyxy, r.boxes.cls):
                if int(cls) == 0:  # license plate
                    x1, y1, x2, y2 = map(int, box)
                    roi = img[y1:y2, x1:x2]
                    if roi.size > 0:
                        roi = cv2.GaussianBlur(roi, (31, 31), 0)
                        img[y1:y2, x1:x2] = roi

    _, buffer = cv2.imencode(".jpg", img)
    return StreamingResponse(io.BytesIO(buffer.tobytes()), media_type="image/jpeg")

# ===============================
# NLP COMMENT MODERATION  ✅ ADD HERE
# ===============================

BAD_WORDS = [
    "fuck", "shit", "bitch", "asshole",
    "bastard", "idiot", "stupid"
]

@app.post("/check_comment")
def check_comment(comment: str = Form(...)):
    original_text = comment.strip()

    try:
        lang = detect(original_text)
    except:
        lang = "en"

    # 🔹 Translate to English if needed
    if lang != "en":
        translated = translator.translate(original_text, dest="en")
        text = translated.text.lower()
    else:
        text = original_text.lower()

    # 🔹 Vulgar word filtering
    for word in BAD_WORDS:
        if word in text:
            return {
                "status": "blocked",
                "reason": "Vulgar language detected",
                "language": lang
            }

    # 🔹 Sentiment Analysis
    blob = TextBlob(text)
    polarity = blob.sentiment.polarity

    if polarity > 0.2:
        sentiment = "positive"
    elif polarity < -0.2:
        sentiment = "negative"
    else:
        sentiment = "neutral"

    return {
        "status": "allowed",
        "sentiment": sentiment,
        "language": lang
    }
