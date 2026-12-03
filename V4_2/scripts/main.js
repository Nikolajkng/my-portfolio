/* Portfolio interactions — no external libraries required. */
(() => {
    'use strict';

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scrollBehavior = () => reducedMotion.matches ? 'instant' : 'smooth';
    document.documentElement.classList.add('js-enabled');

    // 1. Mobile navigation: close when a link is selected, Escape is pressed,
    // or the user clicks outside the header. Desktop navigation stays visible.
    const header = $('header');
    const menu = $('.menu-toggle');
    const nav = $('#main-nav');
    const mobile = window.matchMedia('(max-width: 760px)');
    function setMenu(open, returnFocus = false) {
        menu.setAttribute('aria-expanded', String(open));
        menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        menu.textContent = open ? '×' : '☰';
        nav.classList.toggle('menu-open', open);
        if (returnFocus) menu.focus();
    }
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', event => {
        if (event.target.closest('a') && mobile.matches) setMenu(false, true);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true);
    });
    document.addEventListener('click', event => {
        if (!header.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') setMenu(false);
    });
    mobile.addEventListener('change', () => setMenu(false));

    // 2. Scrollspy, reading progress and back-to-top share a single scroll handler.
    const navLinks = $$('.nav-links a');
    const sections = navLinks.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
    const backToTop = $('#back-to-top');
    const progress = $('.scroll-progress');
    let activeId = '';
    let framePending = false;
    function setActiveLink(id) {
        if (activeId === id) return;
        activeId = id;
        navLinks.forEach(link => {
            const active = link.hash === `#${id}`;
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    function updateScroll() {
        framePending = false;
        const root = document.documentElement;
        const max = Math.max(0, root.scrollHeight - window.innerHeight);
        const y = Math.max(0, window.scrollY);
        const marker = header.getBoundingClientRect().height + 36;
        let current = sections[0];
        sections.forEach(section => {
            if (section.getBoundingClientRect().top <= marker) current = section;
        });
        if (max > 0 && y >= max - 3) current = sections[sections.length - 1];
        setActiveLink(current.id);
        progress.style.transform = `scaleX(${max ? Math.min(1, y / max) : 0})`;
        backToTop.classList.toggle('is-visible', y > 400);
    }
    function requestScrollUpdate() {
        if (!framePending) {
            framePending = true;
            requestAnimationFrame(updateScroll);
        }
    }
    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', requestScrollUpdate);
    window.addEventListener('load', requestScrollUpdate);
    if ('ResizeObserver' in window) new ResizeObserver(requestScrollUpdate).observe(document.body);
    backToTop.addEventListener('click', () => {
        $('.header-left a').focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
    updateScroll();

    // 3. Reveal once, but do not hide keyboard-focused content or timeline markers.
    const revealItems = $$('.front-page-text, .about, .project-card, .work-table details, .contact-grid');
    let revealObserver;
    function reveal(item) {
        item.classList.add('is-visible');
        if (revealObserver) revealObserver.unobserve(item);
    }
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
        revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target); });
        }, { threshold: 0.08 });
        revealItems.forEach(item => {
            item.classList.add('reveal');
            revealObserver.observe(item);
            item.addEventListener('focusin', () => reveal(item));
        });
        reducedMotion.addEventListener('change', event => {
            if (event.matches) revealItems.forEach(reveal);
        });
    }

    // 4. Search, category filter and sorting all use the original HTML cards.
    const gallery = $('#project-gallery');
    const cards = $$('.project-card', gallery);
    const search = $('#project-search');
    const sort = $('#project-sort');
    const filters = $$('.filter-buttons button');
    const count = $('#project-count');
    const empty = $('#no-projects');
    let category = 'all';
    let technology = '';
    const skillButtons = $$('.skill-button');
    const technologies = card => (card.dataset.technologies || '').split('|').filter(Boolean);
    const technologyTags = (container, tags) => {
        container.replaceChildren();
        tags.forEach(tag => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'technology-tag';
            button.textContent = tag;
            button.dataset.skill = tag;
            button.setAttribute('aria-label', `Filter projects by ${tag}`);
            container.append(button);
        });
    };
    cards.forEach(card => {
        const tags = document.createElement('div');
        tags.className = 'project-technologies';
        technologyTags(tags, technologies(card));
        if (tags.children.length) card.insertBefore(tags, $('.img-container', card));
    });
    const name = card => $('h3', card).textContent.trim();
    function updateProjects() {
        const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const ordered = [...cards];
        if (sort.value !== 'original') {
            ordered.sort((a, b) => name(a).localeCompare(name(b)) * (sort.value === 'za' ? -1 : 1));
        }
        let visible = 0;
        ordered.forEach(card => {
            const categories = card.dataset.category.split(' ');
            const text = `${name(card)} ${$('p', card).textContent} ${card.dataset.category} ${technologies(card).join(" ")}`.toLowerCase();
            const matches = (category === 'all' || categories.includes(category)) && (!technology || technologies(card).includes(technology)) && words.every(word => text.includes(word));
            card.hidden = !matches;
            if (matches) { visible++; reveal(card); }
            gallery.append(card);
        });
        filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
        skillButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.skill === technology)));
        $$('.technology-tag').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.skill === technology)));
        $('#technology-filter').hidden = !technology;
        $('#active-technology').textContent = technology;
        count.textContent = `Showing ${visible} of ${cards.length} projects`;
        empty.hidden = visible !== 0;
        requestScrollUpdate();
    }
    filters.forEach(button => button.addEventListener('click', () => {
        category = button.dataset.filter;
        updateProjects();
    }));
    function selectTechnology(tag, navigate = false) {
        technology = tag;
        if (navigate) {
            // Starting from About or a technology tag opens a fresh technology search.
            category = 'all';
            search.value = '';
        }
        updateProjects();
        if (navigate) {
            $('#clear-technology').focus({ preventScroll: true });
            $('#projects').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        }
    }
    skillButtons.forEach(button => {
        button.disabled = false;
        button.addEventListener('click', () => selectTechnology(button.dataset.skill, true));
    });
    $('#clear-technology').addEventListener('click', () => {
        selectTechnology('');
        search.focus({ preventScroll: true });
    });
    gallery.addEventListener('click', event => {
        const tag = event.target.closest('.technology-tag');
        if (tag) selectTechnology(tag.dataset.skill, true);
    });
    search.addEventListener('input', updateProjects);
    sort.addEventListener('change', updateProjects);
    $('#reset-projects').addEventListener('click', () => {
        category = 'all';
        technology = '';
        search.value = '';
        sort.value = 'original';
        updateProjects();
        search.focus();
    });
    count.textContent = `Showing ${cards.length} of ${cards.length} projects`;

    // 5. Native dialog gives keyboard focus trapping and Escape-to-close for free.
    const dialog = $('#project-dialog');
    let previewTrigger;
    if (typeof dialog.showModal === 'function') {
        gallery.addEventListener('click', event => {
            const button = event.target.closest('.project-preview');
            if (!button) return;
            const card = button.closest('.project-card');
            const image = $('.img-container img', card);
            const link = $('span a', card);
            previewTrigger = button;
            $('#preview-title').textContent = name(card);
            $('#preview-image').src = image.src;
            $('#preview-image').alt = image.alt;
            $('#preview-category').textContent = $('.project-category', card).textContent;
            $('#preview-description').textContent = $('p', card).textContent.trim();
            technologyTags($('#preview-technologies'), technologies(card));
            const previewLink = $('#preview-link');
            previewLink.href = link.href;
            if (link.target === '_blank') {
                previewLink.target = '_blank';
                previewLink.rel = 'noopener noreferrer';
                previewLink.textContent = 'View on GitHub';
            } else {
                previewLink.removeAttribute('target');
                previewLink.removeAttribute('rel');
                previewLink.textContent = 'View portfolio';
            }
            dialog.showModal();
            document.body.classList.add('dialog-open');
        });
        $('#preview-technologies').addEventListener('click', event => {
            const tag = event.target.closest('.technology-tag');
            if (tag) {
                previewTrigger = null;
                dialog.close();
                selectTechnology(tag.dataset.skill, true);
            }
        });
        $('#close-preview').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', event => {
            if (event.target !== dialog) return;
            const r = dialog.getBoundingClientRect();
            if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
        });
        $('#preview-link').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
            document.body.classList.remove('dialog-open');
            if (previewTrigger) previewTrigger.focus({ preventScroll: true });
        });
    } else {
        $$('.project-preview').forEach(button => { button.hidden = true; });
    }

    // 6. Experience accordion and timeline links.
    const workEntries = $$('.work-table details');
    function openEntry(entry) {
        workEntries.forEach(other => { other.open = other === entry; });
        $$('.timeline-link').forEach(link => link.classList.toggle('selected', link.hash === `#${entry.id}`));
        reveal(entry);
        requestScrollUpdate();
    }
    workEntries.forEach(entry => entry.addEventListener('toggle', () => {
        if (entry.open) openEntry(entry);
        else if (!workEntries.some(other => other.open)) $$('.timeline-link').forEach(link => link.classList.remove('selected'));
        requestScrollUpdate();
    }));
    $$('.timeline-link').forEach(link => link.addEventListener('click', event => {
        const entry = document.getElementById(link.hash.slice(1));
        if (!entry) return;
        event.preventDefault();
        openEntry(entry);
        $('summary', entry).focus({ preventScroll: true });
        entry.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }));
    const linkedEntry = workEntries.find(entry => `#${entry.id}` === location.hash);
    if (linkedEntry) openEntry(linkedEntry);

    // 7. Copy a profile URL. Fall back to a temporary text field on file:// or HTTP.
    async function copyText(value) {
        if (navigator.clipboard && window.isSecureContext) {
            try { await navigator.clipboard.writeText(value); return true; } catch (_) { /* fallback */ }
        }
        const field = document.createElement('textarea');
        field.value = value;
        field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        field.readOnly = true;
        const previous = document.activeElement;
        document.body.append(field);
        field.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (_) { /* clipboard not available */ }
        field.remove();
        if (previous) previous.focus({ preventScroll: true });
        return copied;
    }
    const status = $('#copy-status');
    let statusTimer;
    const buttonTimers = new WeakMap();
    $$('.copy-link').forEach(button => button.addEventListener('click', async () => {
        const copied = await copyText(button.dataset.copy);
        clearTimeout(statusTimer);
        clearTimeout(buttonTimers.get(button));
        status.textContent = copied ? 'Profile link copied.' : `Copy this link manually: ${button.dataset.copy}`;
        status.classList.add('show');
        button.textContent = copied ? 'Copied!' : 'Copy profile link';
        buttonTimers.set(button, setTimeout(() => { button.textContent = 'Copy profile link'; }, 2200));
        statusTimer = setTimeout(() => { status.classList.remove('show'); status.textContent = ''; }, copied ? 3000 : 10000);
    }));

    // 8. Typing animation: pause/resume, static accessible text, reduced-motion support.
    const phrases = ['Software Engineering Student', 'Fullstack Development', 'Cyber Security', 'Artificial Intelligence'];
    const typing = $('#typing-text');
    const typingToggle = $('#typing-toggle');
    const typingHeading = $('.typing-heading');
    let phraseIndex = 0, characterIndex = phrases[0].length, deleting = true;
    let typingTimer, paused = false;
    function scheduleTyping(delay) {
        clearTimeout(typingTimer);
        if (!paused && !reducedMotion.matches && !document.hidden) typingTimer = setTimeout(typeNext, delay);
    }
    function typeNext() {
        characterIndex += deleting ? -1 : 1;
        typing.textContent = phrases[phraseIndex].slice(0, characterIndex);
        if (deleting && characterIndex === 0) {
            phraseIndex = (phraseIndex + 1) % phrases.length;
            deleting = false;
            scheduleTyping(260);
        } else if (!deleting && characterIndex === phrases[phraseIndex].length) {
            deleting = true;
            scheduleTyping(2400);
        } else scheduleTyping(deleting ? 38 : 78);
    }
    function updateTyping() {
        clearTimeout(typingTimer);
        typingToggle.hidden = reducedMotion.matches;
        typingToggle.setAttribute('aria-pressed', String(paused));
        typingToggle.textContent = paused ? 'Resume animation' : 'Pause animation';
        typingHeading.classList.toggle('typing-paused', paused || reducedMotion.matches);
        if (reducedMotion.matches) {
            phraseIndex = 0; characterIndex = phrases[0].length; deleting = true;
            typing.textContent = phrases[0];
        } else if (!paused) scheduleTyping(2400);
    }
    typingToggle.addEventListener('click', () => { paused = !paused; updateTyping(); });
    reducedMotion.addEventListener('change', updateTyping);
    document.addEventListener('visibilitychange', updateTyping);
    updateTyping();

    // 9. Contact form: validate locally and prepare the draft with PHP.
    // Set data-recipient on the form to a public email address to enable mailto handoff.
    const form = $('#contact-form');
    const fields = ['name', 'email', 'subject', 'message'].map(key => form.elements[key]);
    const message = form.elements.message;
    const draft = $('#contact-draft');
    const draftText = $('#draft-text');
    const contactStatus = $('#contact-status');
    const sendDraft = $('#send-draft');
    const recipient = form.dataset.recipient.trim();
    const emailConfigured = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient);
    if (emailConfigured) {
        $('#contact-help').textContent = 'Prepare a message, then open it in your email app. Nothing is sent automatically.';
        sendDraft.textContent = 'Open email app';
        sendDraft.removeAttribute('target');
    }
    function validateField(field) {
        const value = field.value.trim();
        let error = '';
        if (!value) error = 'This field is required.';
        else if (field.name === 'email' && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) error = 'Enter a valid email address.';
        else if (field.name === 'message' && value.length < 10) error = 'Write at least 10 characters.';
        else if (value.length > field.maxLength) error = `Use at most ${field.maxLength} characters.`;
        $(`#${field.name}-error`).textContent = error;
        field.setAttribute('aria-invalid', String(Boolean(error)));
        return !error;
    }
    let requestId = 0;
    function clearDraft() {
        requestId++; // Ignore old responses after editing or clearing the form.
        draft.hidden = true;
        draftText.value = '';
        if (emailConfigured) sendDraft.removeAttribute('href');
    }
    function updateCount() { $('#message-count').textContent = `${message.value.length} / ${message.maxLength}`; }
    fields.forEach(field => {
        field.addEventListener('blur', () => { if (field.value.trim() || field.hasAttribute('aria-invalid')) validateField(field); });
        field.addEventListener('input', () => {
            validateField(field);
            updateCount();
            clearDraft();
            contactStatus.textContent = '';
        });
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        clearDraft();
        const invalid = fields.filter(field => !validateField(field));
        if (invalid.length) {
            contactStatus.textContent = 'Please correct the highlighted fields.';
            invalid[0].focus();
            return;
        }
        const currentRequest = requestId;
        contactStatus.textContent = 'Preparing message…';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form)
            });
            const result = await response.json();
            if (currentRequest !== requestId) return;
            if (!response.ok) {
                if (!result.errors) throw new Error('Server error');
                fields.forEach(field => {
                    const error = result.errors[field.name] || '';
                    $(`#${field.name}-error`).textContent = error;
                    field.setAttribute('aria-invalid', String(Boolean(error)));
                });
                contactStatus.textContent = 'Please correct the highlighted fields.';
                fields.find(field => result.errors[field.name])?.focus();
                return;
            }
            // Display the PHP-generated draft as plain text, not HTML.
            draftText.value = result.draft;
            if (emailConfigured) sendDraft.href = `mailto:${recipient}?subject=${encodeURIComponent(result.subject)}&body=${encodeURIComponent(result.body)}`;
            draft.hidden = false;
            contactStatus.textContent = 'Your draft is ready. Copy it or open the contact link to send it yourself.';
            $('#copy-draft').focus({ preventScroll: true });
        } catch (_) {
            if (currentRequest === requestId) {
                contactStatus.textContent = 'Could not prepare the message. Make sure the PHP server is running and try again.';
            }
        }
    });
    $('#copy-draft').addEventListener('click', async () => {
        const copied = await copyText(draftText.value);
        contactStatus.textContent = copied ? 'Message copied. You can now paste and send it.' : 'Clipboard unavailable. Select and copy the preview manually.';
        if (!copied) { draftText.focus(); draftText.select(); }
    });
    form.addEventListener('reset', () => {
        fields.forEach(field => {
            field.removeAttribute('aria-invalid');
            $(`#${field.name}-error`).textContent = '';
        });
        clearDraft();
        contactStatus.textContent = '';
        $('#message-count').textContent = `0 / ${message.maxLength}`;
    });
})();
