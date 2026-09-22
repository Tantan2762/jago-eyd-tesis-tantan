import axios from "axios";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { resetToLogin } from "../utils/NavigationService";

const api = axios.create({
  // baseURL: "https://asia-southeast2-puebi-dev.cloudfunctions.net/edunex/",
  // baseURL: "https://api-dev-edunex.itb.ac.id/"
  baseURL: Constants.expoConfig.extra.baseURL,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 11_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.54 Safari/537.36",
  },
});

export async function authInterceptor(config) {
  try {
    config.baseURL = Constants.expoConfig.extra.baseURL; //"https://api-dev-edunex.itb.ac.id/"; //

    const token = await SecureStore.getItemAsync("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;

    return config;
  } catch (e) {
    console.log("error in authInterceptor:", e);
    return config;
  }
}

api.interceptors.request.use(authInterceptor);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const status = error.response ? error.response.status : null;

    if (status === 401) {
      console.log("Edunex token unauthorized or expired");
      await SecureStore.deleteItemAsync("access_token");
      await SecureStore.deleteItemAsync("is_edunex");
    }
    return Promise.reject(error);
  }
);



export default api;
