// ================= CONFIGURACIÓN DE FIREBASE =================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getDatabase, 
    ref, 
    get, 
    set, 
    push, 
    remove, 
    update, 
    onValue 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyC9-5mcCjKBKqxoofErdVZvxu9EotmyBjQ",
    authDomain: "papeleriawjs-500ef.firebaseapp.com",
    databaseURL: "https://papeleriawjs-500ef-default-rtdb.firebaseio.com",
    projectId: "papeleriawjs-500ef",
    storageBucket: "papeleriawjs-500ef.firebasestorage.app",
    appId: "1:928945093419:web:7ec6866851f853bca1a36e"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Exportar para usar en otros archivos
export { 
    app, 
    db, 
    ref, 
    get, 
    set, 
    push, 
    remove, 
    update, 
    onValue 
};