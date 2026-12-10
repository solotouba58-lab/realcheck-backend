
const uploadArea = document.getElementById("uploadArea");
const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const analyzeBtn = document.getElementById("analyzeBtn");
const result = document.getElementById("result");

const BACKEND_URL = "https://realcheck-backend-1.onrender.com";

let selectedImage = null;

uploadArea.addEventListener("click", () => imageInput.click());

imageInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    alert("Please upload JPG, PNG or WEBP.");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    alert("Maximum image size is 10 MB.");
    return;
  }

  selectedImage = file;
  imagePreview.src = URL.createObjectURL(file);
  imagePreview.hidden = false;
  analyzeBtn.disabled = false;
  result.innerHTML = "";

  uploadArea.querySelector("h3").textContent = "Image uploaded!";
  uploadArea.querySelector("p").textContent = file.name;
});

function showResult(data) {
  const verdict = data.verdict || {};
  const evidence = data.evidence || [];

  const aiSignal = evidence.find(item =>
    item.class === "probabilistic_detector" &&
    item.details?.type_keys?.includes("ai_generated")
  );

  const score = aiSignal
    ? Math.round((aiSignal.details.score || 0) * 100)
    : null;

  const code = verdict.code || "ORIGIN_UNRESOLVED";

  let label = "Uncertain";
  let color = "#e9b65b";
  let explanation = "We couldn't determine the image's origin reliably.";

  if (code === "AI_GENERATED" || code === "LIKELY_AI") {
    label = "Likely AI";
    color = "#ff7777";
    explanation = "Our checks found signals associated with AI-generated imagery.";
  } else if (code === "HUMAN_CREATED" || code === "LIKELY_HUMAN") {
    label = "Likely Human";
    color = "#69d6a0";
    explanation = "Our checks found signals consistent with human-created imagery.";
  }

  const evidenceHTML = evidence.length
    ? evidence.map(item => `
        <div class="evidence-item">
          <span>${item.outcome === "detected" ? "Signal detected" : "No signal detected"}</span>
          <p>${escapeHTML(item.summary || "Additional image analysis")}</p>
        </div>
      `).join("")
    : `<p>No additional evidence was returned.</p>`;

  result.innerHTML = `
    <div style="
      margin-top:25px;
      padding:25px;
      background:#111b2d;
      border:1px solid #283957;
      border-radius:18px;
      color:#f4f6ff;
    ">
      <p style="color:#9aa8c0;font-size:11px;letter-spacing:2px;">
        REALCHECK ANALYSIS
      </p>

      <h2 style="font-size:32px;margin:12px 0;color:${color};">
        ${label}
      </h2>

      <p style="color:#aab6cb;line-height:1.6;">
        ${escapeHTML(explanation)}
      </p>

      ${score !== null ? `
        <div style="margin-top:25px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
            <strong>AI detector score</strong>
            <strong>${score}%</strong>
          </div>
          <div style="height:8px;background:#283957;border-radius:20px;overflow:hidden;">
            <div style="height:100%;width:${score}%;background:${color};border-radius:20px;"></div>
          </div>
          <p style="font-size:11px;color:#8291aa;margin-top:8px;">
            Detector score, not the probability that the image is AI-generated.
          </p>
        </div>
      ` : ""}

      <div style="margin-top:25px;">
        <h3 style="margin-bottom:15px;">Evidence</h3>
        ${evidenceHTML}
      </div>

      <p style="
        margin-top:22px;
        padding-top:18px;
        border-top:1px solid #283957;
        color:#8291aa;
        font-size:11px;
        line-height:1.6;
      ">
        ${escapeHTML(verdict.summary || "This is an automated estimate, not proof of an image's origin.")}
        AI detection can make mistakes. Do not rely on this result alone.
      </p>
    </div>
  `;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

analyzeBtn.addEventListener("click", async () => {
  if (!selectedImage) return;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "ANALYSING...";
  result.textContent = "Checking your image...";

  try {
    const formData = new FormData();
    formData.append("file", selectedImage);

    const response = await fetch(`${BACKEND_URL}/analyze`, {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Analysis failed.");
    }

    showResult(data);

  } catch (error) {
    result.textContent = "Scan failed: " + error.message;
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "ANALYZE IMAGE →";
  }
});
