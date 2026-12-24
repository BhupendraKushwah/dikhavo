import axios from "axios";

axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL;
axios.defaults.timeout = 15000;
axios.defaults.withCredentials = true;

axios.defaults.headers.common["Accept"] = "application/json";
axios.defaults.headers.common["Content-Type"] = "application/json";

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

axios.interceptors.response.use(
  (response) => {
    const token = response.headers.authorization;

    if (token?.startsWith("Bearer ")) {
      localStorage.setItem("accessToken", token.split(" ")[1]);
    }

    return response;
  },
  (error) => Promise.reject(error),
);

export default axios;
