const API_URL = 'https://fedskillstest.coalitiontechnologies.workers.dev';
const USERNAME = 'coalition';
const PASSWORD = 'skills-test';

const basicAuth = btoa(`${USERNAME}:${PASSWORD}`);

const patientsListEl = document.querySelector('.patients-list');
const searchInput = document.getElementById('search');

const patientPhotoEl = document.getElementById('patient-photo');
const patientNameEl = document.getElementById('patient-name');
const patientDobEl = document.getElementById('patient-dob');
const patientGenderEl = document.getElementById('patient-gender');
const patientPhoneEl = document.getElementById('patient-phone');
const patientEmergencyEl = document.getElementById('patient-emergency');
const patientInsuranceEl = document.getElementById('patient-insurance');

const respiratoryRateEl = document.getElementById('respiratory-rate');
const temperatureEl = document.getElementById('temperature');
const heartRateEl = document.getElementById('heart-rate');
const heartRateDescEl = document.getElementById('heart-rate-desc');

const diagnosticListBody = document.getElementById('diagnostic-list-body');
const labResultsList = document.getElementById('lab-results-list');

const systolicValueEl = document.getElementById('systolic-value');
const diastolicValueEl = document.getElementById('diastolic-value');

let bpChart = null;
let allPatients = [];

// Fetch data from API
async function fetchPatientData() {
  try {
    const res = await fetch(API_URL, {
      headers: { 'Authorization': `Basic ${basicAuth}` }
    });
    if (!res.ok) throw new Error('API request failed');
    allPatients = await res.json();

    renderPatientList(allPatients);

    // Automatically select Jessica Taylor if exists, else first patient
    const jessica = allPatients.find(p => p.name === 'Jessica Taylor');
    if (jessica) selectPatient(jessica);
    else if (allPatients.length) selectPatient(allPatients[0]);

  } catch (err) {
    console.error(err);
  }
}

// Render sidebar patient list
function renderPatientList(list) {
  patientsListEl.innerHTML = '';
  list.forEach(patient => {
    const li = document.createElement('li');
    li.innerHTML = `
      <img src="${patient.profile_picture}" alt="${patient.name}" class="thumb" />
      <div>
        <span class="name">${patient.name}</span>
        <span class="gender-age">${patient.gender}</span>
      </div>
    `;
    li.addEventListener('click', () => selectPatient(patient));
    patientsListEl.appendChild(li);
  });
}

// Select and show patient details
function selectPatient(patient) {
  // Highlight active
  Array.from(patientsListEl.children).forEach(li => li.classList.remove('active'));
  const selectedLi = Array.from(patientsListEl.children).find(li =>
    li.querySelector('.name').textContent === patient.name
  );
  if (selectedLi) selectedLi.classList.add('active');

  populatePatientInfo(patient);
  populateVitals(patient.diagnosis_history);
  populateDiagnosticList(patient.diagnostic_list);
  populateLabResults(patient.lab_results);
  renderBloodPressureChart(patient.diagnosis_history);
}

// Populate sidebar info
function populatePatientInfo(patient) {
  patientPhotoEl.src = patient.profile_picture;
  patientNameEl.textContent = patient.name;
  patientDobEl.textContent = new Date(patient.date_of_birth).toLocaleDateString();
  patientGenderEl.textContent = patient.gender;
  patientPhoneEl.textContent = patient.phone_number;
  patientEmergencyEl.textContent = patient.emergency_contact;
  patientInsuranceEl.textContent = patient.insurance_type;
}

// Show vitals using most recent diagnosis_history entry
function populateVitals(history) {
  if (!history || !history.length) {
    respiratoryRateEl.textContent = '--';
    temperatureEl.textContent = '--';
    heartRateEl.textContent = '--';
    heartRateDescEl.textContent = '';
    return;
  }
  const latest = history[history.length - 1];

  respiratoryRateEl.textContent = latest.respiratory_rate?.value ? `${latest.respiratory_rate.value} bpm` : '--';
  temperatureEl.textContent = latest.temperature?.value ? `${latest.temperature.value}°F` : '--';
  heartRateEl.textContent = latest.heart_rate?.value ? `${latest.heart_rate.value} bpm` : '--';
  heartRateDescEl.textContent = latest.heart_rate?.levels || '';
}

// Render diagnostic list table
function populateDiagnosticList(diagnostics) {
  diagnosticListBody.innerHTML = '';
  if (!diagnostics || !diagnostics.length) return;
  diagnostics.forEach(d => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${d.name}</td>
      <td>${d.description}</td>
      <td>${d.status}</td>
    `;
    diagnosticListBody.appendChild(row);
  });
}

// Render lab results list
function populateLabResults(results) {
  labResultsList.innerHTML = '';
  if (!results || !results.length) return;
  results.forEach(item => {
    // The API returns lab results as an array of strings like ["Blood Tests", "CT Scans"]
    const li = document.createElement('li');
    li.textContent = item;
    labResultsList.appendChild(li);
  });
}

// Draw blood pressure chart
function renderBloodPressureChart(history) {
  if (!history || !history.length) {
    if (bpChart) {
      bpChart.destroy();
      bpChart = null;
    }
    systolicValueEl.textContent = '--';
    diastolicValueEl.textContent = '--';
    return;
  }

  // Extract month/year labels and systolic/diastolic values from diagnosis_history
  const labels = history.map(entry => `${entry.month} ${entry.year}`);
  const systolicData = history.map(entry => entry.blood_pressure?.systolic?.value ?? null);
  const diastolicData = history.map(entry => entry.blood_pressure?.diastolic?.value ?? null);

  systolicValueEl.textContent = systolicData[systolicData.length - 1] ?? '--';
  diastolicValueEl.textContent = diastolicData[diastolicData.length - 1] ?? '--';

  if (bpChart) bpChart.destroy();

  const ctx = document.getElementById('bpChart').getContext('2d');
  bpChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Systolic',
          data: systolicData,
          borderColor: '#ff6384',
          backgroundColor: 'rgba(255,99,132,0.2)',
          fill: true,
          tension: 0.3,
          spanGaps: true,
        },
        {
          label: 'Diastolic',
          data: diastolicData,
          borderColor: '#6a5acd',
          backgroundColor: 'rgba(106,90,205,0.2)',
          fill: true,
          tension: 0.3,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: {
          suggestedMin: 40,
          suggestedMax: 200,
          beginAtZero: false,
        },
      },
      plugins: {
        legend: { display: false }
      },
    },
  });
}

//Add live search filtering for sidebar
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = allPatients.filter(p => p.name.toLowerCase().includes(query));
  renderPatientList(filtered);
  if (filtered.length) selectPatient(filtered[0]);
});

fetchPatientData();