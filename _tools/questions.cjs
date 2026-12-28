// Each group draws the requested number of questions. Zero keeps all of them.
const POOLS = {
  value: {
    baseValue: {
      select: 2,
      questions: [
        { q: { zh: '请对"事业，家庭，自我成长"进行排序（直接输入排序结果，如：家庭>事业>自我成长）', en: 'Rank "career, family, self-growth" (enter ranking, e.g., family>career>self-growth)', fr: 'Classez "carrière, famille, développement personnel" (entrez le classement, ex : famille>carrière>développement)' }, type: 'keyword' },
        { q: { zh: '是否想要孩子', en: 'Do you want children?', fr: 'Voulez-vous des enfants ?' }, type: 'fixed_2', options: [{ zh: '是', en: 'Yes', fr: 'Oui' }, { zh: '否', en: 'No', fr: 'Non' }] },
        { q: { zh: '对未来定居城市的规划（请简要回答，如南方小城市等）', en: 'Future city settlement plan (brief answer, e.g., small southern city)', fr: 'Projet de ville d\'installation (réponse brève, ex : petite ville du sud)' }, type: 'keyword' }
      ]
    },
    money: {
      select: 2,
      questions: [
        { q: { zh: '请选择你的消费理念', en: 'Choose your spending philosophy', fr: 'Choisissez votre philosophie de dépense' }, type: 'fixed_3', options: [{ zh: '节俭', en: 'Frugal', fr: 'Économe' }, { zh: '适度享受', en: 'Moderate enjoyment', fr: 'Plaisir modéré' }, { zh: '超前享受', en: 'Advance enjoyment', fr: 'Plaisir anticipé' }] },
        { q: { zh: '对储蓄与投资的态度', en: 'Attitude toward savings & investment', fr: 'Attitude envers l\'épargne et l\'investissement' }, type: 'fixed_2', options: [{ zh: '支持', en: 'Support', fr: 'Pour' }, { zh: '不支持', en: 'Oppose', fr: 'Contre' }] },
        { q: { zh: '请选择金钱的支配权方式', en: 'Choose your money management style', fr: 'Choisissez votre mode de gestion financière' }, type: 'fixed_3', options: [{ zh: 'AA', en: 'Split (AA)', fr: 'Partagé (AA)' }, { zh: '共同账户', en: 'Joint account', fr: 'Compte joint' }, { zh: '一方管理', en: 'One manages', fr: 'Un gère' }] }
      ]
    },
    boundary: {
      select: 2,
      questions: [
        { q: { zh: '请描述你与原生家庭的关系（请简要回答，如十分和睦等）', en: 'Describe your relationship with your family of origin (brief answer, e.g., very harmonious)', fr: 'Décrivez votre relation avec votre famille d\'origine (réponse brève, ex : très harmonieuse)' }, type: 'keyword' },
        { q: { zh: '是否介意对方有异性好友', en: 'Do you mind your partner having opposite-sex friends?', fr: 'Cela vous dérange que votre partenaire ait des amis du sexe opposé ?' }, type: 'fixed_2', options: [{ zh: '是', en: 'Yes', fr: 'Oui' }, { zh: '否', en: 'No', fr: 'Non' }] },
        { q: { zh: '请输入你独处与陪伴的需求比例（两个和为100的数字）', en: 'Enter your alone vs. together time ratio (two numbers summing to 100)', fr: 'Entrez votre ratio temps seul vs. ensemble (deux nombres totalisant 100)' }, type: 'num100' }
      ]
    },
    conflict: {
      select: 0,
      questions: [
        { q: { zh: '遇到矛盾时，你会选择哪种方式？', en: 'When facing conflict, which approach do you take?', fr: 'Face à un conflit, quelle approche adoptez-vous ?' }, type: 'fixed_3', options: [{ zh: '逃避冷战', en: 'Avoid & cold war', fr: 'Éviter & guerre froide' }, { zh: '指责抱怨', en: 'Blame & complain', fr: 'Blâmer & se plaindre' }, { zh: '就事论事解决问题', en: 'Focus on solving', fr: 'Résoudre objectivement' }] }
      ]
    }
  },
  life: {
    routine: {
      select: 2,
      questions: [
        { q: { zh: '你的作息类型', en: 'Your sleep schedule type', fr: 'Votre type de rythme de sommeil' }, type: 'fixed_3', options: [{ zh: '早睡早起', en: 'Early bird', fr: 'Lève-tôt' }, { zh: '熬夜党', en: 'Night owl', fr: 'Couche-tard' }, { zh: '任意固定作息', en: 'Fixed schedule', fr: 'Horaire fixe' }] },
        { q: { zh: '你的生活整洁度', en: 'Your tidiness level', fr: 'Votre niveau de propreté' }, type: 'fixed_2', options: [{ zh: '爱干净', en: 'Clean', fr: 'Très propre' }, { zh: '较随性', en: 'Casual', fr: 'Détendu' }] },
        { q: { zh: '你的饮食口味偏好（请简要回答，如喜欢甜食等）', en: 'Your food taste preference (brief answer, e.g., sweet tooth)', fr: 'Votre préférence alimentaire (réponse brève, ex : sucré)' }, type: 'keyword' }
      ]
    },
    hobby: {
      select: 0,
      questions: [
        { q: { zh: '你的休闲倾向', en: 'Your leisure preference', fr: 'Votre préférence de loisir' }, type: 'fixed_2', options: [{ zh: '宅家', en: 'Homebody', fr: 'Casanier' }, { zh: '外出', en: 'Outgoing', fr: 'Sortant' }] },
        { q: { zh: '社交平台好友数量', en: 'Number of social media friends', fr: 'Nombre d\'amis sur les réseaux sociaux' }, type: 'num_single' },
        { q: { zh: '常用社交平台数量', en: 'Number of social platforms used', fr: 'Nombre de plateformes sociales utilisées' }, type: 'num_single' },
        { q: { zh: '经常见面的朋友数量', en: 'Number of friends you meet regularly', fr: 'Nombre d\'amis vus régulièrement' }, type: 'num_single' },
        { q: { zh: '常参与的活动（请简要回答，如参加体育运动等）', en: 'Activities you often participate in (brief answer)', fr: 'Activités auxquelles vous participez souvent (réponse brève)' }, type: 'activity_keyword' }
      ]
    },
    emotion: {
      select: 0,
      questions: [
        { q: { zh: '面对挫折压力的情绪处理方式', en: 'How do you cope with stress and setbacks?', fr: 'Comment gérez-vous le stress et les revers ?' }, type: 'fixed_2', options: [{ zh: '自我消化', en: 'Self-digest', fr: 'Auto-digestion' }, { zh: '寻求朋友安慰', en: 'Seek friends\' comfort', fr: 'Chercher du réconfort' }] }
      ]
    }
  },
  add: {
    social: {
      select: 0,
      questions: [
        { q: { zh: '对彩礼的看法（请简要回答）', en: 'Views on bride price / dowry (brief answer)', fr: 'Avis sur la dot (réponse brève)' }, type: 'add_topic_keyword' },
        { q: { zh: '对职场内卷的看法（请简要回答）', en: 'Views on workplace rat race (brief answer)', fr: 'Avis sur l\'involution au travail (réponse brève)' }, type: 'add_topic_keyword' },
        { q: { zh: '对赡养老人的看法（请简要回答）', en: 'Views on elder care responsibility (brief answer)', fr: 'Avis sur la responsabilité des soins aux personnes âgées (réponse brève)' }, type: 'add_topic_keyword' }
      ]
    },
    evaluate: {
      select: 0,
      questions: [
        { q: { zh: '对对方的简短评价（可从性格、样貌、品行等角度回答）', en: 'Brief evaluation of your partner (personality, appearance, character, etc.)', fr: 'Brève évaluation de votre partenaire (personnalité, apparence, caractère, etc.)' }, type: 'add_evaluate_keyword' }
      ]
    }
  }
};

const KEYWORD_MATCH = {
  zh: {
    '南方': ['南方', '江南', '华南', '华东'],
    '北方': ['北方', '华北', '东北', '西北'],
    '城市': ['城市', '都市', '市区', '北京', '老家'],
    '乡村': ['乡村', '农村', '乡下', '田园'],
    '和睦': ['和睦', '融洽', '亲密', '和谐'],
    '矛盾': ['矛盾', '紧张', '疏远', '不和'],
    '事业': ['事业'],
    '家庭': ['家庭'],
    '自我成长': ['自我成长'],
    '辣': ['辣', '麻辣', '香辣', '川湘'],
    '甜': ['甜', '甜品', '甜口', '江浙'],
    '淡': ['淡', '清淡', '鲜', '粤菜'],
    '咸': ['咸', '重盐', '鲁菜'],
    '体育运动': ['体育运动', '篮球', '跑步', '健身', '羽毛球', '足球', '乒乓球', '排球', '游泳', '泰拳'],
    '文艺娱乐': ['文艺娱乐', '看电影', '追剧', '听歌', '阅读', '书法'],
    '手工创作': ['手工创作', '手作', 'DIY', '陶艺', '折纸'],
    '学术研究': ['学术研究', '学术讨论', '科研', '论文', '学习'],
    'cosplay': ['cosplay', '漫展', '二次元', 'cos'],
    '聚餐探店': ['聚餐探店', '吃饭', '探店', '美食', '聚餐'],
    '户外游玩': ['户外游玩', '爬山', '露营', '徒步', '旅行'],
    '支持': ['支持', '赞同', '认可', '应该'],
    '反对': ['反对', '抵制', '拒绝', '没必要'],
    '中立': ['中立', '随缘', '无所谓', '不表态'],
    '量力': ['量力', '适度', '看情况', '根据条件'],
    '无奈': ['无奈', '被迫', '没办法', '身不由己'],
    '必须': ['必须', '义务', '责任', '理所当然'],
    '共同': ['共同', '一起', '全家', '共同承担'],
    '温柔': ['温柔', '温和', '体贴', '暖心'],
    '开朗': ['开朗', '活泼', '外向', '阳光'],
    '沉稳': ['沉稳', '稳重', '内敛', '成熟'],
    '真诚': ['真诚', '诚恳', '实在', '坦率'],
    '帅气': ['帅气', '好看', '颜值高', '养眼'],
    '漂亮': ['漂亮', '美丽', '好看', '颜值高'],
    '善良': ['善良', '心软', '有爱心', '体贴']
  },
  en: {
    'south': ['south', 'southern', 'warm', 'warmer'],
    'north': ['north', 'northern', 'cold', 'colder'],
    'city': ['city', 'urban', 'metropolitan', 'downtown'],
    'countryside': ['countryside', 'rural', 'village', 'suburb'],
    'harmonious': ['harmonious', 'close', 'loving', 'warm'],
    'conflict': ['conflict', 'tense', 'distant', 'estranged'],
    'career': ['career', 'work', 'job'],
    'family': ['family', 'home'],
    'self-growth': ['self-growth', 'growth', 'self-improvement', 'personal development'],
    'spicy': ['spicy', 'hot', 'chili', 'sichuan'],
    'sweet': ['sweet', 'dessert', 'sugar', 'pastry'],
    'light': ['light', 'mild', 'fresh', 'subtle'],
    'salty': ['salty', 'savory', 'heavy'],
    'sports': ['sports', 'basketball', 'running', 'gym', 'football', 'swimming', 'badminton', 'soccer', 'fitness'],
    'entertainment': ['entertainment', 'movies', 'tv', 'music', 'reading', 'series'],
    'crafts': ['crafts', 'diy', 'pottery', 'handmade', 'origami'],
    'academic': ['academic', 'research', 'study', 'science', 'paper'],
    'cosplay': ['cosplay', 'anime', 'convention', 'manga'],
    'dining': ['dining', 'restaurant', 'food', 'eating', 'cooking'],
    'outdoor': ['outdoor', 'hiking', 'camping', 'travel', 'climbing', 'walking'],
    'support': ['support', 'agree', 'approve', 'should'],
    'oppose': ['oppose', 'against', 'reject', 'disagree'],
    'neutral': ['neutral', 'whatever', 'indifferent', 'depends'],
    'moderate': ['moderate', 'reasonable', 'balanced', 'case by case'],
    'helpless': ['helpless', 'forced', 'no choice', 'inevitable'],
    'must': ['must', 'obligation', 'duty', 'responsibility'],
    'shared': ['shared', 'together', 'joint', 'collective'],
    'gentle': ['gentle', 'tender', 'caring', 'warm'],
    'outgoing': ['outgoing', 'lively', 'extrovert', 'cheerful'],
    'steady': ['steady', 'calm', 'mature', 'composed'],
    'sincere': ['sincere', 'honest', 'genuine', 'frank'],
    'handsome': ['handsome', 'attractive', 'good-looking'],
    'beautiful': ['beautiful', 'pretty', 'gorgeous', 'good-looking'],
    'kind': ['kind', 'kind-hearted', 'caring', 'compassionate']
  },
  fr: {
    'sud': ['sud', 'méridional', 'chaud', 'climat chaud'],
    'nord': ['nord', 'septentrional', 'froid', 'climat froid'],
    'ville': ['ville', 'urbain', 'métropole', 'centre-ville'],
    'campagne': ['campagne', 'rural', 'village', 'banlieue'],
    'harmonieux': ['harmonieux', 'proche', 'affectueux', 'chaleureux'],
    'conflit': ['conflit', 'tendu', 'distant', 'froid'],
    'carrière': ['carrière', 'travail', 'emploi'],
    'famille': ['famille', 'foyer'],
    'développement': ['développement', 'croissance', 'amélioration', 'personnel'],
    'épicé': ['épicé', 'piquant', 'pimenté', 'sichuan'],
    'sucré': ['sucré', 'dessert', 'pâtisserie'],
    'léger': ['léger', 'doux', 'frais', 'subtil'],
    'salé': ['salé', 'savoureux', 'lourd'],
    'sport': ['sport', 'basketball', 'course', 'gym', 'football', 'natation', 'badminton', 'fitness'],
    'divertissement': ['divertissement', 'film', 'série', 'musique', 'lecture'],
    'artisanat': ['artisanat', 'diy', 'poterie', 'fait main'],
    'académique': ['académique', 'recherche', 'étude', 'science'],
    'cosplay': ['cosplay', 'anime', 'convention', 'manga'],
    'restaurant': ['restaurant', 'dîner', 'cuisine', 'gastronomie'],
    'plein air': ['plein air', 'randonnée', 'camping', 'voyage', 'escalade'],
    'soutien': ['soutien', 'accord', 'approbation', 'pour'],
    'opposé': ['opposé', 'contre', 'rejet', 'désaccord'],
    'neutre': ['neutre', 'peu importe', 'indifférent', 'ça dépend'],
    'modéré': ['modéré', 'raisonnable', 'équilibré', 'au cas par cas'],
    'impuissant': ['impuissant', 'forcé', 'pas le choix', 'inévitable'],
    'obligatoire': ['obligatoire', 'devoir', 'responsabilité', 'nécessaire'],
    'partagé': ['partagé', 'ensemble', 'commun', 'collectif'],
    'doux': ['doux', 'tendre', 'attentionné', 'chaleureux'],
    'extraverti': ['extraverti', 'vivant', 'ouvert', 'joyeux'],
    'stable': ['stable', 'calme', 'mature', 'posé'],
    'sincère': ['sincère', 'honnête', 'authentique', 'franc'],
    'beau': ['beau', 'séduisant', 'attirant'],
    'belle': ['belle', 'jolie', 'magnifique', 'attirante'],
    'gentil': ['gentil', 'bienveillant', 'compatissant', 'attentionné']
  }
};

module.exports = { POOLS, KEYWORD_MATCH };
