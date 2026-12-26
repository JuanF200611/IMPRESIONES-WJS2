import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue, push, set, remove } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyC9-5mcCjKBKqxoofErdVZvxu9EotmyBjQ",
  authDomain: "papeleriawjs-500ef.firebaseapp.com",
  databaseURL: "https://papeleriawjs-500ef-default-rtdb.firebaseio.com",
  projectId: "papeleriawjs-500ef",
  storageBucket: "papeleriawjs-500ef.firebasestorage.app",
  appId: "1:928945093419:web:7ec6866851f853bca1a36e"
};
const CLOUD_NAME = "fvgu3y66";
const UPLOAD_PRESET = "wjs_preset";
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getDatabase(app);
const productGrid = document.getElementById("productGrid");
const announcementGrid = document.getElementById("announcementGrid");
const adminPanel = document.getElementById("adminAdPanel");
const adminToggle = document.getElementById("adminAdToggle");
const productSearch = document.getElementById("productSearch");
let products = [];
let announcements = [];
const isAdmin = sessionStorage.getItem("rolUsuario") === "admin";
const fmt = value => Number(value || 0).toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char]));

function toast(message, type = "info") {
  const node = document.createElement("div");
  node.className = "store-toast";
  node.textContent = message;
  if (type === "error") node.style.borderLeftColor = "#c44852";
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

function renderProducts() {
  const term = (productSearch?.value || "").trim().toLocaleLowerCase("es");
  const visible = products.filter(item => {
    const text = [item.name, item.category, item.description].join(" ").toLocaleLowerCase("es");
    return Number(item.stock) > 0 && text.includes(term);
  });
  if (!visible.length) {
    productGrid.innerHTML = '<div class="catalog-empty"><i class="fa-solid fa-box-open"></i><p>No encontramos artículos disponibles con esa búsqueda.</p></div>';
    return;
  }
  productGrid.innerHTML = visible.map(item => {
    const image = item.image || "ICONOS/LOGO.JPG";
    return '<article class="product-card">' +
      '<div class="product-image-wrap"><img loading="lazy" src="' + esc(image) + '" alt="' + esc(item.name) + '" onerror="this.src=\'ICONOS/LOGO.JPG\'"></div>' +
      '<div class="product-copy"><span class="product-category">' + esc(item.category || "Papelería") + '</span>' +
      '<h3>' + esc(item.name || "Artículo") + '</h3>' +
      '<p class="product-description">' + esc(item.description || "Disponible en Papelería WJS.") + '</p>' +
      '<div class="product-footer"><div><div class="product-price">RD$ ' + fmt(item.price) + '</div><div class="product-stock">' + Number(item.stock) + ' disponibles</div></div>' +
      '<button class="buy-button" type="button" data-buy="' + encodeURIComponent(item.id) + '"><i class="fa-solid fa-bag-shopping"></i> Comprar</button></div></div></article>';
  }).join("");
}

function renderAnnouncements() {
  const active = announcements
    .filter(item => item.active !== false)
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  if (!active.length) {
    announcementGrid.innerHTML = '<div class="announcement-empty"><i class="fa-regular fa-images"></i><p>Pronto encontrarás aquí anuncios y novedades de la papelería.</p></div>';
    return;
  }
  announcementGrid.innerHTML = active.map(item =>
    '<article class="announcement-card"><img loading="lazy" src="' + esc(item.imageUrl || "ICONOS/LOGO.JPG") + '" alt="' + esc(item.title || "Anuncio de Papelería WJS") + '">' +
    '<div class="announcement-copy"><h3>' + esc(item.title || "Novedad") + '</h3><p>' + esc(item.description || "") + '</p>' +
    (isAdmin ? '<div class="announcement-actions"><button type="button" class="announcement-remove" data-remove-ad="' + esc(item.id) + '"><i class="fa-solid fa-trash"></i> Quitar anuncio</button></div>' : '') +
    '</div></article>'
  ).join("");
}

onValue(ref(db, "inventario"), snapshot => {
  const data = snapshot.exists() ? snapshot.val() : {};
  products = Object.entries(data).map(([key, item]) => ({
    id: key,
    name: item.nombre || "Artículo",
    category: item.categoria || "",
    description: item.descripcion || "",
    image: item.imagenUrl || "",
    stock: Number(item.stock || 0),
    price: Number(item.precioVenta || 0)
  }));
  renderProducts();
}, error => {
  productGrid.innerHTML = '<div class="catalog-empty">No se pudo cargar el catálogo. Intenta actualizar la página.</div>';
  console.error("No se pudo cargar el inventario público:", error);
});

onValue(ref(db, "publicidad/anuncios"), snapshot => {
  const data = snapshot.exists() ? snapshot.val() : {};
  announcements = Object.entries(data).map(([id, item]) => ({ id, ...item }));
  renderAnnouncements();
}, error => {
  announcementGrid.innerHTML = '<div class="announcement-empty">No se pudieron cargar los anuncios en este momento.</div>';
  console.error("No se pudieron cargar los anuncios:", error);
});

productSearch?.addEventListener("input", renderProducts);
productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-buy]");
  if (!button) return;
  const id = decodeURIComponent(button.dataset.buy);
  const product = products.find(item => item.id === id);
  location.href = "login.html" + (product ? "?producto=" + encodeURIComponent(product.name) : "");
});

if (isAdmin && adminPanel && adminToggle) {
  adminPanel.classList.add("open");
  adminToggle.hidden = false;
  adminToggle.addEventListener("click", () => adminPanel.classList.toggle("open"));
}

document.getElementById("adForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin) return toast("Inicia sesión como administrador para publicar anuncios.", "error");
  const form = event.currentTarget;
  const title = document.getElementById("adTitle").value.trim();
  const description = document.getElementById("adDescription").value.trim();
  const file = document.getElementById("adImage").files[0];
  const status = document.getElementById("adStatus");
  const submit = form.querySelector("button[type=submit]");
  if (!title || !file) return toast("Escribe un título y selecciona la imagen del anuncio.", "error");
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) return toast("Usa una imagen de hasta 10 MB.", "error");
  submit.disabled = true;
  status.textContent = "Subiendo imagen a Cloudinary…";
  try {
    const payload = new FormData();
    payload.append("file", file);
    payload.append("upload_preset", UPLOAD_PRESET);
    payload.append("folder", "papeleria/anuncios");
    const response = await fetch("https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/image/upload", { method: "POST", body: payload });
    if (!response.ok) throw new Error("Cloudinary no pudo recibir la imagen. Revisa el preset sin firma wjs_preset.");
    const uploaded = await response.json();
    const record = push(ref(db, "publicidad/anuncios"));
    await set(record, {
      title,
      description,
      imageUrl: uploaded.secure_url,
      publicId: uploaded.public_id || "",
      active: true,
      createdAt: new Date().toISOString(),
      createdBy: sessionStorage.getItem("usuarioActual") || ""
    });
    form.reset();
    status.textContent = "Anuncio publicado.";
    toast("El anuncio ya aparece en la portada.");
  } catch (error) {
    console.error("Error publicando anuncio:", error);
    status.textContent = error.message || "No se pudo publicar el anuncio.";
    toast(status.textContent, "error");
  } finally {
    submit.disabled = false;
  }
});

announcementGrid.addEventListener("click", async event => {
  const button = event.target.closest("[data-remove-ad]");
  if (!button || !isAdmin) return;
  const id = button.dataset.removeAd;
  if (!confirm("¿Quitar este anuncio de la portada?")) return;
  try {
    await remove(ref(db, "publicidad/anuncios/" + id));
    toast("Anuncio quitado de la portada.");
  } catch (error) {
    toast("No se pudo quitar el anuncio: " + error.message, "error");
  }
});

const menuButton = document.getElementById("storeMenuToggle");
const nav = document.getElementById("storeNav");
menuButton?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));
