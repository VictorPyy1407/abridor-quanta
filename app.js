const config = window.APP_CONFIG;

function formatGuarani(value) {
  return `Gs. ${Number(value).toLocaleString('es-PY')}`;
}

function getQuantityText(quantity) {
  return `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
}

function getQuantity() {
  return Number(document.querySelector('#quantitySelect')?.value || 1);
}

function getSubtotal(quantity = getQuantity()) {
  return config.PRODUCT_PRICE * quantity;
}

function getTrackingPayload(quantity = getQuantity()) {
  return { quantity, subtotal: getSubtotal(quantity) };
}

function generateOrderNumber() {
  return `#AQ${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
}

function isParaguayanPhone(value) {
  const cleaned = value.replace(/[\s\-()]/g, '');
  return /^(?:\+595|0)?\d{9,10}$/.test(cleaned);
}

function normalizeText(value) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isCashOnDeliveryArea(value) {
  const city = normalizeText(value);
  const areas = ['asuncion', 'central', 'san lorenzo', 'fernando de la mora', 'luque', 'capiata', 'lambare', 'mariano roque alonso', 'nemby', 'villa elisa', 'san antonio', 'limpio', 'itaugua', 'ita', 'aregua', 'ypane'];
  return areas.some((area) => city.includes(area));
}

function setDeliveryNoticeText(form) {
  const city = form.querySelector('[name="city"]');
  const notice = form.querySelector('.delivery-notice');
  if (!city || !notice) return;
  const value = city.value.trim();
  if (!value) {
    notice.textContent = 'Asunción y Central: pago contra entrega. Interior: coordinamos por WhatsApp.';
    return;
  }
  notice.textContent = isCashOnDeliveryArea(value)
    ? 'Zona habilitada para pago contra entrega. No abonás nada ahora.'
    : 'Para envíos al interior coordinamos condiciones y entrega por WhatsApp.';
}

function updateOrderSummary() {
  const quantity = getQuantity();
  const subtotal = getSubtotal(quantity);
  const quantityText = getQuantityText(quantity);

  const fields = {
    productPriceTop: formatGuarani(subtotal),
    summaryQuantityText: quantityText,
    summaryPriceUnit: formatGuarani(config.PRODUCT_PRICE),
    summaryQuantity: quantityText,
    summaryTotal: formatGuarani(subtotal)
  };

  Object.entries(fields).forEach(([id, value]) => {
    const el = document.querySelector(`#${id}`);
    if (el) el.textContent = value;
  });
}

function updateFinalOrderSummary(quantity) {
  const currentQuantity = Number(quantity || document.querySelector('.final-order-form [name="quantity"]')?.value || 1);
  const quantityText = getQuantityText(currentQuantity);
  const totalText = formatGuarani(getSubtotal(currentQuantity));
  const finalQuantityText = document.querySelector('#finalSummaryQuantityText');
  const finalQuantity = document.querySelector('#finalSummaryQuantity');
  const finalTotal = document.querySelector('#finalSummaryTotal');
  if (finalQuantityText) finalQuantityText.textContent = quantityText;
  if (finalQuantity) finalQuantity.textContent = quantityText;
  if (finalTotal) finalTotal.textContent = totalText;
}

function initGallery() {
  const gallery = document.querySelector('.gallery');
  const thumbs = Array.from(gallery?.querySelectorAll('.thumb') || []);
  const mainImage = document.querySelector('#mainProductImage');
  let autoSlideTimer;
  if (!thumbs.length || !mainImage) return;

  function activateThumb(thumb) {
    thumbs.forEach((item) => item.classList.remove('active'));
    thumb.classList.add('active');
    if (thumb.dataset.image) {
      mainImage.src = thumb.dataset.image;
    }
    window.Tracking?.fire('select_item', getTrackingPayload());
  }

  function nextImage() {
    const activeIndex = thumbs.findIndex((thumb) => thumb.classList.contains('active'));
    thumbs[(activeIndex + 1) % thumbs.length]?.click();
  }

  function restartAutoSlide() {
    window.clearInterval(autoSlideTimer);
    autoSlideTimer = window.setInterval(nextImage, 7000);
  }

  thumbs.forEach((thumb) => thumb.addEventListener('click', () => {
    activateThumb(thumb);
    restartAutoSlide();
  }));
  document.querySelector('.gallery-arrow-right')?.addEventListener('click', () => {
    nextImage();
    restartAutoSlide();
  });
  document.querySelector('.gallery-arrow-left')?.addEventListener('click', () => {
    const activeIndex = thumbs.findIndex((thumb) => thumb.classList.contains('active'));
    thumbs[(activeIndex - 1 + thumbs.length) % thumbs.length]?.click();
    restartAutoSlide();
  });
  restartAutoSlide();
}

function initTimer() {
  const minutesEl = document.querySelector('#minutes');
  const secondsEl = document.querySelector('#seconds');
  let remaining = 10 * 60;

  function updateTimer() {
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
    if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
    remaining = remaining > 0 ? remaining - 1 : 10 * 60;
  }

  updateTimer();
  setInterval(updateTimer, 1000);
}

function initLiveCounters() {
  const viewerCount = document.querySelector('#viewerCount');
  const stockCount = document.querySelector('#stockCount');
  setInterval(() => {
    if (viewerCount) viewerCount.textContent = String(Math.floor(Math.random() * 14) + 12);
    if (stockCount && Math.random() > 0.76) {
      const current = Number(stockCount.textContent) || 27;
      if (current > 5) stockCount.textContent = String(current - 1);
    }
  }, 6500);
}

function showCheckout() {
  const productPage = document.querySelector('[data-page="product"]');
  const checkoutPage = document.querySelector('[data-page="checkout"]');
  if (!productPage || !checkoutPage) return;
  productPage.hidden = true;
  checkoutPage.hidden = false;
  checkoutPage.classList.add('is-visible');
  document.body.classList.add('checkout-open');
  document.body.classList.remove('show-mobile-cta');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const payload = getTrackingPayload();
  window.Tracking?.fire('add_to_cart', payload);
  window.Tracking?.fire('AddToCart', payload);
  window.Tracking?.fire('begin_checkout', payload);
  window.Tracking?.fire('InitiateCheckout', payload);
}

function showProduct() {
  const productPage = document.querySelector('[data-page="product"]');
  const checkoutPage = document.querySelector('[data-page="checkout"]');
  if (!productPage || !checkoutPage) return;
  checkoutPage.hidden = true;
  productPage.hidden = false;
  document.body.classList.remove('checkout-open');
  document.body.classList.remove('show-mobile-cta');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showConfirmation(orderId, phone) {
  const confirmation = document.querySelector('#confirmation');
  const orderNumber = document.querySelector('#orderNumber');
  const confirmationPhone = document.querySelector('#confirmationPhone');
  if (orderNumber) orderNumber.textContent = orderId;
  if (confirmationPhone) confirmationPhone.textContent = phone || '---';
  confirmation?.classList.remove('hidden');
  document.documentElement.style.overflow = 'hidden';
}

function closeConfirmation() {
  document.querySelector('#confirmation')?.classList.add('hidden');
  document.documentElement.style.overflow = '';
  showProduct();
}

function setSubmitLoading(form, loading) {
  const submitButton = form.querySelector('button[type="submit"]');
  const btnText = submitButton?.querySelector('.btn-text');
  const btnLoader = submitButton?.querySelector('.btn-loader');
  if (submitButton) submitButton.disabled = loading;
  btnText?.classList.toggle('hidden', loading);
  btnLoader?.classList.toggle('hidden', !loading);
}

function buildSupabaseOrder(formData, orderId, paymentMode) {
  const quantity = Number(formData.get('quantity') || 1);
  const notes = String(formData.get('notes') || '').trim();
  const mapUrl = String(formData.get('map') || '').trim();
  return {
    id: orderId,
    product: config.PRODUCT_NAME,
    combo: `${getQuantityText(quantity)} | Abridor Magnético Quanta`,
    quantity: quantity,
    total: getSubtotal(quantity),
    customer_name: String(formData.get('name') || '').trim(),
    customer_phone: String(formData.get('phone') || '').trim(),
    city: String(formData.get('city') || '').trim(),
    address: String(formData.get('address') || '').trim() || 'No informado',
    neighborhood: String(formData.get('departamento') || '').trim() || 'No informado',
    reference: `${notes || 'Sin referencia'} | Maps: ${mapUrl || 'No informado'} | ${paymentMode === 'cash_on_delivery' ? 'Pago contra entrega' : 'Interior: coordinar por WhatsApp'} | Origen: ${config.ORIGIN}`,
    maps_url: mapUrl,
    status: 'pending_confirmation',
    created_at: new Date().toISOString()
  };
}

function saveLocalBackup(order) {
  const orders = JSON.parse(localStorage.getItem('abridorQuantaOrders') || '[]');
  orders.push(order);
  localStorage.setItem('abridorQuantaOrders', JSON.stringify(orders));
}

function initCheckout() {
  document.querySelectorAll('a[href="#checkout"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      showCheckout();
    });
  });

  document.querySelector('.back-link')?.addEventListener('click', (event) => {
    event.preventDefault();
    showProduct();
  });
  document.querySelector('.checkout-close')?.addEventListener('click', showProduct);
  document.querySelector('[data-close-confirmation]')?.addEventListener('click', closeConfirmation);
  document.querySelector('#confirmation')?.addEventListener('click', (event) => {
    if (event.target.id === 'confirmation') closeConfirmation();
  });
}

function initForms() {
  document.querySelectorAll('[data-order-form]').forEach((form) => {
    const city = form.querySelector('[name="city"]');
    const quantitySelect = form.querySelector('[name="quantity"]');
    city?.addEventListener('input', () => setDeliveryNoticeText(form));
    quantitySelect?.addEventListener('change', updateOrderSummary);
    quantitySelect?.addEventListener('change', () => {
      updateFinalOrderSummary(quantitySelect.value);
      window.Tracking?.fire('select_item', getTrackingPayload(Number(quantitySelect.value || 1)));
    });
    setDeliveryNoticeText(form);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const error = form.querySelector('.form-error');
      const name = String(formData.get('name') || '').trim();
      const phone = String(formData.get('phone') || '').trim();
      const cityValue = String(formData.get('city') || '').trim();
      const quantity = Number(formData.get('quantity') || 1);
      const payload = getTrackingPayload(quantity);

      if (error) error.textContent = '';
      if (!name || !phone || !cityValue) {
        if (error) error.textContent = 'Completá nombre, WhatsApp y ciudad para confirmar tu pedido.';
        return;
      }
      if (!isParaguayanPhone(phone)) {
        if (error) error.textContent = 'Ingresá un número de WhatsApp válido. Ej: 0981 123 456.';
        return;
      }

      const orderId = generateOrderNumber();
      const paymentMode = isCashOnDeliveryArea(cityValue) ? 'cash_on_delivery' : 'interior_coordination';
      const supabaseOrder = buildSupabaseOrder(formData, orderId, paymentMode);

      setSubmitLoading(form, true);
      try {
        await window.SupabaseOrders.save(supabaseOrder);
        saveLocalBackup(supabaseOrder);
        window.Tracking?.fire('purchase', payload);
        window.Tracking?.fire('Purchase', payload);
        window.Tracking?.fire('generate_lead', payload);
        window.Tracking?.fire('Lead', payload);
      } catch (err) {
        console.error(err);
        if (error) error.textContent = 'No pudimos registrar tu pedido. Revisá tu conexión e intentá nuevamente. No se realizó ningún cobro.';
        setSubmitLoading(form, false);
        return;
      }

      form.reset();
      updateOrderSummary();
      setDeliveryNoticeText(form);
      setSubmitLoading(form, false);
      showConfirmation(orderId, phone);
    });
  });
}

function initAnimations() {
  const animated = document.querySelectorAll('.fade-up, .fade-left, .fade-right, .zoom-in, .slide-up, .smooth-reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    animated.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });

  animated.forEach((el) => observer.observe(el));
}

function initMobileStickyCta() {
  const media = window.matchMedia('(max-width: 620px)');

  function updateStickyCta() {
    const shouldShow = media.matches && window.scrollY > 280 && !document.body.classList.contains('checkout-open');
    document.body.classList.toggle('show-mobile-cta', shouldShow);
  }

  updateStickyCta();
  window.addEventListener('scroll', updateStickyCta, { passive: true });
  media.addEventListener?.('change', updateStickyCta);
}

let map;
let mapMarker;
let selectedMapInput;
let selectedMapLink = '';

function createGoogleMapsLink(lat, lng) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function updateMapLocation(lat, lng, zoom) {
  selectedMapLink = createGoogleMapsLink(lat, lng);
  const linkInput = document.querySelector('#mapLinkInput');
  const openLink = document.querySelector('#mapOpenLink');
  if (linkInput) linkInput.value = selectedMapLink;
  if (openLink) openLink.href = selectedMapLink;
  if (!map) return;
  map.setView([lat, lng], zoom || 16);
  if (!mapMarker) {
    mapMarker = L.marker([lat, lng], { draggable: true }).addTo(map);
    mapMarker.on('dragend', () => {
      const pos = mapMarker.getLatLng();
      updateMapLocation(pos.lat, pos.lng, map.getZoom());
    });
    return;
  }
  mapMarker.setLatLng([lat, lng]);
}

function initMapInstance() {
  if (map || typeof L === 'undefined') return;
  const defaultLocation = [-25.2637, -57.5759];
  map = L.map('mapPicker', { zoomControl: true }).setView(defaultLocation, 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  map.on('click', (event) => updateMapLocation(event.latlng.lat, event.latlng.lng, map.getZoom()));
  updateMapLocation(defaultLocation[0], defaultLocation[1], 13);
}

function openMapModal(event) {
  const button = event.currentTarget;
  selectedMapInput = button.closest('.map-input-row')?.querySelector('input[name="map"]') || null;
  document.querySelector('#mapModal')?.classList.remove('hidden');
  initMapInstance();
  window.setTimeout(() => {
    if (map) map.invalidateSize();
  }, 120);
}

function closeMapModal() {
  document.querySelector('#mapModal')?.classList.add('hidden');
}

async function searchMapLocation() {
  const search = document.querySelector('#mapSearch');
  const error = document.querySelector('#mapError');
  const query = search?.value.trim();
  if (!query) {
    if (error) error.textContent = 'Escribí una dirección o lugar para buscar.';
    return;
  }
  if (error) error.textContent = 'Buscando ubicación...';
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(`${query}, Paraguay`)}`);
    const data = await response.json();
    if (!data.length) {
      if (error) error.textContent = 'No encontramos esa dirección. Tocá el mapa para marcar.';
      return;
    }
    updateMapLocation(Number(data[0].lat), Number(data[0].lon), 17);
    if (error) error.textContent = 'Arrastrá el pin si querés ajustar la ubicación exacta.';
  } catch (err) {
    if (error) error.textContent = 'No se pudo buscar. Tocá el mapa para marcar.';
  }
}

function initMapPicker() {
  document.querySelectorAll('[data-open-map]').forEach((button) => button.addEventListener('click', openMapModal));
  document.querySelectorAll('[data-close-map]').forEach((button) => button.addEventListener('click', closeMapModal));
  document.querySelector('#mapModal')?.addEventListener('click', (event) => {
    if (event.target.id === 'mapModal') closeMapModal();
  });
  document.querySelector('#mapSearchButton')?.addEventListener('click', searchMapLocation);
  document.querySelector('#mapSearch')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      searchMapLocation();
    }
  });
  document.querySelector('#mapLinkInput')?.addEventListener('input', (event) => {
    selectedMapLink = event.target.value.trim();
    const openLink = document.querySelector('#mapOpenLink');
    if (openLink) openLink.href = selectedMapLink || 'https://www.google.com/maps';
  });
  document.querySelector('#mapConfirm')?.addEventListener('click', () => {
    const link = document.querySelector('#mapLinkInput')?.value.trim() || selectedMapLink;
    if (selectedMapInput) selectedMapInput.value = link;
    closeMapModal();
  });
}

initGallery();
initTimer();
initLiveCounters();
initCheckout();
initForms();
initAnimations();
initMobileStickyCta();
initMapPicker();
updateOrderSummary();
updateFinalOrderSummary();
