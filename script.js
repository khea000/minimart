// script.js
document.addEventListener('DOMContentLoaded', () => {
    // --- Elemen DOM ---
    const productGrid = document.getElementById('product-grid');
    const loader = document.getElementById('loader');
    const errorMessage = document.getElementById('error-message');
    const cartCount = document.getElementById('cart-count');

    const searchInput = document.getElementById('search-input');
    const searchInputMobile = document.getElementById('search-input-mobile');

    // Modal produk
    const modal = document.getElementById('productModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalImage = document.getElementById('modal-image');
    const modalCategory = document.getElementById('modal-category');
    const modalProductName = document.getElementById('modal-product-name');
    const modalPrice = document.getElementById('modal-price');
    const modalDescription = document.getElementById('modal-description');
    const modalAddToCartBtn = document.getElementById('modal-add-to-cart');
    const modalQuantityInput = document.getElementById('modal-quantity');

    // Cart
    const openCartBtn = document.getElementById('openCartBtn');
    const cartModal = document.getElementById('cartModal');
    const closeCartBtn = document.getElementById('closeCartBtn');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkoutBtn');

    const toastContainer = document.getElementById('toast-container');

    // --- State ---
    let products = [];
    // cart: array of { id, product, quantity }
    let cart = [];

    const API_URL = 'https://fakestoreapi.com/products';
    const CURRENCY_RATE = 15000; // konversi USD ke IDR (sederhana)

    // restore cart from localStorage (jika ada)
    try {
        const saved = localStorage.getItem('tk_cart_v1');
        if (saved) cart = JSON.parse(saved);
    } catch (e) {
        console.warn('Gagal memuat cart dari localStorage', e);
    }

    // --- Utility functions ---
    function saveCart() {
        try {
            localStorage.setItem('tk_cart_v1', JSON.stringify(cart));
        } catch (e) {
            console.warn('Gagal menyimpan cart', e);
        }
    }

    function formatRp(number) {
        return `Rp ${Math.round(number).toLocaleString('id-ID')}`;
    }

    function findCartItem(productId) {
        return cart.find(ci => String(ci.id) === String(productId));
    }

    // --- Fetch products ---
    async function fetchProducts() {
        loader.style.display = 'block';
        productGrid.innerHTML = '';
        errorMessage.classList.add('hidden');
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            products = await response.json();
            displayProducts(products);
        } catch (error) {
            console.error("Gagal mengambil produk:", error);
            errorMessage.classList.remove('hidden');
        } finally {
            loader.style.display = 'none';
        }
    }

    // --- Display products ---
    function displayProducts(productsToDisplay) {
        productGrid.innerHTML = '';
        if (!productsToDisplay.length) {
            productGrid.innerHTML = `<div class="col-span-full text-center text-gray-600 py-10">Tidak ada produk.</div>`;
            return;
        }
        productsToDisplay.forEach(product => {
            const productCard = document.createElement('div');
            productCard.className = 'product-card bg-white rounded-lg shadow-sm overflow-hidden flex flex-col cursor-pointer';
            productCard.dataset.productId = product.id;

           // Tentukan label khusus untuk produk tertentu
let badgeHTML = '';
if (product.id % 5 === 0) {
    badgeHTML = `<span class="product-badge hot">🔥 Hot Item</span>`;
} else if (product.id % 3 === 0) {
    badgeHTML = `<span class="product-badge best">⭐ Best Seller</span>`;
} else if (product.id % 2 === 0) {
    badgeHTML = `<span class="product-badge promo">💥 Promo</span>`;
}

productCard.innerHTML = `
    <div class="relative p-4 bg-white h-48 flex items-center justify-center">
        ${badgeHTML}
        <img src="${product.image}" alt="${product.title}" class="max-h-full max-w-full object-contain">
    </div>

                <div class="p-4 border-t border-gray-200 flex flex-col flex-grow">
                    <span class="text-xs text-gray-500 capitalize">${escapeHtml(product.category)}</span>
                    <h3 class="text-md font-semibold text-gray-800 mt-1 flex-grow">${escapeHtml(truncate(product.title, 60))}</h3>
                    <div class="mt-4 flex justify-between items-center">
                        <p class="text-lg font-bold text-blue-600">${formatRp(product.price * CURRENCY_RATE)}</p>
                        <button class="add-to-cart-btn bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-full w-9 h-9 flex items-center justify-center transition-colors" data-product-id="${product.id}" title="Tambah ke keranjang">
                            <i class="fas fa-cart-plus"></i>
                        </button>
                    </div>
                </div>
            `;
            productGrid.appendChild(productCard);
        });
    }

    // --- Helpers ---
    function truncate(text, n) {
        if (!text) return '';
        return text.length > n ? text.substring(0, n).trim() + '...' : text;
    }
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // --- Modal product detail ---
    function showProductDetail(productId) {
        const product = products.find(p => String(p.id) === String(productId));
        if (!product) return;

        modalImage.src = product.image;
        modalCategory.textContent = product.category;
        modalProductName.textContent = product.title;
        modalPrice.textContent = formatRp(product.price * CURRENCY_RATE);
        modalDescription.textContent = product.description;
        modalAddToCartBtn.dataset.productId = product.id;
        modalQuantityInput.value = 1;
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function hideModal() {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto';
    }

    // --- Cart functions ---
    function updateCartCounter() {
        cartCount.textContent = cart.reduce((s, it) => s + it.quantity, 0);
    }

    function calculateCartTotal() {
        return cart.reduce((sum, it) => sum + (it.product.price * CURRENCY_RATE * it.quantity), 0);
    }

    function renderCart() {
        cartItemsContainer.innerHTML = '';
        if (!cart.length) {
            cartItemsContainer.innerHTML = `<div class="py-8 text-center text-gray-600">Keranjang kosong.</div>`;
            cartTotalEl.textContent = formatRp(0);
            updateCartCounter();
            return;
        }

        cart.forEach(item => {
            const row = document.createElement('div');
            row.className = 'py-4 flex items-center gap-4';
            // subtotal:
            const subtotal = item.product.price * CURRENCY_RATE * item.quantity;
            row.innerHTML = `
                <img src="${item.product.image}" alt="${escapeHtml(item.product.title)}" class="w-20 h-20 object-contain rounded-md border p-1 bg-white"/>
                <div class="flex-1">
                    <div class="flex justify-between items-start">
                        <div class="text-sm font-semibold text-gray-800">${escapeHtml(truncate(item.product.title, 60))}</div>
                        <div class="text-sm text-gray-700">${formatRp(item.product.price * CURRENCY_RATE)}</div>
                    </div>
                    <div class="mt-2 flex items-center gap-2">
                        <button class="qty-decrease px-2 py-1 border rounded" data-id="${item.id}">-</button>
                        <input class="qty-input w-16 text-center border rounded px-2 py-1" data-id="${item.id}" type="number" min="1" max="99" value="${item.quantity}">
                        <button class="qty-increase px-2 py-1 border rounded" data-id="${item.id}">+</button>
                        <button class="remove-item ml-4 text-red-600" data-id="${item.id}" title="Hapus item"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="text-sm font-semibold">${formatRp(subtotal)}</div>
            `;
            cartItemsContainer.appendChild(row);
        });

        cartTotalEl.textContent = formatRp(calculateCartTotal());
        updateCartCounter();
    }

    function addToCart(productId, quantity = 1) {
        const product = products.find(p => String(p.id) === String(productId));
        if (!product) {
            showToast('Produk tidak ditemukan.');
            return;
        }

        const existing = findCartItem(productId);
        if (existing) {
            // validasi max (misal 99)
            const newQty = Math.min(99, existing.quantity + Number(quantity));
            if (newQty === existing.quantity) {
                showToast('Jumlah maksimum tercapai.');
                return;
            }
            existing.quantity = newQty;
        } else {
            cart.push({
                id: product.id,
                product,
                quantity: Math.max(1, Math.min(99, Number(quantity)))
            });
        }

        saveCart();
        renderCart();
        showToast(`${truncate(product.title, 30)} ditambahkan ke keranjang`);
    }

    function removeFromCart(productId) {
        const idx = cart.findIndex(c => String(c.id) === String(productId));
        if (idx === -1) return;
        const removed = cart.splice(idx, 1)[0];
        saveCart();
        renderCart();
        showToast(`${truncate(removed.product.title, 30)} dihapus dari keranjang`);
    }

    function changeQuantity(productId, newQty) {
        const item = findCartItem(productId);
        if (!item) return;
        const qty = Number(newQty);
        if (!Number.isFinite(qty) || qty < 1) {
            showToast('Jumlah minimal 1.');
            return;
        }
        if (qty > 99) {
            showToast('Maksimum jumlah 99.');
            item.quantity = 99;
        } else {
            item.quantity = qty;
        }
        saveCart();
        renderCart();
    }

    // --- Toast ---
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast-notification bg-gray-800 text-white px-4 py-2 rounded-lg shadow-lg mb-2';
        toast.textContent = message;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    // --- Event listeners ---

    // Click on product grid: either add-to-cart button or open modal
    productGrid.addEventListener('click', (e) => {
        const addToCartBtn = e.target.closest('.add-to-cart-btn');
        if (addToCartBtn) {
            const productId = addToCartBtn.dataset.productId;
            addToCart(productId, 1);
            return;
        }

        const card = e.target.closest('.product-card');
        if (card) {
            const productId = card.dataset.productId;
            showProductDetail(productId);
        }
    });

    // Modal add to cart
    modalAddToCartBtn.addEventListener('click', () => {
        const productId = modalAddToCartBtn.dataset.productId;
        let qty = Number(modalQuantityInput.value) || 1;
        qty = Math.max(1, Math.min(99, qty));
        addToCart(productId, qty);
        hideModal();
    });

    // close modal
    closeModalBtn.addEventListener('click', hideModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!modal.classList.contains('hidden')) hideModal();
            if (!cartModal.classList.contains('hidden')) hideCart();
        }
    });

    // Open cart
    openCartBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showCart();
    });

    closeCartBtn.addEventListener('click', hideCart);
    cartModal.addEventListener('click', (e) => {
        if (e.target === cartModal) hideCart();
    });

    function showCart() {
        renderCart();
        cartModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }
    function hideCart() {
        cartModal.classList.add('hidden');
        document.body.style.overflow = 'auto';
    }

    // Delegate cart item buttons (increase/decrease/remove/change input)
    cartItemsContainer.addEventListener('click', (e) => {
        const dec = e.target.closest('.qty-decrease');
        const inc = e.target.closest('.qty-increase');
        const rem = e.target.closest('.remove-item');

        if (dec) {
            const id = dec.dataset.id;
            const item = findCartItem(id);
            if (!item) return;
            const newQty = Math.max(1, item.quantity - 1);
            changeQuantity(id, newQty);
        }
        if (inc) {
            const id = inc.dataset.id;
            const item = findCartItem(id);
            if (!item) return;
            const newQty = Math.min(99, item.quantity + 1);
            changeQuantity(id, newQty);
        }
        if (rem) {
            const id = rem.dataset.id;
            removeFromCart(id);
        }
    });

    // quantity input manual change
    cartItemsContainer.addEventListener('change', (e) => {
        const input = e.target.closest('.qty-input');
        if (!input) return;
        const id = input.dataset.id;
        let val = Number(input.value) || 1;
        if (val < 1) val = 1;
        if (val > 99) val = 99;
        changeQuantity(id, val);
    });

    // Checkout
    checkoutBtn.addEventListener('click', () => {
        if (!cart.length) {
            showToast('Keranjang kosong. Tambahkan produk terlebih dahulu.');
            return;
        }
        // sederhana: clear cart dan tunjukkan pesan
        cart = [];
        saveCart();
        renderCart();
        hideCart();
        showToast('Checkout berhasil. Terima kasih!');
    });

    // Search (desktop and mobile)
    function applySearch(query) {
        const q = String(query || '').trim().toLowerCase();
        if (!q) {
            displayProducts(products);
            return;
        }
        const filtered = products.filter(p => {
            return (
                p.title.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
            );
        });
        displayProducts(filtered);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => applySearch(e.target.value));
    }
    if (searchInputMobile) {
        searchInputMobile.addEventListener('input', (e) => applySearch(e.target.value));
    }

    // Utility: update footer year if exists
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // Initial UI update
    updateCartCounter();

    // load products
    fetchProducts();
});

// --- Checkout Form Logic --- //
const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutSection = document.getElementById('checkoutSection');
const backToCartBtn = document.getElementById('backToCartBtn');

checkoutBtn.addEventListener('click', () => {
  checkoutSection.classList.add('hidden');
  checkoutForm.classList.remove('hidden');
});

backToCartBtn.addEventListener('click', () => {
  checkoutForm.classList.add('hidden');
  checkoutSection.classList.remove('hidden');
});

// Saat form dikirim
checkoutForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  const address = document.getElementById('customerAddress').value.trim();

  if (!name || !phone || !address) {
    alert('Harap isi semua data sebelum melanjutkan!');
    return;
  }

  // Simulasi pengiriman data
  alert(`✅ Terima kasih, ${name}!\nPesanan kamu akan dikonfirmasi melalui WhatsApp di nomor ${phone}.`);

  // Tutup modal setelah submit
  document.getElementById('cartModal').classList.add('hidden');
  checkoutForm.reset();
  checkoutForm.classList.add('hidden');
  checkoutSection.classList.remove('hidden');
});
