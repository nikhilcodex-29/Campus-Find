const API_BASE_URL = "http://localhost:5000/api";

document.addEventListener("DOMContentLoaded", () => {
    const token =
        localStorage.getItem("campusFindToken") ||
        localStorage.getItem("token") ||
        localStorage.getItem("authToken") ||
        localStorage.getItem("accessToken");

    const user = JSON.parse(
        localStorage.getItem("campusFindUser") || "null"
    );

    const reportsContainer = document.getElementById("reportsContainer");
    const claimsContainer = document.getElementById("claimsContainer");

    let allReports = [];
    let activeFilter = "All";

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // Display user information
    if (user) {
        document.getElementById("userName").textContent =
            user.name || "CampusFind Member";

        document.getElementById("userEmail").textContent =
            user.email || "";

        document.getElementById("userAvatar").textContent =
            (user.name || "U").charAt(0).toUpperCase();
    }

    // Logout
    document.getElementById("logoutButton").addEventListener("click", () => {
        localStorage.removeItem("campusFindToken");
        localStorage.removeItem("token");
        localStorage.removeItem("authToken");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("campusFindUser");

        window.location.href = "login.html";
    });

    // Load reports
    loadDashboard();

    async function loadDashboard() {
        try {
            const response = await fetch(
                `${API_BASE_URL}/items/my-items`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to load reports.");
            }

            allReports = result.data || [];

            updateStatistics();
            renderReports();
            renderClaims();

        } catch (error) {
            console.error("Dashboard error:", error);

            reportsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>Unable to load reports</h3>
                    <p>${escapeHTML(error.message)}</p>
                    <button class="retry-button" id="retryButton">
                        Try Again
                    </button>
                </div>
            `;

            document.getElementById("retryButton")
                ?.addEventListener("click", loadDashboard);

            claimsContainer.innerHTML = `
                <div class="empty-state">
                    Claim activity could not be loaded.
                </div>
            `;
        }
    }

    // Statistics
    function updateStatistics() {
        document.getElementById("totalReports").textContent =
            allReports.length;

        document.getElementById("pendingReports").textContent =
            allReports.filter(item => item.status === "Pending").length;

        document.getElementById("approvedReports").textContent =
            allReports.filter(item => item.status === "Approved").length;

        document.getElementById("resolvedReports").textContent =
            allReports.filter(item => item.status === "Resolved").length;
    }

    // Filters
    document.querySelectorAll(".filter-button").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".filter-button")
                .forEach(item => item.classList.remove("active"));

            button.classList.add("active");

            activeFilter = button.dataset.filter;
            renderReports();
        });
    });

    // Display reports
    function renderReports() {
        const filteredReports = activeFilter === "All"
            ? allReports
            : allReports.filter(item => item.status === activeFilter);

        if (!filteredReports.length) {
            reportsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No reports found</h3>
                    <p>Your reports matching this filter will appear here.</p>
                    <a href="report.html" class="text-link">
                        + Submit a report
                    </a>
                </div>
            `;
            return;
        }

        reportsContainer.innerHTML = filteredReports.map(item => `
            <article class="report-item">
                <div class="report-information">
                    <span class="report-type">
                        ${escapeHTML(item.itemType || "Item")}
                    </span>

                    <h3>${escapeHTML(item.title)}</h3>

                    <p>${escapeHTML(item.description)}</p>

                    <div class="report-meta">
                        <span>📍 ${escapeHTML(item.location)}</span>
                        <span>📅 ${formatDate(item.date)}</span>
                    </div>
                </div>

                <div class="report-actions">
                    <span class="status-badge ${statusClass(item.status)}">
                        ${escapeHTML(item.status)}
                    </span>

                    ${
                        item.status === "Pending"
                        ? `<button class="delete-button"
                             data-id="${escapeHTML(item._id)}">
                             Delete
                           </button>`
                        : ""
                    }
                </div>
            </article>
        `).join("");

        reportsContainer.querySelectorAll(".delete-button")
            .forEach(button => {
                button.addEventListener("click", () => {
                    deleteReport(button.dataset.id);
                });
            });
    }

    // Claim activity
    function renderClaims() {
        const claims = allReports.filter(item =>
            item.status === "Claim Requested" ||
            item.status === "Resolved" ||
            item.status === "Approved" && item.claimMessage
        );

        if (!claims.length) {
            claimsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No claim activity yet</h3>
                    <p>Claims related to your found reports will appear here.</p>
                </div>
            `;
            return;
        }

        claimsContainer.innerHTML = claims.map(item => `
            <article class="claim-item">
                <h3>${escapeHTML(item.title)}</h3>

                <p>
                    ${
                        item.claimMessage
                            ? escapeHTML(item.claimMessage)
                            : "A claim has been associated with this report."
                    }
                </p>

                <span class="status-badge ${statusClass(item.status)}">
                    ${escapeHTML(item.status)}
                </span>
            </article>
        `).join("");
    }

    // Delete a pending report
    async function deleteReport(id) {
        if (!confirm("Are you sure you want to delete this report?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/items/${encodeURIComponent(id)}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to delete report.");
            }

            allReports = allReports.filter(item => item._id !== id);

            updateStatistics();
            renderReports();
            renderClaims();

        } catch (error) {
            alert(error.message);
        }
    }

    function statusClass(status) {
        return String(status || "Pending")
            .toLowerCase()
            .replace(/\s+/g, "-");
    }

    function formatDate(date) {
        if (!date) return "Date unavailable";

        const parsed = new Date(date);

        return Number.isNaN(parsed.getTime())
            ? "Date unavailable"
            : parsed.toLocaleDateString("en-IN");
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }
});