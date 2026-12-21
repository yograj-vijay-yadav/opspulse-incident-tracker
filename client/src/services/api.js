import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

export const getErrorMessage = (error) => {
  if (error?.code === "ECONNABORTED") {
    return "The request timed out. Check that the OpsPulse API is running.";
  }

  if (!error?.response) {
    return "Cannot connect to the OpsPulse API. Make sure the backend server is running, then try again.";
  }

  const data = error.response.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors
      .map((item) => `${item.field}: ${item.message}`)
      .join(" · ");
  }

  return data?.message || `Request failed with status ${error.response.status}.`;
};

export const fetchIncidents = async (params = {}, signal) => {
  const { data } = await api.get("/incidents", { params, signal });
  return data;
};

// Backend maximum page size is 100. Walk every page so exports include all
// matching incidents, not only the visible page.
const EXPORT_PAGE_SIZE = 100;

export const fetchAllIncidents = async (filters = {}) => {
  const allIncidents = [];
  let page = 1;
  let totalPages = 1;

  do {
    const result = await fetchIncidents({
      ...filters,
      page,
      limit: EXPORT_PAGE_SIZE,
    });
    allIncidents.push(...result.data);
    totalPages = result.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);

  return allIncidents;
};

export const createIncident = async (payload) => {
  const { data } = await api.post("/incidents", payload);
  return data.data;
};

export const updateIncident = async (id, payload) => {
  const { data } = await api.put(`/incidents/${id}`, payload);
  return data.data;
};

export const deleteIncident = async (id) => {
  const { data } = await api.delete(`/incidents/${id}`);
  return data;
};

export const addIncidentNote = async (id, payload) => {
  const { data } = await api.post(`/incidents/${id}/notes`, payload);
  return data.data;
};
