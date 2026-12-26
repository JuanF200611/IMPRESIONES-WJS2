// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getDatabase, 
    ref, 
    set, 
    get, 
    update,
    remove,
    push,
    query,
    orderByChild,
    equalTo,
    onValue 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
import { 
    getStorage, 
    ref as storageRef, 
    uploadBytes, 
    getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

const firebaseConfig = {
    apiKey: "AIzaSyC9-5mcCjKBKqxoofErdVZvxu9EotmyBjQ",
    authDomain: "papeleriawjs-500ef.firebaseapp.com",
    databaseURL: "https://papeleriawjs-500ef-default-rtdb.firebaseio.com",
    projectId: "papeleriawjs-500ef",
    storageBucket: "papeleriawjs-500ef.firebasestorage.app",
    appId: "1:928945093419:web:7ec6866851f853bca1a36e"
};

let app;
let db;
let storage;

try {
    app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    storage = getStorage(app);
    console.log('Firebase inicializado correctamente');
} catch (error) {
    console.error('Error inicializando Firebase:', error);
}

export { 
    db, 
    storage, 
    ref, 
    set, 
    get, 
    update, 
    remove, 
    push, 
    query, 
    orderByChild, 
    equalTo,
    onValue,
    storageRef, 
    uploadBytes, 
    getDownloadURL 
};