import './style.css';
import { supabase } from './supabaseClient.js';

const menuListEl = document.getElementById('menu-list');
const tableSelectEl = document.getElementById('table-select');
const itemsCountEl = document.getElementById('items-count');
const orderTotalEl = document.getElementById('order-total');
const sendOrderBtn = document.getElementById('send-order-btn');

// Carrello locale: { [id]: { item, qty } }
const cart = {};

async function loadMenu() {
  const { data, error } = await supabase
    .from('menu')
    .select('*')
    .order('category', { ascending: true });

  if (error) {
    menuListEl.innerHTML = `<p class="error">Errore caricamento menu: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    menuListEl.innerHTML = `<p>Nessun prodotto nel menu. Carica prima i dati su Supabase.</p>`;
    return;
  }

  renderMenu(data);
}

function renderMenu(items) {
  menuListEl.innerHTML = '';

  items.forEach((item) => {
    const nome = item.name || item.nome || 'Prodotto';
    const prezzo = Number(item.price ?? item.prezzo ?? 0);
    const categoria = item.category || item.categoria || '';

    const card = document.createElement('div');
    card.className = 'menu-card';
    card.innerHTML = `
      <div class="item-info">
        <span class="item-cat">${categoria}</span>
        <strong>${nome}</strong>
        <span class="item-price">€ ${prezzo.toFixed(2)}</span>
      </div>
      <div class="item-actions">
        <button class="btn-qty" data-action="dec" data-id="${item.id}">-</button>
        <span id="qty-${item.id}">0</span>
        <button class="btn-qty" data-action="inc" data-id="${item.id}">+</button>
      </div>
    `;

    card.querySelector('[data-action="dec"]').addEventListener('click', () => updateCart(item, -1));
    card.querySelector('[data-action="inc"]').addEventListener('click', () => updateCart(item, 1));

    menuListEl.appendChild(card);
  });
}

function updateCart(item, delta) {
  const current = cart[item.id]?.qty || 0;
  const next = Math.max(0, current + delta);

  if (next === 0) {
    delete cart[item.id];
  } else {
    cart[item.id] = { item, qty: next };
  }

  const qtyEl = document.getElementById(`qty-${item.id}`);
  if (qtyEl) qtyEl.textContent = next;

  updateFooter();
}

function updateFooter() {
  let count = 0;
  let total = 0;

  Object.values(cart).forEach(({ item, qty }) => {
    const prezzo = Number(item.price ?? item.prezzo ?? 0);
    count += qty;
    total += prezzo * qty;
  });

  itemsCountEl.textContent = `${count} articol${count === 1 ? 'o' : 'i'}`;
  orderTotalEl.textContent = `€ ${total.toFixed(2)}`;
  sendOrderBtn.disabled = count === 0;
}

sendOrderBtn.addEventListener('click', () => {
  const tavolo = tableSelectEl.value;
  const righe = Object.values(cart).map(({ item, qty }) => ({
    prodotto: item.name || item.nome,
    quantita: qty,
    prezzo: Number(item.price ?? item.prezzo ?? 0)
  }));

  console.log('Comanda pronta per:', tavolo, righe);
  alert(`Comanda per ${tavolo} pronta (${righe.length} voci)! Ora possiamo collegarla alla tabella orders.`);
});

loadMenu();