
import { useState } from "react";
import "./App.css";

function AgentCard({ name, score, status, icon, color }) {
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
        <p>Demo score</p>
      </div>
    </div>
  );
}

function App() {
const [page, setPage] = useState("Dashboard");
const [image, setImage] = useState(null);
const [selectedFile, setSelectedFile] = useState(null);
const [analyzed, setAnalyzed] = useState(false);
const [loading, setLoading] = useState(false);
const [historySearch, setHistorySearch] = useState("");
const [predictions, setPredictions] = useState(null);
const [error, setError] = useState("");

  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "X-ray Analysis", icon: "◉" },
    { name: "Explainable AI", icon: "✧" },
    { name: "Clinical Report", icon: "▤" },
    { name: "Scan History", icon: "◷" },
  ];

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
    setError("");
  }
}

async function analyzeImage() {
  if (!selectedFile) {
    alert("Please upload a chest X-ray first.");
    return;
  }

  setLoading(true);
  setError("");
  setAnalyzed(false);
  setPredictions(null);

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

    console.log("Real AI response:", data);

    setPredictions(data.predictions);
    setAnalyzed(true);
  } catch (err) {
    console.error("Analysis error:", err);
    setError(err.message || "Cannot connect to AI backend");
  } finally {
    setLoading(false);
  }
}

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">M</div>
          <div>
            <h2>MedLens AI</h2>
            <span>Intelligent Radiology</span>
          </div>
        </div>

        <p className="menu-title">MAIN MENU</p>

        {menu.map((item) => (
          <button
            key={item.name}
            className={`menu-item ${page === item.name ? "active" : ""}`}
            onClick={() => setPage(item.name)}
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
              <Stat title="Total Scans" value="128" icon="▤" color="blue" />
              <Stat title="AI Findings" value="94" icon="✧" color="purple" />
              <Stat title="Reports Generated" value="86" icon="▧" color="green" />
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
  onClick={() => {
  alert("Analyze button clicked!");
  analyzeImage();
}}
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
                    <p>Demo scan completed</p>
                  </div>
                  <span className="status">Completed</span>
                </div>

                <div className="activity">
                  <span className="activity-icon purple-bg">✧</span>
                  <div>
                    <strong>AI Explanation</strong>
                    <p>Visual explanation preview</p>
                  </div>
                  <span className="status">Ready</span>
                </div>

                <div className="activity">
                  <span className="activity-icon green-bg">▤</span>
                  <div>
                    <strong>Clinical Report</strong>
                    <p>Report module initialized</p>
                  </div>
                  <span className="status">Ready</span>
                </div>

                <div className="notice">
                  <strong>Prototype Mode</strong>
                  <p>
                    AI predictions shown in this version are sample results.
                    No real medical diagnosis is performed.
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
          onChange={(e) => {
            const file = e.target.files[0];

            if (file) {
              if (!["image/jpeg", "image/png"].includes(file.type)) {
                alert("Please upload JPG or PNG images only.");
                return;
              }

              setImage(URL.createObjectURL(file));
              setAnalyzed(false);
            }
          }}
        />
      </label>

      {image && (
        <button
          className="remove-btn"
          onClick={() => {
            setImage(null);
            setAnalyzed(false);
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
        <p>Image preprocessing and multi-agent analysis in progress</p>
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
          score="87%"
          status="Demo Result"
          icon="🫁"
          color="orange"
        />

        <AgentCard
          name="Pneumothorax Agent"
          score="18%"
          status="Demo Result"
          icon="🩺"
          color="blue"
        />

        <AgentCard
          name="Cardiomegaly Agent"
          score="42%"
          status="Demo Result"
          icon="❤️"
          color="purple"
        />

        <AgentCard
          name="Pleural Effusion Agent"
          score="64%"
          status="Demo Result"
          icon="🫁"
          color="green"
        />
      </div>

      <div className="demo-warning">
        <strong>Prototype Simulation</strong>
        <p>
          These values are predefined demonstration results,
          not predictions from trained medical AI models.
        </p>
      </div>
    </div>

    <div className="explain-grid">
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Grad-CAM Explainability</h3>
            <p>Visual attention region demonstration</p>
          </div>
        </div>

        <div className="cam-view">
          {image ? (
            <div className="cam-image">
              <img src={image} alt="Chest X-ray" />
              <div className="heatmap-demo"></div>
            </div>
          ) : (
            <div className="cam-placeholder">
              <span>🩻</span>
              <h3>No X-ray Available</h3>
              <p>Upload an image in X-ray Analysis first</p>
            </div>
          )}
        </div>

        <div className="cam-legend">
          <span>Low Attention</span>
          <div className="legend-gradient"></div>
          <span>High Attention</span>
        </div>

        <p className="cam-note">
          Illustrative heatmap overlay only. Real Grad-CAM
          visualizations require a connected trained model.
        </p>
      </div>

      <div className="panel">
        <h3>AI Clinical Explanation</h3>
        <p className="subtitle">
          Sample explanation generated for the interface
        </p>

        <div className="finding">
          <span className="finding-icon">🔍</span>
          <div>
            <strong>Primary Finding</strong>
            <p>
              Pneumonia agent displays a sample confidence
              score of 87% for demonstration purposes.
            </p>
          </div>
        </div>

        <div className="finding">
          <span className="finding-icon">🧠</span>
          <div>
            <strong>AI Reasoning</strong>
            <p>
              The explanation module will interpret model
              findings and relevant image regions after
              backend integration.
            </p>
          </div>
        </div>

        <div className="finding">
          <span className="finding-icon">📚</span>
          <div>
            <strong>Evidence Retrieval</strong>
            <p>
              Medical literature retrieval and evidence-based
              explanation are planned modules.
            </p>
          </div>
        </div>

        <div className="demo-warning">
          This is a research prototype and does not provide
          medical diagnosis.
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
        <span>AI CLINICAL REPORT</span>
        <p>Prototype / Demo</p>
      </div>
    </div>

    <div className="report-title">
      <h2>Chest X-ray Analysis Report</h2>
      <p>Generated on: {new Date().toLocaleDateString()}</p>
    </div>

    <div className="report-info-grid">
      <div className="report-info-box">
        <h3>Patient Information</h3>
        <p><strong>Patient ID:</strong> DEMO-001</p>
        <p><strong>Scan ID:</strong> XRAY-001</p>
        <p><strong>Scan Type:</strong> Chest X-ray</p>
      </div>

      <div className="report-info-box">
        <h3>Analysis Information</h3>
        <p><strong>System:</strong> MedLens AI</p>
        <p><strong>Analysis:</strong> Multi-Agent AI</p>
        <p><strong>Status:</strong> Demo Report</p>
      </div>
    </div>

    <div className="report-section">
      <h2>AI Disease Analysis</h2>
      <p className="report-subtitle">
        Sample agent confidence scores
      </p>

      <div className="report-findings-grid">
        <div className="finding-card">
          <h3>Pneumonia</h3>
          <h2>87%</h2>
          <div className="finding-bar">
            <div className="finding-fill pneumonia-fill"></div>
          </div>
          <span className="finding-status">Demo Score</span>
        </div>

        <div className="finding-card">
          <h3>Pneumothorax</h3>
          <h2>18%</h2>
          <div className="finding-bar">
            <div className="finding-fill pneumothorax-fill"></div>
          </div>
          <span className="finding-status">Demo Score</span>
        </div>

        <div className="finding-card">
          <h3>Cardiomegaly</h3>
          <h2>42%</h2>
          <div className="finding-bar">
            <div className="finding-fill cardiomegaly-fill"></div>
          </div>
          <span className="finding-status">Demo Score</span>
        </div>

        <div className="finding-card">
          <h3>Pleural Effusion</h3>
          <h2>64%</h2>
          <div className="finding-bar">
            <div className="finding-fill effusion-fill"></div>
          </div>
          <span className="finding-status">Demo Score</span>
        </div>
      </div>
    </div>

    <div className="report-section">
      <h2>Clinical Interpretation</h2>
      <div className="interpretation-box">
        <h3>AI-Generated Summary</h3>
        <p>
          The prototype displays Pneumonia as the highest sample
          agent score, followed by Pleural Effusion,
          Cardiomegaly and Pneumothorax.
        </p>
        <p>
          These values are illustrative demo scores only.
          They do not establish the presence or absence of
          disease and must not be used for clinical decisions.
        </p>
      </div>
    </div>

    <div className="report-section">
      <h2>Explainable AI</h2>
      <div className="interpretation-box">
        <h3>Model Explainability</h3>
        <p>
          MedLens AI is designed to support explainable
          chest X-ray analysis through disease-specific
          AI agents, visual heatmaps and clinical
          explanations.
        </p>
        <p>
          Grad-CAM visualizations and evidence-based
          explanations can be integrated into this report
          when the actual model pipeline is connected.
        </p>
      </div>
    </div>

    <div className="report-disclaimer">
      <h3>Medical Disclaimer</h3>
      <p>
        This is a student project prototype containing
        simulated results. It is not a medical diagnostic
        system. All findings require evaluation by a
        qualified medical professional.
      </p>
    </div>

    <div className="report-footer">
      <p>MedLens AI | Explainable AI Research Prototype</p>
      <button onClick={() => window.print()}>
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
        <h2>12</h2>
        <p>Total Scans</p>
      </div>

      <div className="history-stat-card blue">
        <span>🩻</span>
        <h2>08</h2>
        <p>X-ray Records</p>
      </div>

      <div className="history-stat-card green">
        <span>✓</span>
        <h2>06</h2>
        <p>Reports Generated</p>
      </div>

      <div className="history-stat-card orange">
        <span>🤖</span>
        <h2>04</h2>
        <p>Demo Analyses</p>
      </div>

    </div>

    <div className="history-table-container">

      <div className="history-table-heading">
        <div>
          <h2>Previous Analysis Records</h2>
          <p>Search and review stored demo records.</p>
        </div>

        <input
          type="text"
          placeholder="Search Patient ID or Scan ID..."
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
            {[
              {
                patient: "DEMO-001",
                scan: "XRAY-001",
                date: "07-12-2026",
                finding: "Pneumonia",
                score: "87%",
                status: "Completed"
              },
              {
                patient: "DEMO-002",
                scan: "XRAY-002",
                date: "06-12-2026",
                finding: "Pleural Effusion",
                score: "64%",
                status: "Completed"
              },
              {
                patient: "DEMO-003",
                scan: "XRAY-003",
                date: "05-12-2026",
                finding: "Cardiomegaly",
                score: "42%",
                status: "Completed"
              },
              {
                patient: "DEMO-004",
                scan: "XRAY-004",
                date: "04-12-2026",
                finding: "Pneumothorax",
                score: "18%",
                status: "Completed"
              },
              {
                patient: "DEMO-005",
                scan: "XRAY-005",
                date: "03-12-2026",
                finding: "Pneumonia",
                score: "75%",
                status: "Completed"
              }
            ]
              .filter((record) =>
                `${record.patient} ${record.scan} ${record.finding}`
                  .toLowerCase()
                  .includes(historySearch.toLowerCase())
              )
              .map((record, index) => (
                <tr key={record.scan}>
                  <td>{record.patient}</td>
                  <td>{record.scan}</td>
                  <td>{record.date}</td>
                  <td>{record.finding}</td>
                  <td>
                    <strong className="history-score">
                      {record.score}
                    </strong>
                  </td>
                  <td>
                    <span className="history-status">
                      {record.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="history-view-btn"
                      onClick={() => setPage("Clinical Report")}
                    >
                      View Report
                    </button>
                  </td>
                </tr>
              ))}

            {[
              {
                patient: "DEMO-001",
                scan: "XRAY-001",
                finding: "Pneumonia"
              }
            ].filter((record) =>
              !`${record.patient} ${record.scan} ${record.finding}`
                .toLowerCase()
                .includes(historySearch.toLowerCase())
            ).length === 1 && (
              <tr>
                <td colSpan="7" className="history-empty">
                  No matching scan records found.
                </td>
              </tr>
            )}

          </tbody>

        </table>
      </div>

      <div className="history-note">
        ⚠ These are sample records for demonstration.
        They are not retrieved from a real patient database.
      </div>

        </div>
  </section>
)}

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
  const results = Object.entries(predictions);

  return (
    <div className="results">
      <h3>Real AI Model Findings</h3>

      {results.map(([name, score]) => {
        const percentage = Math.max(
          0,
          Math.min(100, Number(score) * 100)
        );

        return (
          <div className="result-row" key={name}>
            <strong>{name}</strong>

            <div className="progress">
              <div
                className="blue"
                style={{ width: `${percentage}%` }}
              ></div>
            </div>

            <strong>{Number(score).toFixed(4)}</strong>
          </div>
        );
      })}

      <div className="notice">
        <p>
          Model scores are research outputs, not calibrated probabilities
          or confirmed medical diagnoses.
        </p>
      </div>
    </div>
  );
}


export default App;
