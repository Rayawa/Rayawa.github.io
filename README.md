# Rayawa.github.io - Personal Portfolio Website

English | [简体中文](README_zh.md)


![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Deployed-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)
![Last Commit](https://img.shields.io/github/last-commit/Rayawa/Rayawa.github.io)
![Multilingual](https://img.shields.io/badge/Languages-Chinese%20%7C%20English%20%7C%20French-blue)
![Responsive](https://img.shields.io/badge/Responsive-Web%20first-green)
![Static](https://img.shields.io/badge/Build-Zero%20dependency%20static%20site-orange)

## 🌐 Project overview

A personal portfolio website deployed on GitHub Pages, presenting technical projects, creative work, and an introduction. Its multilingual architecture supports Chinese, English, and French, with responsive layouts and a polished user interface.

**Live site:** [https://rayawa.github.io](https://rayawa.github.io)
**Primary domain:** [https://rayawa.top](https://rayawa.top)

> This is a **static site with no local build step**. The repository root is the publishing directory; pushing to `master` triggers automatic GitHub Actions deployment without local packaging.

## 🚀 Features

### 🌍 Multilingual architecture
- **Chinese** (`index.html`): Site root and default language
- **English** (`en/index.html`): Separate English directory mirroring the full site structure
- **French** (`fr/index.html`): Separate French directory mirroring the full site structure
- **Static translations**: Runtime i18n rendering is removed; text is written directly in HTML, so the first screen does not wait for a dictionary to load
- **Search-engine support**: Each page embeds reciprocal `canonical` and `hreflang` links (`zh-CN` / `en` / `fr` / `x-default`)

### 📱 Responsive design
- Mobile-first design
- Adapts to phones, tablets, and desktops
- Touch-friendly interactions, with reduced particle and other heavy effects on mobile
- Optimized loading performance

### 🎨 Visual features
- Aerial opening, typed wordmark and loading progress
- Editorial project pages with photographs, captions and a sticky chapter index
- Floating utility buttons: Back to top with a scroll progress ring, and page refresh
- A filterable project index with synchronized previews and a grid with full descriptions
- Dark theme for comfortable viewing
- Read each long section to its edge before moving to the next. Contact and footer scroll freely. Reduced motion and cross-document transitions are supported.

### 📊 Content modules
1. **Introduction**: Basic information, current focus, technologies and fields, and selected achievements
2. **Projects** — Browse all 25 works by default, including 14 main projects and 11 course or personal works. Filter to see six highlights.
3. **Photography and life** — 11 selected photographs, four travel photographs, piano, books, drawing and other interests.
4. **Contact**: Social links including GitHub, Xiaohongshu, and Bilibili
5. **Acknowledgments page** (`thanks.html`) and **404 page** (`404.html`)

### 🔍 SEO and sharing
- Reciprocal multilingual `canonical` and `hreflang` links
- Localized descriptions, JSON-LD, Open Graph and Twitter Cards with individual 1200 × 630 previews
- [Design sources and licenses](docs/design-sources.md) · [Metadata and asset maintenance](docs/site-maintenance.md)

## 📁 Project structure

```
Rayawa.github.io/
├── index.html                  # Chinese home (default language, site root)
├── thanks.html                 # Acknowledgments
├── 404.html                    # 404 error page
├── favicon.ico                 # Site icon
├── ray.jpg                     # Profile image
├── README.md                   # Project documentation
│
├── .github/
│   └── workflows/
│       └── jekyll-gh-pages.yml # GitHub Pages automatic build and deployment workflow
│
├── en/                         # English version (mirrors the root structure)
│   ├── index.html              # English home
│   ├── thanks.html             # English acknowledgments
│   ├── life/
│   │   ├── books.html          # English reading list
│   │   └── piano.html          # English piano page
│   └── projects/               # English project pages (23, matching Chinese pages)
│
├── fr/                         # French version (same structure as English)
│   ├── index.html
│   ├── thanks.html
│   ├── life/
│   │   ├── books.html
│   │   └── piano.html
│   └── projects/               # French project pages (23)
│
├── life/                       # Chinese life pages
│   ├── books.html              # Reading list
│   └── piano.html              # Piano page
│
├── projects/                   # Chinese project pages (23)
│   ├── Dashboard.html          # Overview of three Dashboard clients
│   ├── QiZhi01.html            # QiZhi 01 · Ascend AI full stack
│   ├── AstraPlusCar.html       # AstraPlusCar · Smart vehicle
│   ├── ElvaCos.html            # ElvaCos · Offline personal management for cosplayers
│   ├── ComplexSweeper.html     # ComplexSweeper · Native ports for three platforms
│   ├── Loci.html               # Shiji daily time journal with place memories (in development)
│   ├── Biology.html            # Biology projects
│   ├── gene.html               # Genetic engineering: interactive Agrobacterium transformation lab
│   ├── Hi3861.html             # Hi3861 embedded development
│   ├── Hi3861-readme.html      # Hi3861 documentation (renders OpenHarmony README)
│   ├── idv.html                # Identity V launcher
│   ├── SchoolPapers.html       # School papers
│   ├── RockPaperScissors.html  # Rock-paper-scissors detection
│   ├── WeakSignal.html         # Weak electrical signal measurement using optical-lever amplification
│   ├── SmartShed.html          # SmartShed smart greenhouse
│   ├── SPM.html                # Sweet Potato Mod
│   ├── TextVideoGen.html       # TextVideoGen local video production workspace
│   ├── PetSnap.html            # MindSpore-based cat/dog recognition
│   ├── CarRent.html            # Linked-list car rental management
│   ├── CommChain.html          # C# digital communication simulator
│   ├── GaokaoQuery.html        # Gaokao result query tool
│   ├── xxh.html                # XXH emotional compatibility test
│   └── YoloSecurityPlatform.html  # Intelligent security remote monitoring platform
│
├── docs/                       # Content maintenance records
│   └── maintenance-2026-10-20.md
│
└── static/                     # Static assets (shared components)
    ├── css/                    # Stylesheets
    │   ├── common.css              # Shared styles (navigation, footer, particles, transitions, etc.)
    │   ├── subpage.css             # Shared subpage styles
    │   ├── project-layout.css      # Shared project layouts (brief/guide/category tags)
    │   ├── project-showcase.css    # ps-* showcase project styles
    │   ├── app-projects.css        # ElvaCos, Loci, and ComplexSweeper showcase styles
    │   ├── markdown-page.css       # Markdown rendering page styles
    │   ├── home.css                # Homepage
    │   ├── overview.css            # Profile, portrait and summary metrics
    │   ├── work.css                # Project index, artwork and grid view
    │   ├── portfolio.css           # Shared inner page theme
    │   ├── project-editorial.css   # Project articles
    │   ├── 404.css                 # 404 page styles
    │   ├── ascend310.css           # Ascend project styles
    │   ├── astracar.css            # AstraPlusCar project styles
    │   ├── gene.css                # Genetic engineering project styles
    │   ├── hi3861.css              # Hi3861 project styles
    │   ├── rockpaperscissors.css   # Rock-paper-scissors project styles
    │   ├── signal.css              # Weak electrical signal project styles
    │   ├── smartshed.css           # Smart greenhouse project styles
    │   ├── spm.css                 # Sweet Potato Mod styles
    │   ├── xxh.css                 # XXH test styles
    │   ├── books.css               # Reading list styles
    │   ├── piano.css               # Piano page styles
    │   └── drawing.css             # Drawing theme styles (reserved, not referenced yet)
    │
    ├── js/                     # JavaScript
    │   ├── common.js               # Shared scripts (particles, floating tools, transitions, scroll reveal)
    │   ├── route.js                # Cross-document transitions
    │   ├── work.js                 # Project filters, preview and layout
    │   ├── index.js                # Contact form
    │   ├── home.js                 # Section navigation, reading position and albums
    │   ├── chapters.js             # Sticky article index and compact chapter picker
    │   ├── project-editorial.js    # Interactive project views
    │   ├── gene.js                 # Genetic engineering interactive lab logic
    │   ├── xxh.js                  # XXH test logic
    │   ├── signal-lightbox.js      # Signal project lightbox (keyboard/previous/next)
    │   ├── idv.js                  # Rank planner and local history
    │   └── project-video.js        # Project video and reduced motion
    │
    └── resources/              # Resource files
        ├── cn.svg / uk.svg / fr.svg  # Language-switch flag icons
        ├── xxh.py                    # XXH supporting script
        ├── apps/                     # ElvaCos app screenshots
        ├── bio/                      # Biology images and paper PDFs
        ├── dashboard/                # Dashboard app icon
        ├── main_page/                # Home card images (including generated ElvaCos, Loci, ComplexSweeper illustrations)
        │   └── gallery/              # Photography gallery
        ├── openharmony/              # Hi3861 project documents (README.md / PDF / PPTX)
        ├── piano/                    # Piano sheet-music images
        ├── rps/                      # Rock-paper-scissors demo GIFs
        ├── signal/                   # Signal project materials (.ino / .fzz / schematics / report)
        └── spm/                      # Sweet Potato Mod assets
```

> **83 HTML documents** include 27 sets of three translations (23 project pages per language), a standalone 3D viewer and the 404 page. The sitemap lists 82 URLs.

## 🛠️ Technology stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), without frameworks or build steps
- **Architecture**: Static multilingual architecture without runtime dynamic i18n
- Navigation, footer links and the handbook are written into the HTML at maintenance time and work without JavaScript.
- Locally hosted Font Awesome 6.4.0 and inline SVG
- Local Inter, Noto Sans SC and Noto Serif SC subsets with system fallbacks
- **Animation**: CSS3 transitions and animations, particles.js backgrounds
- The handbook uses `marked` during maintenance. Readers can explore photos in a lightbox and run interactive experiments.
- **Deployment**: Automatic GitHub Actions + GitHub Pages build and publication

## 🚦 Quick start

### Local development
1. Clone the repository:
   ```bash
   git clone https://github.com/Rayawa/Rayawa.github.io.git
   cd Rayawa.github.io
   ```

2. Use an HTTP server so absolute paths like `/static/...` resolve correctly.
   ```bash
   python3 -m http.server 8000
   # Or
   npx http-server -p 8000
   ```

3. Visit `http://localhost:8000` to view the site.

### Deployment
GitHub Actions deploys the site automatically. See `.github/workflows/jekyll-gh-pages.yml`:
- Pushes to `master` trigger a build.
- The workflow can also be started manually from the Actions tab (`workflow_dispatch`).
- Build outputs are uploaded through `actions/upload-pages-artifact` and published by `actions/deploy-pages`.
- Visit https://rayawa.github.io ; custom domain: https://rayawa.top

## 📝 Updating content

### Add a page
1. Create an HTML file in the corresponding language directory.
   - Chinese: Root or the appropriate subdirectory (`projects/`, `life/`)
   - English: Under `en/`
   - French: Under `fr/`

2. Keep the following markers in each translation. The shared template derives navigation, directory and language links from the page path.
   ```html
   <!-- site-navigation -->
   <!-- /site-navigation -->
   <main id="main-content" tabindex="-1">...</main>
   <!-- site-directory -->
   <!-- /site-directory -->
   ```

3. Keep `<!-- site-meta -->` and `<!-- /site-meta -->` inside the head. Localize the title, description and keywords. Update the social artwork using the [maintenance guide](docs/site-maintenance.md), then run `node _tools/metadata.cjs` and `node --test tests/*.cjs`.

4. Add page-specific styles if needed.
   - Create a CSS file in `static/css/`.
   - Reference the correct path in HTML.

5. **Choose how to introduce each project according to its nature, rather than using one template**, writing each language separately:
   - **Engineering systems / demos** (such as `SmartShed`, `AstraPlusCar`, `ascend310`) need background for visitors to understand them;
     provide an overview through `project-brief` and a purpose/usage guide through `project-guide`.
   - **Works / archives** (such as `biology`, `ncut_papers`, `signal`) have self-contained content;
     use a one-sentence hero introduction and topic-based sections, without an overview box.
   - **Pages that are the finished product** (such as `gene`, `idv`, `xxh`) should be usable immediately;
     explain what they are in the hero, move technical details below, and **omit the overview box**.
   - The criterion is whether visitors can understand what the page is from its content alone.
   Home project cards should likewise describe actual functionality. Mark the status of unpublished project materials without placeholders or speculative achievements.

### Update multilingual content
The static multilingual architecture requires separate updates:
- Chinese: Edit the corresponding root files.
- English: Edit corresponding files under `en/`.
- French: Edit corresponding files under `fr/`.

### Add static assets
1. Shared assets: Add to the appropriate subdirectory in `static/`.
2. Project assets: Organize by project under `static/resources/<project>/`.
3. Images: Optimize and compress first, consistently using `/static/resources/...` paths.

## 🌟 Architecture highlights

### 1. Multilingual architecture
- **Static translations**: Replace dynamic i18n with directly embedded text to improve loading speed.
- **Separate directories**: Each language has its own mirrored directory structure for easier maintenance.
- `_tools/layout.cjs` generates localized navigation, return paths and footer links.
- **SEO alignment**: Three language versions declare one another through `hreflang` to avoid duplicate-content penalties.

### 2. Component design
- `static/js/common.js` enhances the mobile menu, language switching and footer share controls.
- `_tools/handbook.cjs` generates the shared Chinese handbook and three localized chapter lists from one Markdown file.
- **Modular styles**: `common.css` / `subpage.css` provide the base layer, while each page has its own stylesheet.
- **Script organization**: JavaScript is separated by page function to avoid bloated code.

### 3. Performance optimization
- Preview the HTML directly. Local maintenance tools keep repeated content in sync.
- The homepage selects local font subsets by language and serves responsive covers.
- Article pages load their own interaction scripts. The initial HTML includes the entire handbook.
- **Mobile adaptation**: Small screens automatically reduce particle counts and other effects.
- **Encoding**: UTF-8 ensures correct multilingual display.

### 4. Maintainability
- **Clear directories**: Files organized by language and function.
- **Single data source**: Navigation, footer, and language lists each have one definition.
- **Documentation**: Detailed README and individual project descriptions.
- **Version control**: Complete Git history.

### 5. Accessibility
- **Semantic HTML**: Appropriate HTML5 elements.
- **ARIA support**: Interactive components such as lightboxes use `role="dialog"` to improve screen-reader compatibility.
- **Keyboard navigation**: Full keyboard operations, including arrow keys and ESC.
- **Responsive design**: Adapts to different devices and screen sizes.

## 🔧 Refactoring history

### Completed refactoring
1. **Static i18n**: Embedded translated text directly in HTML and removed the i18n.js dependency.
2. **Directory reorganization**: Created separate `en/` and `fr/` language directories.
3. **Path fixes**: Automatically repaired relative paths for all static assets and links.
4. **Component consolidation**: Replaced separate HTML fragments for navigation and footer with script injection, eliminating duplicates.
5. **HTML cleanup**: Fixed HTML tags and structural issues.
6. **Separate dashboard site**: Moved the Huawei AppGallery dashboard to `dashboard.rayawa.top`, retaining a project overview and direct entry on the main site.
7. **New project pages**: Added SmartShed (smart greenhouse), RockPaperSissors (rock-paper-scissors detection), and ascend310 (Ascend AI full stack).
8. **Signal project update**: Added schematics, wiring diagrams, lightbox browsing, and project documents.

### Planned improvements
1. **Asset locations**: Move page-specific JS/CSS into the corresponding page directories.
2. **Build workflow**: Introduce building and compression (currently there is no local build; pushes publish directly).
3. **Performance monitoring**: Integrate analysis and optimization tools.
4. **Test coverage**: Add automated tests to verify structural and link consistency across the three languages.
5. **Image formats**: Convert large home and gallery images to WebP/AVIF for further size reduction.

## 🤝 Contributing

Issues and pull requests are welcome:

1. Fork this repository.
2. Create a feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit changes (`git commit -m 'Add some AmazingFeature'`).
4. Push the branch (`git push origin feature/AmazingFeature`).
5. Open a pull request.

### Contribution notes
- **Language synchronization**: Update all language versions when changing functionality.
- **Paths**: Check that relative paths work from different directories.
- After editing `_tools/layout.cjs`, regenerate the static pages and run the navigation checks.
- **Encoding**: Use UTF-8 for multilingual compatibility.
- **Local verification**: Browse affected pages through `python3 -m http.server` before committing.

## 📄 License

This project uses the MIT License.


---

**Last updated**: October 29, 2026
**Architecture version**: v3.0 (static multilingual content · script-injected components)
**Technology stack**: HTML5, CSS3, JavaScript, GitHub Pages


## 2026-10-20 content maintenance

The current focus and technical fields on all three home pages now reflect public projects, retaining the handwritten introduction. Added
`projects/Dashboard.html` and its English/French versions to introduce the HarmonyOS, Apple, and Android
native clients. The home dashboard card links to this overview, which retains direct links to the product site and all three clients' source repositories.
ComplexSweeper now reflects the unified repository, two modes, and the 1.2.0 scope; PetSnap reflects the current HarmonyOS
client; AstraPlusCar reflects short video segments and three recovery attempts while retaining the limitations on wireless stability and physical-vehicle validation.
Loci and ElvaCos retain their development / Beta status after verification.

For supporting evidence and unfinished capabilities, see the [maintenance record](docs/maintenance-2026-10-20.md).

## 2026-10-29 project refresh

Updated Loci as Shiji, a daily time journal, and Dashboard HarmonyOS to 3.2.0. Refined ElvaCos and project descriptions across all three languages, removed repeated summaries, and checked repository visibility and renamed URLs. Private and unavailable repository links are omitted. See the [maintenance record](docs/maintenance-2026-10-29.md).
