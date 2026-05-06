let rides = [];
let bookings = [];
let selectedTripType = "daily";

const qs = (selector) => document.querySelector(selector);
const qsa = (selector) => [...document.querySelectorAll(selector)];

const rideResults = qs("#rideResults");
const bookingList = qs("#bookingList");
const toast = qs("#toast");

const icons = {
  armchair: "M6 11V7a4 4 0 0 1 8 0v4M5 11h10a2 2 0 0 1 2 2v5H3v-5a2 2 0 0 1 2-2Zm1 7v3m8-3v3",
  car: "M5 17h14M7 17v2m10-2v2M6 13l2-5h8l2 5M5 13h14v4H5z",
  "check-circle": "M8 12l2.5 2.5L16 9M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3-12-2 5-5 2 2-5 5-2Z",
  "layout-dashboard": "M4 5h7v6H4V5Zm9 0h7v4h-7V5ZM4 13h7v6H4v-6Zm9-2h7v8h-7v-8Z",
  leaf: "M5 19c8 0 14-6 14-14-8 0-14 6-14 14Zm0 0c0-4 2-7 6-9",
  "map-pin": "M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  moon: "M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5Z",
  "plus-circle": "M12 8v8m-4-4h8M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  route: "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.5 15.5h3A3.5 3.5 0 0 0 15 12v-1",
  search: "M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm5.5-2 5 5",
  send: "M21 3 10 14m11-11-7 18-4-7-7-4 18-7Z",
  "shield-check": "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-5",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.1-5.6-2.9-5.6 2.9 1.1-6.1L3 9.6l6.2-.9L12 3Z",
  sun: "M12 4V2m0 20v-2m8-8h2M2 12h2m14.4-6.4 1.4-1.4M4.2 19.8l1.4-1.4m0-12.8L4.2 4.2m15.6 15.6-1.4-1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m11-11a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 11v-2a4 4 0 0 0-3-3.9m-2-11.7a4 4 0 0 1 0 7.6",
  wallet: "M3 7h16a2 2 0 0 1 2 2v10H5a2 2 0 0 1-2-2V7Zm0 0a2 2 0 0 1 2-2h13v2m14 6h-4v4h4",
};

function createIcons() {
  qsa("[data-icon]").forEach((element) => {
    const name = element.dataset.icon;
    const path = icons[name] || icons.route;
    element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg>`;
  });
}

function formatMoney(amount) {
  return `Rs. ${Number(amount).toLocaleString("en-IN")}`;
}

function normalise(value) {
  return value.trim().toLowerCase();
}

function icon(name) {
  return `<span data-icon="${name}"></span>`;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Something went wrong" }));
    throw new Error(error.message || "Something went wrong");
  }

  return response.json();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function switchView(view) {
  qsa(".view").forEach((section) => section.classList.remove("active"));
  qsa(".nav-item").forEach((link) => link.classList.toggle("active", link.dataset.viewLink === view));
  qs(`#${view}View`).classList.add("active");
  qs(`#${view}View`).scrollIntoView({ behavior: "smooth", block: "start" });
}

function scoreRide(ride, pickup, destination) {
  let score = 0;
  const from = normalise(ride.from);
  const to = normalise(ride.to);

  if (pickup && from.includes(pickup)) score += 2;
  if (destination && to.includes(destination)) score += 3;
  if (pickup && destination && ride.direction.toLowerCase().includes("bound")) score += 1;

  return score;
}

function getFilteredRides() {
  const pickup = normalise(qs("#pickupInput").value);
  const destination = normalise(qs("#destinationInput").value);

  return rides
    .map((ride) => ({ ...ride, score: scoreRide(ride, pickup, destination) }))
    .filter((ride) => ride.seats > 0)
    .filter((ride) => !pickup || !destination || ride.score > 0)
    .sort((a, b) => b.score - a.score || a.price - b.price);
}

function renderRides() {
  const filtered = getFilteredRides();

  if (!filtered.length) {
    rideResults.innerHTML = `
      <div class="empty-state">
        No matching rides yet. Try a nearby area or publish your own vehicle for this route.
      </div>
    `;
    createIcons();
    return;
  }

  rideResults.innerHTML = filtered
    .map(
      (ride) => `
        <article class="ride-card">
          <div class="ride-top">
            <div class="driver">
              <span class="avatar">${ride.driver[0]}</span>
              <div>
                <strong>${ride.driver}</strong>
                <p>${ride.vehicle}</p>
              </div>
            </div>
            <span class="price">${formatMoney(ride.price)}</span>
          </div>
          <div>
            <strong>${ride.from} to ${ride.to}</strong>
            <p>${selectedTripType === "daily" ? "Repeats on weekdays" : "Single trip"} at ${ride.time}</p>
          </div>
          <div class="ride-meta">
            <span class="meta-item">${icon("armchair")} ${ride.seats} seats</span>
            <span class="meta-item">${icon("star")} ${ride.rating}</span>
            <span class="meta-item">${icon("compass")} ${ride.direction}</span>
            <span class="meta-item">${icon("wallet")} Earn ${formatMoney(ride.seats * ride.price)}</span>
          </div>
          <div class="tag-row">
            ${ride.verified ? `<span class="tag">${icon("shield-check")} Verified</span>` : ""}
            <span class="tag">${icon("route")} Same direction</span>
          </div>
          <button class="primary-button wide" type="button" data-book="${ride.id}">
            ${icon("check-circle")} Book seat
          </button>
        </article>
      `,
    )
    .join("");

  createIcons();
}

function renderDashboard() {
  const totalEarnings = bookings.reduce((sum, booking) => sum + booking.price, 0);
  const totalSeats = bookings.length;
  const co2 = (totalSeats * 1.8).toFixed(1);

  qs("#totalEarnings").textContent = formatMoney(totalEarnings);
  qs("#totalSeats").textContent = totalSeats;
  qs("#co2Saved").textContent = `${co2} kg`;
  qs("#sidebarEarnings").textContent = `${formatMoney(totalEarnings)} earned`;
  qs("#sidebarSeats").textContent = `${totalSeats} seats shared`;

  if (!bookings.length) {
    bookingList.innerHTML = `<div class="empty-state">Bookings will appear here after someone reserves a seat.</div>`;
    return;
  }

  bookingList.innerHTML = bookings
    .map(
      (booking) => `
        <article class="booking-item">
          <div>
            <strong>${booking.driver}'s ride</strong>
            <p>${booking.from} to ${booking.to} at ${booking.time}</p>
          </div>
          <strong>${formatMoney(booking.price)}</strong>
        </article>
      `,
    )
    .join("");
}

async function refreshData() {
  const data = await api("/api/state");
  rides = data.rides;
  bookings = data.bookings;
  renderRides();
  renderDashboard();
}

function updateEarningPreview() {
  const seats = Number(qs("#offerSeats").value || 0);
  const price = Number(qs("#offerPrice").value || 0);
  qs("#earningPreview").textContent = formatMoney(seats * price);
}

async function addRide(event) {
  event.preventDefault();

  const ride = {
    driver: qs("#driverName").value.trim(),
    vehicle: qs("#vehicleName").value.trim(),
    from: qs("#offerFrom").value.trim(),
    to: qs("#offerTo").value.trim(),
    time: qs("#offerTime").value,
    seats: Number(qs("#offerSeats").value),
    price: Number(qs("#offerPrice").value),
    direction: qs("#offerDirection").value,
  };

  try {
    const created = await api("/api/rides", {
      method: "POST",
      body: JSON.stringify(ride),
    });
    await refreshData();
    qs("#pickupInput").value = created.from;
    qs("#destinationInput").value = created.to;
    showToast("Ride published. People going the same way can now book your seats.");
    switchView("search");
    event.target.reset();
    qs("#offerSeats").value = 2;
    qs("#offerPrice").value = 120;
    updateEarningPreview();
  } catch (error) {
    showToast(error.message);
  }
}

async function bookRide(rideId) {
  try {
    const result = await api(`/api/rides/${rideId}/book`, { method: "POST" });
    await refreshData();
    showToast(`Seat booked with ${result.booking.driver}. Driver earns ${formatMoney(result.booking.price)}.`);
  } catch (error) {
    showToast(error.message);
  }
}

qsa("[data-view-link], [data-switch-view]").forEach((element) => {
  element.addEventListener("click", (event) => {
    event.preventDefault();
    switchView(element.dataset.viewLink || element.dataset.switchView);
  });
});

qsa("[data-trip-type]").forEach((button) => {
  button.addEventListener("click", () => {
    selectedTripType = button.dataset.tripType;
    qsa("[data-trip-type]").forEach((item) => item.classList.toggle("active", item === button));
    renderRides();
  });
});

qs("#searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  renderRides();
});

qs("#offerForm").addEventListener("submit", addRide);
qs("#offerSeats").addEventListener("input", updateEarningPreview);
qs("#offerPrice").addEventListener("input", updateEarningPreview);

rideResults.addEventListener("click", (event) => {
  const button = event.target.closest("[data-book]");
  if (button) bookRide(Number(button.dataset.book));
});

qs("#themeToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("dark");
  const isDark = document.documentElement.classList.contains("dark");
  qs("#themeToggle").innerHTML = icon(isDark ? "sun" : "moon");
  createIcons();
});

refreshData().catch((error) => showToast(error.message));
updateEarningPreview();
createIcons();
