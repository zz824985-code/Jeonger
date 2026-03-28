// State Management
const STATE = {
    reports: [],
    map: null,
    markers: {},
    filter: 'all',
    newReportLocation: null,
    fund: 5000 // Initial City Funding
};

function updateFund(amount) {
    STATE.fund += amount;
    // Fund is tracked in background but not displayed
}

// Mock Data
const MOCK_DATA = [
    {
        id: 1,
        type: 'welfare',
        lat: 47.6101,
        lng: -122.2015,
        description: "Mr. Jones at #42 hasn't been seen for 3 days. Lights are off.",
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        address: "123 Main St, Bellevue"
    },
    {
        id: 2,
        type: 'help',
        lat: 47.6150,
        lng: -122.1950,
        description: "Need help setting up a new tablet for video calling grandkids.",
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        address: "450 110th Ave NE, Bellevue"
    },
    {
        id: 3,
        type: 'help',
        lat: 47.6080,
        lng: -122.2080,
        description: "Groceries needed. Cannot leave house due to icy driveway.",
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        address: "880 Bellevue Way, Bellevue"
    }
];

// Icons
const ICONS = {
    welfare: L.divIcon({
        className: 'custom-marker welfare-marker',
        html: '<div style="background-color: #ec4899; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.3);"><i class="fa-solid fa-user-clock" style="color: white; font-size: 14px;"></i></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
    }),
    help: L.divIcon({
        className: 'custom-marker help-marker',
        html: '<div style="background-color: #10b981; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.3);"><i class="fa-solid fa-hand-holding-heart" style="color: white; font-size: 14px;"></i></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
    }),
    new: L.divIcon({
        className: 'custom-marker new-marker',
        html: '<div style="background-color: #6366f1; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; animation: pulse 2s infinite;"><i class="fa-solid fa-plus" style="color: white; font-size: 14px;"></i></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
    })
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    loadMockData();
    setupEventListeners();
});

function initMap() {
    // Center on London for demo purposes
    STATE.map = L.map('map').setView([47.6101, -122.2015], 13);

    // Dark/Clean tiles (CartoDB Voyager or similar)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(STATE.map);
}

function loadMockData() {
    STATE.reports = [...MOCK_DATA];
    renderReports();
}

function renderReports() {
    // Clear existing markers
    Object.values(STATE.markers).forEach(marker => STATE.map.removeLayer(marker));
    STATE.markers = {};

    // Clear feed
    const feed = document.getElementById('reports-feed');
    feed.innerHTML = '';

    const filteredReports = STATE.filter === 'all'
        ? STATE.reports
        : STATE.reports.filter(r => r.type === STATE.filter);

    filteredReports.forEach(report => {
        // Add Marker
        const marker = L.marker([report.lat, report.lng], {
            icon: ICONS[report.type]
        }).addTo(STATE.map);

        const popupContent = `
            <div style="font-family: 'Inter', sans-serif;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <span style="font-weight: 700; color: ${report.type === 'welfare' ? '#ec4899' : '#10b981'}">
                        ${report.type === 'welfare' ? 'Welfare Check' : 'Help Needed'}
                    </span>
                    <span style="font-size: 10px; color: #64748b;">${formatTime(report.timestamp)}</span>
                </div>
                <p style="margin-bottom: 0.5rem; font-size: 13px;">${report.description}</p>
                <button onclick="offerHelp(${report.id})" style="width: 100%; background: #6366f1; color: white; border: none; padding: 5px; border-radius: 4px; cursor: pointer;">
                    Offer Help
                </button>
            </div>
        `;

        marker.bindPopup(popupContent);
        STATE.markers[report.id] = marker;

        // Add to Feed
        const card = document.createElement('div');
        card.className = `report-card ${report.type}`;
        card.innerHTML = `
            <div class="card-header">
                <span class="badge ${report.type}">${report.type === 'welfare' ? 'Welfare Check' : 'Help Needed'}</span>
                <span class="card-time">${formatTime(report.timestamp)}</span>
            </div>
            <p class="card-desc">${report.description}</p>
            <div class="card-actions">
                <button class="action-btn" onclick="focusOnMap(${report.lat}, ${report.lng}, ${report.id})">
                    View on Map <i class="fa-solid fa-location-arrow"></i>
                </button>
            </div>
        `;

        // Click card to pan map
        card.addEventListener('click', () => {
            focusOnMap(report.lat, report.lng, report.id);
        });

        feed.appendChild(card);
    });
}

// Global function for popup interaction
window.offerHelp = function (id) {
    const reward = 15;
    if (STATE.fund >= reward) {
        updateFund(-reward);
        alert(`Thank you! You have offered help for Report #${id}.\nYou received a $${reward} reward from the Community Fund!`);
    } else {
        alert(`Thank you! You have offered help for Report #${id}.\n(Note: Community Fund is currently empty, but your help is invaluable!)`);
    }
}

window.focusOnMap = function (lat, lng, id) {
    STATE.map.flyTo([lat, lng], 16);
    setTimeout(() => {
        STATE.markers[id].openPopup();
    }, 1000); // Wait for zoom
}

function setupEventListeners() {
    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            STATE.filter = e.target.dataset.type;
            renderReports();
        });
    });

    // Modal
    const modal = document.getElementById('report-modal');
    const fab = document.getElementById('add-report-btn');
    const closeBtn = document.getElementById('close-modal');

    fab.addEventListener('click', () => {
        modal.classList.remove('hidden');
        // If we don't have a location, maybe center map on current view as default or wait for click
        // For UX, let's hint user to click map
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        clearNewReportState();
    });

    // Volunteer Modal
    const volModal = document.getElementById('volunteer-modal');
    const volBtn = document.getElementById('volunteer-btn');
    const closeVolBtn = document.getElementById('close-volunteer');
    const volForm = document.getElementById('volunteer-form');

    volBtn.addEventListener('click', () => {
        volModal.classList.remove('hidden');
    });

    closeVolBtn.addEventListener('click', () => {
        volModal.classList.add('hidden');
        volForm.reset();
    });

    volForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('vol-name').value;
        const skills = document.getElementById('vol-skills').value;

        // Simple validation check (HTML5 'required' also handles this)
        if (skills.length < 3) {
            alert("Please specify your skills in more detail.");
            return;
        }

        alert(`Thank you, ${name}! You have been registered as a volunteer.\nWe will contact you when your skills (${skills}) are needed.`);
        volModal.classList.add('hidden');
        volForm.reset();
    });

    // Chatbot
    const chatFab = document.getElementById('chat-fab');
    const chatWindow = document.getElementById('chat-window');
    const closeChatBtn = document.getElementById('close-chat');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');

    chatFab.addEventListener('click', () => {
        chatWindow.classList.toggle('hidden');
        if (!chatWindow.classList.contains('hidden')) {
            chatInput.focus();
        }
    });

    closeChatBtn.addEventListener('click', () => {
        chatWindow.classList.add('hidden');
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        // Add User Message
        addMessage(text, 'user');
        chatInput.value = '';

        // Simulate Bot Response
        setTimeout(() => {
            const response = getBotResponse(text);
            addMessage(response, 'bot');
        }, 1000);
    });

    function addMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        msgDiv.innerHTML = `<p>${text}</p>`;
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function getBotResponse(input) {
        const lower = input.toLowerCase();
        if (lower.includes('wifi') || lower.includes('internet')) {
            return "Try unplugging your router for 30 seconds and plugging it back in. Wait for the lights to stabilize.";
        }
        if (lower.includes('turn on') || lower.includes('power') || lower.includes('battery')) {
            return "Make sure the device is charged. Try holding the power button for 5-10 seconds to force a restart.";
        }
        if (lower.includes('hello') || lower.includes('hi')) {
            return "Hello! How can I help you with your technology today?";
        }
        return "I can help with basic tech issues. Try asking about WiFi, power issues, or connection problems.";
    }

    // Donate Button
    document.getElementById('donate-btn').addEventListener('click', () => {
        const amountStr = prompt("Enter donation amount ($):", "50");
        if (amountStr) {
            const amount = parseFloat(amountStr);
            if (!isNaN(amount) && amount > 0) {
                updateFund(amount);
                alert(`Thank you for your generous donation of $${amount}!`);
            } else {
                alert("Invalid amount.");
            }
        }
    });

    // Form Submission
    document.getElementById('report-form').addEventListener('submit', (e) => {
        e.preventDefault();

        if (!STATE.newReportLocation) {
            alert("Please select a location on the map first!");
            return;
        }

        const formData = new FormData(e.target);

        const newReport = {
            id: Date.now(),
            type: formData.get('reportType'),
            description: document.getElementById('description').value,
            lat: STATE.newReportLocation.lat,
            lng: STATE.newReportLocation.lng,
            timestamp: new Date().toISOString()
        };

        STATE.reports.unshift(newReport); // Add to top
        renderReports();

        modal.classList.add('hidden');
        e.target.reset();
        clearNewReportState();

        // Zoom to new report
        focusOnMap(newReport.lat, newReport.lng, newReport.id);
    });
}

let tempMarker = null;

function updateNewReportLocation(latlng) {
    STATE.newReportLocation = latlng;

    // Update Text
    document.getElementById('location-preview').innerText =
        `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;

    // Show marker on map
    if (tempMarker) {
        tempMarker.setLatLng(latlng);
    } else {
        tempMarker = L.marker(latlng, { icon: ICONS.new }).addTo(STATE.map);
    }
}

function clearNewReportState() {
    STATE.newReportLocation = null;
    document.getElementById('location-preview').innerText = "No location selected";
    if (tempMarker) {
        STATE.map.removeLayer(tempMarker);
        tempMarker = null;
    }
}

function formatTime(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000 / 60); // minutes

    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return date.toLocaleDateString();
}
