// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDACgV-kQDp3B_VhZU7dls-Ji8LlDq7Ed0",
  authDomain: "growgreen-844c1.firebaseapp.com",
  projectId: "growgreen-844c1",
  storageBucket: "growgreen-844c1.firebasestorage.app",
  messagingSenderId: "955382788861",
  appId: "1:955382788861:web:2352dee460fd703e5e8494",
  measurementId: "G-1PZ5FG38CT",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);

export default auth;
