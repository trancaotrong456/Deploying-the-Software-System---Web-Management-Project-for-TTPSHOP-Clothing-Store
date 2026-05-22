// ==========================================
// 1. CÁC BIẾN TOÀN CỤC & TIỆN ÍCH
// ==========================================
const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 1500,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer)
        toast.addEventListener('mouseleave', Swal.resumeTimer)
    }
});

// ==========================================
// 2. CÁC HÀM XỬ LÝ DÙNG CHUNG
// ==========================================
function requireLogin() {
    Swal.fire({
        icon: 'info',
        title: 'Yêu cầu đăng nhập',
        text: 'Bạn cần đăng nhập để thực hiện tính năng này.',
        showCancelButton: true,
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#ef4444',
        confirmButtonText: 'Đăng nhập ngay',
        cancelButtonText: 'Đóng'
    }).then((result) => {
        if (result.isConfirmed) {
            window.location.href = 'login.php';
        }
    });
}

function cartClickHandler() {
    if (typeof isLoggedIn !== 'undefined' && isLoggedIn) {
        window.location.href = 'cart.php';
    } else {
        requireLogin();
    }
}

// ==== HÀM TOGGLE LIKE ĐÃ ĐƯỢC NÂNG CẤP ĐỒNG BỘ ĐA VỊ TRÍ ====
function toggleLike(arg1, arg2) {
    const e = window.event;
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    if (typeof isLoggedIn === 'undefined' || !isLoggedIn) {
        requireLogin();
        return;
    }

    let productId = (typeof arg1 === 'number' || !isNaN(arg1)) ? arg1 : arg2;

    // Tìm nút vừa click (nếu có)
    let btn = typeof arg1 === 'object' ? arg1 : (typeof arg2 === 'object' ? arg2 : null);
    let clickedIcon = btn ? (btn.tagName === 'I' ? btn : btn.querySelector('i')) : null;

    // Lấy tất cả icon trên trang có class tương ứng của sản phẩm này
    let allIconsList = document.querySelectorAll('.heart-icon-' + productId + ', #heart-icon-' + productId);
    let iconsArray = Array.from(allIconsList);

    if (clickedIcon && !iconsArray.includes(clickedIcon)) {
        iconsArray.push(clickedIcon);
    }

    // Xác định trạng thái hiện tại
    let isCurrentlyLiked = false;
    if (clickedIcon) {
        isCurrentlyLiked = clickedIcon.classList.contains('text-red-500') || clickedIcon.classList.contains('fas');
    } else if (iconsArray.length > 0) {
        isCurrentlyLiked = iconsArray[0].classList.contains('text-red-500') || iconsArray[0].classList.contains('fas');
    }

    // Đổi màu ngay lập tức cho TẤT CẢ các icon để tạo cảm giác siêu mượt
    iconsArray.forEach(icon => {
        if (isCurrentlyLiked) {
            icon.className = 'far fa-heart text-sm transition-colors text-gray-400 group-hover/btn:text-red-500 heart-icon-' + productId;
        } else {
            icon.className = 'fas fa-heart text-sm transition-colors text-red-500 heart-icon-' + productId;
        }
    });

    const formData = new FormData();
    formData.append('action', 'toggle_like');
    formData.append('product_id', productId);

    fetch('chitiet.php', {
        method: 'POST',
        body: formData
    })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'error' || data.status === 'unauthorized') {
                // Nếu server báo lỗi, roll-back trạng thái cũ
                iconsArray.forEach(icon => {
                    if (isCurrentlyLiked) icon.className = 'fas fa-heart text-sm transition-colors text-red-500 heart-icon-' + productId;
                    else icon.className = 'far fa-heart text-sm transition-colors text-gray-400 group-hover/btn:text-red-500 heart-icon-' + productId;
                });
                requireLogin();
                return;
            }

            const isLikedServer = (data.status === 'liked') || (data.status === 'success' && data.is_liked === true);

            // Đồng bộ lại server chuẩn
            iconsArray.forEach(icon => {
                if (isLikedServer) {
                    icon.className = 'fas fa-heart text-sm transition-colors text-red-500 heart-icon-' + productId;
                } else {
                    icon.className = 'far fa-heart text-sm transition-colors text-gray-400 group-hover/btn:text-red-500 heart-icon-' + productId;
                }
            });

            if (isLikedServer) Toast.fire({ icon: 'success', title: 'Đã thêm vào yêu thích!' });
            else Toast.fire({ icon: 'info', title: 'Đã bỏ yêu thích!' });

            // Cập nhật số lượng tim cho TẤT CẢ các span trên trang
            let allSpans = document.querySelectorAll('.like-count-' + productId + ', #like-count-' + productId);
            allSpans.forEach(span => {
                if (data.total_likes !== undefined) span.innerText = data.total_likes;
            });
        })
        .catch(error => {
            console.error('Lỗi khi cập nhật thả tim:', error);
            // Roll-back nếu lỗi mạng
            iconsArray.forEach(icon => {
                if (isCurrentlyLiked) icon.className = 'fas fa-heart text-sm transition-colors text-red-500 heart-icon-' + productId;
                else icon.className = 'far fa-heart text-sm transition-colors text-gray-400 group-hover/btn:text-red-500 heart-icon-' + productId;
            });
        });
}

function addToCartAjax(event, productId) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (typeof isLoggedIn === 'undefined' || !isLoggedIn) {
        requireLogin();
        return;
    }

    fetch(`xuly_giohang.php?id=${productId}`)
        .then(response => {
            Toast.fire({
                icon: 'success',
                title: 'Đã thêm sản phẩm vào giỏ hàng!'
            });
            updateCartBadgeAndDropdown();
        })
        .catch(error => {
            console.error('Lỗi thêm giỏ hàng:', error);
            Swal.fire({
                icon: 'error',
                title: 'Lỗi',
                text: 'Không thể thêm vào giỏ hàng. Vui lòng thử lại!'
            });
        });
}

function updateCartBadgeAndDropdown(qty) {
    const addedQty = (qty && parseInt(qty) > 0) ? parseInt(qty) : 1;
    const badge = document.getElementById('cart-badge');
    if (badge) {
        let currentCount = parseInt(badge.innerText) || 0;
        badge.innerText = currentCount + addedQty;
        badge.classList.remove('hidden');
        badge.classList.add('flex');
    }

    fetch(window.location.href)
        .then(res => res.text())
        .then(html => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const newCartHTML = doc.getElementById('cart-dropdown-container');
            const currentCartContainer = document.getElementById('cart-dropdown-container');
            if (newCartHTML && currentCartContainer) {
                currentCartContainer.innerHTML = newCartHTML.innerHTML;
            }
        });
}

// ==========================================
// 3. CÁC HÀM AJAX GIỎ HÀNG 
// ==========================================
async function updateCartAjax(productId, change) {
    let confirmMsg = '';
    let title = '';

    if (change === 'delete') {
        title = 'Xóa sản phẩm khỏi giỏ hàng?';
        confirmMsg = 'Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng không?';
    } else if (change === -1) {
        title = 'Giảm số lượng?';
        confirmMsg = 'Bạn có chắc muốn giảm số lượng sản phẩm này?';
    }

    if (confirmMsg) {
        const result = await Swal.fire({
            title: title,
            text: confirmMsg,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Xác nhận',
            cancelButtonText: 'Hủy',
            reverseButtons: true
        });

        if (!result.isConfirmed) {
            return;
        }
    }

    let url = `cart.php?action=update&id=${productId}&change=${change}&ajax=1`;
    if (change === 'delete') {
        url = `cart.php?action=delete&id=${productId}&ajax=1`;
    }

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.empty) {
            location.reload();
            return;
        }

        if (data.item_qty <= 0 || change === 'delete') {
            document.getElementById(`product_row_${productId}`).remove();
        } else {
            document.getElementById(`qty_${productId}`).innerText = data.item_qty;
            document.getElementById(`item_total_${productId}`).innerText = data.item_total;
        }

        document.getElementById('subtotal').innerText = data.subtotal;
        document.getElementById('shipping').innerText = data.shipping;
        document.getElementById('total').innerText = data.total;

        const badge = document.getElementById('cart-badge');
        if (badge) {
            let currentCount = parseInt(badge.innerText) || 0;
            badge.innerText = currentCount + (change === 1 ? 1 : (change === -1 ? -1 : -currentCount));
            if (badge.innerText <= 0) {
                badge.classList.add('hidden');
                badge.classList.remove('flex');
            } else {
                badge.classList.add('flex');
                badge.classList.remove('hidden');
            }
        }

        if (typeof productId !== 'undefined' && change === 'delete') {
            Swal.fire({
                icon: 'success',
                title: 'Đã xóa thành công!',
                timer: 2000,
                showConfirmButton: false
            });
        }
    } catch (error) {
        console.error('Lỗi cập nhật giỏ hàng:', error);
    }
}

async function clearCart() {
    const result = await Swal.fire({
        title: 'Xóa toàn bộ giỏ hàng?',
        text: 'Bạn có chắc muốn xóa tất cả sản phẩm khỏi giỏ hàng không?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Có, xóa tất cả!',
        cancelButtonText: 'Hủy',
        reverseButtons: true
    });

    if (result.isConfirmed) {
        try {
            const response = await fetch('cart.php?action=clear&ajax=1');
            const data = await response.json();

            if (data.empty) {
                location.reload();
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'Đã xóa thành công!',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
        } catch (error) {
            location.reload();
        }
    }
}

// ==========================================
// 4. XỬ LÝ SỰ KIỆN KHI TẢI XONG DOM
// ==========================================
document.addEventListener("DOMContentLoaded", function () {

    const selectedPaymentEl = document.getElementById('selected-payment');
    document.addEventListener('change', function (e) {
        if (e.target.matches('input[name="phuongthuc"]')) {
            if (selectedPaymentEl) {
                selectedPaymentEl.textContent = e.target.dataset.paymentName ||
                    'Thanh toán khi nhận hàng (COD)';
            }
            document.querySelectorAll('.payment-option').forEach(opt => {
                opt.classList.remove('border-blue-500', 'ring-2', 'ring-blue-100', 'bg-blue-50');
            });
            e.target.closest('.payment-option').classList.add('border-blue-500', 'ring-2', 'ring-blue-100', 'bg-blue-50');
        }
    });

    document.addEventListener('click', function (e) {
        const option = e.target.closest('.payment-option');
        if (option) {
            const radio = option.querySelector('input[type="radio"]');
            if (radio && !radio.checked) {
                radio.click();
            }
        }
    });

    // --- SMOOTH NAVBAR INDICATOR (ĐÃ TẮT AJAX PAGE TRANSITION) ---
    const nav = document.getElementById('desktop-nav');

    if (nav) {
        const indicator = document.getElementById('nav-indicator');
        const items = Array.from(nav.querySelectorAll('.nav-item'));
        let activeItem = null;

        items.forEach(item => {
            item.classList.remove('hover:scale-105', 'hover:-translate-y-0.5', 'active:scale-95', 'hover:shadow-md');
            item.style.transition = "color 0.3s ease";
        });

        function updateIndicator(element) {
            if (!indicator) return;
            if (!element) {
                indicator.style.opacity = '0';
                return;
            }
            indicator.style.width = `${element.offsetWidth}px`;
            indicator.style.height = `${element.offsetHeight}px`;
            indicator.style.left = `${element.offsetLeft}px`;
            indicator.style.top = `${element.offsetTop}px`;
            indicator.style.opacity = '1';
        }

        function findActiveItem() {
            let current = nav.querySelector('.active-nav');
            if (!current) {
                const currentPath = window.location.pathname.split('/').pop() + window.location.search;
                current = items.find(link => {
                    const href = link.getAttribute('href');
                    return href === currentPath || (href === 'index.php' && currentPath === '');
                });
            }
            return current;
        }

        function initNav() {
            activeItem = findActiveItem();
            updateIndicator(activeItem);
        }

        initNav();
        window.addEventListener('load', () => setTimeout(initNav, 100));

        items.forEach(item => {
            item.addEventListener('mouseenter', () => {
                updateIndicator(item);
            });
        });

        nav.addEventListener('mouseleave', () => {
            updateIndicator(activeItem);
        });

        window.addEventListener('resize', initNav);
    }

    // --- MENU MOBILE & SEARCH TƯƠNG TÁC ---
    const btnMenu = document.getElementById('mobile-menu-btn');
    const panelMenu = document.getElementById('mobile-menu-panel');
    const btnSearch = document.getElementById('mobile-search-btn');
    const panelSearch = document.getElementById('mobile-search-panel');

    if (btnMenu && panelMenu) {
        btnMenu.addEventListener('click', () => {
            panelMenu.classList.toggle('hidden');
            if (panelSearch) panelSearch.classList.add('hidden');
        });
    }
    if (btnSearch && panelSearch) {
        btnSearch.addEventListener('click', () => {
            panelSearch.classList.toggle('hidden');
            if (panelMenu) panelMenu.classList.add('hidden');
        });
    }

    // --- XỬ LÝ TRANG CHI TIẾT SẢN PHẨM ---
    const mainImg = document.getElementById('main-image');
    if (mainImg) {
        let currentQty = 1;
        let currentSize = typeof productConfig !== 'undefined' ? productConfig.defaultSize : '';
        let currentColor = typeof productConfig !== 'undefined' ? productConfig.defaultColor : 'MacDinh';
        let productId = typeof productConfig !== 'undefined' ? productConfig.id : null;

        const thumbs = document.querySelectorAll('.thumb-img');
        const btnNextImg = document.getElementById('btn-next-img');
        const btnPrevImg = document.getElementById('btn-prev-img');
        let currentImgIndex = 0;
        let autoSlideTimer;

        function updateMainImage(index) {
            if (thumbs.length === 0) return;
            thumbs.forEach(t => {
                t.classList.remove('thumb-active', 'opacity-100');
                t.classList.add('opacity-60');
            });
            thumbs[index].classList.add('thumb-active', 'opacity-100');
            thumbs[index].classList.remove('opacity-60');
            mainImg.src = thumbs[index].getAttribute('src');
            currentImgIndex = index;
        }

        function startAutoSlide() {
            if (thumbs.length > 1) {
                autoSlideTimer = setInterval(() => {
                    let next = (currentImgIndex + 1) % thumbs.length;
                    updateMainImage(next);
                }, 3000);
            }
        }

        function resetAutoSlide() {
            clearInterval(autoSlideTimer);
            startAutoSlide();
        }

        startAutoSlide();

        if (thumbs.length > 0) {
            thumbs.forEach((thumb, index) => {
                thumb.addEventListener('click', () => {
                    updateMainImage(index);
                    resetAutoSlide();
                });
            });

            if (btnNextImg) btnNextImg.addEventListener('click', () => {
                updateMainImage((currentImgIndex + 1) % thumbs.length);
                resetAutoSlide();
            });
            if (btnPrevImg) btnPrevImg.addEventListener('click', () => {
                updateMainImage((currentImgIndex - 1 + thumbs.length) % thumbs.length);
                resetAutoSlide();
            });
        }

        const btnSizes = document.querySelectorAll('.btn-size');
        btnSizes.forEach(btn => {
            btn.addEventListener('click', () => {
                btnSizes.forEach(b => b.classList.remove('size-active'));
                btn.classList.add('size-active');
                currentSize = btn.getAttribute('data-size');
                updateLinks();
            });
        });

        const btnColors = document.querySelectorAll('.btn-color');
        btnColors.forEach(btn => {
            btn.addEventListener('click', function () {
                btnColors.forEach(b => b.classList.remove('color-active'));
                this.classList.add('color-active');
                currentColor = this.getAttribute('data-color');
                updateLinks();

                const imgInside = this.querySelector('img');
                if (imgInside) {
                    let targetSrc = imgInside.getAttribute('src');
                    mainImg.src = targetSrc;
                    thumbs.forEach((t, index) => {
                        t.classList.remove('thumb-active', 'opacity-100');
                        t.classList.add('opacity-60');
                        if (t.getAttribute('src') === targetSrc) {
                            t.classList.remove('opacity-60');
                            t.classList.add('thumb-active', 'opacity-100');
                            currentImgIndex = index;
                        }
                    });
                    resetAutoSlide();
                }
            });
        });

        const inputQty = document.getElementById('input-qty');
        const btnPlus = document.getElementById('btn-plus');
        const btnMinus = document.getElementById('btn-minus');

        if (btnPlus) btnPlus.addEventListener('click', () => {
            currentQty++;
            inputQty.value = currentQty;
            updateLinks();
        });
        if (btnMinus) btnMinus.addEventListener('click', () => {
            if (currentQty > 1) {
                currentQty--;
                inputQty.value = currentQty;
                updateLinks();
            }
        });

        function updateLinks() {
            const addCartBtn = document.getElementById('btn-add-cart');
            const buyNowBtn = document.getElementById('btn-buy-now');
            if (addCartBtn && buyNowBtn) {
                const params =
                    `?id=${productId}&size=${encodeURIComponent(currentSize)}&color=${encodeURIComponent(currentColor)}&qty=${currentQty}`;
                addCartBtn.dataset.href = `xuly_giohang.php${params}`;
                addCartBtn.href = "#";
                buyNowBtn.href = `xuly_giohang.php${params}&action=buynow`;
            }
        }
        updateLinks();

        const addCartBtn = document.getElementById('btn-add-cart');
        if (addCartBtn) {
            addCartBtn.addEventListener('click', function (e) {
                e.preventDefault();
                if (typeof isLoggedIn === 'undefined' || !isLoggedIn) {
                    requireLogin();
                    return;
                }
                const url = this.dataset.href;
                fetch(url)
                    .then(response => {
                        Toast.fire({
                            icon: 'success',
                            title: 'Đã thêm sản phẩm vào giỏ hàng!'
                        });
                        // Truyền đúng số lượng hiện tại vào badge
                        updateCartBadgeAndDropdown(currentQty);
                    })
                    .catch(error => {
                        console.error("Lỗi:", error);
                        Swal.fire({
                            icon: 'error',
                            title: 'Lỗi',
                            text: 'Đã xảy ra lỗi khi thêm vào giỏ hàng. Vui lòng thử lại!'
                        });
                    });
            });
        }

        const buyNowBtn = document.getElementById('btn-buy-now');
        if (buyNowBtn) {
            buyNowBtn.addEventListener('click', function (e) {
                if (typeof isLoggedIn === 'undefined' || !isLoggedIn) {
                    e.preventDefault();
                    requireLogin();
                }
            });
        }

        const btnLike = document.getElementById('btn-like');
        if (btnLike) {
            btnLike.addEventListener('click', function (e) {
                toggleLike(this, productId);
            });
        }
    }

    // --- LỌC BÌNH LUẬN ---
    const filterBtns = document.querySelectorAll('.filter-btn');
    const reviewItems = document.querySelectorAll('.review-item');
    if (filterBtns.length > 0) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('border-blue-500', 'text-blue-600',
                    'shadow-sm', 'shadow-blue-100'));
                btn.classList.add('border-blue-500', 'text-blue-600', 'shadow-sm',
                    'shadow-blue-100');

                const filterValue = btn.getAttribute('data-filter');
                reviewItems.forEach(item => {
                    const itemStar = item.getAttribute('data-star');
                    const itemComment = item.getAttribute('data-comment');

                    if (filterValue === 'all') item.style.display = 'flex';
                    else if (filterValue === 'comment') item.style.display =
                        itemComment === 'yes' ? 'flex' : 'none';
                    else item.style.display = itemStar === filterValue ? 'flex' :
                        'none';
                });
            });
        });
    }

    // --- CHỌN SAO ĐÁNH GIÁ ---
    const starButtons = document.querySelectorAll('#star_rating_form button');
    const ratingInput = document.getElementById('rating_value');
    const errorMsg = document.getElementById('star_error_msg');
    if (starButtons.length > 0) {
        starButtons.forEach(btn => {
            btn.addEventListener('click', function () {
                let value = this.getAttribute('data-star');
                ratingInput.value = value;
                errorMsg.classList.add('hidden');

                starButtons.forEach((b, index) => {
                    let icon = b.querySelector('i');
                    if (index < value) {
                        icon.classList.remove('far', 'text-gray-300');
                        icon.classList.add('fas', 'text-yellow-400');
                    } else {
                        icon.classList.remove('fas', 'text-yellow-400');
                        icon.classList.add('far', 'text-gray-300');
                    }
                });
            });
        });
    }
});