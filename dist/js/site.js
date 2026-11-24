const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const params = new URLSearchParams(location.search);
const escapeHTML = (value = '') => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));
const safeURL = value => {
  if (!value) return '';
  try {
    const url = new URL(value, location.href);
    return ['http:', 'https:'].includes(url.protocol) ? escapeHTML(url.href) : '';
  } catch { return ''; }
};
const get = async name => {
  const response = await fetch('data/' + name + '.json');
  if (!response.ok) throw new Error('Content unavailable');
  return response.json();
};
const business = get('settings').catch(() => ({
  email: 'info@gorgeousinternationalbd.com', internationalPhone: '+8801811111975', currency: 'BDT'
}));
const money = (value, currency = 'BDT') => Number.isFinite(value)
  ? new Intl.NumberFormat('en-BD', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
  : 'Contact for price';
const empty = (message, action = '<a href="contact.html">Contact the office</a>') =>
  '<div class="empty"><p>' + message + '</p>' + action + '</div>';
const readList = key => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value.map(String) : [];
  } catch { return []; }
};
const saved = new Set(readList('gorgeous-saved'));
const compare = new Set(readList('gorgeous-compare').slice(0, 3));
const persist = (key, set) => {
  try { localStorage.setItem(key, JSON.stringify([...set])); } catch {}
};
const showCount = () => { $('#save-count').textContent = saved.size; };
showCount();
$('#year').textContent = new Date().getFullYear();
$('.menu').addEventListener('click', event => {
  event.currentTarget.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
});
const toggleMode = mode => {
  const search = $('#search');
  if (!search) return;
  search.elements.mode.value = mode;
  all('[data-mode]', search).forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  all('#nav a').forEach(link => {
    const candidate = new URL(link.href).searchParams.get('mode');
    if (!candidate || !$('#results')) return;
    if (candidate === mode) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
};
const dialog = $('#dialog');
const showDialog = markup => {
  $('#dialog-content').innerHTML = markup;
  if (!dialog.open) dialog.showModal();
};
const href = (page, id) => page + '.html?id=' + encodeURIComponent(id);
const photo = (src, alt, classes = '') => {
  const url = safeURL(src);
  return url ? '<img loading="lazy" class="' + classes + '" src="' + url + '" alt="' + escapeHTML(alt) + '">' : '';
};
const imageOf = item => typeof item === 'string' ? item : item?.src;
const gallery = (images = [], title) => '<div class="gallery">' + images.map(item => {
  const url = safeURL(imageOf(item));
  const alt = escapeHTML(item?.alt || title);
  return url ? '<button type="button" data-photo="' + url + '" data-alt="' + alt + '">' + photo(imageOf(item), item?.alt || title) + '</button>' : '';
}).join('') + '</div>';
const action = (kind, id) => {
  const set = kind === 'save' ? saved : compare;
  return '<button type="button" data-' + kind + '="' + escapeHTML(id) + '" aria-pressed="' + set.has(String(id)) + '">' + (kind === 'save' ? 'Save' : 'Compare') + '</button>';
};
const card = (item, currency) => '<article>' + photo(imageOf(item.images?.[0]), item.images?.[0]?.alt || item.title, 'card-image') +
  '<p class="eyebrow">' + escapeHTML(item.type) + '</p><h3><a href="' + href('property', item.id) + '">' + escapeHTML(item.title) +
  '</a></h3><p>' + escapeHTML(item.location) + '</p><p><strong>' + money(item.price, currency) + '</strong></p><div class="property-actions">' +
  action('save', item.id) + action('compare', item.id) + '</div></article>';
const cardGrid = (items, currency) => '<div class="cards">' + items.map(item => card(item, currency)).join('') + '</div>';
const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
const search = $('#search');
if (search) {
  const minimum = search.elements.min;
  const maximum = search.elements.max;
  const validatePrice = () => {
    const inverted = minimum.value !== '' && maximum.value !== '' &&
      minimum.valueAsNumber > maximum.valueAsNumber;
    maximum.setCustomValidity(inverted ? 'Maximum price must be at least the minimum price.' : '');
  };
  minimum.addEventListener('input', validatePrice);
  maximum.addEventListener('input', validatePrice);

  toggleMode(params.get('mode') === 'rent' ? 'rent' : 'buy');
  all('[data-mode]', search).forEach(button => button.addEventListener('click', () => toggleMode(button.dataset.mode)));
  for (const name of ['location', 'type', 'min', 'max', 'beds', 'baths', 'size']) {
    if (params.has(name)) search.elements[name].value = params.get(name);
  }
  validatePrice();
  $('details', search).open = ['min', 'max', 'beds', 'baths', 'size'].some(name => params.get(name));
}

let refreshResults = () => {};
const results = $('#results');
if (results) {
  results.innerHTML = empty('Loading properties…', '');
  Promise.all([get('properties'), business]).then(([properties, settings]) => {
    let showSaved = params.has('saved');
    let limit = 9;
    let filters = new FormData(search);
    const savedButton = $('#saved');
    const render = () => {
      const value = key => filters.get(key)?.trim() || '';
      const sort = $('[name=sort]').value;
      const matches = properties.filter(item => {
        if (showSaved) return saved.has(String(item.id));
        if (item.mode !== (value('mode') || 'buy')) return false;
        if (value('location') && !item.location?.toLowerCase().includes(value('location').toLowerCase())) return false;
        if (value('type') && item.type !== value('type')) return false;
        return [['min', 'price'], ['max', 'price'], ['beds', 'beds'], ['baths', 'baths'], ['size', 'size']].every(([key, prop]) =>
          !value(key) || (Number.isFinite(item[prop]) && (key === 'max' ? item[prop] <= +value(key) : item[prop] >= +value(key))));
      });
      matches.sort(sort === 'price' ? (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)
        : sort === 'size' ? (a, b) => (b.size ?? -1) - (a.size ?? -1) : newest);
      savedButton.setAttribute('aria-pressed', showSaved);
      results.innerHTML = matches.length ? '<p>' + matches.length + ' ' + (matches.length === 1 ? 'property' : 'properties') + '</p>' +
        cardGrid(matches.slice(0, limit), settings.currency) : empty(showSaved ? 'Your saved properties will appear here.' :
        properties.length ? 'No properties match these filters.' : 'Online listings are currently unavailable. Ask our team about available properties.');
      $('#more').hidden = matches.length <= limit;
    };
    refreshResults = () => { if (showSaved) render(); };
    search.addEventListener('submit', event => {
      event.preventDefault();
      filters = new FormData(search);
      showSaved = false;
      limit = 9;
      history.replaceState(null, '', '?' + new URLSearchParams(filters));
      render();
    });
    all('[data-mode]', search).forEach(button => button.addEventListener('click', () => {
      if (!search.reportValidity()) return;
      filters = new FormData(search);
      showSaved = false;
      limit = 9;
      history.replaceState(null, '', '?' + new URLSearchParams(filters));
      render();
    }));
    savedButton.onclick = () => {
      showSaved = !showSaved;
      limit = 9;
      const query = new URLSearchParams(filters);
      if (showSaved) query.set('saved', '1');
      history.replaceState(null, '', '?' + query);
      render();
    };
    $('[name=sort]').onchange = render;
    $('#more').onclick = () => { limit += 9; render(); };
    all('[data-view]').forEach(button => button.onclick = () => {
      results.classList.toggle('result-list', button.dataset.view === 'list');
      all('[data-view]').forEach(item => item.setAttribute('aria-pressed', item === button));
    });
    $('#compare').onclick = () => {
      const selection = properties.filter(item => compare.has(String(item.id)));
      if (!selection.length) {
        showDialog('<h2>Compare properties</h2><p>Choose up to three listings to compare.</p>');
        return;
      }
      const lines = [['Property', item => escapeHTML(item.title)], ['Location', item => escapeHTML(item.location)],
        ['Price', item => money(item.price, settings.currency)], ['Bedrooms', item => item.beds ?? '—'],
        ['Bathrooms', item => item.baths ?? '—'], ['Area (sq ft)', item => item.size ?? '—']];
      showDialog('<h2>Compare properties</h2><div class="table-scroll"><table><tbody>' + lines.map(([label, value]) =>
        '<tr><th scope="row">' + label + '</th>' + selection.map(item => '<td>' + escapeHTML(
          label === 'Property' || label === 'Location' ? item[label === 'Property' ? 'title' : 'location'] : value(item)) + '</td>').join('') + '</tr>').join('') +
        '</tbody></table></div>');
    };
    render();
  }).catch(() => { results.innerHTML = empty('Listings could not be loaded.'); });
}

const collections = {
  properties: 'Online listings are currently unavailable.',
  projects: 'No project announcements are available.',
  agents: 'Contact the office to speak with a member of our team.',
  posts: 'No updates have been published here yet.',
  gallery: 'No company photos have been published here yet.',
  testimonials: 'No testimonials have been published here yet.'
};
all('[data-collection]').forEach(async element => {
  const key = element.dataset.collection;
  element.innerHTML = empty('Loading…', '');
  try {
    const [items, settings] = await Promise.all([get(key), business]);
    if (key === 'properties') {
      const list = items.filter(item => element.id !== 'featured' || item.featured).sort(newest).slice(0, 3);
      element.innerHTML = list.length ? cardGrid(list, settings.currency) : empty(collections[key]);
      return;
    }
    if (!items.length) { element.innerHTML = empty(collections[key]); return; }
    if (key === 'gallery') { element.innerHTML = gallery(items, 'Company photo'); return; }
    element.innerHTML = '<div class="cards">' + items.map(item => '<article>' +
      photo(imageOf(item.images?.[0]) || item.image, item.title || item.name, 'card-image') +
      (item.status || item.date ? '<p class="eyebrow">' + escapeHTML(item.status || item.date) + '</p>' : '') +
      '<h3>' + (key === 'posts' ? '<a href="' + href('post', item.id) + '">' + escapeHTML(item.title) + '</a>' : escapeHTML(item.title || item.name)) +
      '</h3><p>' + escapeHTML(item.summary || item.description || item.quote || item.role) + '</p></article>').join('') + '</div>';
  } catch { element.innerHTML = empty('This content could not be loaded.'); }
});

async function showDetail(element, type) {
  element.innerHTML = empty('Loading…', '');
  try {
    const [items, settings] = await Promise.all([get(type), business]);
    const item = items.find(record => String(record.id) === params.get('id'));
    if (!item) {
      element.innerHTML = '<h1>' + (type === 'properties' ? 'Property unavailable' : 'Article unavailable') + '</h1>' +
        '<a href="' + (type === 'properties' ? 'properties' : 'blog') + '.html">Browse ' + (type === 'properties' ? 'properties' : 'updates') + '</a>';
      return;
    }
    document.title = item.title + ' | Gorgeous International BD';
    const title = '<h1>' + escapeHTML(item.title) + '</h1>';
    const description = '<p>' + escapeHTML(item.description || item.body).replace(/\r?\n/g, '<br>') + '</p>';
    const images = gallery(item.images, item.title);
    if (type === 'posts') {
      element.innerHTML = title + '<p>' + escapeHTML(item.date) + '</p>' + images + description;
      return;
    }
    const mapURL = 'https://maps.google.com/maps?q=' + encodeURIComponent(item.location) + '&output=embed';
    const formattedPrice = money(item.price, settings.currency);
    const whatsapp = settings.whatsapp ? '<a class="button outline" href="https://wa.me/' + String(settings.whatsapp).replace(/\D/g, '') + '">WhatsApp</a>' : '';
    const tour = safeURL(item.tourUrl);
    const specs = [['Bedrooms', item.beds], ['Bathrooms', item.baths], ['Area (sq ft)', item.size]]
      .filter(([, value]) => Number.isFinite(value)).map(([label, value]) => '<li>' + label + ' · ' + value + '</li>').join('');
    element.innerHTML = '<p class="eyebrow">' + escapeHTML(item.type) + '</p>' + title +
      '<p>' + escapeHTML(item.location) + '</p><h2>' + formattedPrice + '</h2>' + images +
      '<div class="property-actions"><a class="button" href="tel:' + escapeHTML(settings.internationalPhone) + '">Call</a>' + whatsapp +
      '<a class="button outline" href="contact.html?property=' + encodeURIComponent(item.title) + '">Inquire</a><button type="button" data-share>Share</button>' +
      action('save', item.id) + action('compare', item.id) + '</div>' + (specs ? '<h2>Specifications</h2><ul>' + specs + '</ul>' : '') +
      description + (item.amenities?.length ? '<h2>Amenities</h2><ul>' + item.amenities.map(text => '<li>' + escapeHTML(text) + '</li>').join('') + '</ul>' : '') +
      (tour ? '<p><a href="' + tour + '">View virtual tour</a></p>' : '') +
      (item.location ? '<div class="panel"><h2>Location</h2><iframe loading="lazy" title="Property location" src="' + escapeHTML(mapURL) + '"></iframe></div>' : '');
    const similar = items.filter(other => other.id !== item.id && other.type === item.type).slice(0, 3);
    if (similar.length) element.insertAdjacentHTML('beforeend', '<h2>Similar properties</h2>' + cardGrid(similar, settings.currency));
    if (Number.isFinite(item.price)) {
      const schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: item.title,
        description: item.description, image: item.images?.map(imageOf),
        offers: { '@type': 'Offer', price: item.price, priceCurrency: settings.currency, url: window.location.href } });
      document.head.append(schema);
    }
  } catch { element.innerHTML = empty('This content could not be loaded.'); }
}
if ($('#property')) showDetail($('#property'), 'properties');
if ($('#post')) showDetail($('#post'), 'posts');

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.photo) {
    showDialog(photo(button.dataset.photo, button.dataset.alt));
    return;
  }
  if (button.hasAttribute('data-share')) {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: location.href }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    showDialog('<h2>Share property</h2><label>Property link<input readonly value="' + escapeHTML(location.href) + '" onclick="this.select()"></label>');
    return;
  }
  const kind = button.hasAttribute('data-save') ? 'save' : button.hasAttribute('data-compare') ? 'compare' : null;
  if (!kind) return;
  const id = button.dataset[kind];
  const set = kind === 'save' ? saved : compare;
  if (set.has(id)) set.delete(id);
  else if (kind === 'compare' && set.size >= 3) {
    showDialog('<h2>Comparison limit reached</h2><p>Remove a property from your comparison before adding another.</p>');
    return;
  } else set.add(id);
  persist('gorgeous-' + kind, set);
  all('[data-' + kind + ']').filter(item => item.dataset[kind] === id)
    .forEach(item => item.setAttribute('aria-pressed', set.has(id)));
  showCount();
  refreshResults();
});

const contactMessage = $('[data-form=contact] textarea');
if (contactMessage && params.has('property')) contactMessage.value = 'I’d like to inquire about ' + params.get('property') + '.';
all('[data-form]').forEach(form => form.addEventListener('submit', async event => {
  event.preventDefault();
  const status = $('[role=status]', form);
  const sender = $('button', form);
  sender.disabled = true;
  status.textContent = 'Preparing your request…';
  const settings = await business;
  const data = new FormData(form);
  const topic = { contact: 'Real estate inquiry', sell: 'Property listing inquiry', newsletter: 'Newsletter request' }[form.dataset.form];
  const endpoint = settings.formspree?.[form.dataset.form];
  const body = [...data].filter(([, value]) => value).map(([key, value]) => key + ': ' + value).join('\n');
  const fallback = 'mailto:' + settings.email + '?subject=' + encodeURIComponent(topic) + '&body=' + encodeURIComponent(body);
  try {
    if (endpoint) {
      const response = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Submission failed');
      status.textContent = 'Your request was submitted.';
      form.reset();
    } else {
      status.innerHTML = 'Send the prepared message using your email app. <a href="' + escapeHTML(fallback) + '">Open email draft</a>';
    }
  } catch {
    status.innerHTML = 'The form could not be sent. <a href="' + escapeHTML(fallback) + '">Open an email draft instead</a>.';
  } finally { sender.disabled = false; }
}));

const mortgage = $('#mortgage');
let mortgageRequest = 0;
mortgage?.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(mortgage);
  const request = ++mortgageRequest;
  const principal = +data.get('price') - +data.get('deposit');
  const output = $('#estimate');
  if (principal < 0) { output.textContent = 'Enter a down payment at or below the property price.'; return; }
  const months = +data.get('years') * 12;
  const monthlyRate = +data.get('rate') / 1200;
  const payment = monthlyRate ? principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate)) : principal / months;
  const { currency } = await business;
  if (request !== mortgageRequest) return;
  const rent = data.get('rent');
  output.innerHTML = '<h2>Estimated monthly payment</h2><p><strong>' + money(payment, currency) +
    '</strong></p><p>Total estimated interest · ' + money(Math.max(0, payment * months - principal), currency) + '</p>' +
    (rent !== '' ? '<p>Entered monthly rent · ' + money(+rent, currency) + '</p><p>Monthly loan payment minus rent · ' +
      money(payment - +rent, currency) + '</p>' : '') + '<p>Fees, taxes and maintenance are excluded.</p>';
});

