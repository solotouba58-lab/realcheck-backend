const express = require("express");
const multer = require("multer");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  }
});

app.use(cors({
  origin: "https://es-d-20271634420261212-01a26173-9e9d-7eb8-a5bf-a133e0c96242.codepen.dev"
}));

app.get("/", (req, res) => {
  res.send("RealCheck backend is running.");
});

app.post(
  "/analyze",
  rateLimit({ windowMs: 60 * 1000, limit: 5 }),
  upload.single("file"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload an image." });
    }

    try {
      const form = new FormData();
      form.append("file", new Blob([req.file.buffer], {
        type: req.file.mimetype
      }), req.file.originalname);
      form.append("privacy", "private");
      form.append("public_receipt", "false");

      const response = await fetch("https://isgenai.com/v1/check", {
        method: "POST",
        body: form
      });

      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      res.status(502).json({ error: "The image checking service could not be reached." });
    }
  }
);

const PORT = process.env.PORT || 10000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`RealCheck running on port ${PORT}`);
});
