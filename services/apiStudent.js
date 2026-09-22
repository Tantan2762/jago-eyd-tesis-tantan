import axios from "axios";
import Constants from "expo-constants";
const apiStudent = axios.create({
  // baseURL: "https://asia-southeast2-puebi-dev.cloudfunctions.net/edunex/",
  // baseURL: "https://api-dev-edunex.itb.ac.id/"
  baseURL: Constants.expoConfig.extra.baseURL,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 11_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.54 Safari/537.36",
  },
});

export default apiStudent;
