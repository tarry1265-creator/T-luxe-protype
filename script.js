const STORAGE_KEYS = {
  CART_COUNT: "aurelCartCount",
  CART_ITEMS: "aurelCartItems",
  WISHLIST: "aurelWishlist"
};

let state = {
  products: window.AUREL_PRODUCTS || [],
  productMap: window.AUREL_PRODUCT_MAP || {},
  toastTimeout: null
};

function formatCurrency(value) {
  return `$${value}`;
}

function slugify(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function safeJSONParse(key, defaultValue) {
  try {
    const value = localStorage.getItem(key);
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : defaultValue;
  } catch {
    return defaultValue;
  }
}

function getProductBySlug(slug) {
  return state.productMap[slug] || null;
}

function getProductFromCard(card) {
  if (!card) return null;
  const explicitSlug = card.dataset.productSlug;
  if (explicitSlug && getProductBySlug(explicitSlug)) {
    return getProductBySlug(explicitSlug);
  }
  const derivedSlug = slugify(card.dataset.title || card.querySelector("h3")?.textContent);
  return getProductBySlug(derivedSlug);
}

function getProductUrl(product) {
  return product ? `product.html?product=${encodeURIComponent(product.slug)}` : "product.html";
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  if (state.toastTimeout) clearTimeout(state.toastTimeout);
  state.toastTimeout = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

function updateCartBadgeDisplay() {
  const cartCount = Number.parseInt(localStorage.getItem(STORAGE_KEYS.CART_COUNT) || "0", 10) || 0;
  document.querySelectorAll("[data-cart-count]").forEach(badge => {
    badge.textContent = String(cartCount);
  });
}

function writeCartState(items) {
  localStorage.setItem(STORAGE_KEYS.CART_ITEMS, JSON.stringify(items));
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  localStorage.setItem(STORAGE_KEYS.CART_COUNT, String(totalCount));
  updateCartBadgeDisplay();
}

function addToCart(product, amount = 1) {
  if (!product) return;
  const nextQuantity = Math.max(1, amount);
  const items = safeJSONParse(STORAGE_KEYS.CART_ITEMS, []);
  const existing = items.find(item => item.slug === product.slug);
  if (existing) {
    existing.quantity += nextQuantity;
  } else {
    items.push({ slug: product.slug, quantity: nextQuantity });
  }
  writeCartState(items);
  showToast(`${product.title} added to bag.`);
}

function toggleWishlist(slug) {
  const items = safeJSONParse(STORAGE_KEYS.WISHLIST, []);
  const index = items.indexOf(slug);
  if (index > -1) {
    items.splice(index, 1);
    showToast("Removed from wishlist.");
  } else {
    items.push(slug);
    showToast("Added to wishlist.");
  }
  localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(items));
  updateWishlistButtons();
  renderWishlistPage();
}

function updateWishlistButtons() {
  const wishlist = safeJSONParse(STORAGE_KEYS.WISHLIST, []);
  document.querySelectorAll("[data-toggle-wishlist]").forEach(button => {
    const slug = button.dataset.toggleWishlist;
    const inWishlist = wishlist.includes(slug);
    const icon = button.querySelector("i");
    if (icon) {
      icon.classList.toggle("fa-solid", inWishlist);
      icon.classList.toggle("fa-regular", !inWishlist);
    }
    button.setAttribute("aria-label", inWishlist ? "Remove from wishlist" : "Add to wishlist");
  });
}

function openMobileNav() {
  const nav = document.querySelector(".mobile-nav");
  const overlay = document.querySelector(".nav-overlay");
  if (nav) nav.classList.add("is-open");
  if (overlay) overlay.classList.add("is-active");
  document.body.style.overflow = "hidden";
}

function closeMobileNav() {
  const nav = document.querySelector(".mobile-nav");
  const overlay = document.querySelector(".nav-overlay");
  if (nav) nav.classList.remove("is-open");
  if (overlay) overlay.classList.remove("is-active");
  document.body.style.overflow = "";
}

function setupNavigation() {
  const menuToggle = document.querySelector(".menu-toggle");
  const menuClose = document.querySelector(".mobile-nav .icon-btn");
  const overlay = document.querySelector(".nav-overlay");
  const mobileLinks = document.querySelectorAll(".mobile-nav-link");

  menuToggle?.addEventListener("click", openMobileNav);
  menuClose?.addEventListener("click", closeMobileNav);
  overlay?.addEventListener("click", closeMobileNav);
  mobileLinks.forEach(link => link.addEventListener("click", closeMobileNav));
}

function setupNewsletterForms() {
  document.querySelectorAll("[data-newsletter-form]").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const input = form.querySelector("input[type='email']");
      if (input) input.value = "";
      showToast("Thanks for subscribing to T-LUXE.");
    });
  });
}

function setupContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;
  form.addEventListener("submit", event => {
    event.preventDefault();
    form.reset();
    showToast("Message sent! We'll get back to you soon.");
  });
}

function setupAuthForm() {
  const forms = document.querySelectorAll("[data-auth-form]");
  if (!forms.length) return;
  forms.forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const formType = form.dataset.authForm;
      showToast(formType === "register" ? "Account created successfully! Welcome to T-LUXE." : "Welcome back to T-LUXE.");
    });
  });
}

function setupAuthToggle() {
  const toggles = document.querySelectorAll("[data-show-form]");
  if (!toggles.length) return;

  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  toggles.forEach(toggle => {
    toggle.addEventListener("click", event => {
      event.preventDefault();
      const targetForm = toggle.dataset.showForm;
      const currentForm = targetForm === "register" ? loginForm : registerForm;
      const nextForm = targetForm === "register" ? registerForm : loginForm;
      const direction = targetForm === "register" ? "left" : "right";

      currentForm.classList.add(`slide-out-${direction}`);
      currentForm.classList.remove("slide-in");

      setTimeout(() => {
        currentForm.style.display = "none";
        nextForm.style.display = "block";
        nextForm.classList.remove(`slide-out-${direction === "left" ? "right" : "left"}`);
        nextForm.classList.add("slide-in");
      }, 300);
    });
  });
}

function setupQuickView() {
  const modal = document.querySelector("[data-quick-view-modal]");
  if (!modal) return;

  const modalTitle = modal.querySelector("[data-modal-title]");
  const modalPrice = modal.querySelector("[data-modal-price]");
  const modalDescription = modal.querySelector("[data-modal-description]");
  const modalImage = modal.querySelector("[data-modal-image]");
  const modalCloseButton = modal.querySelector(".modal-close");
  const modalLink = modal.querySelector("[data-modal-link]");

  function closeQuickView() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openQuickView(card) {
    const product = getProductFromCard(card);
    if (!product) return;
    if (modalTitle) modalTitle.textContent = product.title;
    if (modalPrice) modalPrice.textContent = formatCurrency(product.price);
    if (modalDescription) modalDescription.textContent = product.description;
    if (modalImage) {
      modalImage.src = product.images[0];
      modalImage.alt = product.title;
    }
    if (modalLink) modalLink.href = getProductUrl(product);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  document.querySelectorAll("[data-quick-view]").forEach(button => {
    if (button.dataset.boundQuickView === "true") return;
    button.addEventListener("click", event => {
      event.stopPropagation();
      const product = getProductFromCard(button.closest("[data-product-card]"));
      if (!product) return;
      if (modalTitle) modalTitle.textContent = product.title;
      if (modalPrice) modalPrice.textContent = formatCurrency(product.price);
      if (modalDescription) modalDescription.textContent = product.description;
      if (modalImage) {
        modalImage.src = product.images[0];
        modalImage.alt = product.title;
      }
      if (modalLink) modalLink.href = getProductUrl(product);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    });
    button.dataset.boundQuickView = "true";
  });

  document.querySelectorAll("[data-product-card]").forEach(card => {
    if (card.dataset.boundCardClick === "true") return;
    card.addEventListener("click", event => {
      const actionButton = event.target.closest(".action-btn");
      if (actionButton) return;
      openQuickView(card);
    });
    card.dataset.boundCardClick = "true";
  });

  modalCloseButton?.addEventListener("click", closeQuickView);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeQuickView();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeQuickView();
      closeMobileNav();
    }
  });
}

function setupAddToCartButtons() {
  document.querySelectorAll("[data-add-to-cart]").forEach(button => {
    if (button.dataset.boundAddToCart === "true") return;
    button.addEventListener("click", () => {
      const pageSlug = document.documentElement.dataset.productSlug;
      const modalSlug = button.closest("[data-quick-view-modal]")?.dataset.productSlug;
      const cardSlug = button.closest("[data-product-card]")?.dataset.productSlug;
      const product = getProductBySlug(button.dataset.productSlug || pageSlug || modalSlug || cardSlug);
      if (!product) return;
      addToCart(product);
    });
    button.dataset.boundAddToCart = "true";
  });
}

function setupWishlistButtons() {
  document.querySelectorAll("[data-toggle-wishlist]").forEach(button => {
    if (button.dataset.boundWishlist === "true") return;
    button.addEventListener("click", () => {
      const slug = button.dataset.toggleWishlist;
      if (slug) toggleWishlist(slug);
    });
    button.dataset.boundWishlist = "true";
  });
  updateWishlistButtons();
}

function renderWishlistPage() {
  if (!document.documentElement.hasAttribute("data-wishlist-page")) return;
  const wishlistSlugs = safeJSONParse(STORAGE_KEYS.WISHLIST, []);
  const container = document.querySelector("[data-wishlist-items]");
  const emptyState = document.querySelector("[data-wishlist-empty]");
  if (!container || !emptyState) return;

  const wishlistProducts = wishlistSlugs.map(slug => getProductBySlug(slug)).filter(Boolean);

  if (!wishlistProducts.length) {
    container.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  container.innerHTML = wishlistProducts.map(product => `
    <article class="product-card" data-product-card data-product-slug="${product.slug}">
      <div class="product-card-media">
        <img src="${product.images[0]}" alt="${product.title}">
        <div class="product-card-actions">
          <button class="action-btn" type="button" data-quick-view aria-label="Quick view"><i class="fa-solid fa-eye"></i></button>
          <button class="action-btn" type="button" data-toggle-wishlist="${product.slug}" aria-label="Remove from wishlist"><i class="fa-solid fa-heart"></i></button>
          <button class="action-btn" type="button" data-add-to-cart aria-label="Add to cart"><i class="fa-solid fa-bag-shopping"></i></button>
        </div>
      </div>
      <div class="product-card-body">
        <h3 class="product-card-title">${product.title}</h3>
        <p class="product-card-subtitle">${product.category}</p>
        <div class="product-card-footer">
          <span class="product-card-price">${formatCurrency(product.price)}</span>
          <span class="card-rating"><i class="fa-solid fa-star"></i> ${product.rating}</span>
        </div>
      </div>
    </article>
  `).join("");

  setupQuickView();
  setupAddToCartButtons();
  setupWishlistButtons();
}

function renderCartPage() {
  if (!document.documentElement.hasAttribute("data-cart-page")) return;
  const cartItems = safeJSONParse(STORAGE_KEYS.CART_ITEMS, []);
  const container = document.querySelector("[data-cart-items]");
  const emptyState = document.querySelector("[data-cart-empty]");
  const summarySubtotal = document.querySelector("[data-cart-subtotal]");
  const summaryTotal = document.querySelector("[data-cart-total]");

  if (!container || !emptyState || !summarySubtotal || !summaryTotal) return;

  const resolvedItems = cartItems.map(item => ({ ...item, product: getProductBySlug(item.slug) })).filter(item => item.product);

  if (!resolvedItems.length) {
    container.innerHTML = "";
    emptyState.hidden = false;
    summarySubtotal.textContent = "$0";
    summaryTotal.textContent = "$0";
    return;
  }

  emptyState.hidden = true;
  const subtotal = resolvedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  container.innerHTML = resolvedItems.map(item => `
    <article class="cart-item">
      <img class="cart-item-image" src="${item.product.images[0]}" alt="${item.product.title}">
      <div class="cart-item-details">
        <h3>${item.product.title}</h3>
        <p>${item.product.shortDescription}</p>
        <p class="cart-item-price">${formatCurrency(item.product.price)} x ${item.quantity}</p>
      </div>
      <div>
        <button class="btn btn-secondary btn-sm" type="button" data-remove-cart-item="${item.product.slug}">Remove</button>
      </div>
    </article>
  `).join("");

  summarySubtotal.textContent = formatCurrency(subtotal);
  summaryTotal.textContent = formatCurrency(subtotal);
}

function setupCartActions() {
  document.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-cart-item]");
    if (!removeButton) return;
    const slug = removeButton.dataset.removeCartItem;
    const items = safeJSONParse(STORAGE_KEYS.CART_ITEMS, []).filter(item => item.slug !== slug);
    writeCartState(items);
    renderCartPage();
    showToast("Item removed from bag.");
  });
}

function renderProductPage() {
  if (!document.documentElement.hasAttribute("data-product-page")) return;
  const params = new URLSearchParams(window.location.search);
  const requestedSlug = params.get("product");
  const fallbackSlug = document.documentElement.dataset.defaultProduct || state.products[0]?.slug;
  const product = getProductBySlug(requestedSlug || fallbackSlug) || state.products[0];
  if (!product) return;

  document.documentElement.dataset.productSlug = product.slug;
  document.title = `T-LUXE | ${product.title}`;

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  setText("[data-breadcrumb-product]", product.title);
  setText("[data-product-title]", product.title);
  setText("[data-product-category]", `${product.audience} ${product.category}`);
  setText("[data-product-rating]", `${product.rating} from ${product.reviewsCount} reviews`);
  setText("[data-product-description]", product.description);
  setText("[data-product-price]", formatCurrency(product.price));

  const comparePriceEl = document.querySelector("[data-product-compare-price]");
  if (comparePriceEl) {
    comparePriceEl.textContent = product.comparePrice ? formatCurrency(product.comparePrice) : "";
    comparePriceEl.style.display = product.comparePrice ? "" : "none";
  }

  const mainImage = document.querySelector("[data-main-image]");
  if (mainImage) {
    mainImage.src = product.images[0];
    mainImage.alt = product.title;
  }

  const relatedProducts = product.related.map(slug => getProductBySlug(slug)).filter(Boolean).slice(0, 4);
  const relatedGrid = document.querySelector("[data-related-grid]");
  if (relatedGrid) {
    relatedGrid.innerHTML = relatedProducts.map(relatedProduct => `
      <article class="product-card" data-product-card data-product-slug="${relatedProduct.slug}">
        <div class="product-card-media">
          <img src="${relatedProduct.images[0]}" alt="${relatedProduct.title}">
          <div class="product-card-actions">
            <button class="action-btn" type="button" data-quick-view aria-label="Quick view"><i class="fa-solid fa-eye"></i></button>
            <button class="action-btn" type="button" data-toggle-wishlist="${relatedProduct.slug}" aria-label="Add to wishlist"><i class="fa-regular fa-heart"></i></button>
            <button class="action-btn" type="button" data-add-to-cart aria-label="Add to cart"><i class="fa-solid fa-bag-shopping"></i></button>
          </div>
        </div>
        <div class="product-card-body">
          <h3 class="product-card-title">${relatedProduct.title}</h3>
          <p class="product-card-subtitle">${relatedProduct.category}</p>
          <div class="product-card-footer">
            <span class="product-card-price">${formatCurrency(relatedProduct.price)}</span>
            <span class="card-rating"><i class="fa-solid fa-star"></i> ${relatedProduct.rating}</span>
          </div>
        </div>
      </article>
    `).join("");
  }

  setupQuickView();
  setupAddToCartButtons();
  setupWishlistButtons();
}

function init() {
  state.products = window.AUREL_PRODUCTS || [];
  state.productMap = Object.fromEntries(state.products.map(product => [product.slug, product]));

  updateCartBadgeDisplay();
  setupNavigation();
  setupNewsletterForms();
  setupContactForm();
  setupAuthForm();
  setupAuthToggle();
  setupQuickView();
  setupAddToCartButtons();
  setupWishlistButtons();
  renderProductPage();
  renderCartPage();
  renderWishlistPage();
  setupCartActions();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
