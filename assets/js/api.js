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

    function url(path, params) {
        const target = new URL(path, base);
        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value !== undefined && value !== null && value !== '') target.searchParams.set(key, value);
            }
        }
        return target;
    }

    async function request(path, { method = 'GET', params, body, form } = {}) {
        const options = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
        if (method !== 'GET') {
            options.headers['X-Requested-With'] = 'XMLHttpRequest';
            if (form) {
                // The browser sets the multipart boundary itself.
                options.body = form;
            } else {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(body ?? {});
            }
        }
        let response;
        try {
            response = await fetch(url(path, params), options);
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
        upload: (path, form) => request(path, { method: 'POST', form }),
        url: (path, params) => url(path, params).href,
    };
})();
