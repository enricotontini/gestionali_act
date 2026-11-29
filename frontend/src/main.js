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
    .select('*');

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

loadMenu();

/*async function loadMenu() {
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
}*/

async function loadTavoli() {
  const { data, error } = await supabase
    .from('tavoli')
    .select('*')
    .order('numero', { ascending: true });

  if (error) {
    console.error('Errore caricamento tavoli:', error.message);
    return;
  }

  tableSelectEl.innerHTML = '';

  (data || []).forEach((tavolo) => {
    const option = document.createElement('option');
    option.value = tavolo.id;
    option.textContent = `Tavolo ${tavolo.numero} (${tavolo.stato || 'libero'})`;
    tableSelectEl.appendChild(option);
  });
}

sendOrderBtn.addEventListener('click', async () => {
  const tavoloId = Number(tableSelectEl.value);
  const vociCarrello = Object.values(cart);

  if (!tavoloId || vociCarrello.length === 0) return;

  sendOrderBtn.disabled = true;
  sendOrderBtn.textContent = 'Invio in corso...';

  try {
    const totale = vociCarrello.reduce((acc, { item, qty }) => {
      const prezzo = Number(item.prezzo ?? item.price ?? 0);
      return acc + prezzo * qty;
    }, 0);

    // 1. Crea la testata della comanda
    const { data: comanda, error: errComanda } = await supabase
      .from('comande')
      .insert([{ tavolo_id: tavoloId, totale, stato: 'aperta' }])
      .select()
      .single();

    if (errComanda) {
      alert('Errore salvataggio comanda: ' + errComanda.message);
      return;
    }

    // 2. Prepara e inserisce le righe della comanda
    const righe = vociCarrello.map(({ item, qty }) => ({
      comanda_id: comanda.id,
      menu_id: item.id,
      nome_piatto: item.nome_piatto || item.name || item.nome,
      quantita: qty,
      prezzo_unitario: Number(item.prezzo ?? item.price ?? 0),
    }));

    const { error: errRighe } = await supabase
      .from('righe_comanda')
      .insert(righe);

    if (errRighe) {
      alert('Errore salvataggio piatti: ' + errRighe.message);
      return;
    }

    // 3. Aggiorna lo stato del tavolo su "occupato"
    const { error: errTavolo } = await supabase
      .from('tavoli')
      .update({ stato: 'occupato' })
      .eq('id', tavoloId);

    if (errTavolo) {
      console.error('Errore aggiornamento tavolo:', errTavolo.message);
    }

    // 4. Svuota il carrello a schermo e aggiorna i tavoli
    Object.keys(cart).forEach((id) => {
      delete cart[id];
      const qtyEl = document.getElementById(`qty-${id}`);
      if (qtyEl) qtyEl.textContent = '0';
    });

    updateFooter();
    await loadTavoli();
    alert(`Comanda #${comanda.id} inviata con successo!`);
  } catch (err) {
    console.error('Errore imprevisto invio comanda:', err);
    alert('Errore imprevisto durante l\'invio: ' + err.message);
  } finally {
    sendOrderBtn.textContent = 'Invia Comanda';
    updateFooter(); // riabilita il pulsante solo se ci sono ancora articoli nel carrello
  }
});



loadTavoli();

function renderMenu(items) {
  menuListEl.innerHTML = '';

  items.forEach((item) => {
    const nome = item.nome_piatto || item.name || item.nome || 'Prodotto';
    const prezzo = Number(item.prezzo ?? item.price ?? 0);
    const categoria = item.categoria || item.category || '';

    const card = document.createElement('div');
    card.className = 'menu-card';
    card.innerHTML = `
      <div class="item-info">
        ${categoria ? `<span class="item-cat">${categoria}</span>` : ''}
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
    const prezzo = Number(item.prezzo ?? item.price ?? 0);
    count += qty;
    total += prezzo * qty;
  });

  itemsCountEl.textContent = `${count} articol${count === 1 ? 'o' : 'i'}`;
  orderTotalEl.textContent = `€ ${total.toFixed(2)}`;
  sendOrderBtn.disabled = count === 0;
}

sendOrderBtn.addEventListener('click', async () => {
  const tavoloId = Number(tableSelectEl.value);
  const vociCarrello = Object.values(cart);

  if (!tavoloId || vociCarrello.length === 0) return;

  sendOrderBtn.disabled = true;
  sendOrderBtn.textContent = 'Invio in corso...';

  const totale = vociCarrello.reduce((acc, { item, qty }) => {
    const prezzo = Number(item.prezzo ?? item.price ?? 0);
    return acc + prezzo * qty;
  }, 0);

  // 1. Crea la testata della comanda
  const { data: comanda, error: errComanda } = await supabase
    .from('comande')
    .insert([{ tavolo_id: tavoloId, totale, stato: 'aperta' }])
    .select()
    .single();

  if (errComanda) {
    alert('Errore salvataggio comanda: ' + errComanda.message);
    sendOrderBtn.disabled = false;
    sendOrderBtn.textContent = 'Invia Comanda';
    return;
  }

  // 2. Prepara e inserisce le righe della comanda
  const righe = vociCarrello.map(({ item, qty }) => ({
    comanda_id: comanda.id,
    menu_id: item.id,
    nome_piatto: item.nome_piatto || item.name || item.nome,
    quantita: qty,
    prezzo_unitario: Number(item.prezzo ?? item.price ?? 0),
  }));

  const { error: errRighe } = await supabase
    .from('righe_comanda')
    .insert(righe);

  if (errRighe) {
    alert('Errore salvataggio piatti: ' + errRighe.message);
    sendOrderBtn.disabled = false;
    sendOrderBtn.textContent = 'Invia Comanda';
    return;
  }

  // 3. Aggiorna lo stato del tavolo su "occupato"
  await supabase
    .from('tavoli')
    .update({ stato: 'occupato' })
    .eq('id', tavoloId);

  // 4. Svuota il carrello a schermo e aggiorna i tavoli
  Object.keys(cart).forEach((id) => {
    delete cart[id];
    const qtyEl = document.getElementById(`qty-${id}`);
    if (qtyEl) qtyEl.textContent = '0';
  });

  updateFooter();
  await loadTables();
  sendOrderBtn.textContent = 'Invia Comanda';
  alert(`Comanda #${comanda.id} inviata con successo!`);
});
