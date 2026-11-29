<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyCVpdna-xlUKcaErT1kIZ1qSIphQv5CO3A",
    authDomain: "warehouse-gpa.firebaseapp.com",
    projectId: "warehouse-gpa",
    storageBucket: "warehouse-gpa.firebasestorage.app",
    messagingSenderId: "379053198968",
    appId: "1:379053198968:web:e2c0a0f7bab5f83265678d",
    measurementId: "G-FNCWVZ10Y5"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>
