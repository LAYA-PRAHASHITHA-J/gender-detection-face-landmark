const video = document.getElementById("video");

Promise.all([
  faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
  faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
  faceapi.nets.faceExpressionNet.loadFromUri("/models"),
  faceapi.nets.ageGenderNet.loadFromUri("/models")
]).then(startWebCam);

function startWebCam() {
  navigator.mediaDevices
    .getUserMedia({
      video: true,
      audio: false
    })
    .then(stream => {
      video.srcObject = stream;
    })
    .catch(error => {
      console.error("Error accessing webcam: ", error);
    });
}

video.addEventListener("play", () => {
  const canvas = faceapi.createCanvasFromMedia(video);
  document.body.append(canvas);

  faceapi.matchDimensions(canvas, { height: video.height, width: video.width });

  setInterval(async () => {
    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceExpressions()
      .withAgeAndGender();

    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);

    const resizedDetections = faceapi.resizeResults(detections, {
      height: video.height,
      width: video.width
    });

    faceapi.draw.drawDetections(canvas, resizedDetections);
    faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
    faceapi.draw.drawFaceExpressions(canvas, resizedDetections);

    // Count males and females
    let maleCount = 0;
    let femaleCount = 0;

    resizedDetections.forEach(detection => {
      const { gender } = detection;
      const box = detection.detection.box;
      const drawBox = new faceapi.draw.DrawBox(box, {
        label: `${Math.round(detection.age)} years old ${gender}`
      });
      drawBox.draw(canvas);

      if (gender === 'male') {
        maleCount++;
      } else if (gender === 'female') {
        femaleCount++;
      }
    });

    // Display counts
    const ctx = canvas.getContext("2d");
    ctx.font = "24px Arial";
    ctx.fillStyle = "black";
    ctx.fillText(`Males: ${maleCount}`, 10, 30);
    ctx.fillText(`Females: ${femaleCount}`, 10, 60);

  }, 100);

});
