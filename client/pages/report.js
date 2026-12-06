const API_URL = 'https://campus-find-1-7y4r.onrender.com0/api';

const form = document.getElementById('reportForm');
const submitButton = document.getElementById('submitButton');
const formMessage = document.getElementById('formMessage');
const imageInput = document.getElementById('image');

const token = localStorage.getItem('campusFindToken');

function showMessage(message, success = false) {
    formMessage.textContent = message;
    formMessage.style.color = success ? 'green' : 'crimson';
}

async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_URL}/items/upload-image`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`
        },
        body: formData
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Image upload failed.');
    }

    const imagePath = result.image || result.data?.image;

    if (!imagePath) {
        throw new Error('Image path was not returned by the server.');
    }

    return imagePath;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const selectedType = document.querySelector(
        'input[name="itemType"]:checked'
    );

    if (!selectedType) {
        showMessage('Please select Lost or Found.');
        return;
    }

    const file = imageInput.files[0];

    if (file && file.size > 5 * 1024 * 1024) {
        showMessage('Image must be smaller than 5 MB.');
        return;
    }

    if (
        file &&
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
        showMessage('Only JPG, PNG and WEBP images are allowed.');
        return;
    }

    // Collect all report details
    const report = {
        itemType: selectedType.value,
        title: document.getElementById('title').value.trim(),
        category: document.getElementById('category').value,
        description: document.getElementById('description').value.trim(),
        location: document.getElementById('location').value.trim(),
        date: document.getElementById('date').value,
        image: null
    };

    // Validate required fields
    if (
        !report.title ||
        !report.category ||
        !report.description ||
        !report.location ||
        !report.date
    ) {
        showMessage('Please complete all required fields.');
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = 'Submitting...';

        if (file) {
            showMessage('Uploading image...');
            report.image = await uploadImage(file);
        }

        // Debug: inspect submitted data
        console.log('REPORT DATA:', report);

        showMessage('Saving your report...');

        const response = await fetch(`${API_URL}/items`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(report)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || 'Report submission failed.'
            );
        }

        showMessage(
            'Report submitted successfully! Awaiting administrator approval.',
            true
        );

        form.reset();

        // Restore default Lost selection styling
        document.querySelectorAll('.type-option').forEach(option => {
            option.classList.remove('selected');
        });

        document.querySelector(
            'input[name="itemType"]:checked'
        )?.closest('.type-option')?.classList.add('selected');

    } catch (error) {
        console.error('Report submission error:', error);
        showMessage(error.message || 'Something went wrong.');
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Submit Report <span>→</span>';
    }
});

// Lost / Found visual selection
document.querySelectorAll('input[name="itemType"]').forEach(radio => {
    radio.addEventListener('change', () => {

        document.querySelectorAll('.type-option').forEach(option => {
            option.classList.remove('selected');
        });

        radio.closest('.type-option').classList.add('selected');
    });
});

