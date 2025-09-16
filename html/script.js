document.addEventListener('DOMContentLoaded', () => {
    const imageGalleryRow1 = document.getElementById('imageGalleryRow1');
    const imageGalleryRow2 = document.getElementById('imageGalleryRow2');
    const images = [
        './images/image_1.webp',
        './images/image_2.webp',
        './images/image_3.webp',
        './images/image_4.webp',
        './images/image_5.webp',
        './images/image_6.webp',
        './images/image_7.webp',
        './images/image_9.webp',
        './images/image_10.webp',
        './images/image_11.webp',
        './images/image_12.webp',
        './images/image_13.webp',
        './images/image_14.webp',
        './images/image_15.webp',
        './images/image_16.webp',
        './images/image_17.webp',
        './images/image_18.webp',
        './images/image_19.webp',
        './images/image_20.webp',
        './images/image_21.webp',
        './images/image_22.webp'
    ];

    shuffleArray(images);

    const lightbox = createLightbox();

    initializeImages(imageGalleryRow1, images, lightbox);

    const offsetStart = Math.ceil(images.length / 2);
    const offsetImages = [
        ...images.slice(offsetStart),
        ...images.slice(0, offsetStart)
    ];
    initializeImages(imageGalleryRow2, offsetImages, lightbox);

    startScroll(imageGalleryRow1);
    startScroll(imageGalleryRow2);

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    function getAltText(imageSrc) {
        const matches = imageSrc.match(/image_(\d+)\.\w+$/);
        const index = matches ? parseInt(matches[1], 10) : null;
        return index ? `郁心会的可爱瞬间 ${index}` : '郁心会的可爱瞬间';
    }

    function createImageElement(imageSrc, lightboxInstance) {
        const img = document.createElement('img');
        const altText = getAltText(imageSrc);
        img.src = imageSrc;
        img.alt = altText;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', `${altText}，点击查看大图`);

        const openLightbox = () => lightboxInstance.open(imageSrc, altText);
        img.addEventListener('click', openLightbox);
        img.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openLightbox();
            }
        });
        return img;
    }

    function initializeImages(gallery, imageList, lightboxInstance) {
        for (let i = 0; i < 2; i++) {
            imageList.forEach((imageSrc) => {
                const img = createImageElement(imageSrc, lightboxInstance);
                gallery.appendChild(img);
            });
        }
    }

    function createLightbox() {
        const overlay = document.createElement('div');
        overlay.className = 'lightbox';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-hidden', 'true');

        const image = document.createElement('img');
        image.className = 'lightbox__image';
        image.alt = '';

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'lightbox__close';
        closeButton.setAttribute('aria-label', '关闭图片预览');
        closeButton.textContent = '×';

        let previouslyFocusedElement = null;

        overlay.appendChild(image);
        overlay.appendChild(closeButton);
        document.body.appendChild(overlay);

        const close = () => {
            overlay.classList.remove('lightbox--visible');
            overlay.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            if (previouslyFocusedElement) {
                previouslyFocusedElement.focus();
                previouslyFocusedElement = null;
            }
        };

        const open = (src, alt) => {
            image.src = src;
            image.alt = alt || '';
            overlay.classList.add('lightbox--visible');
            overlay.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            previouslyFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            closeButton.focus();
        };

        closeButton.addEventListener('click', close);
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                close();
            }
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && overlay.classList.contains('lightbox--visible')) {
                close();
            }
        });

        return { open, close };
    }

    function startScroll(gallery) {
        let speed = computeSpeed();
        let lastTimestamp = null;

        function computeSpeed() {
            return window.innerWidth > 768 ? 50 : 25; // px per second
        }

        function updateSpeed() {
            speed = computeSpeed();
        }

        function step(timestamp) {
            if (document.visibilityState === 'visible') {
                if (lastTimestamp !== null) {
                    const delta = timestamp - lastTimestamp;
                    gallery.scrollLeft += (speed * delta) / 1000;
                    if (gallery.scrollLeft >= gallery.scrollWidth / 2) {
                        gallery.scrollLeft = 0;
                    }
                }
                lastTimestamp = timestamp;
            } else {
                lastTimestamp = null;
            }

            requestAnimationFrame(step);
        }

        window.addEventListener('resize', updateSpeed);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState !== 'visible') {
                lastTimestamp = null;
            }
        });

        requestAnimationFrame(step);
    }
});
