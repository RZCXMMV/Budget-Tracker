/* ---------- 1. Translations (English, Spanish) ---------- */
const W = {
  home: ['Home', 'Inicio'],
  sell: ['Sales', 'Ventas'],
  stock: ['Products', 'Productos'],
  exp: ['Expenses', 'Gastos'],
  more: ['More', 'Más'],

  today: ['Sales today', 'Ventas de hoy'],
  month: ['Sales this month', 'Ventas del mes'],
  profit: ['Net profit this month', 'Ganancia neta del mes'],
  owed: ['Customers owe you', 'Clientes te deben'],
  value: ['Stock at cost', 'Inventario al costo'],
  spent: ['Expenses this month', 'Gastos del mes'],

  alerts: ['Needs attention', 'Requiere atención'],
  low: ['low stock', 'poco inventario'],
  soon: ['expires', 'vence'],
  top: ['Best sellers this month', 'Más vendidos del mes'],
  none: ['Nothing here yet.', 'Aún no hay nada.'],

  newsale: ['New sale', 'Nueva venta'],
  product: ['Product', 'Producto'],
  qty: ['Quantity', 'Cantidad'],
  price: ['Sale price', 'Precio de venta'],
  disc: ['Discount (total)', 'Descuento (total)'],
  client: ['Customer', 'Cliente'],
  pay: ['Payment', 'Pago'],
  cash: ['Cash', 'Efectivo'],
  transfer: ['Transfer', 'Transferencia'],
  card: ['Card', 'Tarjeta'],
  credit: ['Credit (pays later)', 'Fiado (paga después)'],
  save: ['Save', 'Guardar'],
  paid: ['Mark paid', 'Marcar pagado'],

  addp: ['Add or update a product', 'Agregar o actualizar producto'],
  hint: ['Use the same name to update or restock.', 'Usa el mismo nombre para actualizar o reponer.'],
  name: ['Name', 'Nombre'],
  cost: ['Unit cost', 'Costo por unidad'],
  units: ['Units in stock', 'Unidades en inventario'],
  min: ['Alert at', 'Avisar al llegar a'],
  expiry: ['Expiry date', 'Fecha de vencimiento'],
  first: ['Add a product first, in Products.', 'Primero agrega un producto en Productos.'],
  nostock: ['Not enough stock.', 'No hay suficiente inventario.'],
  badtotal: ['Check the discount and customer name.', 'Revisa el descuento y el nombre del cliente.'],

  addx: ['New expense', 'Nuevo gasto'],
  what: ['What was it?', '¿En qué fue?'],
  amount: ['Amount', 'Monto'],
  note: ['Stock purchases go in Products, so don’t repeat them here.',
         'Las compras de mercancía van en Productos; no las repitas aquí.'],

  del: ['Delete', 'Borrar'],
  sure: ['Confirm', 'Confirmar'],
  cur: ['Currency symbol (no conversion)', 'Símbolo de moneda (sin conversión)'],
  backup: ['Backup', 'Respaldo'],
  bhelp: ['Data stays in this browser. Copy the backup often; paste it here to restore.',
          'Los datos quedan en este navegador. Copia el respaldo seguido; pégalo aquí para restaurar.'],
  show: ['Show backup', 'Ver respaldo'],
  restore: ['Restore', 'Restaurar'],
  invalid: ['That backup is not valid.', 'Ese respaldo no es válido.'],
  saved: ['Saved.', 'Guardado.'],
  fail: ['This browser could not save. Copy a backup now.',
         'El navegador no pudo guardar. Copia un respaldo ya.']
};

/* ---------- 2. Tiny helpers ---------- */
const $ = id => document.getElementById(id);

const t = k => W[k][S.lang === 'es' ? 1 : 0];

const money = n =>
  S.cur + ' ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Local date as YYYY-MM-DD (avoids the UTC shift of toISOString) */
const day = (d = new Date()) =>
  new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);

/* Create an element with props and children in one call */
function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}

function say(k) {
  $('msg').textContent = t(k);
}

/* ---------- 3. State + persistence ---------- */
let S = {
  biz: 'Lari Beauty',
  lang: 'es',
  theme: '',
  cur: 'C$',
  products: [],
  sales: [],
  expenses: []
};

let tab = 'home';

try {
  S = JSON.parse(localStorage.getItem('shop')) || S;
} catch (e) { /* corrupted storage: keep defaults */ }

function commit() {
  let k = 'saved';
  try {
    localStorage.setItem('shop', JSON.stringify(S));
  } catch (e) {
    k = 'fail';
  }
  draw();
  say(k);
}

/* ---------- 4. Reusable UI pieces ---------- */
function box(title, ...kids) {
  const s = el('section', {}, el('h2', { textContent: title }), ...kids);
  $('view').append(s);
  return s;
}

function rows(title, list) {
  box(title, ...(list.length ? list : [el('p', { textContent: t('none') })]));
}

function row(text, right, ...btns) {
  return el('div', { className: 'row' },
    el('span', { textContent: text }),
    el('b', { textContent: right }),
    ...btns
  );
}

/* Two-click delete button: "Delete" → "Confirm" */
function del(fn) {
  const b = el('button', { textContent: t('del'), type: 'button' });
  b.onclick = () => {
    if (b.textContent === t('sure')) {
      fn();
      commit();
    } else {
      b.textContent = t('sure');
    }
  };
  return b;
}

/* Build a card with a form.
   fields = [[key, type, value, options]]
   done(values) is called with numbers already converted. */
function form(title, fields, done) {
  const f = el('form');
  const i = {};

  fields.forEach(([k, type, val, opts]) => {
    const x = opts ? el('select') : el('input', { type });

    if (opts) {
      opts.forEach(([v, n]) => x.append(el('option', { value: v, textContent: n })));
    }
    if (type === 'number') {
      x.min = 0;
      x.step = (k === 'qty' || k === 'units' || k === 'min') ? 1 : 0.01;
    }

    x.value = val ?? '';
    x.required = !['disc', 'client', 'expiry'].includes(k);
    if (k === 'qty') x.min = 1;

    i[k] = x;
    f.append(el('label', {}, t(k), x));
  });

  f.append(el('button', { className: 'main', textContent: t('save') }));

  f.onsubmit = e => {
    e.preventDefault();
    const v = {};
    for (const k in i) {
      v[k] = i[k].type === 'number' ? +i[k].value : i[k].value.trim();
    }
    done(v);
  };

  box(title, f);
  return i;
}

/* ---------- 5. The five screens ---------- */
const views = {

  /* ---- Home: stats + alerts + best sellers ---- */
  home() {
    const m = day().slice(0, 7);
    const ms = S.sales.filter(s => s.date.startsWith(m));
    const ex = sum(S.expenses.filter(x => x.date.startsWith(m)), x => x.amount);

    const g = el('div', { className: 'stats' });

    [
      ['today', sum(S.sales.filter(s => s.date === day()), s => s.total)],
      ['month', sum(ms, s => s.total)],
      ['profit', sum(ms, s => s.total - s.cost) - ex],
      ['spent', ex],
      ['owed', sum(S.sales.filter(s => !s.paid), s => s.total)],
      ['value', sum(S.products, p => p.cost * p.units)]
    ].forEach(([k, v]) => g.append(
      el('section', {},
        t(k),
        el('b', { textContent: money(v), className: v < 0 ? 'bad' : '' })
      )
    ));

    $('view').append(g);

    const limit = day(new Date(Date.now() + 60 * 864e5)); // 60 days ahead

    rows(t('alerts'), S.products
      .filter(p => p.units <= p.min || (p.expiry && p.units && p.expiry <= limit))
      .map(p => row(
        p.name,
        [
          p.units <= p.min ? t('low') + ' (' + p.units + ')' : '',
          p.expiry && p.units && p.expiry <= limit ? t('soon') + ' ' + p.expiry : ''
        ].filter(Boolean).join(', ')
      )));

    const top = {};
    ms.forEach(s => { top[s.name] = (top[s.name] || 0) + s.qty; });

    rows(t('top'), Object.entries(top)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([n, q]) => row(n, q)));
  },

  /* ---- Sales: new sale form + history ---- */
  sell() {
    if (!S.products.length) {
      box(t('newsale'), el('p', { textContent: t('first') }));
      return;
    }

    const i = form(t('newsale'), [
      ['product', '', 0, S.products.map((p, n) => [n, p.name + ' (' + p.units + ')'])],
      ['qty', 'number', 1],
      ['price', 'number', S.products[0].price],
      ['disc', 'number'],
      ['client', 'text'],
      ['pay', '', 'cash', ['cash', 'transfer', 'card', 'credit'].map(k => [k, t(k)])]
    ], v => {
      const p = S.products[v.product];
      const total = v.qty * v.price - v.disc;

      if (v.qty > p.units) return say('nostock');
      if (total < 0 || (v.pay === 'credit' && !v.client)) return say('badtotal');

      p.units -= v.qty;
      S.sales.push({
        date: day(),
        name: p.name,
        qty: v.qty,
        total: total,
        cost: p.cost * v.qty,
        client: v.client,
        pay: v.pay,
        paid: v.pay !== 'credit'
      });
      commit();
    });

    /* Picking a product fills in its sale price */
    i.product.onchange = () => {
      i.price.value = S.products[i.product.value].price;
    };

    rows(t('sell'), S.sales.slice().reverse().map(s => {
      const b = [];

      if (!s.paid) {
        const x = el('button', { textContent: t('paid'), type: 'button' });
        x.onclick = () => { s.paid = true; commit(); };
        b.push(x);
      }

      return row(
        s.date + ' · ' + s.qty + ' × ' + s.name +
          (s.client ? ' · ' + s.client : '') +
          (s.paid ? '' : ' · ' + t('credit')),
        money(s.total),
        ...b,
        del(() => {
          const p = S.products.find(p => p.name === s.name);
          if (p) p.units += s.qty;          // put the stock back
          S.sales.splice(S.sales.indexOf(s), 1);
        })
      );
    }));
  },

  /* ---- Products: add/update form + list ---- */
  stock() {
    const i = form(t('addp'), [
      ['name', 'text'],
      ['cost', 'number'],
      ['price', 'number'],
      ['units', 'number'],
      ['min', 'number', 3],
      ['expiry', 'date']
    ], v => {
      const n = S.products.findIndex(p => p.name.toLowerCase() === v.name.toLowerCase());
      if (n < 0) S.products.push(v);       // new product
      else S.products[n] = v;              // same name = update / restock
      commit();
    });

    i.name.placeholder = t('hint');

    rows(t('stock'), S.products.map(p => {
      const e = el('button', { textContent: '✎', type: 'button' });
      e.onclick = () => {
        for (const k in i) i[k].value = p[k] ?? '';
        scrollTo(0, 0);
      };

      return row(
        p.name + ' · ' + p.units + ' · ' + money(p.price - p.cost) + ' ' +
          (S.lang === 'es' ? 'de margen' : 'margin'),
        money(p.price),
        e,
        del(() => S.products.splice(S.products.indexOf(p), 1))
      );
    }));
  },

  /* ---- Expenses: add form + list ---- */
  exp() {
    form(t('addx'), [
      ['what', 'text'],
      ['amount', 'number']
    ], v => {
      S.expenses.push({ date: day(), ...v });
      commit();
    });

    $('view').append(el('p', { textContent: t('note') }));

    rows(t('exp'), S.expenses.slice().reverse().map(x =>
      row(
        x.date + ' · ' + x.what,
        money(x.amount),
        del(() => S.expenses.splice(S.expenses.indexOf(x), 1))
      )
    ));
  },

  /* ---- More: currency + backup / restore ---- */
  more() {
    /* Currency symbol */
    const c = el('select');
    ['C$', '$', '€'].forEach(v => c.append(el('option', { textContent: v })));
    c.value = S.cur;
    c.onchange = () => { S.cur = c.value; commit(); };
    box(t('cur'), c);

    /* Backup / restore */
    const a = el('textarea', { rows: 4 });
    const s = el('button', { textContent: t('show'), type: 'button' });
    const r = el('button', { textContent: t('restore'), type: 'button' });

    s.onclick = () => {
      a.value = JSON.stringify(S);
      a.select();
    };

    r.onclick = () => {
      try {
        const d = JSON.parse(a.value);
        if (![d.products, d.sales, d.expenses].every(Array.isArray)) throw 0;

        if (r.textContent !== t('sure')) {
          r.textContent = t('sure');
          return;
        }

        S = Object.assign({}, S, d);       // keep settings that are missing
        commit();
      } catch (e) {
        say('invalid');
      }
    };

    box(t('backup'), el('p', { textContent: t('bhelp') }), a, s, ' ', r);
  }
};

/* ---------- 6. Render the whole page ---------- */
function draw() {
  document.documentElement.lang = S.lang;

  if (S.theme) document.documentElement.dataset.theme = S.theme;
  else delete document.documentElement.dataset.theme;

  $('biz').value = S.biz;
  $('lang').textContent = S.lang === 'es' ? 'EN' : 'ES';
  $('theme').textContent = '◐';
  $('theme').ariaLabel = S.lang === 'es' ? 'Cambiar tema' : 'Change theme';

  $('nav').replaceChildren(...Object.keys(views).map(k => {
    const b = el('button', {
      textContent: t(k),
      type: 'button',
      onclick: () => { tab = k; draw(); }
    });
    b.setAttribute('aria-pressed', k === tab);
    return b;
  }));

  $('view').replaceChildren();
  $('msg').textContent = '';

  views[tab]();
}

/* ---------- 7. Header actions + first paint ---------- */
$('biz').onchange = () => { S.biz = $('biz').value; commit(); };

$('lang').onclick = () => {
  S.lang = S.lang === 'es' ? 'en' : 'es';
  commit();
};

$('theme').onclick = () => {
  const dark = S.theme
    ? S.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  S.theme = dark ? 'light' : 'dark';
  commit();
};

draw();