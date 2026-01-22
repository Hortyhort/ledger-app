const LedgerApi = (() => {
  async function readErrorMessage(response) {
    const contentType = response.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        const data = await response.json();
        if (typeof data?.error === "string") return data.error;
        if (typeof data?.message === "string") return data.message;
      }
      const text = await response.text();
      return text || response.statusText;
    } catch (error) {
      return response.statusText;
    }
  }

  async function postCapture(baseUrl, token, payload) {
    const url = `${globalThis.LedgerStorage.normalizeBaseUrl(baseUrl)}/api/captures`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const message = await readErrorMessage(response);
      const error = new Error(message || "Request failed");
      error.status = response.status;
      throw error;
    }

    return response.json();
  }

  async function testConnection(baseUrl, token) {
    const url = `${globalThis.LedgerStorage.normalizeBaseUrl(baseUrl)}/api/captures?limit=1`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const message = await readErrorMessage(response);
      const error = new Error(message || "Request failed");
      error.status = response.status;
      throw error;
    }

    return true;
  }

  return { postCapture, testConnection };
})();

globalThis.LedgerApi = LedgerApi;
