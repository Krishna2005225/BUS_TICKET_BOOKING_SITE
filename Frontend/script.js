const API_BASE = 'http://127.0.0.1:8000';
let currentPassenger = JSON.parse(localStorage.getItem('currentPassenger') || 'null');
let selectedSeats = [];
let bookingData = {};

// ========== UTILITY ==========

function $(selector) {
    return document.querySelector(selector);
}

function $$(selector) {
    return document.querySelectorAll(selector);
}

function showAlert(containerId, message, type) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    setTimeout(() => { container.innerHTML = ''; }, 4000);
}

function formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN');
}

function isLoggedIn() {
    return currentPassenger !== null;
}

function logout() {
    currentPassenger = null;
    localStorage.removeItem('currentPassenger');
    window.location.href = 'index.html';
}

function updateNav() {
    const navLinks = document.getElementById('navLinks');
    if (!navLinks) return;

    let html = `<li><a href="index.html">Home</a></li>
                <li><a href="buses.html">Search Buses</a></li>`;

    if (isLoggedIn()) {
        html += `<li><a href="history.html">My Bookings</a></li>
                 <li><a href="passenger_dashboard.html">Dashboard</a></li>
                 <li><a href="#" onclick="logout()" style="color:#ff6f00">Logout (${currentPassenger.full_name})</a></li>`;
    } else {
        html += `<li><a href="login.html" class="btn-login">Login</a></li>
                 <li><a href="register.html" class="btn-login">Register</a></li>`;
    }

    navLinks.innerHTML = html;
}

function toggleNav() {
    const navLinks = document.getElementById('navLinks');
    if (navLinks) navLinks.classList.toggle('show');
}

// ========== FETCH HELPERS ==========

async function apiGet(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`);
    return res.json();
}

async function apiPost(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return res.json();
}

async function apiPut(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return res.json();
}

async function apiDelete(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
    return res.json();
}

// ========== AUTH ==========

async function handleRegister(e) {
    e.preventDefault();
    const data = {
        passenger_id: Date.now(),
        full_name: $('#regName').value,
        email: $('#regEmail').value,
        phone: $('#regPhone').value,
        gender: $('#regGender').value,
        address: $('#regAddress').value,
        password: $('#regPassword').value
    };
    const result = await apiPost('/passengers/add/', data);
    if (result.error) {
        showAlert('alertContainer', result.error, 'error');
    } else {
        showAlert('alertContainer', 'Registration successful! Redirecting to login...', 'success');
        setTimeout(() => { window.location.href = 'login.html'; }, 1500);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const data = {
        email: $('#loginEmail').value,
        password: $('#loginPassword').value
    };
    const result = await apiPost('/passengers/login/', data);
    if (result.error) {
        showAlert('alertContainer', result.error, 'error');
    } else {
        currentPassenger = result.passenger;
        localStorage.setItem('currentPassenger', JSON.stringify(currentPassenger));
        showAlert('alertContainer', 'Login successful!', 'success');
        setTimeout(() => { window.location.href = 'index.html'; }, 1000);
    }
}

// ========== HOME PAGE ==========

function initHomePage() {
    loadPopularRoutes();
}

async function loadPopularRoutes() {
    const container = $('#routesGrid');
    if (!container) return;
    try {
        const data = await apiGet('/routes/');
        const routes = data.routes || [];
        if (routes.length === 0) {
            container.innerHTML = '<p class="no-results">No routes available yet. The admin needs to add routes.</p>';
            return;
        }
        container.innerHTML = routes.slice(0, 6).map(r => `
            <div class="route-card">
                <h3>${r.bus_name}</h3>
                <div class="route-info">
                    <span><strong>${r.source}</strong></span>
                    <span class="arrow">➡️</span>
                    <span><strong>${r.destination}</strong></span>
                </div>
                <p class="time">🕐 ${r.departure_time} - ${r.arrival_time}</p>
                <p class="fare">${formatCurrency(r.fare)}</p>
                <a href="buses.html?source=${encodeURIComponent(r.source)}&destination=${encodeURIComponent(r.destination)}" class="btn-book">Book Now</a>
            </div>
        `).join('');
    } catch (err) {
        container.innerHTML = '<p class="no-results">Unable to load routes. Make sure the server is running.</p>';
    }
}

function handleSearch(e) {
    e.preventDefault();
    const source = $('#searchSource').value;
    const destination = $('#searchDestination').value;
    const date = $('#searchDate').value;
    let url = 'buses.html?';
    if (source) url += `source=${encodeURIComponent(source)}&`;
    if (destination) url += `destination=${encodeURIComponent(destination)}&`;
    if (date) url += `date=${encodeURIComponent(date)}&`;
    window.location.href = url.slice(0, -1);
}

// ========== BUS SEARCH PAGE ==========

function initBusSearchPage() {
    const params = new URLSearchParams(window.location.search);
    const source = params.get('source') || '';
    const destination = params.get('destination') || '';
    const date = params.get('date') || '';

    if ($('#busSearchSource')) $('#busSearchSource').value = source;
    if ($('#busSearchDest')) $('#busSearchDest').value = destination;
    if ($('#busSearchDate')) $('#busSearchDate').value = date;

    if (source || destination) {
        searchBuses();
    } else {
        loadAllBuses();
    }
}

async function handleBusSearch(e) {
    e.preventDefault();
    searchBuses();
}

async function searchBuses() {
    const container = $('#busResults');
    if (!container) return;

    const source = ($('#busSearchSource') || {}).value || '';
    const destination = ($('#busSearchDest') || {}).value || '';

    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Searching buses...</p></div>';

    try {
        let url = '/routes/?';
        if (source) url += `source=${encodeURIComponent(source)}&`;
        if (destination) url += `destination=${encodeURIComponent(destination)}&`;

        const data = await apiGet(url);
        const routes = data.routes || [];

        if (routes.length === 0) {
            container.innerHTML = '<div class="no-results">No buses found for this route. Try different cities.</div>';
            return;
        }

        container.innerHTML = routes.map(r => {
            const dep = r.departure_time || '00:00';
            const arr = r.arrival_time || '00:00';
            const duration = calculateDuration(dep, arr);
            return `
            <div class="bus-card">
                <div class="bus-info">
                    <h3>${r.bus_name}</h3>
                    <span class="bus-type">${r.bus_type || 'Standard'}</span>
                    <div class="bus-timing">
                        <span class="time">${dep}</span>
                        <span class="duration">${duration}</span>
                        <span class="time">${arr}</span>
                    </div>
                    <p style="color:#666;font-size:0.9rem">${r.source} → ${r.destination}</p>
                </div>
                <div class="bus-pricing">
                    <p class="price">${formatCurrency(r.fare)}</p>
                    <p class="seats">per seat</p>
                </div>
                <button class="book-btn" onclick="startBooking('${r._id}', '${r.bus_name}', '${r.source}', '${r.destination}', ${r.fare}, '${dep}', '${arr}')">Book Now</button>
            </div>`;
        }).join('');
    } catch (err) {
        container.innerHTML = '<div class="no-results">Error fetching buses. Make sure the Django server is running on port 8000.</div>';
    }
}

async function loadAllBuses() {
    const container = $('#busResults');
    if (!container) return;
    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        const data = await apiGet('/routes/');
        const routes = data.routes || [];
        if (routes.length === 0) {
            container.innerHTML = '<div class="no-results">No routes available.</div>';
            return;
        }
        container.innerHTML = routes.map(r => {
            const dep = r.departure_time || '00:00';
            const arr = r.arrival_time || '00:00';
            const duration = calculateDuration(dep, arr);
            return `
            <div class="bus-card">
                <div class="bus-info">
                    <h3>${r.bus_name}</h3>
                    <span class="bus-type">${r.bus_type || 'Standard'}</span>
                    <div class="bus-timing">
                        <span class="time">${dep}</span>
                        <span class="duration">${duration}</span>
                        <span class="time">${arr}</span>
                    </div>
                    <p style="color:#666;font-size:0.9rem">${r.source} → ${r.destination}</p>
                </div>
                <div class="bus-pricing">
                    <p class="price">${formatCurrency(r.fare)}</p>
                    <p class="seats">per seat</p>
                </div>
                <button class="book-btn" onclick="startBooking('${r._id}', '${r.bus_name}', '${r.source}', '${r.destination}', ${r.fare}, '${dep}', '${arr}')">Book Now</button>
            </div>`;
        }).join('');
    } catch (err) {
        container.innerHTML = '<div class="no-results">Error loading routes.</div>';
    }
}

function calculateDuration(dep, arr) {
    try {
        const [dh, dm] = dep.split(':').map(Number);
        const [ah, am] = arr.split(':').map(Number);
        let diff = (ah * 60 + am) - (dh * 60 + dm);
        if (diff <= 0) diff += 24 * 60;
        const h = Math.floor(diff / 60);
        const m = diff % 60;
        return `${h}h ${m}m`;
    } catch {
        return 'N/A';
    }
}

function startBooking(routeId, busName, source, destination, fare, dep, arr) {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    const params = new URLSearchParams(window.location.search);
    const date = params.get('date') || new Date().toISOString().split('T')[0];

    bookingData = {
        routeId, busName, source, destination, fare, dep, arr, date
    };
    localStorage.setItem('bookingData', JSON.stringify(bookingData));
    window.location.href = 'booking.html';
}

// ========== BOOKING / SEAT SELECTION PAGE ==========

function initBookingPage() {
    bookingData = JSON.parse(localStorage.getItem('bookingData') || '{}');
    if (!bookingData.busName) {
        window.location.href = 'buses.html';
        return;
    }

    $('#busNameDisplay').textContent = bookingData.busName;
    $('#routeDisplay').textContent = `${bookingData.source} → ${bookingData.destination}`;
    $('#dateDisplay').textContent = bookingData.date;
    $('#fareDisplay').textContent = formatCurrency(bookingData.fare);

    selectedSeats = [];
    renderSeats();
    updateBookingSummary();
}

function renderSeats() {
    const grid = $('#seatGrid');
    if (!grid) return;

    const rows = ['A', 'B', 'C', 'D', 'E'];
    const cols = [1, 2, 3, 4, 5, 6, 7, 8];
    const bookedSeats = ['A3', 'B5', 'C2', 'D7', 'E1', 'A6', 'B8', 'C4'];

    let html = '';
    rows.forEach(row => {
        cols.forEach((col, ci) => {
            const seatId = `${row}${col}`;
            if (ci === 2 || ci === 5) {
                html += '<div class="seat-gap"></div>';
            }
            if (bookedSeats.includes(seatId)) {
                html += `<div class="seat booked" title="${seatId} - Booked">${seatId}</div>`;
            } else {
                html += `<div class="seat available" id="seat-${seatId}" title="${seatId}" onclick="toggleSeat('${seatId}')">${seatId}</div>`;
            }
        });
    });
    grid.innerHTML = html;
}

function toggleSeat(seatId) {
    const seatEl = $(`#seat-${seatId}`);
    if (!seatEl || seatEl.classList.contains('booked')) return;

    if (selectedSeats.includes(seatId)) {
        selectedSeats = selectedSeats.filter(s => s !== seatId);
        seatEl.classList.remove('selected');
        seatEl.classList.add('available');
    } else {
        if (selectedSeats.length >= 6) {
            alert('Maximum 6 seats per booking');
            return;
        }
        selectedSeats.push(seatId);
        seatEl.classList.remove('available');
        seatEl.classList.add('selected');
    }
    updateBookingSummary();
}

function updateBookingSummary() {
    const container = $('#selectedSummary');
    if (!container) return;

    const count = selectedSeats.length;
    const total = count * (bookingData.fare || 0);

    if (count === 0) {
        container.innerHTML = '<p style="color:#666">Click on seats to select them</p>';
    } else {
        container.innerHTML = `
            <div>
                <strong>Selected: </strong>${selectedSeats.join(', ')}
            </div>
            <div class="total">
                ${count} × ${formatCurrency(bookingData.fare)} = ${formatCurrency(total)}
            </div>`;
    }
}

function confirmBooking() {
    if (selectedSeats.length === 0) {
        alert('Please select at least one seat');
        return;
    }

    bookingData.selectedSeats = selectedSeats;
    bookingData.totalAmount = selectedSeats.length * bookingData.fare;
    localStorage.setItem('bookingData', JSON.stringify(bookingData));
    window.location.href = 'payment.html';
}

// ========== PAYMENT PAGE ==========

function initPaymentPage() {
    bookingData = JSON.parse(localStorage.getItem('bookingData') || '{}');
    if (!bookingData.busName || !bookingData.selectedSeats) {
        window.location.href = 'buses.html';
        return;
    }

    $('#payBusName').textContent = bookingData.busName;
    $('#payRoute').textContent = `${bookingData.source} → ${bookingData.destination}`;
    $('#payDate').textContent = bookingData.date;
    $('#paySeats').textContent = bookingData.selectedSeats.join(', ');
    $('#payFarePerSeat').textContent = formatCurrency(bookingData.fare);
    $('#payTotal').textContent = formatCurrency(bookingData.totalAmount);

    $$('.payment-option').forEach(opt => {
        opt.addEventListener('click', function () {
            $$('.payment-option').forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');
        });
    });
}

async function processPayment() {
    const selectedMethod = $('.payment-option.selected');
    if (!selectedMethod) {
        alert('Please select a payment method');
        return;
    }

    const method = selectedMethod.dataset.method;
    const btn = $('#payBtn');
    btn.textContent = 'Processing...';
    btn.disabled = true;

    const txnId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase();

    // Process payment
    const paymentData = {
        payment_id: Date.now(),
        booking_id: Date.now(),
        passenger_name: currentPassenger.full_name,
        amount: bookingData.totalAmount,
        payment_method: method,
        payment_status: 'Success',
        transaction_id: txnId
    };

    const paymentResult = await apiPost('/payments/add/', paymentData);

    // Create bookings for each seat
    for (const seat of bookingData.selectedSeats) {
        const booking = {
            booking_id: Date.now() + Math.floor(Math.random() * 1000),
            passenger_name: currentPassenger.full_name,
            bus_name: bookingData.busName,
            source: bookingData.source,
            destination: bookingData.destination,
            journey_date: bookingData.date,
            seat_number: seat,
            ticket_price: bookingData.fare,
            booking_status: 'Confirmed'
        };
        await apiPost('/bookings/add/', booking);
    }

    btn.textContent = 'Payment Successful!';
    btn.style.background = '#2e7d32';

    localStorage.removeItem('bookingData');

    setTimeout(() => {
        window.location.href = 'history.html';
    }, 1500);
}

// ========== BOOKING HISTORY ==========

function initHistoryPage() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    loadBookingHistory();
}

async function loadBookingHistory() {
    const container = $('#historyTableBody');
    if (!container) return;

    try {
        const data = await apiGet('/bookings/');
        const bookings = (data.bookings || []).filter(b =>
            b.passenger_name === currentPassenger.full_name
        );

        if (bookings.length === 0) {
            container.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:2rem;color:#666">No bookings found.</td></tr>';
            return;
        }

        container.innerHTML = bookings.map(b => `
            <tr>
                <td>${b.booking_id}</td>
                <td>${b.bus_name}</td>
                <td>${b.source} → ${b.destination}</td>
                <td>${b.journey_date}</td>
                <td>${b.seat_number}</td>
                <td>${formatCurrency(b.ticket_price)}</td>
                <td><span class="status-badge status-${b.booking_status.toLowerCase()}">${b.booking_status}</span></td>
                <td>
                    ${b.booking_status === 'Confirmed' ?
                        `<button class="action-btns btn-sm btn-delete" onclick="cancelBooking('${b._id}')">Cancel</button>` :
                        '-'}
                </td>
            </tr>
        `).join('');
    } catch (err) {
        container.innerHTML = '<tr><td colspan="8" class="no-results">Error loading bookings.</td></tr>';
    }
}

async function cancelBooking(id) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    try {
        await apiPut(`/bookings/update/${id}/`, { booking_status: 'Cancelled' });
        loadBookingHistory();
    } catch (err) {
        alert('Error cancelling booking');
    }
}

// ========== PASSENGER DASHBOARD ==========

function initPassengerDashboard() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    loadDashboardStats();
}

async function loadDashboardStats() {
    try {
        const data = await apiGet('/bookings/');
        const bookings = (data.bookings || []).filter(b =>
            b.passenger_name === currentPassenger.full_name
        );

        const today = new Date().toISOString().split('T')[0];

        const total = bookings.length;
        const upcoming = bookings.filter(b => b.journey_date >= today && b.booking_status === 'Confirmed').length;
        const completed = bookings.filter(b => b.journey_date < today || b.booking_status === 'Cancelled').length;
        const cancelled = bookings.filter(b => b.booking_status === 'Cancelled').length;

        $('#statTotal').textContent = total;
        $('#statUpcoming').textContent = upcoming;
        $('#statCompleted').textContent = completed;
        $('#statCancelled').textContent = cancelled;

        // Show recent bookings
        const tbody = $('#recentBookingsBody');
        if (tbody) {
            if (bookings.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#666">No bookings yet.</td></tr>';
            } else {
                tbody.innerHTML = bookings.slice(0, 5).map(b => `
                    <tr>
                        <td>${b.bus_name}</td>
                        <td>${b.source} → ${b.destination}</td>
                        <td>${b.journey_date}</td>
                        <td>${b.seat_number}</td>
                        <td><span class="status-badge status-${b.booking_status.toLowerCase()}">${b.booking_status}</span></td>
                        <td>${formatCurrency(b.ticket_price)}</td>
                    </tr>
                `).join('');
            }
        }
    } catch (err) {
        console.error('Error loading dashboard:', err);
    }
}

// ========== ADMIN DASHBOARD ==========

function initAdminDashboard() {
    loadAdminStats();
    loadAdminPassengers();
    loadAdminBuses();
    loadAdminRoutes();
    loadAdminBookings();
    loadAdminPayments();
}

async function loadAdminStats() {
    try {
        const [p, b, r, bk, py] = await Promise.all([
            apiGet('/passengers/'),
            apiGet('/buses/'),
            apiGet('/routes/'),
            apiGet('/bookings/'),
            apiGet('/payments/'),
        ]);

        $('#adminPassengerCount').textContent = (p.passengers || []).length;
        $('#adminBusCount').textContent = (b.buses || []).length;
        $('#adminRouteCount').textContent = (r.routes || []).length;
        $('#adminBookingCount').textContent = (bk.bookings || []).length;
        $('#adminPaymentCount').textContent = (py.payments || []).length;
    } catch (err) {
        console.error('Error loading admin stats:', err);
    }
}

// Admin Passengers
async function loadAdminPassengers() {
    const tbody = $('#adminPassengersBody');
    if (!tbody) return;
    try {
        const data = await apiGet('/passengers/');
        const passengers = data.passengers || [];
        tbody.innerHTML = passengers.map(p => `
            <tr>
                <td>${p.passenger_id}</td>
                <td>${p.full_name}</td>
                <td>${p.email}</td>
                <td>${p.phone}</td>
                <td>${p.gender}</td>
                <td>${p.address}</td>
                <td class="action-btns">
                    <button class="btn-sm btn-delete" onclick="deletePassenger('${p._id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="7">Error loading passengers</td></tr>';
    }
}

async function addPassenger() {
    const data = {
        passenger_id: parseInt($('#apId').value),
        full_name: $('#apName').value,
        email: $('#apEmail').value,
        phone: $('#apPhone').value,
        gender: $('#apGender').value,
        address: $('#apAddress').value,
        password: $('#apPassword').value
    };
    const result = await apiPost('/passengers/add/', data);
    if (result.error) {
        showAlert('adminAlert', result.error, 'error');
    } else {
        showAlert('adminAlert', 'Passenger added successfully', 'success');
        loadAdminPassengers();
        loadAdminStats();
        ['apId', 'apName', 'apEmail', 'apPhone', 'apAddress', 'apPassword'].forEach(id => $(`#${id}`).value = '');
    }
}

async function deletePassenger(id) {
    if (!confirm('Delete this passenger?')) return;
    await apiDelete(`/passengers/delete/${id}/`);
    loadAdminPassengers();
    loadAdminStats();
}

// Admin Buses
async function loadAdminBuses() {
    const tbody = $('#adminBusesBody');
    if (!tbody) return;
    try {
        const data = await apiGet('/buses/');
        const buses = data.buses || [];
        tbody.innerHTML = buses.map(b => `
            <tr>
                <td>${b.bus_id}</td>
                <td>${b.bus_name}</td>
                <td>${b.bus_number}</td>
                <td>${b.bus_type}</td>
                <td>${b.total_seats}</td>
                <td>${b.operator_name}</td>
                <td class="action-btns">
                    <button class="btn-sm btn-delete" onclick="deleteBus('${b._id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="7">Error loading buses</td></tr>';
    }
}

async function addBus() {
    const data = {
        bus_id: parseInt($('#abId').value),
        bus_name: $('#abName').value,
        bus_number: $('#abNumber').value,
        bus_type: $('#abType').value,
        total_seats: parseInt($('#abSeats').value),
        operator_name: $('#abOperator').value
    };
    const result = await apiPost('/buses/add/', data);
    if (result.error) {
        showAlert('adminAlert', result.error, 'error');
    } else {
        showAlert('adminAlert', 'Bus added successfully', 'success');
        loadAdminBuses();
        loadAdminStats();
        ['abId', 'abName', 'abNumber', 'abSeats', 'abOperator'].forEach(id => $(`#${id}`).value = '');
    }
}

async function deleteBus(id) {
    if (!confirm('Delete this bus?')) return;
    await apiDelete(`/buses/delete/${id}/`);
    loadAdminBuses();
    loadAdminStats();
}

// Admin Routes
async function loadAdminRoutes() {
    const tbody = $('#adminRoutesBody');
    if (!tbody) return;
    try {
        const data = await apiGet('/routes/');
        const routes = data.routes || [];
        tbody.innerHTML = routes.map(r => `
            <tr>
                <td>${r.route_id}</td>
                <td>${r.bus_name}</td>
                <td>${r.source}</td>
                <td>${r.destination}</td>
                <td>${r.departure_time}</td>
                <td>${r.arrival_time}</td>
                <td>${formatCurrency(r.fare)}</td>
                <td class="action-btns">
                    <button class="btn-sm btn-delete" onclick="deleteRoute('${r._id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="8">Error loading routes</td></tr>';
    }
}

async function addRoute() {
    const data = {
        route_id: parseInt($('#arId').value),
        bus_name: $('#arBusName').value,
        source: $('#arSource').value,
        destination: $('#arDestination').value,
        departure_time: $('#arDepTime').value,
        arrival_time: $('#arArrTime').value,
        fare: parseFloat($('#arFare').value)
    };
    const result = await apiPost('/routes/add/', data);
    if (result.error) {
        showAlert('adminAlert', result.error, 'error');
    } else {
        showAlert('adminAlert', 'Route added successfully', 'success');
        loadAdminRoutes();
        loadAdminStats();
        ['arId', 'arBusName', 'arSource', 'arDestination', 'arDepTime', 'arArrTime', 'arFare'].forEach(id => $(`#${id}`).value = '');
    }
}

async function deleteRoute(id) {
    if (!confirm('Delete this route?')) return;
    await apiDelete(`/routes/delete/${id}/`);
    loadAdminRoutes();
    loadAdminStats();
}

// Admin Bookings
async function loadAdminBookings() {
    const tbody = $('#adminBookingsBody');
    if (!tbody) return;
    try {
        const data = await apiGet('/bookings/');
        const bookings = data.bookings || [];
        tbody.innerHTML = bookings.map(b => `
            <tr>
                <td>${b.booking_id}</td>
                <td>${b.passenger_name}</td>
                <td>${b.bus_name}</td>
                <td>${b.source} → ${b.destination}</td>
                <td>${b.journey_date}</td>
                <td>${b.seat_number}</td>
                <td>${formatCurrency(b.ticket_price)}</td>
                <td><span class="status-badge status-${b.booking_status.toLowerCase()}">${b.booking_status}</span></td>
                <td class="action-btns">
                    <button class="btn-sm btn-delete" onclick="deleteBooking('${b._id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="9">Error loading bookings</td></tr>';
    }
}

async function deleteBooking(id) {
    if (!confirm('Delete this booking?')) return;
    await apiDelete(`/bookings/delete/${id}/`);
    loadAdminBookings();
    loadAdminStats();
}

// Admin Payments
async function loadAdminPayments() {
    const tbody = $('#adminPaymentsBody');
    if (!tbody) return;
    try {
        const data = await apiGet('/payments/');
        const payments = data.payments || [];
        tbody.innerHTML = payments.map(p => `
            <tr>
                <td>${p.payment_id}</td>
                <td>${p.booking_id}</td>
                <td>${p.passenger_name}</td>
                <td>${formatCurrency(p.amount)}</td>
                <td>${p.payment_method}</td>
                <td><span class="status-badge status-${p.payment_status.toLowerCase()}">${p.payment_status}</span></td>
                <td>${p.transaction_id}</td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="7">Error loading payments</td></tr>';
    }
}

// Admin Tab switching
function switchAdminTab(tab) {
    $$('.admin-tab-content').forEach(c => c.classList.remove('active'));
    $$('.tab-btn').forEach(b => b.classList.remove('active'));
    $(`#${tab}`).classList.add('active');
    event.target.classList.add('active');
}

async function seedSampleData() {
    const result = await apiPost('/seed/', {});
    if (result.message) {
        showAlert('adminAlert', result.message, 'success');
        loadAdminStats();
        loadAdminPassengers();
        loadAdminBuses();
        loadAdminRoutes();
        loadAdminBookings();
        loadAdminPayments();
    }
}

// ========== INIT ==========

document.addEventListener('DOMContentLoaded', () => {
    updateNav();

    const page = document.body.dataset.page;
    switch (page) {
        case 'home': initHomePage(); break;
        case 'bus-search': initBusSearchPage(); break;
        case 'booking': initBookingPage(); break;
        case 'payment': initPaymentPage(); break;
        case 'history': initHistoryPage(); break;
        case 'passenger-dashboard': initPassengerDashboard(); break;
        case 'admin-dashboard': initAdminDashboard(); break;
    }
});
