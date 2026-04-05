import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { calcBMI } from "./myFuncs.js";
import PDFDocument from "pdfkit";

const app = express();
const port = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views")); // ← explícito
app.use(express.static(path.join(__dirname, "public"))); // ← antes de tudo
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.render("index", { result: null, error: null });
});

// POST - Calculate and show result in EJS
app.post("/calculate", (req, res) => {
  const weight = parseFloat(req.body.weight);
  const height = parseFloat(req.body.height);

  if (isNaN(weight) || isNaN(height) || weight <= 0 || height <= 0) {
    return res.render("index", {
      result: null,
      error: "Please enter valid positive values.",
    });
  }

  const result = calcBMI(weight, height);
  res.render("index", { result: { ...result, weight, height }, error: null });
});

app.post("/generate-pdf", (req, res) => {
  const weight = parseFloat(req.body.weight);
  const height = parseFloat(req.body.height);

  if (isNaN(weight) || isNaN(height) || weight <= 0 || height <= 0) {
    return res.status(400).send("Invalid data");
  }

  const { bmi, category, advice } = calcBMI(weight, height);
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Build PDF
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="bmi-report.pdf"');
  doc.pipe(res);

  // ── Header band ──────────────────────────────────────
  doc.rect(0, 0, 595, 110).fill("#1e293b");
  doc
    .fontSize(28)
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .text("Body Mass Index Report", 50, 35);
  doc
    .fontSize(11)
    .fillColor("#94a3b8")
    .font("Helvetica")
    .text(`Generated on ${dateStr} at ${timeStr}`, 50, 75);

  // ── Section: Measurements ─────────────────────────────
  doc.moveDown(3);
  doc
    .fontSize(14)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text("Patient Measurements", 50, 140);
  doc
    .moveTo(50, 158)
    .lineTo(545, 158)
    .strokeColor("#e2e8f0")
    .lineWidth(1)
    .stroke();

  const card = (label, value, x, y) => {
    doc.rect(x, y, 220, 60).fillColor("#f8fafc").fill();
    doc.rect(x, y, 220, 60).strokeColor("#e2e8f0").lineWidth(1).stroke();
    doc
      .fontSize(10)
      .fillColor("#64748b")
      .font("Helvetica")
      .text(label, x + 15, y + 12);
    doc
      .fontSize(22)
      .fillColor("#1e293b")
      .font("Helvetica-Bold")
      .text(value, x + 15, y + 28);
  };

  card("WEIGHT", `${weight} kg`, 50, 168);
  card("HEIGHT", `${height} cm`, 285, 168);

  // ── BMI Result ────────────────────────────────────────
  doc
    .fontSize(14)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text("BMI Result", 50, 265);
  doc
    .moveTo(50, 283)
    .lineTo(545, 283)
    .strokeColor("#e2e8f0")
    .lineWidth(1)
    .stroke();

  // Big BMI value
  doc.rect(50, 293, 495, 90).fillColor("#f8fafc").fill();
  doc.rect(50, 293, 495, 90).strokeColor("#e2e8f0").lineWidth(1).stroke();
  doc
    .fontSize(52)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text(bmi, 70, 305);
  doc
    .fontSize(13)
    .fillColor("#64748b")
    .font("Helvetica")
    .text("kg/m²", 70, 365);

  // Category badge
  const badgeColors = {
    Underweight: "#dbeafe",
    "Normal weight": "#dcfce7",
    Overweight: "#fef9c3",
    Obese: "#fee2e2",
  };
  const textColors = {
    Underweight: "#1d4ed8",
    "Normal weight": "#15803d",
    Overweight: "#b45309",
    Obese: "#b91c1c",
  };
  doc.rect(300, 308, 220, 36).fillColor(badgeColors[category]).fill();
  doc
    .fontSize(16)
    .fillColor(textColors[category])
    .font("Helvetica-Bold")
    .text(category, 300, 316, { width: 220, align: "center" });

  // ── BMI Scale bar ─────────────────────────────────────
  doc
    .fontSize(14)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text("BMI Scale", 50, 415);
  doc
    .moveTo(50, 433)
    .lineTo(545, 433)
    .strokeColor("#e2e8f0")
    .lineWidth(1)
    .stroke();

  const barY = 445;
  const segments = [
    { label: "Underweight", range: "< 18.5", color: "#93c5fd", w: 100 },
    { label: "Normal", range: "18.5–24.9", color: "#86efac", w: 125 },
    { label: "Overweight", range: "25–29.9", color: "#fde047", w: 125 },
    { label: "Obese", range: "≥ 30", color: "#fca5a5", w: 145 },
  ];
  let sx = 50;
  segments.forEach((seg) => {
    doc.rect(sx, barY, seg.w, 22).fillColor(seg.color).fill();
    doc
      .fontSize(7.5)
      .fillColor("#374151")
      .font("Helvetica")
      .text(seg.label, sx, barY + 26, { width: seg.w, align: "center" })
      .text(seg.range, sx, barY + 36, { width: seg.w, align: "center" });
    sx += seg.w;
  });

  // ── Advice ────────────────────────────────────────────
  doc
    .fontSize(14)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text("Health Advice", 50, 510);
  doc
    .moveTo(50, 528)
    .lineTo(545, 528)
    .strokeColor("#e2e8f0")
    .lineWidth(1)
    .stroke();

  doc.rect(50, 538, 495, 70).fillColor("#f0fdf4").fill();
  doc.rect(50, 538, 3, 70).fillColor("#22c55e").fill();
  doc
    .fontSize(11)
    .fillColor("#374151")
    .font("Helvetica")
    .text(advice, 65, 553, { width: 470, lineGap: 4 });

  // ── Disclaimer ────────────────────────────────────────
  doc.rect(0, 740, 595, 102).fill("#f8fafc");
  doc
    .moveTo(0, 740)
    .lineTo(595, 740)
    .strokeColor("#e2e8f0")
    .lineWidth(1)
    .stroke();
  doc
    .fontSize(9)
    .fillColor("#94a3b8")
    .font("Helvetica-Oblique")
    .text(
      "Disclaimer: BMI is a screening tool and does not diagnose body fatness or health. " +
        "Consult a qualified healthcare provider for a complete assessment.",
      50,
      755,
      { width: 495, align: "center" },
    );

  doc.end();
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
