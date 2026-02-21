const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
const year = document.getElementById("year");
const buyButton = document.getElementById("buyButton");
const generatorForm = document.getElementById("generatorForm");
const statusMessage = document.getElementById("generatorStatus");

const baseTasks = [
  "Inspect entrances and exits for hazards",
  "Check restrooms for supplies and sanitation",
  "Clean high-touch points (door handles, rails, switches)",
  "Confirm classroom floors are clean and dry",
  "Review waste disposal and recycling stations",
  "Inspect HVAC vents and air circulation areas",
  "Walk grounds for litter, trip hazards, and drainage issues",
  "Test emergency access routes and signage visibility"
];

const staffingAdjustments = {
  "Lean Team": [
    "Prioritize safety-critical tasks first",
    "Split zones and rotate coverage by day"
  ],
  "Standard Team": [
    "Assign dedicated team members by zone",
    "Perform quick end-of-day supervisor review"
  ],
  "Large Team": [
    "Add mid-day touch-up rounds for high-traffic areas",
    "Run weekly quality audit per building wing"
  ]
};

const frequencyAdjustments = {
  Daily: ["Complete checklist once each school day"],
  "Twice Daily": ["Complete checklist before classes and after dismissal"],
  Weekly: ["Complete full checklist once per week with spot checks daily"]
};

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

if (year) {
  year.textContent = new Date().getFullYear();
}

if (buyButton) {
  buyButton.addEventListener("click", () => {
    alert("Buy button placeholder: connect this to your payment platform later.");
  });
}

function buildChecklist({ schoolType, cleaningFrequency, staffingLevel }) {
  const customizedTasks = [
    `School Type: ${schoolType}`,
    `Cleaning Frequency: ${cleaningFrequency}`,
    `Staffing Level: ${staffingLevel}`,
    ...frequencyAdjustments[cleaningFrequency],
    ...baseTasks,
    ...staffingAdjustments[staffingLevel]
  ];

  return customizedTasks;
}

function generatePdf(checklist, details) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error("PDF library failed to load. Please refresh and try again.");
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("School Facility Maintenance Checklist", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 26);
  doc.text(`School Type: ${details.schoolType}`, 14, 33);
  doc.text(`Cleaning Frequency: ${details.cleaningFrequency}`, 14, 40);
  doc.text(`Staffing Level: ${details.staffingLevel}`, 14, 47);

  let y = 58;
  checklist.forEach((item, index) => {
    const line = `${index + 1}. [ ] ${item}`;
    const splitLines = doc.splitTextToSize(line, 180);

    splitLines.forEach((textLine) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(textLine, 14, y);
      y += 7;
    });
  });

  const fileName = `facility-checklist-${details.schoolType.toLowerCase().replace(/\s+/g, "-")}.pdf`;
  doc.save(fileName);
}

if (generatorForm) {
  generatorForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const schoolType = document.getElementById("schoolType").value;
    const cleaningFrequency = document.getElementById("cleaningFrequency").value;
    const staffingLevel = document.getElementById("staffingLevel").value;

    if (!schoolType || !cleaningFrequency || !staffingLevel) {
      if (statusMessage) {
        statusMessage.textContent = "Please select all fields before generating your PDF.";
      }
      return;
    }

    try {
      const details = { schoolType, cleaningFrequency, staffingLevel };
      const checklist = buildChecklist(details);
      generatePdf(checklist, details);

      if (statusMessage) {
        statusMessage.textContent = "Done! Your printable checklist PDF has been generated.";
      }
    } catch (error) {
      if (statusMessage) {
        statusMessage.textContent = error.message;
      }
    }
  });
}
