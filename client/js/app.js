const API_BASE_URL = "https://campus-find-1-7y4r.onrender.com0/api";

document.addEventListener("DOMContentLoaded", () => {
    initializeMobileMenu();
    initializeHomepage();
});


// ==========================================
// 1. HOMEPAGE INITIALIZATION
// ==========================================

function initializeHomepage() {
    const itemsGrid = document.getElementById("itemsGrid");

    // Only run homepage listing functionality when
    // the items grid exists on the current page.
    if (!itemsGrid) return;

    loadItems();
    loadHomepageStatistics();

    const searchButton = document.getElementById("searchButton");
    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");

    if (searchButton) {
        searchButton.addEventListener("click", loadItems);
    }

    if (searchInput) {
        searchInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                loadItems();
            }
        });
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", loadItems);
    }

    document.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".filter-tab").forEach((button) => {
                button.classList.remove("active");
            });

            tab.classList.add("active");
            loadItems();
        });
    });
}


// ==========================================
// 2. FETCH AND DISPLAY APPROVED ITEMS
// ==========================================

async function loadItems() {
    const itemsGrid = document.getElementById("itemsGrid");

    if (!itemsGrid) return;

    itemsGrid.innerHTML = `
        <div class="loading-message">
            Loading campus listings...
        </div>
    `;

    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");

    const activeTab = document.querySelector(".filter-tab.active");

    const search = searchInput ? searchInput.value.trim() : "";
    const category = categoryFilter ? categoryFilter.value : "";
    const itemType = activeTab ? activeTab.dataset.type : "";

    const params = new URLSearchParams();

    params.set("limit", "6");

    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (itemType) params.set("itemType", itemType);

    try {
        const response = await fetch(
            `${API_BASE_URL}/items?${params.toString()}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to load campus listings."
            );
        }

        const items = Array.isArray(result.data) ? result.data : [];

        displayItems(items);

        updateListingCount(
            result.pagination?.totalItems ?? result.count ?? items.length
        );

    } catch (error) {
        console.error("Item loading error:", error);

        itemsGrid.innerHTML = `
            <div class="loading-message">
                <h3>Unable to load listings</h3>
                <p>${escapeHTML(error.message)}</p>
                <button class="btn btn-primary" onclick="loadItems()">
                    Try Again
                </button>
            </div>
        `;

        updateListingCount(0);
    }
}


// ==========================================
// 3. DISPLAY ITEM CARDS
// ==========================================

function displayItems(items) {
    const itemsGrid = document.getElementById("itemsGrid");

    if (!itemsGrid) return;

    if (!items.length) {
        itemsGrid.innerHTML = `
            <div class="loading-message">
                <h3>No items found</h3>
                <p>Try another keyword or category.</p>
            </div>
        `;

        return;
    }

    itemsGrid.innerHTML = items.map((item) => {
        const title = escapeHTML(item.title || "Untitled Item");
        const description = escapeHTML(
            item.description || "No description provided."
        );

        const category = escapeHTML(item.category || "Other");
        const location = escapeHTML(item.location || "Location unavailable");

        const itemType = item.itemType === "Lost" ? "Lost" : "Found";

        const date = formatDate(item.date || item.createdAt);

        const imageURL = getImageURL(item.image);

        const imageContent = imageURL
            ? `
                <img
                    src="${imageURL}"
                    alt="${title}"
                    class="item-image"
                    loading="lazy"
                    onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';"
                >
                <div class="item-image-placeholder" style="display:none;">
                    <span>⌕</span>
                </div>
            `
            : `
                <div class="item-image-placeholder">
                    <span>⌕</span>
                </div>
            `;

        return `
            <article class="item-card">

                <div class="item-card-image">
                    ${imageContent}

                    <span class="item-type-badge ${itemType.toLowerCase()}">
                        ${itemType}
                    </span>
                </div>

                <div class="item-card-content">

                    <span class="item-category">
                        ${category}
                    </span>

                    <h3>${title}</h3>

                    <p class="item-description">
                        ${description}
                    </p>

                    <div class="item-meta">
                        <span>📍 ${location}</span>
                        <span>📅 ${date}</span>
                    </div>

                    <a
                        href="pages/item-details.html?id=${encodeURIComponent(item._id)}"
                        class="item-view-link"
                    >
                        View Details →
                    </a>

                </div>

            </article>
        `;
    }).join("");
}


// ==========================================
// 4. HOMEPAGE LISTING COUNT
// ==========================================

function updateListingCount(count) {
    const listingCount = document.getElementById("listingCount");

    if (!listingCount) return;

    listingCount.textContent =
        `${count} ${count === 1 ? "item" : "items"} found`;
}


// ==========================================
// 5. HOMEPAGE STATISTICS
// ==========================================

async function loadHomepageStatistics() {
    try {
        const response = await fetch(`${API_BASE_URL}/items?limit=50`);

        const result = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load statistics.");
        }

        const items = Array.isArray(result.data) ? result.data : [];

        const totalItems = result.pagination?.totalItems ?? result.count ?? items.length;

        // The public endpoint returns Approved items only.
        // These figures are therefore based on approved items.
        const resolvedItems = items.filter(
            item => item.status === "Resolved"
        ).length;

        const activeItems = items.filter(
            item => item.status === "Approved"
        ).length;

        updateStatistic("totalItems", totalItems);
        updateStatistic("resolvedItems", resolvedItems);
        updateStatistic("activeItems", activeItems);

    } catch (error) {
        console.error("Statistics error:", error);
    }
}

function updateStatistic(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }
}


// ==========================================
// 6. IMAGE URL HANDLING
// ==========================================

function getImageURL(image) {
    if (!image || typeof image !== "string") {
        return "";
    }

    if (image.startsWith("https://") || image.startsWith("http://")) {
        return image;
    }

    if (image.startsWith("/")) {
        return `https://campus-find-1-7y4r.onrender.com0${image}`;
    }

    return `https://campus-find-1-7y4r.onrender.com0/${image}`;
}


// ==========================================
// 7. DATE FORMATTING
// ==========================================

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// ==========================================
// 8. MOBILE NAVIGATION
// ==========================================

function initializeMobileMenu() {
    const mobileMenu = document.getElementById("mobileMenu");
    const navLinks = document.querySelector(".nav-links");

    if (!mobileMenu || !navLinks) return;

    mobileMenu.addEventListener("click", () => {
        navLinks.classList.toggle("active");

        const isOpen = navLinks.classList.contains("active");

        mobileMenu.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
            mobileMenu.setAttribute("aria-expanded", "false");
        });
    });
}


// ==========================================
// 9. HTML ESCAPING
// ==========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[character];
    });
}