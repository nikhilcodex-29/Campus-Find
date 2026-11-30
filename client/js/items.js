const API_URL = 'http://localhost:5000/api';
const SERVER_URL = 'http://localhost:5000';

const itemsGrid = document.getElementById('itemsGrid');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const typeFilter = document.getElementById('typeFilter');
const resultCount = document.getElementById('resultCount');

let allItems = [];

function escapeHTML(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function getImageURL(image) {
    if (!image) return '';

    if (image.startsWith('http://') || image.startsWith('https://')) {
        return image;
    }

    return `${SERVER_URL}${image.startsWith('/') ? '' : '/'}${image}`;
}

async function loadItems() {
    try {
        itemsGrid.innerHTML = '<p class="loading">Loading items...</p>';

        const response = await fetch(`${API_URL}/items`);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Unable to load items.');
        }

        allItems = Array.isArray(result)
            ? result
            : Array.isArray(result.data)
                ? result.data
                : [];

        // Only show approved reports.
        allItems = allItems.filter(item =>
            item.status === 'Approved'
        );

        renderItems();

    } catch (error) {
        console.error('Loading items error:', error);

        itemsGrid.innerHTML = `
            <p class="empty-state">
                Unable to load items. Please try again later.
            </p>
        `;

        resultCount.textContent = 'Items unavailable';
    }
}

function renderItems() {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const type = typeFilter.value;

    const filteredItems = allItems.filter(item => {
        const searchableText = `
            ${item.title || ''}
            ${item.description || ''}
            ${item.location || ''}
        `.toLowerCase();

        return (
            searchableText.includes(search) &&
            (!category || item.category === category) &&
            (!type || item.itemType === type)
        );
    });

    resultCount.textContent =
        `${filteredItems.length} item(s) found`;

    if (filteredItems.length === 0) {
        itemsGrid.innerHTML = `
            <p class="empty-state">
                No matching items found.
                Try changing your search or filters.
            </p>
        `;
        return;
    }

    itemsGrid.innerHTML = filteredItems.map(item => {
        const image = item.image
            ? `
                <img
                    class="item-image"
                    src="${escapeHTML(getImageURL(item.image))}"
                    alt="${escapeHTML(item.title)}"
                    onerror="this.style.display='none'"
                >
              `
            : `
                <div class="image-placeholder">⌕</div>
              `;

        return `
            <article class="item-card">

                ${image}

                <div class="item-content">

                    <span class="item-type">
                        ${escapeHTML(item.itemType || 'Item')}
                    </span>

                    <h3>
                        ${escapeHTML(item.title || 'Untitled item')}
                    </h3>

                    <p class="item-description">
                        ${escapeHTML(
                            item.description || 'No description provided.'
                        )}
                    </p>

                    <div class="item-meta">
                        <div>
                            📍 ${escapeHTML(
                                item.location || 'Location not specified'
                            )}
                        </div>

                        <div>
                            🏷️ ${escapeHTML(item.category || 'Other')}
                        </div>
                    </div>

                    <a
                        class="claim-button"
                        href="item-details.html?id=${encodeURIComponent(item._id)}"
                    >
                        View Details →
                    </a>

                </div>

            </article>
        `;
    }).join('');
}

// Search button
document.getElementById('searchButton')
    .addEventListener('click', renderItems);

// Reset filters
document.getElementById('resetButton')
    .addEventListener('click', () => {

        searchInput.value = '';
        categoryFilter.value = '';
        typeFilter.value = '';

        renderItems();
    });

// Live search
searchInput.addEventListener('input', renderItems);

categoryFilter.addEventListener('change', renderItems);

typeFilter.addEventListener('change', renderItems);

// Account navigation
const accountLink = document.getElementById('accountLink');

const user = JSON.parse(
    localStorage.getItem('campusFindUser') || 'null'
);

if (user && accountLink) {
    accountLink.textContent = 'My Account';
    accountLink.href = 'dashboard.html';
}

loadItems();