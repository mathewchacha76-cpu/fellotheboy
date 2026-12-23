function selectElement(selector) {
    return document.querySelector(selector);
}

function escapeHtml(value) {
    return String(value ?? '').replace(
        /[&<>"']/g,
        (character) => `&#${character.charCodeAt(0)};`,
    );
}

let dashboardData;

async function callApi(
    url,
    method = 'GET',
    body,
    contentType = 'application/json',
) {
    const requestOptions = {
        method,
        headers: body ? { 'Content-Type': contentType } : {},
        body: body && contentType === 'application/json'
            ? JSON.stringify(body)
            : body,
    };
    const response = await fetch(url, requestOptions);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error);
    }

    return result;
}

function fillTable(selector, headings, rows) {
    const headingHtml = headings
        .map((heading) => `<th>${heading}</th>`)
        .join('');
    const rowHtml = rows
        .map((row) => (
            `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
        ))
        .join('');

    selectElement(selector).innerHTML =
        `<tr>${headingHtml}</tr>${rowHtml}`;
}

function formatDate(value) {
    return new Date(value).toLocaleString('en-KE');
}

function formatPrice(value) {
    return value == null ? 'Not set' : `KSh ${value.toLocaleString()}`;
}

async function loadDashboard() {
    dashboardData = await callApi('/api/admin/data');
    selectElement('#login').hidden = true;
    selectElement('#dash').hidden = false;

    selectElement('#pf').elements.category.innerHTML =
        dashboardData.categories
            .map((category) => `<option>${escapeHtml(category.name)}</option>`)
            .join('');

    fillTable(
        '#products',
        ['Name', 'Price', 'Stock', ''],
        dashboardData.products.map((product) => [
            escapeHtml(product.name),
            formatPrice(product.price),
            product.available ? 'In' : 'Out',
            `<button data-edit="${product.id}">Edit</button>
             <button data-del="${product.id}">Delete</button>`,
        ]),
    );

    fillTable(
        '#history',
        ['Product', 'Old', 'New', 'When', 'Admin'],
        dashboardData.history.map((entry) => [
            escapeHtml(entry.product),
            formatPrice(entry.old),
            formatPrice(entry.new),
            formatDate(entry.at),
            escapeHtml(entry.admin),
        ]),
    );

    fillTable(
        '#messages',
        ['Name', 'Contact', 'Message', 'When'],
        dashboardData.messages.map((message) => [
            escapeHtml(message.name),
            escapeHtml(message.contact),
            escapeHtml(message.message),
            formatDate(message.at),
        ]),
    );
}

function runAction(action) {
    return async (event) => {
        event.preventDefault();
        selectElement('#msg').textContent = '';

        try {
            await action(event);
        } catch (error) {
            selectElement('#msg').textContent = error.message;
            scrollTo(0, 0);
        }
    };
}

function readFormFields(form) {
    return Object.fromEntries(new FormData(form));
}

function clearProductForm() {
    const form = selectElement('#pf');
    form.reset();
    form.elements.id.value = '';
}

selectElement('#login').onsubmit = runAction(async (event) => {
    await callApi(
        '/api/login',
        'POST',
        readFormFields(event.target),
    );
    event.target.reset();
    await loadDashboard();
});

selectElement('#logout').onclick = runAction(async () => {
    await callApi('/api/admin/logout', 'POST', {});
    location.reload();
});

selectElement('#pf').onreset = () => {
    selectElement('#pf').elements.id.value = '';
};

selectElement('#pf').onsubmit = runAction(async (event) => {
    const form = event.target;
    const fields = readFormFields(form);
    const photo = form.elements.photo.files[0];
    delete fields.photo;

    const url = '/api/admin/products'
        + (fields.id ? `/${fields.id}` : '');
    const method = fields.id ? 'PUT' : 'POST';
    const { id } = await callApi(url, method, fields);
    form.elements.id.value = id;

    if (photo) {
        await callApi(
            `/api/admin/products/${id}/image`,
            'PUT',
            photo,
            photo.type,
        );
    }

    clearProductForm();
    await loadDashboard();
});

selectElement('#products').onclick = runAction(async (event) => {
    const { edit, del } = event.target.dataset;
    const form = selectElement('#pf');

    if (del && confirm('Delete this product?')) {
        await callApi(`/api/admin/products/${del}`, 'DELETE');
        await loadDashboard();
    }

    if (edit) {
        const product = dashboardData.products.find(
            (item) => item.id == edit,
        );

        for (const fieldName of [
            'id',
            'name',
            'category',
            'description',
            'price',
        ]) {
            form.elements[fieldName].value = product[fieldName] ?? '';
        }

        form.elements.available.checked = !!product.available;
        form.scrollIntoView();
    }
});

selectElement('#cf').onsubmit = runAction(async (event) => {
    await callApi(
        '/api/admin/categories',
        'POST',
        readFormFields(event.target),
    );
    event.target.reset();
    await loadDashboard();
});

selectElement('#mf').onsubmit = runAction(async (event) => {
    await callApi(
        '/api/admin/pin',
        'POST',
        readFormFields(event.target),
    );
    selectElement('#msg').textContent = 'Pin saved.';
});

loadDashboard().catch(() => {});
