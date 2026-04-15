const video = document.getElementById("video");
const canvas = document.getElementById("overlay");
const emotionText = document.getElementById("emotion");
const adviceText = document.getElementById("advice");
const toggleBtn = document.getElementById("toggleCamera");
const ctx = canvas.getContext("2d");

let stream = null;
let cameraOn = false;
let isModelLoaded = false;
let isDetecting = false;
let lastEmotion = "";

// Load AI models
async function loadModels() {
    emotionText.innerText = "Đang tải AI models...";

    try {
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(
                "https://cdn.jsdelivr.net/gh/cgarciagl/face-api.js/weights"
            ),
            faceapi.nets.faceExpressionNet.loadFromUri(
                "https://cdn.jsdelivr.net/gh/cgarciagl/face-api.js/weights"
            )
        ]);

        isModelLoaded = true;
        emotionText.innerText = "AI sẵn sàng 🤖";
        adviceText.innerText = "Nhấn nút để bật camera";
    } catch (error) {
        emotionText.innerText = "Lỗi tải models";
        adviceText.innerText = error.message;
        console.error(error);
    }
}

// Nút bật tắt camera
toggleBtn.addEventListener("click", async () => {
    if (!cameraOn) {
        await startCamera();
    } else {
        stopCamera();
    }
});

// Bật camera
async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: 640,
                height: 480,
                facingMode: "user"
            }
        });

        video.srcObject = stream;
        cameraOn = true;
        toggleBtn.innerText = "⏹ Tắt Camera";

        video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            if (!isDetecting) {
                isDetecting = true;
                detectFaceRealtime();
            }
        };
    } catch (error) {
        emotionText.innerText = "Không mở được camera";
        adviceText.innerText = "Hãy cho phép quyền camera";
        console.error(error);
    }
}

// Tắt camera
function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }

    cameraOn = false;
    isDetecting = false;
    toggleBtn.innerText = "📷 Bật Camera";

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    emotionText.innerText = "Camera đã tắt";
    adviceText.innerText = "";
    lastEmotion = "";
}

// Detect realtime siêu nhanh
async function detectFaceRealtime() {
    if (!cameraOn || !isModelLoaded || !isDetecting) return;

    try {
        const detection = await faceapi
            .detectSingleFace(
                video,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 160,
                    scoreThreshold: 0.25
                })
            )
            .withFaceExpressions();

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detection) {
            const box = detection.detection.box;

            // Vẽ khung mặt
            ctx.lineWidth = 3;
            ctx.strokeStyle = "lime";
            ctx.strokeRect(
                box.x,
                box.y,
                box.width,
                box.height
            );

            // Lấy cảm xúc mạnh nhất
            const expressions = detection.expressions;

            const emotion = Object.keys(expressions).reduce((a, b) =>
                expressions[a] > expressions[b] ? a : b
            );

            showEmotionFast(emotion);
        } else {
            emotionText.innerText = "Không thấy khuôn mặt";
            adviceText.innerText =
                "Hãy nhìn thẳng vào camera 💡";
            lastEmotion = "";
        }
    } catch (error) {
        console.error(error);
    }

    requestAnimationFrame(detectFaceRealtime);
}

// Hiển thị cảm xúc nhanh
function showEmotionFast(emotion) {
    if (emotion === lastEmotion) return;

    lastEmotion = emotion;

    switch (emotion) {
        case "happy":
            emotionText.innerText = "Đang cười 😄";
            adviceText.innerText =
                "Bạn đang rất vui! Hãy giữ nụ cười này ✨";
            break;

        case "sad":
            emotionText.innerText = "Đang buồn 😢";
            adviceText.innerText =
                "Hãy nghỉ ngơi và thư giãn một chút 💙";
            break;

        case "angry":
            emotionText.innerText = "Đang căng thẳng 😠";
            adviceText.innerText =
                "Hít thở sâu và bình tĩnh lại 🌿";
            break;

        case "surprised":
            emotionText.innerText = "Ngạc nhiên 😲";
            adviceText.innerText =
                "Có điều gì thú vị vừa xảy ra sao?";
            break;

        default:
            emotionText.innerText = "Bình thường 😐";
            adviceText.innerText =
                "Tâm trạng của bạn đang ổn định 👍";
    }
}

// Chạy
loadModels();