// Optional build-time conversion. Keep original URLs (including external bookmarks
// and lightbox downloads) intact. Do not resample technical diagrams or gallery originals.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { root, pages, viewer } = require('./metadata.cjs');

const folder = 'static/resources/responsive';
const resources = new Map();
const sizes = {
    hero: '(max-width: 900px) 90vw, (max-width: 1456px) 40vw, 580px',
    app: '(max-width: 760px) 34vw, 240px',
    stage: '(max-width: 800px) 90vw, (max-width: 1456px) 85vw, 1240px'
};

// Widths reflect rendered slots, with additional samples for high-density screens.
function profile(src, width) {
    const name = path.basename(src, path.extname(src));
    if (src === 'ray.jpg') return ['avatar', [320], '128px', 90];
    if (name === 'IMG_20250723_174511') return ['project-intro', [width], '(max-width: 900px) 100vw, 48vw', 85];
    if (name === 'IMG_20260212_155345') return ['credits', [640, width], 'max(100vw, 133.34vh)', 86];
    if (name === 'vehicle') return [name, [320, width], sizes.hero, 85];
    if (name === 'room-preview') return [name, [800, width], sizes.stage, 88];
    if (['app_icon', 'petsnap-icon', 'loci-foreground'].includes(name)) return [name, [256, 512], sizes.app, 92];
    if (src.includes('/spm/')) {
        if (name === 'title') return ['spm-title', [640, width], sizes.hero, 90];
        return ['spm-' + name.toLowerCase(), [176], '44px', 100];
    }
    if (src.includes('/piano/') && ['xxhsdyg', 'dyrg', 'hwhz', 'nymph'].includes(name)) {
        return [name, [Math.min(width, 512)], '220px', 88];
    }
    if (src.includes('/textvideogen/') && src.endsWith('.png')) {
        return [name, [540, width], '(max-width: 760px) 90vw, 390px', 90];
    }
    if (src.includes('/security/')) {
        if (name === 'annotated-detection') return [name, [1920, 3840], sizes.stage, 90];
        if (name === 'dashboard' || name === 'login') return ['security-' + name, [720, width], sizes.stage, 94];
    }
}

async function inspect(src) {
    const file = path.join(root, src);
    const { width, height } = await sharp(file).metadata();
    if (!width || !height) throw new Error(`No dimensions for ${src}`);
    const rule = profile(src, width);
    const result = { width, height };
    if (!rule) return result;
    const [slug, targets, fallback, quality] = rule;
    const candidates = [];
    const originalBytes = (await fs.stat(file)).size;
    for (const target of new Set(targets)) {
        const output = `${folder}/${slug}-${target}.webp`;
        const pipeline = sharp(file).resize({ width: target, withoutEnlargement: true })
            .webp({ quality, lossless: quality === 100, smartSubsample: true, effort: 5 });
        const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
        if (target !== info.width) throw new Error(`Invalid width for ${src}`);
        if (data.length >= originalBytes) {
            if (target === width) candidates.push(`/${src} ${target}w`);
            continue;
        }
        await fs.writeFile(path.join(root, output), data);
        candidates.push(`/${output} ${target}w`);
    }
    if (candidates.length && candidates[0].startsWith('/' + folder + '/')) {
        result.srcset = candidates.join(', ');
        result.sizes = fallback;
    }
    return result;
}

function enhance(tag, src, info) {
    const set = (name, value) => {
        const attribute = new RegExp(` ${name}="[^"]*"`);
        if (value === null) tag = tag.replace(attribute, '');
        else if (attribute.test(tag)) tag = tag.replace(attribute, ` ${name}="${value}"`);
        else tag = tag.replace(/(\s*\/?>)$/, ` ${name}="${value}"$1`);
    };
    // Preserve hand-authored display dimensions such as square application badges.
    if (!tag.includes(' width=')) set('width', info.width);
    if (!tag.includes(' height=')) set('height', info.height);
    if (!tag.includes(' decoding=')) set('decoding', 'async');
    if (/\/(security|piano|textvideogen)\//.test(src)) {
        set('loading', 'lazy');
        set('fetchpriority', null);
    }
    if (info.srcset && !tag.includes('data-thumb=')) {
        set('srcset', info.srcset);
        set('sizes', (tag.includes('loading="lazy"') ? 'auto, ' : '') + info.sizes);
    }
    return tag;
}

async function run() {
    await fs.mkdir(path.join(root, folder), { recursive: true });
    // The icon has a separate CSS background, shared by all language editions.
    await sharp(path.join(root, 'static/resources/apps/loci-background.png')).resize(512)
        .webp({ quality: 92, effort: 5 }).toFile(path.join(root, folder, 'loci-background-512.webp'));
    let count = 0;
    for (const file of pages().filter(file => file !== viewer)) {
        const target = path.join(root, file);
        const html = await fs.readFile(target, 'utf8');
        const replacements = new Map();
        for (const [tag, source] of html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"[^>]*>/g)) {
            const url = new URL(source, 'https://rayawa.top/' + file);
            if (url.origin !== 'https://rayawa.top') continue;
            const src = decodeURIComponent(url.pathname).slice(1);
            if (!resources.has(src)) resources.set(src, await inspect(src));
            replacements.set(tag, enhance(tag, src, resources.get(src)));
            count++;
        }
        const next = html.replace(/<img\b[^>]*>/g, tag => replacements.get(tag) || tag);
        if (next !== html) await fs.writeFile(target, next);
    }
    console.log(`Checked ${count} images, ${resources.size} distinct sources.`);
}

run().catch(error => { console.error(error); process.exitCode = 1; });
