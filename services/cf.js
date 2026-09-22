import axios from 'axios';

const cf = axios.create({
    // baseURL: "https://asia-southeast2-puebi-dev.cloudfunctions.net/edunex/",
    // baseURL: "https://api-dev-edunex.itb.ac.id/"
    baseURL: "https://asia-southeast2-puebi-dev.cloudfunctions.net/"
})




export default cf;