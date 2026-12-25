
import { useEffect, useState } from "react";
import "./App.css";

const DASHBOARD_METRICS_KEY = "medlens-ai-dashboard-metrics";
const SCAN_HISTORY_KEY = "medlens-ai-scan-history";
const RISK_SCORE_THRESHOLD = 0.5;

function createPatientId(scanId) {
  return scanId.replace(/^XRAY-/, "PAT-");
}

function loadDashboardMetrics() {
  const savedMetrics = window.localStorage.getItem(DASHBOARD_METRICS_KEY);

  if (!savedMetrics) {
    return {
      totalScans: 0,
      aiScores: 0,
      analysesCompleted: 0,
      reportsGenerated: 0,
    };
  }

  try {
    const metrics = JSON.parse(savedMetrics);
    return {
      totalScans:
        Number.isSafeInteger(metrics.totalScans) && metrics.totalScans >= 0
          ? metrics.totalScans
          : 0,
      aiScores:
        Number.isSafeInteger(metrics.aiScores) && metrics.aiScores >= 0
          ? metrics.aiScores
          : 0,
      analysesCompleted:
        Number.isSafeInteger(metrics.analysesCompleted) &&
        metrics.analysesCompleted >= 0
          ? metrics.analysesCompleted
          : 0,
      reportsGenerated:
        Number.isSafeInteger(metrics.reportsGenerated) &&
        metrics.reportsGenerated >= 0
          ? metrics.reportsGenerated
          : 0,
    };
  } catch (error) {
    console.error("Could not read saved dashboard metrics:", error);
    return {
      totalScans: 0,
      aiScores: 0,
      analysesCompleted: 0,
      reportsGenerated: 0,
    };
  }
}

function loadScanHistory() {
  const savedRecords = window.localStorage.getItem(SCAN_HISTORY_KEY);

  if (!savedRecords) {
    return [];
  }

  try {
    const records = JSON.parse(savedRecords);
    if (!Array.isArray(records)) {
      throw new TypeError("Saved scan history must be an array.");
    }

    return records
      .filter(
        (record) =>
        record &&
        typeof record.id === "string" &&
        typeof record.scanId === "string" &&
        typeof record.date === "string" &&
        typeof record.finding === "string" &&
          typeof record.score === "string" &&
          typeof record.status === "string"
      )
      .map((record) => ({
        ...record,
        patientId:
          typeof record.patientId === "string" && record.patientId !== "—"
            ? record.patientId
            : createPatientId(record.scanId),
      }));
  } catch (error) {
    console.error("Could not read saved scan history:", error);
    return [];
  }
}

function createScanId() {
  return `XRAY-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
}

function AgentCard({ name, score, status, scoreLabel, icon, color }) {
  return (
    <div className="agent-card">
      <div className={`agent-icon ${color}`}>
        {icon}
      </div>

      <div className="agent-info">
        <h3>{name}</h3>
        <span>{status}</span>
      </div>

      <div className="agent-score">
        <h2>{score}</h2>
        <p>{scoreLabel}</p>
      </div>
    </div>
  );
}

function getResearchScore(predictions, label) {
  const score = predictions?.[label];

  if (typeof score !== "number" || !Number.isFinite(score)) {
    return null;
  }

  const percentage = Math.max(0, Math.min(1, score)) * 100;
  return {
    percentage,
    label: `${percentage.toFixed(1)}%`,
  };
}

const diseaseEducation = [
  {
    id: "pneumonia",
    name: "Pneumonia",
    modelLabel: "Pneumonia",
    source: "MedlinePlus",
    url: "https://medlineplus.gov/pneumonia.html",
    description:
      "An infection in one or both lungs. The air sacs can fill with fluid or pus; causes include bacteria, viruses, and fungi.",
    causes:
      "It may be caused by bacteria, viruses, or fungi. The cause affects how a clinician manages it.",
    symptoms:
      "Possible symptoms include cough, fever or chills, shortness of breath, and chest pain when breathing or coughing. Symptoms vary, and some people have milder symptoms.",
    assessment:
      "A clinician considers symptoms, medical history, examination, and imaging or other tests. A model score alone cannot diagnose pneumonia.",
    treatment:
      "Care depends on the cause and severity. A clinician may prescribe cause-specific medicine or supportive care; antibiotics only treat bacterial infections.",
  },
  {
    id: "pneumothorax",
    name: "Pneumothorax (collapsed lung)",
    modelLabel: "Pneumothorax",
    source: "MedlinePlus",
    url: "https://medlineplus.gov/ency/article/000087.htm",
    description:
      "Air collects in the space between a lung and the chest wall, which can prevent the lung from fully expanding.",
    causes:
      "It can follow a chest injury or medical procedure, occur with some lung conditions, or happen when a small air pocket on the lung leaks.",
    symptoms:
      "It can cause sudden sharp chest or shoulder pain and shortness of breath. Sudden or severe breathing difficulty or chest pain needs urgent medical assessment.",
    assessment:
      "A healthcare professional evaluates symptoms and may use a chest X-ray or other tests to determine whether a pneumothorax is present and how serious it is.",
    treatment:
      "Management depends on size, cause, and symptoms. Clinicians may monitor a small pneumothorax or use procedures to remove air when needed.",
  },
  {
    id: "cardiomegaly",
    name: "Cardiomegaly (enlarged heart)",
    modelLabel: "Cardiomegaly",
    source: "Cleveland Clinic",
    url: "https://my.clevelandclinic.org/health/diseases/21490-enlarged-heart-cardiomegaly",
    description:
      "Cardiomegaly describes a heart that appears larger than typical. It is a finding, not a diagnosis by itself, and the cause can vary.",
    causes:
      "It may be associated with conditions that make the heart work harder, such as high blood pressure, heart muscle or valve problems, or other medical conditions.",
    symptoms:
      "Some people have no symptoms. Depending on the underlying cause, symptoms can include tiredness or shortness of breath.",
    assessment:
      "A clinician interprets imaging with the person's history and may order additional heart tests to determine whether enlargement is present and what may be causing it.",
    treatment:
      "There is no single treatment for an enlarged-heart finding. Care, if needed, is directed at the underlying cause and determined by a healthcare professional.",
  },
  {
    id: "effusion",
    name: "Pleural effusion",
    modelLabel: "Effusion",
    source: "Cleveland Clinic",
    url: "https://my.clevelandclinic.org/health/diseases/17373-pleural-effusion",
    description:
      "A buildup of excess fluid between the thin layers of tissue surrounding the lungs. The possible causes are varied.",
    causes:
      "Possible causes include heart, liver, or kidney conditions, infections such as pneumonia, and other illnesses. Testing is needed to investigate the cause.",
    symptoms:
      "Some people have no symptoms. Others may have shortness of breath or chest discomfort that worsens with deep breathing or coughing.",
    assessment:
      "A clinician determines whether fluid is present and evaluates its cause using the person's symptoms, examination, imaging, and any needed tests.",
    treatment:
      "Management depends on the cause and symptoms. A clinician may treat the underlying condition and, in some cases, drain fluid.",
  },
];

function getTopResearchFinding(predictions) {
  return diseaseEducation
    .map((finding) => ({
      ...finding,
      score: getResearchScore(predictions, finding.modelLabel),
    }))
    .filter((finding) => finding.score !== null)
    .sort((first, second) => second.score.percentage - first.score.percentage)[0] ?? null;
}

function App() {
const [scanRecords, setScanRecords] = useState(loadScanHistory);
const [showIntro, setShowIntro] = useState(true);
const [page, setPage] = useState("Dashboard");
const [image, setImage] = useState(null);
const [selectedFile, setSelectedFile] = useState(null);
const [analyzed, setAnalyzed] = useState(false);
const [loading, setLoading] = useState(false);
const [historySearch, setHistorySearch] = useState("");
const [predictions, setPredictions] = useState(null);
const [explanation, setExplanation] = useState(null);
const [explanationError, setExplanationError] = useState("");
const [error, setError] = useState("");
const [dashboardMetrics, setDashboardMetrics] = useState(loadDashboardMetrics);
const [currentScanId, setCurrentScanId] = useState(null);
const [reportScanId, setReportScanId] = useState(null);

  useEffect(() => {
    window.localStorage.setItem(
      DASHBOARD_METRICS_KEY,
      JSON.stringify(dashboardMetrics)
    );
  }, [dashboardMetrics]);

  useEffect(() => {
    window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(scanRecords));
  }, [scanRecords]);

  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "X-ray Analysis", icon: "◉" },
    { name: "Explainable AI", icon: "✧" },
    { name: "Clinical Report", icon: "▤" },
    { name: "Scan History", icon: "◷" },
  ];

  const researchScores = {
    pneumonia: getResearchScore(predictions, "Pneumonia"),
    pneumothorax: getResearchScore(predictions, "Pneumothorax"),
    cardiomegaly: getResearchScore(predictions, "Cardiomegaly"),
    effusion: getResearchScore(predictions, "Effusion"),
  };
  const topResearchFinding = getTopResearchFinding(predictions);
  const topResearchAgent = topResearchFinding?.id;
  const topResearchScore = topResearchFinding?.score ?? null;
  const currentScanRecord = scanRecords.find(
    (record) => record.id === (reportScanId ?? currentScanId)
  );
  const analysisActivity = {
    status: loading
      ? "In progress"
      : predictions
        ? "Completed"
        : error
          ? "Failed"
          : selectedFile
            ? "Ready"
            : "Waiting",
    description: loading
      ? "Analyzing the uploaded X-ray"
      : predictions
        ? "Model analysis completed for this scan"
        : error
          ? "Analysis failed; retry when ready"
          : selectedFile
            ? "X-ray uploaded; ready to analyze"
            : "Upload an X-ray to begin",
  };
  const explanationActivity = {
    status: loading
      ? "In progress"
      : explanation
        ? "Completed"
        : explanationError || predictions
          ? "Unavailable"
          : "Waiting",
    description: loading
      ? "Generating a scan-specific Grad-CAM map"
      : explanation
        ? `Grad-CAM generated for ${explanation.label}`
        : explanationError || predictions
          ? "A scan-specific explanation was not returned"
          : "Available after a successful analysis",
  };
  const reportActivity = {
    status: predictions ? "Completed" : "Waiting",
    description: predictions
      ? "Report populated with this scan's model scores"
      : "Report is populated after a successful analysis",
  };
  const filteredScanRecords = scanRecords.filter((record) =>
    `${record.patientId ?? ""} ${record.scanId} ${record.finding}`
      .toLowerCase()
      .includes(historySearch.toLowerCase())
  );

  function enterWorkspace() {
    setShowIntro(false);
  }

  function uploadImage(e) {
  const file = e.target.files[0];

  if (file) {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      alert("Please upload JPG or PNG images only.");
      return;
    }

    setSelectedFile(file);
    setImage(URL.createObjectURL(file));
    setAnalyzed(false);
    setPredictions(null);
    setExplanation(null);
    setExplanationError("");
    setError("");
    setDashboardMetrics((metrics) => ({
      ...metrics,
      totalScans: metrics.totalScans + 1,
    }));
    const scanId = createScanId();
    setCurrentScanId(scanId);
    setReportScanId(null);
    setScanRecords((records) => [
      {
        id: scanId,
        scanId,
        patientId: createPatientId(scanId),
        date: new Date().toLocaleString(),
        finding: "Waiting for analysis",
        score: "—",
        status: "Uploaded",
        predictions: null,
      },
      ...records,
    ]);
    e.target.value = "";
  }
}

function navigateToPage(nextPage) {
  if (
    ["Explainable AI", "Clinical Report"].includes(nextPage) &&
    !predictions &&
    !currentScanId
  ) {
    const latestCompletedRecord = scanRecords.find(
      (record) => record.predictions
    );

    if (latestCompletedRecord) {
      setReportScanId(latestCompletedRecord.id);
      setImage(null);
      setSelectedFile(null);
      setPredictions(latestCompletedRecord.predictions);
      setExplanation(null);
      setExplanationError("");
      setAnalyzed(true);
      setError("");
    }
  }

  setPage(nextPage);
}

async function analyzeImage() {
  if (!selectedFile) {
    alert("Please upload a chest X-ray first.");
    return;
  }

  setPage("X-ray Analysis");
  setLoading(true);
  setError("");
  setAnalyzed(false);
  setPredictions(null);
  setExplanation(null);
  setExplanationError("");

  try {
    const formData = new FormData();
    formData.append("image", selectedFile);

    const response = await fetch("http://127.0.0.1:5000/api/predict", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI analysis failed");
    }

    if (
      !data.predictions ||
      typeof data.predictions !== "object" ||
      Array.isArray(data.predictions) ||
      Object.keys(data.predictions).length === 0
    ) {
      throw new Error("The AI service returned no model scores.");
    }

    console.log("Real AI response:", data);

    setPredictions(data.predictions);
    setAnalyzed(true);
    if (
      typeof data.explanation_image === "string" &&
      typeof data.explanation_label === "string"
    ) {
      setExplanation({
        image: data.explanation_image,
        label: data.explanation_label,
      });
    } else {
      setExplanationError(
        data.explanation_error ||
          "The backend did not return a scan-specific Grad-CAM map. Restart the backend and analyze this image again."
      );
    }
    const topFinding = getTopResearchFinding(data.predictions);
    setScanRecords((records) =>
      records.map((record) =>
        record.id === currentScanId
          ? {
              ...record,
              finding: topFinding?.name ?? "Model scores returned",
              score: topFinding?.score.label ?? "—",
              status: "Completed",
              predictions: data.predictions,
            }
          : record
      )
    );
    setDashboardMetrics((metrics) => ({
      ...metrics,
      aiScores: metrics.aiScores + Object.keys(data.predictions).length,
      analysesCompleted: metrics.analysesCompleted + 1,
      reportsGenerated: metrics.reportsGenerated + 1,
    }));
  } catch (err) {
    console.error("Analysis error:", err);
    setError(
      err instanceof TypeError && /Failed to fetch/i.test(err.message)
        ? "Cannot reach the AI backend at http://127.0.0.1:5000. Start the backend and keep its terminal running, then retry."
        : err.message || "AI analysis failed."
    );
    setScanRecords((records) =>
      records.map((record) =>
        record.id === currentScanId
          ? { ...record, status: "Analysis failed" }
          : record
      )
    );
  } finally {
    setLoading(false);
  }
}

function deleteScanRecord(record) {
  const confirmed = window.confirm(
    `Delete scan ${record.scanId} from this browser's history?`
  );
  if (!confirmed) {
    return;
  }

  const scoreCount =
    record.predictions && typeof record.predictions === "object"
      ? Object.keys(record.predictions).length
      : 0;
  const hasAnalysis = Boolean(record.predictions);

  setScanRecords((records) =>
    records.filter((savedRecord) => savedRecord.id !== record.id)
  );
  setDashboardMetrics((metrics) => ({
    ...metrics,
    totalScans: Math.max(0, metrics.totalScans - 1),
    aiScores: Math.max(0, metrics.aiScores - scoreCount),
    analysesCompleted: Math.max(
      0,
      metrics.analysesCompleted - (hasAnalysis ? 1 : 0)
    ),
    reportsGenerated: Math.max(
      0,
      metrics.reportsGenerated - (hasAnalysis ? 1 : 0)
    ),
  }));

  if (currentScanId === record.id) {
    setCurrentScanId(null);
    setSelectedFile(null);
    setImage(null);
    setPredictions(null);
    setAnalyzed(false);
    setExplanation(null);
    setExplanationError("");
    setError("");
  }

  if (reportScanId === record.id) {
    setReportScanId(null);
    setPredictions(null);
    setAnalyzed(false);
    setError("");
  }
}

async function downloadAiReport() {
  if (!predictions) {
    return;
  }

  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = 20;

  function ensureSpace(height) {
    if (cursorY + height > pageHeight - margin - 8) {
      document.addPage();
      cursorY = margin;
    }
  }

  function addSectionTitle(title) {
    ensureSpace(14);
    document.setFont("helvetica", "bold");
    document.setFontSize(13);
    document.setTextColor(49, 46, 129);
    document.text(title, margin, cursorY);
    cursorY += 4;
    document.setDrawColor(203, 213, 225);
    document.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 7;
  }

  function addParagraph(label, content) {
    const labelLines = document.splitTextToSize(label, contentWidth);
    const contentLines = document.splitTextToSize(content, contentWidth);
    ensureSpace((labelLines.length + contentLines.length) * 5 + 4);

    document.setFont("helvetica", "bold");
    document.setFontSize(9);
    document.setTextColor(51, 65, 85);
    document.text(labelLines, margin, cursorY);
    cursorY += labelLines.length * 4.5;

    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(71, 85, 105);
    document.text(contentLines, margin, cursorY);
    cursorY += contentLines.length * 4.5 + 3;
  }

  document.setFillColor(55, 48, 163);
  document.rect(0, 0, pageWidth, 32, "F");
  document.setFont("helvetica", "bold");
  document.setFontSize(18);
  document.setTextColor(255, 255, 255);
  document.text("MedLens AI", margin, 14);
  document.setFontSize(11);
  document.text("AI Research Report", margin, 23);
  cursorY = 43;

  addParagraph("Patient ID", currentScanRecord?.patientId ?? "Not assigned");
  addParagraph("Scan ID", currentScanRecord?.scanId ?? "No scan selected");
  addParagraph("Scan date", currentScanRecord?.date ?? "Unavailable");

  addSectionTitle("Model output summary");
  addParagraph(
    "Highest score among the four tracked categories",
    topResearchFinding
      ? `${topResearchFinding.name} (${topResearchScore.label})`
      : "Unavailable"
  );
  addParagraph(
    "Important interpretation",
    "These are research model scores, not calibrated probabilities or a diagnosis. They do not confirm or rule out disease. A qualified healthcare professional must interpret the scan with symptoms, medical history, and other tests."
  );

  addSectionTitle("All model scores");
  document.setFont("helvetica", "bold");
  document.setFontSize(9);
  document.setFillColor(238, 242, 255);
  document.rect(margin, cursorY - 4, contentWidth, 9, "F");
  document.setTextColor(49, 46, 129);
  document.text("Model category", margin + 2, cursorY + 2);
  document.text("Research score", pageWidth - margin - 2, cursorY + 2, {
    align: "right",
  });
  cursorY += 10;

  Object.entries(predictions)
    .filter(([, score]) => typeof score === "number" && Number.isFinite(score))
    .sort(([, first], [, second]) => second - first)
    .forEach(([name, score]) => {
      ensureSpace(8);
      document.setFont("helvetica", "normal");
      document.setFontSize(9);
      document.setTextColor(51, 65, 85);
      document.text(name, margin + 2, cursorY);
      document.text(
        getResearchScore({ score }, "score")?.label ?? "Unavailable",
        pageWidth - margin - 2,
        cursorY,
        { align: "right" }
      );
      cursorY += 7;
    });

  addParagraph(
    "Score note",
    "Scores are displayed as percentages for readability. They are model outputs and must not be interpreted as disease probabilities."
  );

  addSectionTitle("Detailed condition information");
  addParagraph(
    "Scope",
    "The following is general educational information about the four categories tracked by this prototype. It is not a diagnosis for this scan."
  );

  diseaseEducation.forEach((finding) => {
    const score = researchScores[finding.id];
    addSectionTitle(
      `${finding.name}${score ? ` - ${score.label} model score` : ""}`
    );
    addParagraph("Overview", finding.description);
    addParagraph("Possible causes", finding.causes);
    addParagraph("Possible symptoms", finding.symptoms);
    addParagraph("Clinical assessment", finding.assessment);
    addParagraph("General care", finding.treatment);

    ensureSpace(8);
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(49, 46, 129);
    const sourceText = `Source: ${finding.source}`;
    document.text(sourceText, margin, cursorY);
    document.link(
      margin,
      cursorY - 3.5,
      document.getTextWidth(sourceText),
      5,
      { url: finding.url }
    );
    cursorY += 8;
  });

  addSectionTitle("Scan-specific visual attribution");
  if (explanation) {
    addParagraph("Target category", `${explanation.label} model output`);
    ensureSpace(105);
    document.addImage(explanation.image, "PNG", margin, cursorY, 90, 90);
    cursorY += 95;
    addParagraph(
      "Interpretation",
      "Grad-CAM highlights coarse image regions that influenced this model output. It is not a lesion outline, a diagnosis, or a substitute for clinical interpretation."
    );
  } else {
    addParagraph(
      "Visualization",
      "No scan-specific Grad-CAM image was available when this report was generated."
    );
  }

  addSectionTitle("Medical disclaimer");
  addParagraph(
    "Research prototype",
    "This report is for educational use only. The AI output cannot confirm or rule out disease and must not guide treatment decisions. Seek urgent medical care for sudden severe chest pain or difficulty breathing."
  );

  const pageCount = document.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    document.setPage(pageNumber);
    document.setFont("helvetica", "normal");
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text(
      `Page ${pageNumber} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: "right" }
    );
  }

  const safeScanId = (currentScanRecord?.scanId ?? "scan").replace(
    /[^A-Z0-9_-]/gi,
    "_"
  );
  document.save(`MedLens-AI-Report-${safeScanId}.pdf`);
}

  return (
    <div className={`app ${showIntro ? "app-intro-active" : "app-intro-complete"}`}>
      {showIntro && (
        <section
          className="intro-screen"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intro-title"
        >
          <div className="intro-aura" aria-hidden="true" />
          <div className="intro-grid" aria-hidden="true" />
          <div className="intro-particles" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} style={{ "--particle-index": index }} />
            ))}
          </div>
          <div className="intro-orbit intro-orbit-outer" aria-hidden="true" />
          <div className="intro-orbit intro-orbit-inner" aria-hidden="true" />
          <div className="intro-xray-card intro-xray-card-left" aria-hidden="true">
            <div className="intro-xray-heading">
              <span>MEDLENS / XR-01</span>
              <span className="intro-xray-dot" />
            </div>
            <div className="intro-xray-visual">
              <img src="/chest-xray-illustration.svg" alt="" />
              <span className="intro-xray-target" />
            </div>
            <div className="intro-xray-caption">ILLUSTRATIVE CHEST SCAN</div>
          </div>
          <div className="intro-xray-card intro-xray-card-right" aria-hidden="true">
            <div className="intro-xray-heading">
              <span>MEDLENS / AI-02</span>
              <span className="intro-xray-dot" />
            </div>
            <div className="intro-xray-visual">
              <img src="/lung-ai-heatmap.svg" alt="" />
              <span className="intro-xray-target" />
            </div>
            <div className="intro-xray-caption">ILLUSTRATIVE AI HEATMAP</div>
          </div>

          <div className="intro-content">
            <span className="intro-scan-beam" aria-hidden="true" />
            <img
              className="intro-logo"
              src="/medlens-ai-logo.png"
              alt="MedLens AI chest X-ray analysis"
            />
            <p className="intro-kicker">MEDLENS AI <span>•</span> IMAGING RESEARCH</p>
            <h1 id="intro-title">A clearer view<br />starts here.</h1>
            <p className="intro-description">
              Your explainable chest X-ray research workspace.
            </p>
            <div className="intro-signal" aria-hidden="true">
              {Array.from({ length: 24 }, (_, index) => (
                <span key={index} style={{ "--bar-index": index }} />
              ))}
            </div>
            <div className="intro-loading">
              <span>Your workspace is ready</span>
              <span className="intro-loading-dots">READY</span>
            </div>
            <div className="intro-progress" aria-hidden="true">
              <span />
            </div>
            <div className="intro-actions">
              <button
                className="intro-skip-button"
                onClick={enterWorkspace}
              >
                Let's analysis <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
          <span className="intro-corner intro-corner-top" aria-hidden="true" />
          <span className="intro-corner intro-corner-bottom" aria-hidden="true" />
        </section>
      )}
      <aside className="sidebar">
        <div className="logo">
          <picture className="logo-picture">
            <source media="(max-width: 700px)" srcSet="/medlens-logo.svg" />
            <img
              className="logo-image"
              src="/medlens-ai-logo.png"
              alt="MedLens AI chest X-ray analysis logo"
            />
          </picture>
        </div>

        <p className="menu-title">MAIN MENU</p>

        {menu.map((item) => (
          <button
            key={item.name}
            className={`menu-item ${page === item.name ? "active" : ""}`}
            onClick={() => navigateToPage(item.name)}
          >
            <span>{item.icon}</span>
            {item.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="online-status">
            <span className="green-dot"></span>
            Prototype System
          </div>
          <p>MedLens AI v1.0</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / {page}</p>
            <h2>{page}</h2>
          </div>

          <div className="profile">
            <div className="profile-icon">DR</div>
            <div>
              <strong>Medical Researcher</strong>
              <span>Research Workspace</span>
            </div>
          </div>
        </header>

        <div className="page-content" key={page}>
        {page === "Dashboard" && (
          <>
            <section className="welcome">
              <div>
                <span className="tag">AI-POWERED RADIOLOGY</span>
                <h1>Welcome to MedLens AI</h1>
                <p>
                  Explainable chest X-ray analysis using a
                  multi-agent artificial intelligence framework.
                </p>
                <button
                  className="primary-btn"
                  onClick={() => setPage("X-ray Analysis")}
                >
                  + Analyze New X-ray
                </button>
              </div>
              <div className="welcome-icon">🩻</div>
            </section>

            <section className="stats">
              <Stat
                title="Total Scans"
                value={dashboardMetrics.totalScans}
                icon="▤"
                color="blue"
              />
              <Stat
                title="AI Scores"
                value={dashboardMetrics.aiScores}
                icon="✧"
                color="purple"
              />
              <Stat
                title="Reports Generated"
                value={dashboardMetrics.reportsGenerated}
                icon="▧"
                color="green"
              />
              <Stat title="System Status" value="Active" icon="●" color="orange" />
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Start X-ray Analysis</h3>
                    <p>Upload a chest X-ray to begin</p>
                  </div>
                  <span className="panel-icon">＋</span>
                </div>

                <div className="upload-box">
                  {image ? (
                    <img src={image} alt="Uploaded X-ray" className="preview" />
                  ) : (
                    <>
                      <div className="upload-icon">☁</div>
                      <h3>Upload Chest X-ray</h3>
                      <p>Choose an image from your computer</p>
                    </>
                  )}

                  <label className="upload-btn">
                    Browse Image
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={uploadImage}
                    />
                  </label>

                  <small>Supported formats: JPG, JPEG, PNG</small>
                </div>

                <button
                  className="primary-btn"
                  disabled={!selectedFile || loading}
                  onClick={analyzeImage}
                >
                  {loading ? "AI Model Analyzing..." : "Run Real AI Analysis →"}
                </button>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Activity</h3>
                    <p>Latest workspace activity</p>
                  </div>
                </div>

                <div className="activity">
                  <span className="activity-icon blue-bg">🩻</span>
                  <div>
                    <strong>Chest X-ray Analysis</strong>
                    <p>{analysisActivity.description}</p>
                  </div>
                  <span
                    className={`status ${
                      analysisActivity.status === "In progress"
                        ? "status-progress"
                        : analysisActivity.status === "Failed"
                          ? "status-error"
                          : analysisActivity.status === "Waiting"
                            ? "status-pending"
                            : ""
                    }`}
                  >
                    {analysisActivity.status}
                  </span>
                </div>

                <div className="activity">
                  <span className="activity-icon purple-bg">✧</span>
                  <div>
                    <strong>AI Explanation</strong>
                    <p>{explanationActivity.description}</p>
                  </div>
                  <span
                    className={`status ${
                      explanationActivity.status === "In progress"
                        ? "status-progress"
                        : explanationActivity.status === "Unavailable"
                          ? "status-pending"
                          : explanationActivity.status === "Waiting"
                            ? "status-pending"
                            : ""
                    }`}
                  >
                    {explanationActivity.status}
                  </span>
                </div>

                <div className="activity">
                  <span className="activity-icon green-bg">▤</span>
                  <div>
                    <strong>Clinical Report</strong>
                    <p>{reportActivity.description}</p>
                  </div>
                  <span
                    className={`status ${
                      reportActivity.status === "Waiting"
                        ? "status-pending"
                        : ""
                    }`}
                  >
                    {reportActivity.status}
                  </span>
                </div>

                <div className="notice">
                  <strong>Prototype Mode</strong>
                  <p>
                    Model scores appear after analyzing an X-ray. They are
                    research outputs, not a medical diagnosis.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}


{page === "X-ray Analysis" && (
  <section className="panel analysis-panel">
    <div className="panel-heading">
      <div>
        <h3>Chest X-ray Analysis</h3>
        <p>Upload an image to start the analysis workflow</p>
      </div>
      <span className="tag">AI ANALYSIS</span>
    </div>

    <div className="analysis-upload">
      {!image ? (
        <div className="upload-placeholder">
          <span>🩻</span>
          <h3>Upload Chest X-ray</h3>
          <p>Choose a chest X-ray image from your computer</p>
        </div>
      ) : (
        <div className="image-preview-container">
          <img
            src={image}
            alt="Uploaded Chest X-ray"
            className="preview"
          />
          <p className="image-label">X-ray image selected</p>
        </div>
      )}

      <label className="upload-btn">
        {image ? "Change X-ray Image" : "Browse X-ray Image"}
        <input
          type="file"
          accept="image/jpeg,image/png"
          onChange={uploadImage}
        />
      </label>

      {image && (
        <button
          className="remove-btn"
          onClick={() => {
            setImage(null);
            setSelectedFile(null);
            setAnalyzed(false);
            setPredictions(null);
            setExplanation(null);
            setExplanationError("");
            setError("");
          }}
        >
          Remove Image
        </button>
      )}

      <button
        className="primary-btn"
        disabled={!selectedFile || loading}
        onClick={analyzeImage}
      >
        {loading ? "AI Model Analyzing..." : "Run Real AI Analysis →"}
      </button>
    </div>

    {loading && (
      <div className="processing-box">
        <div className="loader"></div>
        <h3>MedLens AI is analyzing your image</h3>
        <p>
          DenseNet121 analysis and scan-specific Grad-CAM are in progress.
        </p>
        <div className="processing-steps">
          <span>Image Preprocessing</span>
          <span>Disease Detection Agents</span>
          <span>Explainable AI</span>
          <span>Clinical Report</span>
        </div>
      </div>
    )}

{error && (
  <div className="notice">
    <h3>Analysis Error</h3>
    <p>{error}</p>
  </div>
)}

{analyzed && predictions && (
  <>
    <div className="notice">
      <h3>Real AI Model Analysis Completed</h3>
      <p>
        Results are generated by the connected pretrained chest X-ray model.
        These are research scores, not a medical diagnosis.
      </p>
    </div>

    <Results predictions={predictions} />
  </>
)}
</section>
)}


        
{page === "Explainable AI" && (
  <section className="explain-page">
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>Multi-Agent Disease Analysis</h3>
          <p>Independent AI agents for chest X-ray assessment</p>
        </div>
        <span className="tag">EXPLAINABLE AI</span>
      </div>

      <div className="agent-grid">
        <AgentCard
          name="Pneumonia Agent"
          score={researchScores.pneumonia?.label ?? "—"}
          status={predictions ? "Current scan" : "Awaiting analysis"}
          scoreLabel={predictions ? "Research score" : "No analysis yet"}
          icon="🫁"
          color="orange"
        />

        <AgentCard
          name="Pneumothorax Agent"
          score={researchScores.pneumothorax?.label ?? "—"}
          status={predictions ? "Current scan" : "Awaiting analysis"}
          scoreLabel={predictions ? "Research score" : "No analysis yet"}
          icon="🩺"
          color="blue"
        />

        <AgentCard
          name="Cardiomegaly Agent"
          score={researchScores.cardiomegaly?.label ?? "—"}
          status={predictions ? "Current scan" : "Awaiting analysis"}
          scoreLabel={predictions ? "Research score" : "No analysis yet"}
          icon="❤️"
          color="purple"
        />

        <AgentCard
          name="Pleural Effusion Agent"
          score={researchScores.effusion?.label ?? "—"}
          status={predictions ? "Current scan" : "Awaiting analysis"}
          scoreLabel={predictions ? "Research score" : "No analysis yet"}
          icon="🫁"
          color="green"
        />
      </div>

      <div className="demo-warning">
        <strong>Research scores</strong>
        <p>
          Scores come from the analyzed image. They are not calibrated
          probabilities and must not be used as a medical diagnosis.
        </p>
      </div>
    </div>

    <div className="explain-grid">
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Grad-CAM Explainability</h3>
            <p>Model attribution for the selected X-ray</p>
          </div>
        </div>

        <div className="cam-view">
          {!image ? (
            <div className="cam-placeholder">
              <span>🩻</span>
              <h3>No X-ray Available</h3>
              <p>Upload an image in X-ray Analysis first</p>
            </div>
          ) : (
            <div className="cam-visualization">
              <figure>
                <img src={image} alt="Uploaded chest X-ray" />
                <figcaption>Uploaded X-ray</figcaption>
              </figure>
              <figure>
                {explanation ? (
                  <img
                    src={explanation.image}
                    alt={`Grad-CAM attribution for ${explanation.label}`}
                  />
                ) : (
                  <div className="cam-no-map">
                    <span>🩻</span>
                    <p>
                      {loading
                        ? "Generating scan-specific map..."
                        : explanationError ||
                          "Run AI analysis to generate the scan-specific map."}
                    </p>
                  </div>
                )}
                <figcaption>
                  {explanation
                    ? `Grad-CAM · ${explanation.label}`
                    : "Scan-specific Grad-CAM"}
                </figcaption>
              </figure>
            </div>
          )}
        </div>

        {explanation && (
          <div className="cam-legend">
            <span>Lower attribution</span>
            <div className="legend-gradient"></div>
            <span>Higher attribution</span>
          </div>
        )}

        <p className="cam-note">
          {explanation
            ? "The overlay is generated from this scan and the selected model output. It shows coarse attribution, not a confirmed abnormality or lesion boundary."
            : "The map appears after analysis completes. Grad-CAM is a coarse model explanation and does not diagnose disease."}
        </p>
      </div>

      <div className="panel">
        <h3>AI Clinical Explanation</h3>
        <p className="subtitle">
          Educational information for the model's four tracked categories
        </p>

        {predictions ? (
          <>
            <p className="finding-summary">
              Highest score among these four categories:{" "}
              <strong>
                {topResearchFinding?.name ?? "Unavailable"}
                {topResearchScore ? ` (${topResearchScore.label})` : ""}
              </strong>
              . This is a model output, not evidence that you have the condition.
            </p>

            <div className="disease-education-list">
              {diseaseEducation.map((finding) => {
                const score = researchScores[finding.id];

                return (
                  <details
                    className="disease-education"
                    key={finding.id}
                    open={finding.id === topResearchAgent}
                  >
                    <summary>
                      <span>{finding.name}</span>
                      <span>{score?.label ?? "Score unavailable"}</span>
                    </summary>
                    <div className="disease-education-content">
                      <p><strong>What it is:</strong> {finding.description}</p>
                      <p><strong>Possible causes:</strong> {finding.causes}</p>
                      <p><strong>Possible symptoms:</strong> {finding.symptoms}</p>
                      <p><strong>Clinical assessment:</strong> {finding.assessment}</p>
                      <p><strong>General care:</strong> {finding.treatment}</p>
                      <a
                        href={finding.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Learn more from {finding.source}
                      </a>
                    </div>
                  </details>
                );
              })}
            </div>
          </>
        ) : (
          <p className="finding-summary">
            Upload an X-ray and run the analysis to see model scores and
            educational information for these conditions.
          </p>
        )}

        <div className="demo-warning">
          Model scores are not calibrated probabilities or a medical diagnosis.
          A healthcare professional must interpret the scan with symptoms and
          medical history. Seek urgent care for sudden severe chest pain or
          breathing difficulty.
        </div>
        <div className="explanation-actions">
          <button
            className="history-view-btn"
            disabled={!predictions}
            onClick={downloadAiReport}
          >
            Download AI Report (PDF)
          </button>
          <button
            className="history-view-btn"
            disabled={!predictions}
            onClick={() => setPage("Clinical Report")}
          >
            Open Full Report
          </button>
        </div>
      </div>
    </div>
  </section>
)}


{page === "Clinical Report" && (
  <section className="clinical-report">

    <div className="report-header">
      <div>
        <h1>MedLens AI</h1>
        <p>Explainable Chest X-ray Analysis</p>
      </div>
      <div className="report-label">
        <span>AI RESEARCH REPORT</span>
        <p>Prototype / Educational information</p>
      </div>
    </div>

    <div className="report-title">
      <h2>Chest X-ray Analysis Report</h2>
      <p>Scan date: {currentScanRecord?.date ?? "No scan selected"}</p>
    </div>

    <div className="report-info-grid">
      <div className="report-info-box">
        <h3>Patient Information</h3>
        <p><strong>Patient ID:</strong> {currentScanRecord?.patientId ?? "Not assigned"}</p>
        <p><strong>Scan ID:</strong> {currentScanRecord?.scanId ?? "No scan selected"}</p>
        <p><strong>Scan Type:</strong> Chest X-ray</p>
      </div>

      <div className="report-info-box">
        <h3>Analysis Information</h3>
        <p><strong>System:</strong> MedLens AI</p>
        <p><strong>Analysis:</strong> Chest X-ray model</p>
        <p><strong>Status:</strong> {predictions ? "Analysis complete" : "Awaiting analysis"}</p>
      </div>
    </div>

    <div className="report-section">
      <h2>AI Disease Analysis</h2>
      <p className="report-subtitle">
        {predictions
          ? "Research model scores for the current scan"
          : "Analyze an X-ray to populate these scores"}
      </p>

      <div className="report-findings-grid">
        <div className="finding-card">
          <h3>Pneumonia</h3>
          <h2>{researchScores.pneumonia?.label ?? "—"}</h2>
          <div className="finding-bar">
            <div
              className="finding-fill pneumonia-fill"
              style={{ width: `${researchScores.pneumonia?.percentage ?? 0}%` }}
            ></div>
          </div>
          <span className="finding-status">{predictions ? "Research score" : "Awaiting analysis"}</span>
        </div>

        <div className="finding-card">
          <h3>Pneumothorax</h3>
          <h2>{researchScores.pneumothorax?.label ?? "—"}</h2>
          <div className="finding-bar">
            <div
              className="finding-fill pneumothorax-fill"
              style={{ width: `${researchScores.pneumothorax?.percentage ?? 0}%` }}
            ></div>
          </div>
          <span className="finding-status">{predictions ? "Research score" : "Awaiting analysis"}</span>
        </div>

        <div className="finding-card">
          <h3>Cardiomegaly</h3>
          <h2>{researchScores.cardiomegaly?.label ?? "—"}</h2>
          <div className="finding-bar">
            <div
              className="finding-fill cardiomegaly-fill"
              style={{ width: `${researchScores.cardiomegaly?.percentage ?? 0}%` }}
            ></div>
          </div>
          <span className="finding-status">{predictions ? "Research score" : "Awaiting analysis"}</span>
        </div>

        <div className="finding-card">
          <h3>Pleural Effusion</h3>
          <h2>{researchScores.effusion?.label ?? "—"}</h2>
          <div className="finding-bar">
            <div
              className="finding-fill effusion-fill"
              style={{ width: `${researchScores.effusion?.percentage ?? 0}%` }}
            ></div>
          </div>
          <span className="finding-status">{predictions ? "Research score" : "Awaiting analysis"}</span>
        </div>
      </div>
    </div>

    <div className="report-section report-education-section">
      <h2>Detailed condition information</h2>
      <p className="report-subtitle">
        General education for the four tracked categories; this information
        does not establish that any condition is present.
      </p>
      {predictions ? (
        <div className="report-education-list">
          {diseaseEducation.map((finding) => {
            const score = researchScores[finding.id];

            return (
              <article className="report-education-item" key={finding.id}>
                <h3>
                  {finding.name}
                  {score ? ` — ${score.label} model score` : ""}
                </h3>
                <p><strong>Overview:</strong> {finding.description}</p>
                <p><strong>Possible causes:</strong> {finding.causes}</p>
                <p><strong>Possible symptoms:</strong> {finding.symptoms}</p>
                <p><strong>Clinical assessment:</strong> {finding.assessment}</p>
                <p><strong>General care:</strong> {finding.treatment}</p>
                <a
                  href={finding.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Learn more from {finding.source}
                </a>
              </article>
            );
          })}
        </div>
      ) : (
        <p>
          No completed scan is selected. Upload an X-ray and run the analysis,
          or open a completed scan from Scan History.
        </p>
      )}
    </div>

    <div className="report-section">
      <h2>Clinical Interpretation</h2>
      <div className="interpretation-box">
        <h3>Model output summary</h3>
        <p>
          {predictions
            ? `The highest score among the four tracked categories is ${topResearchFinding?.name ?? "unavailable"} (${topResearchScore?.label ?? "unavailable"}).`
            : "No scan has been analyzed in this session yet."}
        </p>
        <p>
          This is a research model output, not a calibrated probability or
          diagnosis. A qualified healthcare professional must interpret the
          scan with symptoms, history, and other tests.
        </p>
      </div>
    </div>

    <div className="report-section">
      <h2>Explainable AI</h2>
      <div className="interpretation-box">
        <h3>Model Explainability</h3>
        <p>
          {explanation
            ? `Scan-specific Grad-CAM for the ${explanation.label} model output. It highlights coarse model attribution, not a lesion boundary or diagnosis.`
            : "No scan-specific Grad-CAM overlay is available for this report. Run analysis on the uploaded image to generate one."}
        </p>
        {explanation && (
          <figure className="report-gradcam">
            <img
              src={explanation.image}
              alt={`Scan-specific Grad-CAM overlay for ${explanation.label}`}
            />
            <figcaption>
              Grad-CAM overlay · {explanation.label} model output
            </figcaption>
          </figure>
        )}
      </div>
    </div>

    <div className="report-disclaimer">
      <h3>Medical Disclaimer</h3>
      <p>
        This research prototype is not a medical diagnostic system. Scores
        cannot confirm or rule out disease and must not guide treatment
        decisions. Seek urgent medical care for sudden severe chest pain or
        difficulty breathing.
      </p>
    </div>

    <div className="report-footer">
      <p>MedLens AI | Explainable AI Research Prototype</p>
      <button disabled={!predictions} onClick={downloadAiReport}>
        Download AI Report (PDF)
      </button>
      <button disabled={!predictions} onClick={() => window.print()}>
        Print / Save as PDF
      </button>
    </div>

  </section>
)}


{page === "Scan History" && (
  <section className="scan-history">

    <div className="history-header">
      <div>
        <h1>Scan History</h1>
        <p>Manage and review previous chest X-ray analysis records.</p>
      </div>
      <div className="history-icon">📋</div>
    </div>

    <div className="history-stats">

      <div className="history-stat-card purple">
        <span>📁</span>
        <h2>{dashboardMetrics.totalScans}</h2>
        <p>Total Scans</p>
      </div>

      <div className="history-stat-card blue">
        <span>🩻</span>
        <h2>{dashboardMetrics.totalScans}</h2>
        <p>X-ray Records</p>
      </div>

      <div className="history-stat-card green">
        <span>✓</span>
        <h2>{dashboardMetrics.reportsGenerated}</h2>
        <p>Reports Generated</p>
      </div>

      <div className="history-stat-card orange">
        <span>🤖</span>
        <h2>{dashboardMetrics.analysesCompleted}</h2>
        <p>AI Analyses</p>
      </div>

    </div>

    <div className="history-table-container">

      <div className="history-table-heading">
        <div>
          <h2>Previous Analysis Records</h2>
          <p>Search and review scans uploaded in this browser.</p>
        </div>

        <input
          type="text"
          placeholder="Search Scan ID or finding..."
          className="history-search"
          onChange={(e) => setHistorySearch(e.target.value)}
        />
      </div>

      <div className="history-table-scroll">
        <table className="history-table">

          <thead>
            <tr>
              <th>Patient ID</th>
              <th>Scan ID</th>
              <th>Scan Date</th>
              <th>AI Finding</th>
              <th>Score</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredScanRecords.length === 0 ? (
              <tr>
                <td colSpan="7" className="history-empty">
                  {scanRecords.length === 0
                    ? "No scans uploaded yet."
                    : "No matching scan records found."}
                </td>
              </tr>
            ) : (
              filteredScanRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.patientId}</td>
                  <td>{record.scanId}</td>
                  <td>{record.date}</td>
                  <td>{record.finding}</td>
                  <td>
                    <strong className="history-score">{record.score}</strong>
                  </td>
                  <td>
                    <span className="history-status">{record.status}</span>
                  </td>
                  <td>
                    <div className="history-actions">
                      <button
                        className="history-view-btn"
                        disabled={!record.predictions}
                        onClick={() => {
                          setReportScanId(record.id);
                          setImage(null);
                          setSelectedFile(null);
                          setPredictions(record.predictions);
                          setExplanation(null);
                          setExplanationError("");
                          setAnalyzed(true);
                          setError("");
                          setPage("Clinical Report");
                        }}
                      >
                        View Report
                      </button>
                      <button
                        className="history-delete-btn"
                        onClick={() => deleteScanRecord(record)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}

          </tbody>

        </table>
      </div>

      <div className="history-note">
        Anonymous patient IDs are generated locally per scan. No real patient
        ID or image file is saved in this history.
      </div>

        </div>
  </section>
)}

        </div>
      </main>
    </div>
  );
}

function Stat({ title, value, icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

function Results({ predictions }) {
  const results = Object.entries(predictions)
    .filter(([, score]) => typeof score === "number" && Number.isFinite(score))
    .sort(([, firstScore], [, secondScore]) => secondScore - firstScore)
    .slice(0, 5);

  return (
    <div className="results">
      <h3>Top 5 AI Model Findings</h3>

      {results.map(([name, score]) => {
        const percentage = Math.max(
          0,
          Math.min(100, score * 100)
        );
        const isRisk = score > RISK_SCORE_THRESHOLD;

        return (
          <div className="result-row" key={name}>
            <div className="result-heading">
              <strong>{name}</strong>
              <span className="result-reading">
                <span
                  className={`result-status ${
                    isRisk ? "result-status--risk" : "result-status--low"
                  }`}
                >
                  {isRisk ? "Risk" : "Low"}
                </span>
                <strong className={isRisk ? "result-score--risk" : undefined}>
                  {score.toFixed(4)}
                </strong>
              </span>
            </div>

            <div
              className="progress"
              role="progressbar"
              aria-label={`${name} score`}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={Math.max(0, Math.min(1, score))}
            >
              <div
                className={`result-progress-fill${isRisk ? " result-progress-fill--risk" : ""}`}
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
          </div>
        );
      })}

      <p className="results-note">
        Showing the five highest model scores. Scores are research outputs,
        not calibrated probabilities or medical diagnoses. Risk/Low labels
        only indicate whether a score is above 0.5.
      </p>
    </div>
  );
}


export default App;
