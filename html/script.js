const photoData = [
    { src: './images/image_1.webp' },
    { src: './images/image_2.webp' },
    { src: './images/image_3.webp' },
    { src: './images/image_4.webp' },
    { src: './images/image_5.webp' },
    { src: './images/image_6.webp' },
    { src: './images/image_7.webp' },
    { src: './images/image_9.webp' },
    { src: './images/image_10.webp' },
    { src: './images/image_11.webp' },
    { src: './images/image_12.webp' },
    { src: './images/image_13.webp' },
    { src: './images/image_14.webp' },
    { src: './images/image_15.webp' },
    { src: './images/image_16.webp' },
    { src: './images/image_17.webp' },
    { src: './images/image_18.webp' },
    { src: './images/image_19.webp' },
    { src: './images/image_20.webp' },
    { src: './images/image_21.webp' },
    { src: './images/image_22.webp' }
];

document.addEventListener('DOMContentLoaded', () => {
    const masonryRoot = document.getElementById('masonry');
    if (!masonryRoot) {
        return;
    }

    shuffleArray(photoData);

    const lightbox = createLightbox();
    const revealObserver = buildRevealObserver();

    photoData.forEach((photo, index) => {
        const item = createMasonryItem(photo, index, lightbox);
        masonryRoot.appendChild(item);
        revealObserver.observe(item);
    });
});

function createMasonryItem(photo, index, lightbox) {
    const article = document.createElement('article');
    article.className = 'masonry__item';

    const button = document.createElement('button');
    button.className = 'button-reset masonry__trigger';
    button.type = 'button';

    const img = document.createElement('img');
    img.className = 'masonry__image';
    img.src = photo.src;
    img.alt = getAltText(photo.src, index);
    img.loading = index < 6 ? 'eager' : 'lazy';
    img.decoding = 'async';

    const overlay = document.createElement('span');
    overlay.className = 'masonry__overlay';

    button.setAttribute('aria-label', `${img.alt}，点击查看大图`);
    button.appendChild(img);
    button.appendChild(overlay);

    button.addEventListener('click', () => {
        lightbox.open(photo.src, img.alt);
    });

    button.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            lightbox.open(photo.src, img.alt);
        }
    });

    article.appendChild(button);
    return article;
}

function createLightbox() {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-hidden', 'true');

    const content = document.createElement('div');
    content.className = 'lightbox__content';

    const image = document.createElement('img');
    image.className = 'lightbox__image';
    image.alt = '';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'lightbox__close';
    closeButton.setAttribute('aria-label', '关闭图片预览');
    closeButton.textContent = '×';

    content.appendChild(image);
    overlay.appendChild(content);
    overlay.appendChild(closeButton);
    document.body.appendChild(overlay);

    let previouslyFocusedElement = null;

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

function buildRevealObserver() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
        return { observe: (element) => element.classList.add('is-visible') };
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.2,
        rootMargin: '40px'
    });

    return observer;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function getAltText(src, index) {
    const matches = src.match(/image_(\d+)\.\w+$/);
    const numeric = matches ? parseInt(matches[1], 10) : index + 1;
    return `郁心会的可爱瞬间 ${numeric}`;
}
