// Small JSON client for the MediCore PHP API.
const api = (() => {
    const base = new URL('../../api/', document.currentScript.src);

    class ApiError extends Error {
        constructor(message, status, body = {}) {
            super(message);
            this.status = status;
            this.field = body.field;
            this.fields = body.fields;
        }
    }

    async function request(path, { method = 'GET', params, body } = {}) {
        const url = new URL(path, base);
        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
            }
        }
        const options = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
        if (method !== 'GET') {
            options.headers['Content-Type'] = 'application/json';
            options.headers['X-Requested-With'] = 'XMLHttpRequest';
            options.body = JSON.stringify(body ?? {});
        }
        let response;
        try {
            response = await fetch(url, options);
        } catch {
            throw new ApiError('The MediCore server could not be reached.', 0);
        }
        let data = {};
        try {
            data = await response.json();
        } catch {
            // A non-JSON response is reported with the generic message below.
        }
        if (!response.ok) throw new ApiError(data.error || 'The request could not be completed.', response.status, data);
        return data;
    }

    return {
        ApiError,
        get: (path, params) => request(path, { params }),
        post: (path, body) => request(path, { method: 'POST', body }),
    };
})();
