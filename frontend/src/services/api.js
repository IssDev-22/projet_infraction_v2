import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:8000/api" });

API.interceptors.request.use(cfg => {
  const token = localStorage.getItem("saferoad_auth");
  if (token) cfg.headers.Authorization = `Token ${token}`;
  return cfg;
});

API.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem("saferoad_auth");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const infractionsAPI = {
  getAll:       (params) => API.get("/infractions/", { params }),
  statistiques: ()       => API.get("/infractions/statistiques/"),
  analyser:     (data)   => API.post("/infractions/analyser/", data),
  delete:       (id)     => API.delete(`/infractions/${id}/`),
  export:       ()       => `http://localhost:8000/api/infractions/export/`,
};

export const vehiculesAPI = {
  getAll:  ()         => API.get("/vehicules/"),
  create:  (data)     => API.post("/vehicules/", data),
  update:  (id, data) => API.patch(`/vehicules/${id}/`, data),
  delete:  (id)       => API.delete(`/vehicules/${id}/`),
};

export const camerasAPI = {
  getAll:       ()         => API.get("/cameras/"),
  update:       (id, data) => API.patch(`/cameras/${id}/`, data),
  snapshot:     (id)       => `http://localhost:8000/api/cameras/${id}/snapshot/`,
};

export const authAPI = {
  login:      (data) => API.post("/auth/login/", data),
  logout:     ()     => API.post("/auth/logout/"),
  users:      ()     => API.get("/auth/users/"),
  createUser: (data) => API.post("/auth/users/", data),
  deleteUser: (id)   => API.delete(`/auth/users/${id}/`),
};

export const parametresAPI = {
  get:    ()     => API.get("/parametres/"),
  update: (data) => API.post("/parametres/", data),
  testSMS:()     => API.post("/parametres/test-sms/"),
};
