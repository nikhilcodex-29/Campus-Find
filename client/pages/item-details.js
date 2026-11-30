const API_URL = 'http://localhost:5000/api';
const SERVER_URL = 'http://localhost:5000';

const params = new URLSearchParams(window.location.search);
const itemId = params.get('id');

const itemDetails = document.getElementById('itemDetails');

const matchesSection = document.getElementById('matchesSection');
const matchesContainer = document.getElementById('matchesContainer');

const claimSection = document.getElementById('claimSection');
const claimForm = document.getElementById('claimForm');
const claimButton = document.getElementById('claimButton');
const claimStatus = document.getElementById('claimMessageStatus');

const token =
    localStorage.getItem('campusFindToken') ||
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('accessToken');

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

function showError(message) {
    itemDetails.innerHTML = `
        <div class="loading">
            ${escapeHTML(message)}
        </div>
    `;
}

async function loadItem() {

    if (!itemId || !/^[a-fA-F0-9]{24}$/.test(itemId)) {
        showError('Invalid item ID. Please return to the items page and try again.');
        return;
    }

    try {
        itemDetails.innerHTML = `
            <p class="loading">Loading item details...</p>
        `;

        const response = await fetch(
            `${API_URL}/items/${encodeURIComponent(itemId)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Item not found.');
        }

        const item = result.data || result.item || result;

        if (!item || !item._id) {
            throw new Error('Invalid item information received.');
        }

        renderItem(item);

        if (item.status === 'Approved') {
            await loadMatches();
        }

    } catch (error) {
        console.error('Item details error:', error);
        showError(error.message);
    }
}

function renderItem(item) {

    const image = item.image
        ? `
            <img
                class="details-image"
                src="${escapeHTML(getImageURL(item.image))}"
                alt="${escapeHTML(item.title || 'Item image')}"
            >
          `
        : `
            <div class="image-placeholder">⌕</div>
          `;

    itemDetails.innerHTML = `
        ${image}

        <span class="type-badge">
            ${escapeHTML(item.itemType || 'Item')}
        </span>

        <h1>
            ${escapeHTML(item.title || 'Untitled item')}
        </h1>

        <p class="description">
            ${escapeHTML(
                item.description || 'No description available.'
            )}
        </p>

        <div class="item-info">

            <p>
                <strong>Category:</strong>
                ${escapeHTML(item.category || 'Other')}
            </p>

            <p>
                <strong>Location:</strong>
                ${escapeHTML(item.location || 'Not specified')}
            </p>

            <p>
                <strong>Date:</strong>
                ${escapeHTML(
                    item.date
                        ? new Date(item.date).toLocaleDateString()
                        : 'Not specified'
                )}
            </p>

            <p>
                <strong>Status:</strong>
                ${escapeHTML(item.status || 'Unknown')}
            </p>

        </div>
    `;

    // Show claim form only for approved Found items.
    if (
        item.itemType === 'Found' &&
        item.status === 'Approved'
    ) {
        claimSection.hidden = false;

        if (!token) {
            claimForm.innerHTML = `
                <p>
                    Please
                    <a href="login.html">log in</a>
                    to submit a claim.
                </p>
            `;
        }

    } else {
        claimSection.hidden = true;
    }
}

async function loadMatches() {

    if (!matchesSection || !matchesContainer) return;

    matchesSection.hidden = false;

    matchesContainer.innerHTML = `
        <p class="no-matches">
            Finding potentially matching items...
        </p>
    `;

    try {
        const response = await fetch(
            `${API_URL}/items/${encodeURIComponent(itemId)}/matches`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || 'Matching service unavailable.'
            );
        }

        const matches = Array.isArray(result.data)
            ? result.data
            : [];

        if (matches.length === 0) {
            matchesContainer.innerHTML = `
                <p class="no-matches">
                    No potential matches found yet.
                    Check again when new items are reported.
                </p>
            `;
            return;
        }

        matchesContainer.innerHTML = matches.map(match => `

            <article class="match-card">

                <span class="match-badge">
                    ${escapeHTML(match.itemType || 'Item')}
                </span>

                <h3>
                    ${escapeHTML(match.title || 'Untitled item')}
                </h3>

                <p>
                    ${escapeHTML(
                        match.description || 'No description available.'
                    )}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(match.location || 'Not specified')}
                </p>

                <p class="match-score">
                    Match score: ${Number(match.matchScore) || 0}%
                </p>

                <a
                    class="match-link"
                    href="item-details.html?id=${encodeURIComponent(match._id)}"
                >
                    View matching item →
                </a>

            </article>

        `).join('');

    } catch (error) {
        console.error('Matching error:', error);

        matchesContainer.innerHTML = `
            <p class="no-matches">
                Smart matching is temporarily unavailable.
            </p>
        `;
    }
}

// Claim submission
if (claimForm) {

    claimForm.addEventListener('submit', async event => {

        event.preventDefault();

        if (!token) {
            claimStatus.textContent =
                'Please log in before submitting a claim.';
            return;
        }

        const messageInput =
            document.getElementById('claimMessage');

        if (!messageInput) return;

        const message = messageInput.value.trim();

        if (message.length < 10) {
            claimStatus.textContent =
                'Please provide at least 10 characters.';
            return;
        }

        try {
            claimButton.disabled = true;
            claimButton.textContent = 'Submitting...';
            claimStatus.textContent = '';

            const response = await fetch(
                `${API_URL}/items/${encodeURIComponent(itemId)}/claim`,
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        claimMessage: message
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || 'Unable to submit claim.'
                );
            }

            claimStatus.textContent =
                'Your claim request has been submitted successfully.';

            claimForm.reset();

        } catch (error) {
            claimStatus.textContent = error.message;

        } finally {
            claimButton.disabled = false;
            claimButton.textContent = 'Submit Claim Request';
        }
    });
}

// Start
loadItem();