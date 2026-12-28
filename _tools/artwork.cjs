// One source of truth for the card image and what it shows in each language.
const harbor = ['home/harbor-aerial.webp', '码头与碧蓝海面的航拍', 'Aerial view of the marina and blue water', 'Vue aérienne de la marina et de la mer bleue'];
const leaves = ['main_page/gallery/IMG_20250701_181148.jpg', '阳光照在绿叶上', 'Sunlit green leaves', 'Feuillage au soleil'];
const road = ['home/field/forest-road.webp', '穿过金色森林的公路', 'A road through a golden forest', 'Route à travers une forêt dorée'];
const harmony = ['main_page/openharmony.png', 'OpenHarmony 标志', 'OpenHarmony logo', 'Logo OpenHarmony'];
const books = ['main_page/books.png', '书架上的一排书脊', 'Book spines on a shelf', 'Livres alignés sur une étagère'];

const artwork = {
    index: harbor,
    404: harbor,
    thanks: ['main_page/gallery/IMG_20260212_155345.jpg', '暮光下的雪山与渔港', 'Snowy mountains and a fishing harbour at dusk', 'Sommets enneigés et port de pêche au crépuscule'],
    books,
    piano: ['main_page/piano.png', '钢琴谱首页', 'A page of piano sheet music', 'Page de partition pour piano'],
    AstraPlusCar: ['astrapluscar/vehicle.jpg', '装有摄像头和传感器的小车实物', 'The robot car with its camera and sensors', 'Robot mobile équipé de sa caméra et de ses capteurs'],
    room: ['astrapluscar/room-preview.png', '办公室三维重建预览'],
    Biology: leaves,
    CarRent: road,
    CommChain: ['home/field/night-bridge.webp', '夜色中灯光勾勒出桥梁', 'An illuminated bridge at night', 'Pont éclairé la nuit'],
    ComplexSweeper: ['main_page/complexsweeper.webp', '复数扫雷棋盘', 'A minesweeper board', 'Plateau de démineur'],
    Dashboard: ['main_page/dashboard.png', '看板网格与绿色火箭', 'A green rocket over a dashboard grid', 'Fusée verte sur une grille de tableau de bord'],
    ElvaCos: ['main_page/elvacos.webp', '粉色服饰插画与清单', 'Illustration of a pink costume and a checklist', 'Illustration d’un costume rose et d’une liste'],
    GaokaoQuery: ['main_page/gallery/IMG_20250723_174511.jpg', '云层下的城市天际线', 'City skyline under the clouds', 'Silhouette urbaine sous les nuages'],
    Hi3861: harmony,
    'Hi3861-readme': [null, '中文开发手册的六个章节标题', 'Six chapter headings from the Chinese handbook', 'Les six chapitres du manuel en chinois'],
    Loci: ['main_page/loci.webp', '展开的地图与地点标记', 'An open map with location pins', 'Carte dépliée avec des repères'],
    PetSnap: ['apps/petsnap-icon.png', '红蓝底色的猫狗图标', 'Red and blue cat and dog icon', 'Icône de chat et de chien sur fond rouge et bleu'],
    QiZhi01: ['main_page/ascend310.png', '肺部与处理器示意图', 'Illustration of lungs and a processor', 'Illustration de poumons et d’un processeur'],
    RockPaperScissors: ['main_page/rps.png', '手势检测画面', 'Hand gesture detection preview', 'Aperçu de la détection de gestes'],
    SPM: ['main_page/spm.png', '方块世界中的农田与房屋', 'Fields and a house in a block landscape', 'Champs et maison dans un paysage de cubes'],
    SchoolPapers: [null, '通信工程、HarmonyOS 和嵌入式课程论文的分组与篇数', 'Course papers grouped by subject and number of reports', 'Travaux regroupés par matière et nombre de rapports'],
    SmartShed: ['openharmony/smartshed.webp', '温室插画与鸿蒙控制端的传感器读数', 'Greenhouse illustration and sensor readings in the HarmonyOS app', 'Illustration de la serre et relevés des capteurs dans l’application HarmonyOS'],
    TextVideoGen: ['textvideogen/first-screen.png', '视频样例的开场与中段画面', 'Opening and middle frames of the sample video', 'Images du début et du milieu de la vidéo de démonstration'],
    WeakSignal: ['main_page/signal.png', '测量电路原理图', 'Measurement circuit diagram', 'Schéma du circuit de mesure'],
    YoloSecurityPlatform: ['security/dashboard.png', '监控平台的网页界面', 'Monitoring dashboard interface', 'Interface du tableau de bord de surveillance'],
    gene: leaves,
    idv: ['home/field/anchorage.webp', '蓝色海湾中的船只', 'Boats in a blue bay', 'Bateaux dans une baie bleue'],
    xxh: ['home/field/first-light.webp', '清晨的雪山与渔村', 'Snowy peaks and a fishing village at dawn', 'Pics enneigés et village de pêcheurs à l’aube']
};

function coverFor(name, language) {
    const card = artwork[name];
    const caption = card?.[{ 'zh-CN': 1, en: 2, fr: 3 }[language]];
    if (!caption) throw new Error(`Choose a local cover and caption for ${language}/${name}`);
    return { src: card[0], caption };
}

module.exports = { coverFor };
