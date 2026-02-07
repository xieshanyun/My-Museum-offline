// === CloudBase 初始化（可选）===
let db = null;
let auth = null;

// 尝试初始化 CloudBase（如果 SDK 已加载）
if (typeof cloudbase !== 'undefined') {
    try {
        const app = cloudbase.init({
            env: "your-env-id" // 需要替换为实际的环境ID
        });
        db = app.database();
        auth = app.auth();
    } catch (error) {
        console.warn('CloudBase 初始化失败，使用本地存储模式');
    }
}

// === 数据模型（用于本地存储） ===
const STORAGE_KEY_WORKS = 'works';
const STORAGE_KEY_CHRONICLES = 'chronicles';

const genresByMainCategory = {
    '工作文档': ['报告', '论文', '笔记', '代码库', '其他'],
    '学习笔记': ['笔记', '总结', '提纲', '其他'],
    '创作作品': ['小说', '散文', '诗歌', '剧本', '设计稿', '其他']
};

// === 应用状态 ===
let works = [];
let chronicles = [];
let currentWorkId = null;
let currentChronicleId = null;
let currentPage = 'timeline';
let selectedRelatedWorks = [];
let uploadedCoverImage = null;
let currentDashboardView = 'calendar';
let currentCalendarZoom = 1; // 日历缩放级别: 1-3
let currentRhythmScale = 'quarter'; // 节奏时间尺度: year/quarter/month
let currentIPScale = 'year'; // IP脉络时间尺度: year/quarter/month
let searchTags = []; // 搜索标签列表
let currentFilter = null; // 当前筛选条件（分类、日期等）

// === 初始化 ===
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    console.log('My Museum 初始化中...');

    try {
        await loadData();
        setupEventListeners();
        // 设置日期输入框的语言环境
        setupDateInputs();
        // 初始化API Key
        initApiKeyConfig();
        // 初始化拖动功能
        initSortable();
        renderCurrentPage();
        console.log('My Museum 初始化完成');
    } catch (error) {
        console.error('初始化失败:', error);
        // 即使失败也尝试加载
        loadData();
        setupEventListeners();
        initApiKeyConfig();
        initSortable();
        renderCurrentPage();
    }
}

// === 设置日期输入框语言环境 ===
function setupDateInputs() {
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        // 设置日期输入框的语言为中文
        input.setAttribute('lang', 'zh-CN');
    });
}

async function loadData() {
    showLoading();
    try {
        // 从 localStorage 加载数据
        const localWorks = localStorage.getItem(STORAGE_KEY_WORKS);
        const localChronicles = localStorage.getItem(STORAGE_KEY_CHRONICLES);

        if (localWorks) {
            try {
                works = JSON.parse(localWorks);
            } catch (e) {
                console.error('解析 works 数据失败:', e);
                works = [];
            }
        }
        if (localChronicles) {
            try {
                chronicles = JSON.parse(localChronicles);
            } catch (e) {
                console.error('解析 chronicles 数据失败:', e);
                chronicles = [];
            }
        }

        // 如果没有数据，创建示例数据
        if (works.length === 0) {
            createSampleWorks();
        }
    } catch (error) {
        console.error('加载数据失败:', error);
        // 创建示例数据
        createSampleWorks();
    } finally {
        hideLoading();
    }
}

function createSampleWorks() {
    const sampleWorks = [
        {
            id: generateId(),
            title: '星海幻想：起源',
            summary: '星海幻想系列第一卷的开篇之作',
            content_type: 'document',
            content: '在无尽的星海中，一个孤独的旅行者开始了他传奇的旅程...',
            link: '',
            cover: null,
            tags: ['科幻', '太空', '冒险'],
            ip_type: '原创',
            ip_name: '星海幻想系列',
            sub_series: '第一卷',
            position: '第一章',
            main_category: '创作作品',
            genre: '小说',
            start_create_date: '2024-01-15',
            publish_date: '2024-03-20',
            is_fictional: 'true',
            time_tag: '3042年',
            related_works: [],
            inspiration_source: '星际穿越电影',
            derived_works: [],
            chronicle_id: '',
            simple_timeline: [
                { date: '2024-01-15', event: '开始构思' },
                { date: '2024-02-01', event: '大纲完成' },
                { date: '2024-03-20', event: '正式发布' }
            ],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_starred: true,
            is_pinned: false,
            comments: []
        },
        {
            id: generateId(),
            title: 'Python 学习笔记',
            summary: '学习 Python 编程的笔记和心得',
            content_type: 'document',
            content: 'Python 是一种高级编程语言...\n\n1. 变量和数据类型\n2. 函数和类...',
            link: '',
            cover: null,
            tags: ['Python', '编程', '笔记'],
            ip_type: '原创',
            ip_name: '学习记录',
            sub_series: '',
            position: '',
            main_category: '学习笔记',
            genre: '笔记',
            start_create_date: '2024-02-10',
            publish_date: '2024-02-20',
            is_fictional: 'false',
            time_tag: '',
            related_works: [],
            inspiration_source: '',
            derived_works: [],
            chronicle_id: '',
            simple_timeline: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_starred: false,
            is_pinned: false,
            comments: []
        }
    ];

    works = sampleWorks;
    saveWorksToStorage();
}

// === 路由处理 ===
function setupRouting() {
    window.addEventListener('hashchange', handleRouteChange);
    handleRouteChange();
}

function handleRouteChange() {
    const hash = window.location.hash.slice(1) || 'timeline';
    const validPages = ['timeline', 'categories', 'chronicles', 'dashboard', 'exhibition'];
    
    if (validPages.includes(hash)) {
        currentPage = hash;
        updateActiveNavLink();
        renderCurrentPage();
    }
}

function updateActiveNavLink() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === currentPage) {
            link.classList.add('active');
        }
    });

    // 更新下拉菜单中的活动项
    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === currentPage) {
            item.classList.add('active');
        }
    });

    // 更新下拉菜单按钮状态
    const dropdownToggle = document.querySelector('.dropdown-toggle');
    const dropdown = document.getElementById('analysisDropdown');
    const hasActiveItem = dropdown.querySelector('.dropdown-item.active') !== null;
    if (hasActiveItem) {
        dropdownToggle.classList.add('active');
        dropdown.setAttribute('aria-expanded', 'true');
    } else {
        dropdownToggle.classList.remove('active');
        dropdown.setAttribute('aria-expanded', 'false');
    }
}

// === 事件监听 ===
function setupEventListeners() {
    // 搜索
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }

    // 清除搜索按钮
    const btnClearSearch = document.getElementById('btnClearSearch');
    if (btnClearSearch) {
        btnClearSearch.addEventListener('click', clearSearchInput);
    }

    // 筛选按钮
    const btnFilter = document.getElementById('btnFilter');
    if (btnFilter) {
        btnFilter.addEventListener('click', () => {
            openFilterModal();
        });
    }

    // 新建按钮
    const btnCreate = document.getElementById('btnCreate');
    if (btnCreate) {
        const newBtnCreate = btnCreate.cloneNode(true);
        btnCreate.parentNode.replaceChild(newBtnCreate, btnCreate);
        newBtnCreate.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            resetWorkForm();
            openModal('createModal');
        });
    }

    // 新建编年史按钮
    const btnCreateChronicle = document.getElementById('btnCreateChronicle');
    if (btnCreateChronicle) {
        btnCreateChronicle.addEventListener('click', () => {
            openChronicleModal();
        });
    }

    // 下拉菜单点击处理
    const dropdownToggle = document.querySelector('.dropdown-toggle');
    const dropdown = document.getElementById('analysisDropdown');
    if (dropdownToggle) {
        dropdownToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const isExpanded = dropdown.getAttribute('aria-expanded') === 'true';
            dropdown.setAttribute('aria-expanded', !isExpanded);
        });

        // 点击外部关闭下拉菜单
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) {
                dropdown.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // 内容类型选择
    document.querySelectorAll('.content-type-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.content-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            toggleContentGroup(btn.dataset.type);
        });
    });

    // 主分类选择
    const workMainCategory = document.getElementById('workMainCategory');
    if (workMainCategory) {
        workMainCategory.addEventListener('change', handleMainCategoryChange);
    }

    // 封面上传
    const workCover = document.getElementById('workCover');
    const coverPreview = document.getElementById('coverPreview');
    if (workCover) {
        workCover.addEventListener('change', handleCoverUpload);
    }
    if (coverPreview) {
        coverPreview.addEventListener('click', () => {
            if (workCover) workCover.click();
        });
    }

    // 相关作品搜索
    const relatedWorksSearch = document.getElementById('relatedWorksSearch');
    const relatedWorksSuggestions = document.getElementById('relatedWorksSuggestions');
    if (relatedWorksSearch) {
        relatedWorksSearch.addEventListener('input', handleRelatedWorksSearch);
        relatedWorksSearch.addEventListener('focus', () => {
            if (relatedWorksSuggestions) {
                relatedWorksSuggestions.classList.add('show');
            }
        });
    }

    // 简单时间线
    const btnCreateSimpleTimeline = document.getElementById('btnCreateSimpleTimeline');
    if (btnCreateSimpleTimeline) {
        btnCreateSimpleTimeline.addEventListener('click', addSimpleTimelineEvent);
    }

    // 表单提交
    const workForm = document.getElementById('workForm');
    if (workForm) {
        workForm.addEventListener('submit', handleWorkSubmit);
    }

    const chronicleForm = document.getElementById('chronicleForm');
    if (chronicleForm) {
        chronicleForm.addEventListener('submit', handleChronicleSubmit);
    }

    // 弹窗关闭
    setupModalCloseListeners();

    // 详情弹窗操作
    setupDetailModalListeners();

    // 编年史编辑器
    setupChronicleEditorListeners();

    // 筛选弹窗关闭
    const btnCloseFilterModal = document.getElementById('btnCloseFilterModal');
    const filterModalOverlay = document.getElementById('filterModalOverlay');
    if (btnCloseFilterModal) {
        btnCloseFilterModal.addEventListener('click', closeFilterModal);
    }
    if (filterModalOverlay) {
        filterModalOverlay.addEventListener('click', closeFilterModal);
    }

    // 智能导入
    setupImportEventListeners();

    setupRouting();
}

// === 页面渲染 ===
function renderCurrentPage() {
    // 隐藏所有页面
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // 显示当前页面
    const currentPageElement = document.getElementById(`${currentPage}Page`);
    if (currentPageElement) {
        currentPageElement.classList.add('active');
    }

    switch (currentPage) {
        case 'timeline':
            renderTimeline();
            break;
        case 'categories':
            renderCategories();
            break;
        case 'chronicles':
            renderChronicles();
            break;
        case 'dashboard':
            renderDashboard();
            break;
        case 'exhibition':
            renderExhibition();
            break;
    }
}

// === 时间轴渲染 ===
function renderTimeline() {
    const container = document.getElementById('timelineContainer');

    if (works.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-landmark"></i></div>
                <p class="empty-text">暂无作品，开始创建你的第一件展品吧！</p>
                <button class="btn-empty" onclick="document.getElementById('btnCreate').click()">
                    <i class="fas fa-plus"></i> 新建作品
                </button>
            </div>
        `;
        return;
    }

    // 按发布日期排序（从早到晚）
    const sortedWorks = [...works].sort((a, b) => {
        const dateA = a.publish_date || a.created_at;
        const dateB = b.publish_date || b.created_at;
        return new Date(dateA) - new Date(dateB);
    });

    container.innerHTML = `
        <div class="horizontal-timeline">
            ${sortedWorks.map(work => `
                <div class="timeline-item-horizontal" onclick="showDetailModal('${work.id}')" data-id="${work.id}">
                    <div class="timeline-dot"></div>
                    <div class="timeline-card">
                        ${work.cover ? `
                            <div class="timeline-cover">
                                <img src="${work.cover}" alt="${escapeHtml(work.title)}">
                            </div>
                        ` : ''}
                        <div class="timeline-date">
                            <i class="fas fa-clock"></i>
                            ${formatDate(work.publish_date || work.created_at)}
                        </div>
                        <h4 class="timeline-title">${escapeHtml(work.title)}</h4>
                        ${work.summary ? `<div class="timeline-preview">${escapeHtml(work.summary)}</div>` : ''}
                        <div class="timeline-meta">
                            <span class="timeline-category"><i class="fas fa-folder"></i> ${escapeHtml(work.main_category)}</span>
                            <span class="timeline-category"><i class="fas fa-book"></i> ${escapeHtml(work.genre)}</span>
                            <div class="timeline-tags">
                                ${work.tags.map(tag => `<span class="timeline-tag" onclick="event.stopPropagation(); addSearchTag('${escapeHtml(tag)}', 'tag')">#${escapeHtml(tag)}</span>`).join('')}
                            </div>
                            <div class="timeline-actions">
                                ${work.is_starred ? '<i class="fas fa-star" style="color: var(--color-accent)"></i>' : ''}
                                ${work.is_pinned ? '<i class="fas fa-thumbtack" style="color: var(--color-accent)"></i>' : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// === 分类渲染 ===
function renderCategories() {
    const container = document.getElementById('categoriesContainer');

    const categories = ['工作文档', '学习笔记', '创作作品'];

    container.innerHTML = categories.map(category => {
        const categoryWorks = works.filter(w => w.main_category === category);
        const count = categoryWorks.length;
        const icon = category === '工作文档' ? 'fa-briefcase' :
                   category === '学习笔记' ? 'fa-graduation-cap' : 'fa-palette';

        return `
            <div class="category-folder" data-category="${category}">
                <div class="category-folder-header" onclick="toggleCategoryFolder('${category}')">
                    <div class="category-folder-icon">
                        <i class="fas ${icon}"></i>
                    </div>
                    <div class="category-folder-info">
                        <h4 class="category-folder-title">${category}</h4>
                        <p class="category-folder-count">${count} 个作品</p>
                    </div>
                    <div class="category-folder-toggle">
                        <i class="fas fa-chevron-down"></i>
                    </div>
                </div>
                <div class="category-folder-content">
                    <div class="category-works">
                        ${categoryWorks.map(work => `
                            <div class="category-work-item" onclick="showDetailModal('${work.id}')">
                                <h5 class="category-work-title">${escapeHtml(work.title)}</h5>
                                <div class="category-work-meta">
                                    <span><i class="fas fa-clock"></i> ${formatDate(work.publish_date || work.created_at)}</span>
                                    <span><i class="fas fa-book"></i> ${work.genre}</span>
                                </div>
                                <div class="category-work-tags">
                                    ${work.tags.slice(0, 3).map(tag => `
                                        <span class="category-work-tag">#${escapeHtml(tag)}</span>
                                    `).join('')}
                                    ${work.tags.length > 3 ? `<span class="category-work-tag">+${work.tags.length - 3}</span>` : ''}
                                </div>
                            </div>
                        `).join('')}
                        ${categoryWorks.length === 0 ? `
                            <div style="grid-column: 1/-1; text-align: center; color: var(--color-text-tertiary); padding: var(--spacing-lg);">
                                暂无作品
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// 展开/收起分类文件夹
function toggleCategoryFolder(category) {
    const folders = document.querySelectorAll('.category-folder');
    folders.forEach(folder => {
        if (folder.dataset.category === category) {
            folder.classList.toggle('expanded');
        } else {
            folder.classList.remove('expanded');
        }
    });
}

// === 编年史渲染 ===
function renderChronicles() {
    const container = document.getElementById('chroniclesContainer');
    
    if (chronicles.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-history"></i></div>
                <p class="empty-text">暂无编年史</p>
                <button class="btn-empty" onclick="openChronicleModal()">
                    <i class="fas fa-plus"></i> 新建编年史
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = chronicles.map(chronicle => `
        <div class="chronicle-card" onclick="openChronicleDetail('${chronicle.id}')">
            <div class="chronicle-header">
                <div>
                    <h4 class="chronicle-title">${escapeHtml(chronicle.title)}</h4>
                    <p class="chronicle-description">${escapeHtml(chronicle.description || '')}</p>
                </div>
                <div class="chronicle-actions">
                    <button class="t-button t-button--ghost t-button--size-s" onclick="event.stopPropagation(); deleteChronicle('${chronicle.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <span class="chronicle-time-tag">
                <i class="fas fa-clock"></i> ${escapeHtml(chronicle.time_tag || '无时间标签')}
            </span>
        </div>
    `).join('');
}

// === 展览渲染 ===
function renderExhibition() {
    const container = document.getElementById('exhibitionContainer');
    
    const exhibitedWorks = works.filter(w => w.is_starred || w.is_pinned);
    
    if (exhibitedWorks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-star"></i></div>
                <p class="empty-text">暂无展品，收藏或置顶作品即可在展览中展示</p>
            </div>
        `;
        return;
    }

    container.innerHTML = exhibitedWorks.map(work => `
        <div class="exhibit-card" onclick="showDetailModal('${work.id}')">
            ${work.is_pinned ? `
                <div class="exhibit-badge">
                    <i class="fas fa-thumbtack"></i> 置顶
                </div>
            ` : work.is_starred ? `
                <div class="exhibit-badge">
                    <i class="fas fa-star"></i> 收藏
                </div>
            ` : ''}
            ${work.cover ? `
                <div class="exhibit-cover">
                    <img src="${work.cover}" alt="${escapeHtml(work.title)}">
                </div>
            ` : ''}
            <div class="exhibit-content">
                <h4 class="exhibit-title">${escapeHtml(work.title)}</h4>
                <p class="exhibit-preview">${escapeHtml(work.summary || work.content.substring(0, 100) + '...')}</p>
                <div class="exhibit-meta">
                    <span><i class="fas fa-clock"></i> ${formatDate(work.publish_date || work.created_at)}</span>
                    <span><i class="fas fa-folder"></i> ${escapeHtml(work.genre)}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// === 作品表单处理 ===
function toggleContentGroup(type) {
    const textGroup = document.getElementById('textContentGroup');
    const linkGroup = document.getElementById('linkContentGroup');
    
    if (type === 'text') {
        textGroup.classList.remove('hidden');
        linkGroup.classList.add('hidden');
    } else {
        textGroup.classList.add('hidden');
        linkGroup.classList.remove('hidden');
    }
}

function handleMainCategoryChange(e) {
    const category = e.target.value;
    const genreSelect = document.getElementById('workGenre');
    
    genreSelect.innerHTML = '<option value="">选择体裁</option>' +
        (genresByMainCategory[category] || []).map(genre => 
            `<option value="${genre}">${genre}</option>`
        ).join('');
}

function handleCoverUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // 验证文件类型
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
        showToast('仅支持 JPEG 和 PNG 格式的图片');
        return;
    }

    // 验证文件大小（限制为 5MB）
    if (file.size > 5 * 1024 * 1024) {
        showToast('图片大小不能超过 5MB');
        return;
    }

    // 读取并显示预览
    const reader = new FileReader();
    reader.onload = function(e) {
        uploadedCoverImage = e.target.result;
        const preview = document.getElementById('coverPreview');
        preview.innerHTML = `<img src="${uploadedCoverImage}" alt="封面预览">`;
        preview.classList.add('has-image');
    };
    reader.readAsDataURL(file);
}

function handleRelatedWorksSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const container = document.getElementById('relatedWorksSuggestions');

    if (!query) {
        container.innerHTML = '';
        container.classList.remove('show');
        return;
    }

    const filtered = works.filter(work => 
        work.title.toLowerCase().includes(query) &&
        !selectedRelatedWorks.find(w => w.id === work.id) &&
        work.id !== currentWorkId
    );

    if (filtered.length === 0) {
        container.innerHTML = '<div class="doc-suggestion-item" style="color: var(--color-text-tertiary);">无匹配作品</div>';
    } else {
        container.innerHTML = filtered.slice(0, 5).map(work => `
            <div class="doc-suggestion-item" onclick="selectRelatedWork('${work.id}')">
                ${escapeHtml(work.title)}
            </div>
        `).join('');
    }

    container.classList.add('show');
}

function selectRelatedWork(workId) {
    const work = works.find(w => w.id === workId);
    if (!work || selectedRelatedWorks.find(w => w.id === workId)) return;

    selectedRelatedWorks.push(work);
    renderSelectedRelatedWorks();
    document.getElementById('relatedWorksSearch').value = '';
    document.getElementById('relatedWorksSuggestions').classList.remove('show');
}

function removeRelatedWork(workId) {
    selectedRelatedWorks = selectedRelatedWorks.filter(w => w.id !== workId);
    renderSelectedRelatedWorks();
}

function renderSelectedRelatedWorks() {
    const container = document.getElementById('selectedRelatedWorks');
    container.innerHTML = selectedRelatedWorks.map(work => `
        <span class="selected-doc-tag">
            <i class="fas fa-file-alt"></i>
            ${escapeHtml(work.title)}
            <button type="button" onclick="removeRelatedWork('${work.id}')">
                <i class="fas fa-times"></i>
            </button>
        </span>
    `).join('');
}

function addSimpleTimelineEvent() {
    const container = document.getElementById('simpleTimeline');
    const eventHtml = `
        <div class="bone-input-item" data-index="${Date.now()}">
            <input type="date" class="form-input timeline-event-date" placeholder="日期" aria-label="日期" style="margin-bottom: 0.5rem;">
            <input type="text" class="form-input timeline-event-text" placeholder="事件描述" aria-label="事件描述">
            <button type="button" class="t-button t-button--ghost t-button--size-s" onclick="removeSimpleTimelineEvent(this)" aria-label="删除">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', eventHtml);
}

function removeSimpleTimelineEvent(btn) {
    btn.closest('.bone-input-item').remove();
}

async function handleWorkSubmit(e) {
    e.preventDefault();

    const formData = {
        id: generateId(),
        title: document.getElementById('workTitle').value.trim(),
        summary: document.getElementById('workSummary').value.trim(),
        content_type: document.querySelector('.content-type-btn.active').dataset.type,
        content: document.getElementById('workContent').value.trim(),
        link: document.getElementById('workLink').value.trim(),
        cover: uploadedCoverImage,
        tags: document.getElementById('workTags').value.split(',').map(t => t.trim()).filter(Boolean),
        ip_type: document.getElementById('workIPType').value,
        ip_name: document.getElementById('workIPName').value.trim(),
        sub_series: document.getElementById('workSubSeries').value.trim(),
        position: document.getElementById('workPosition').value.trim(),
        main_category: document.getElementById('workMainCategory').value,
        genre: document.getElementById('workGenre').value,
        start_create_date: document.getElementById('workStartCreateDate').value,
        publish_date: document.getElementById('workPublishDate').value,
        is_fictional: document.getElementById('workIsFictional').value,
        time_tag: document.getElementById('workTimeTag').value.trim(),
        related_works: selectedRelatedWorks.map(w => w.id),
        inspiration_source: document.getElementById('inspirationSource').value.trim(),
        derived_works: document.getElementById('derivedWorks').value.trim(),
        chronicle_id: document.getElementById('workChronicle').value,
        simple_timeline: getSimpleTimelineData(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_starred: false,
        is_pinned: false,
        comments: []
    };

    // 验证必填字段
    if (!formData.title || !formData.main_category || !formData.ip_name) {
        showToast('请填写所有必填字段');
        return;
    }

    showLoading();
    try {
        works.unshift(formData);
        saveWorksToStorage();

        showToast('作品已保存');
        closeModal(document.getElementById('createModal'));
        resetWorkForm();
        renderCurrentPage();
    } catch (error) {
        console.error('创建作品失败:', error);
        showToast('保存失败，请重试');
    } finally {
        hideLoading();
    }
}

function getSimpleTimelineData() {
    const container = document.getElementById('simpleTimeline');
    const events = [];
    
    container.querySelectorAll('.bone-input-item').forEach(item => {
        const date = item.querySelector('.timeline-event-date').value;
        const text = item.querySelector('.timeline-event-text').value;
        if (date && text) {
            events.push({ date, event: text });
        }
    });
    
    return events;
}

function resetWorkForm() {
    const form = document.getElementById('workForm');
    if (form) {
        form.reset();
    }
    const workCover = document.getElementById('workCover');
    if (workCover) {
        workCover.value = '';
    }
    uploadedCoverImage = null;
    selectedRelatedWorks = [];
    
    const preview = document.getElementById('coverPreview');
    if (preview) {
        preview.innerHTML = '<i class="fas fa-image"></i><span>点击或拖拽上传</span>';
        preview.classList.remove('has-image');
    }
    
    const selectedRelatedWorksEl = document.getElementById('selectedRelatedWorks');
    if (selectedRelatedWorksEl) {
        selectedRelatedWorksEl.innerHTML = '';
    }
    
    const simpleTimeline = document.getElementById('simpleTimeline');
    if (simpleTimeline) {
        simpleTimeline.innerHTML = '';
    }
    
    // 重置内容类型
    document.querySelectorAll('.content-type-btn').forEach((btn, index) => {
        if (index === 0) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    toggleContentGroup('text');
}

// === 作品详情弹窗 ===
function showDetailModal(workId) {
    const work = works.find(w => w.id === workId);
    if (!work) return;

    currentWorkId = workId;

    // 基础信息
    document.getElementById('detailTitle').textContent = work.title;
    document.getElementById('detailMainCategory').textContent = work.main_category;
    document.getElementById('detailGenre').textContent = work.genre;
    document.getElementById('detailSummary').textContent = work.summary || '无简介';

    // 封面
    const coverEl = document.getElementById('detailCover');
    const coverImg = document.getElementById('detailCoverImg');
    if (work.cover) {
        coverEl.style.display = 'block';
        coverImg.src = work.cover;
        coverImg.alt = work.title;
    } else {
        coverEl.style.display = 'none';
    }

    // IP 宇宙
    document.getElementById('detailIPType').textContent = work.ip_type === '原创' ? '原创' : '同人';
    document.getElementById('detailIPName').textContent = work.ip_name;
    document.getElementById('detailSubSeries').textContent = work.sub_series || '无';
    document.getElementById('detailPosition').textContent = work.position || '无';

    // 时间维度
    const creationTimeline = document.getElementById('creationTimeline');
    const createdDate = work.created_at ? work.created_at.split('T')[0] : '未知';
    creationTimeline.innerHTML = `
        <div class="timeline-event-item"><i class="fas fa-clock"></i> 创建：${createdDate}</div>
        ${work.start_create_date ? `<div class="timeline-event-item"><i class="fas fa-pen"></i> 开始创作：${work.start_create_date}</div>` : ''}
        ${work.publish_date ? `<div class="timeline-event-item"><i class="fas fa-check"></i> 发布：${work.publish_date}</div>` : ''}
    `;

    document.getElementById('detailIsFictional').textContent = work.is_fictional === 'true' ? '是' : '否';
    document.getElementById('detailTimeTag').textContent = work.time_tag || '无';

    // 作品背景时间
    const backgroundContainer = document.getElementById('backgroundTimelineContainer');
    if (work.is_fictional === 'true' && work.chronicle_id) {
        const chronicle = chronicles.find(c => c.id === work.chronicle_id);
        if (chronicle) {
            backgroundContainer.classList.remove('hidden');
            renderFishbone(chronicle);
        } else {
            backgroundContainer.classList.add('hidden');
        }
    } else {
        backgroundContainer.classList.add('hidden');
    }

    // 智能关联
    const relatedList = document.getElementById('relatedWorksList');
    if (work.related_works && work.related_works.length > 0) {
        relatedList.innerHTML = work.related_works.map(relatedId => {
            const related = works.find(w => w.id === relatedId);
            return related ? `
                <a href="#" class="related-item" onclick="event.preventDefault(); showDetailModal('${related.id}')">
                    ${escapeHtml(related.title)}
                </a>
            ` : '';
        }).join('');
    } else {
        relatedList.innerHTML = '<p style="color: var(--color-text-tertiary);">无相关作品</p>';
    }

    document.getElementById('detailInspiration').textContent = work.inspiration_source || '无';
    document.getElementById('detailDerived').textContent = work.derived_works || '无';

    // 标签
    const tagsContainer = document.getElementById('detailTags');
    if (work.tags && work.tags.length > 0) {
        tagsContainer.innerHTML = work.tags.map(tag => 
            `<span class="detail-tag">#${escapeHtml(tag)}</span>`
        ).join('');
    } else {
        tagsContainer.innerHTML = '<span style="color: var(--color-text-tertiary);">无标签</span>';
    }

    // 内容
    const contentDiv = document.getElementById('detailContent');
    if (work.content_type === 'document') {
        contentDiv.textContent = work.content;
    } else if (work.link) {
        contentDiv.innerHTML = `<a href="${escapeHtml(work.link)}" target="_blank" class="t-button t-button--outline">
            <i class="fas fa-external-link-alt"></i> 访问链接
        </a>`;
    } else {
        contentDiv.textContent = '无内容';
    }

    // 评论
    renderComments(work.comments || []);

    // 操作按钮状态
    updateDetailActionButtons(work);

    openModal('detailModal');
}

function updateDetailActionButtons(work) {
    const btnStar = document.getElementById('btnStarWork');
    const btnPin = document.getElementById('btnPinWork');

    if (work.is_starred) {
        btnStar.innerHTML = '<i class="fas fa-star"></i><span>已收藏</span>';
    } else {
        btnStar.innerHTML = '<i class="far fa-star"></i><span>收藏</span>';
    }

    if (work.is_pinned) {
        btnPin.innerHTML = '<i class="fas fa-thumbtack"></i><span>已置顶</span>';
    } else {
        btnPin.innerHTML = '<i class="fas fa-thumbtack"></i><span>置顶</span>';
    }
}

function setupDetailModalListeners() {
    document.getElementById('btnCloseDetail').addEventListener('click', () => {
        closeModal(document.getElementById('detailModal'));
        currentWorkId = null;
    });

    document.getElementById('detailOverlay').addEventListener('click', () => {
        closeModal(document.getElementById('detailModal'));
        currentWorkId = null;
    });

    document.getElementById('btnEditWork').addEventListener('click', () => {
        showToast('编辑功能开发中...');
    });

    document.getElementById('btnStarWork').addEventListener('click', toggleWorkStar);
    document.getElementById('btnPinWork').addEventListener('click', toggleWorkPin);
    document.getElementById('btnDeleteWork').addEventListener('click', deleteWork);

    document.getElementById('btnAddComment').addEventListener('click', addComment);
    document.getElementById('commentInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addComment();
    });
}

async function toggleWorkStar() {
    if (!currentWorkId) return;

    const work = works.find(w => w.id === currentWorkId);
    if (!work) return;

    work.is_starred = !work.is_starred;
    work.updated_at = new Date().toISOString();

    showLoading();
    try {
        saveWorksToStorage();
        updateDetailActionButtons(work);
        showToast(work.is_starred ? '已收藏' : '已取消收藏');
    } catch (error) {
        console.error('更新失败:', error);
    } finally {
        hideLoading();
    }
}

async function toggleWorkPin() {
    if (!currentWorkId) return;

    const work = works.find(w => w.id === currentWorkId);
    if (!work) return;

    work.is_pinned = !work.is_pinned;
    work.updated_at = new Date().toISOString();

    showLoading();
    try {
        saveWorksToStorage();
        updateDetailActionButtons(work);
        showToast(work.is_pinned ? '已置顶' : '已取消置顶');
    } catch (error) {
        console.error('更新失败:', error);
    } finally {
        hideLoading();
    }
}

async function deleteWork() {
    if (!currentWorkId) return;

    if (!confirm('确定要删除这个作品吗？此操作不可恢复。')) {
        return;
    }

    showLoading();
    try {
        works = works.filter(w => w.id !== currentWorkId);
        saveWorksToStorage();

        closeModal(document.getElementById('detailModal'));
        renderCurrentPage();
        showToast('作品已删除');
    } catch (error) {
        console.error('删除失败:', error);
        showToast('删除失败');
    } finally {
        hideLoading();
    }
}

// === 评论功能 ===
async function addComment() {
    if (!currentWorkId) return;

    const input = document.getElementById('commentInput');
    const text = input.value.trim();

    if (!text) return;

    const work = works.find(w => w.id === currentWorkId);
    if (!work) return;

    const comment = {
        id: generateId(),
        text,
        created_at: new Date().toISOString()
    };

    work.comments = work.comments || [];
    work.comments.push(comment);
    work.updated_at = new Date().toISOString();

    showLoading();
    try {
        saveWorksToStorage();
        renderComments(work.comments);
        input.value = '';
        showToast('评论已添加');
    } catch (error) {
        console.error('添加评论失败:', error);
    } finally {
        hideLoading();
    }
}

function renderComments(comments) {
    const container = document.getElementById('commentsList');
    
    if (!comments || comments.length === 0) {
        container.innerHTML = '<p style="color: var(--color-text-tertiary);">暂无评论</p>';
        return;
    }

    container.innerHTML = comments.map(comment => `
        <div class="comment-item">
            <p class="comment-text">${escapeHtml(comment.text)}</p>
            <p class="comment-date">${formatDateTime(comment.created_at)}</p>
        </div>
    `).join('');
}

// === 鱼骨图渲染 ===
function renderFishbone(chronicle) {
    const container = document.getElementById('fishboneTimeline');

    container.innerHTML = `
        <div class="fishbone-canvas">
            <div class="fishbone-head">
                <div class="fishbone-input">${escapeHtml(chronicle.central_event || chronicle.title)}</div>
            </div>
            <div class="fishbone-bones">
                ${chronicle.top_bones && chronicle.top_bones.length > 0 ? `
                    <div class="fishbone-bone top-bone">
                        <div class="bone-label">原因/背景</div>
                        <div class="bone-inputs">
                            ${chronicle.top_bones.map(bone => `
                                <div class="bone-input-item">${escapeHtml(bone)}</div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                ${chronicle.bottom_bones && chronicle.bottom_bones.length > 0 ? `
                    <div class="fishbone-bone bottom-bone">
                        <div class="bone-label">结果/影响</div>
                        <div class="bone-inputs">
                            ${chronicle.bottom_bones.map(bone => `
                                <div class="bone-input-item">${escapeHtml(bone)}</div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

// === 编年史管理 ===
function openChronicleModal() {
    resetChronicleForm();
    openModal('chronicleModal');
    // 等待DOM更新后初始化拖动
    setTimeout(() => {
        initFishboneSortable();
    }, 100);
}

function openChronicleDetail(chronicleId) {
    const chronicle = chronicles.find(c => c.id === chronicleId);
    if (!chronicle) return;

    currentChronicleId = chronicleId;

    // 创建一个详情弹窗或者用现有的编年史弹窗显示
    // 这里我们创建一个新的详情弹窗
    const detailHtml = `
        <div class="modal chronicle-detail-modal" id="chronicleDetailModal">
            <div class="modal-overlay"></div>
            <div class="modal-content modal-extra-large">
                <div class="modal-header">
                    <h3 class="modal-title">${escapeHtml(chronicle.title)}</h3>
                    <button class="btn-close" onclick="closeChronicleDetailModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="chronicle-detail-info">
                        <p><strong>时间标签：</strong>${escapeHtml(chronicle.time_tag || '无')}</p>
                        <p><strong>描述：</strong>${escapeHtml(chronicle.description || '无描述')}</p>
                    </div>
                    <div class="fishbone-canvas">
                        <div class="fishbone-head">
                            <div class="fishbone-input">${escapeHtml(chronicle.central_event || chronicle.title)}</div>
                        </div>
                        <div class="fishbone-bones">
                            ${chronicle.top_bones && chronicle.top_bones.length > 0 ? `
                                <div class="fishbone-bone top-bone">
                                    <div class="bone-label">原因/背景</div>
                                    <div class="bone-inputs">
                                        ${chronicle.top_bones.map(bone => `
                                            <div class="bone-input-item">${escapeHtml(bone)}</div>
                                        `).join('')}
                                    </div>
                                </div>
                            ` : ''}
                            ${chronicle.bottom_bones && chronicle.bottom_bones.length > 0 ? `
                                <div class="fishbone-bone bottom-bone">
                                    <div class="bone-label">结果/影响</div>
                                    <div class="bone-inputs">
                                        ${chronicle.bottom_bones.map(bone => `
                                            <div class="bone-input-item">${escapeHtml(bone)}</div>
                                        `).join('')}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // 移除旧的详情弹窗（如果有）
    const oldModal = document.getElementById('chronicleDetailModal');
    if (oldModal) oldModal.remove();

    // 添加新的详情弹窗
    document.body.insertAdjacentHTML('beforeend', detailHtml);

    // 显示弹窗
    const modal = document.getElementById('chronicleDetailModal');
    openModal(modal);
}

function closeChronicleDetailModal() {
    const modal = document.getElementById('chronicleDetailModal');
    if (modal) {
        closeModal(modal);
        setTimeout(() => modal.remove(), 300);
    }
    currentChronicleId = null;
}

function resetChronicleForm() {
    const form = document.getElementById('chronicleForm');
    if (form) {
        form.reset();
    }
    const centralEvent = document.getElementById('chronicleCentralEvent');
    if (centralEvent) {
        centralEvent.value = '';
    }
    const topBoneInputs = document.getElementById('topBoneInputs');
    if (topBoneInputs) {
        topBoneInputs.innerHTML = '';
    }
    const bottomBoneInputs = document.getElementById('bottomBoneInputs');
    if (bottomBoneInputs) {
        bottomBoneInputs.innerHTML = '';
    }
}

function setupChronicleEditorListeners() {
    document.getElementById('btnAddBoneTop').addEventListener('click', () => {
        addBoneInput('topBoneInputs', '原因/背景');
    });

    document.getElementById('btnAddBoneBottom').addEventListener('click', () => {
        addBoneInput('bottomBoneInputs', '结果/影响');
    });
}

function addBoneInput(containerId, placeholder) {
    const container = document.getElementById(containerId);
    const itemId = `bone-${Date.now()}`;
    const inputHtml = `
        <div class="bone-input-item" id="${itemId}">
            <div class="bone-drag-handle" title="拖动排序">
                <i class="fas fa-grip-vertical"></i>
            </div>
            <div class="bone-input-wrapper">
                <input type="text" class="form-input" placeholder="${placeholder}" aria-label="${placeholder}">
                <button type="button" class="bone-delete-btn" onclick="document.getElementById('${itemId}').remove()" aria-label="删除">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', inputHtml);
}

async function handleChronicleSubmit(e) {
    e.preventDefault();

    const chronicle = {
        id: generateId(),
        title: document.getElementById('chronicleTitle').value.trim(),
        time_tag: document.getElementById('chronicleTimeTag').value.trim(),
        description: document.getElementById('chronicleDescription').value.trim(),
        central_event: document.getElementById('chronicleCentralEvent').value.trim(),
        top_bones: getBoneInputs('topBoneInputs'),
        bottom_bones: getBoneInputs('bottomBoneInputs'),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    if (!chronicle.title) {
        showToast('请输入编年史标题');
        return;
    }

    showLoading();
    try {
        chronicles.unshift(chronicle);
        saveChroniclesToStorage();

        showToast('编年史已保存');
        closeModal(document.getElementById('chronicleModal'));
        renderCurrentPage();
    } catch (error) {
        console.error('创建编年史失败:', error);
        showToast('保存失败，请重试');
    } finally {
        hideLoading();
    }
}

function getBoneInputs(containerId) {
    const container = document.getElementById(containerId);
    const inputs = [];
    
    container.querySelectorAll('.bone-input-item input').forEach(input => {
        const value = input.value.trim();
        if (value) {
            inputs.push(value);
        }
    });
    
    return inputs;
}

async function deleteChronicle(chronicleId) {
    if (!confirm('确定要删除这个编年史吗？')) {
        return;
    }

    showLoading();
    try {
        chronicles = chronicles.filter(c => c.id !== chronicleId);
        saveChroniclesToStorage();

        renderCurrentPage();
        showToast('编年史已删除');
    } catch (error) {
        console.error('删除失败:', error);
        showToast('删除失败');
    } finally {
        hideLoading();
    }
}

// === 模态框管理 ===
function openModal(modal) {
    // 如果传入的是字符串选择器，获取 DOM 元素
    if (typeof modal === 'string') {
        modal = document.getElementById(modal);
    }
    // 确保 modal 存在才操作
    if (modal && modal.classList) {
        modal.classList.add('show');
    }
}

function closeModal(modal) {
    // 如果传入的是字符串选择器，获取 DOM 元素
    if (typeof modal === 'string') {
        modal = document.getElementById(modal);
    }
    // 确保 modal 存在才操作
    if (modal && modal.classList) {
        modal.classList.remove('show');
    }
}

function setupModalCloseListeners() {
    document.getElementById('modalOverlay').addEventListener('click', () => {
        closeModal('createModal');
    });

    document.getElementById('btnCloseModal').addEventListener('click', () => {
        closeModal('createModal');
    });

    document.getElementById('btnCancel').addEventListener('click', () => {
        closeModal('createModal');
        resetWorkForm();
    });

    document.querySelectorAll('#chronicleModal .btn-close, #chronicleModal .btn-cancel').forEach(btn => {
        btn.addEventListener('click', () => {
            closeModal(document.getElementById('chronicleModal'));
        });
    });

    document.querySelectorAll('#chronicleModal .modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', () => {
            closeModal(document.getElementById('chronicleModal'));
        });
    });
}

// 清除搜索输入
function clearSearchInput() {
    const searchInput = document.getElementById('searchInput');
    searchInput.value = '';
    searchTags = [];
    renderSearchTags();
    renderCurrentPage();
    updateClearSearchButton();
}

// 更新清除搜索按钮显示状态
function updateClearSearchButton() {
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    const hasTags = searchTags.length > 0;
    const hasInput = searchInput.value.trim().length > 0;

    if (hasInput || hasTags) {
        clearBtn.classList.add('show');
    } else {
        clearBtn.classList.remove('show');
    }
}

// === 搜索和筛选 ===
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    updateClearSearchButton();

    if (!query && searchTags.length === 0) {
        renderCurrentPage();
        return;
    }

    const filtered = works.filter(work => {
        return work.title.toLowerCase().includes(query) ||
               (work.summary && work.summary.toLowerCase().includes(query)) ||
               (work.tags && work.tags.some(tag => tag.toLowerCase().includes(query))) ||
               (work.ip_name && work.ip_name.toLowerCase().includes(query));
    });

    if (currentPage === 'timeline') {
        renderFilteredTimeline(filtered);
    } else if (currentPage === 'categories') {
        // 在分类页面搜索时显示所有结果
        renderFilteredTimeline(filtered);
    } else if (currentPage === 'exhibition') {
        const exhibited = filtered.filter(w => w.is_starred || w.is_pinned);
        renderFilteredExhibition(exhibited);
    }
}

// 添加搜索标签
function addSearchTag(label, type = 'tag') {
    // 检查是否已存在相同标签
    const exists = searchTags.find(tag => tag.label === label);
    if (exists) return;

    searchTags.push({ label, type, id: Date.now() });
    renderSearchTags();
    updateClearSearchButton();
    applySearchFilters();
}

// 移除搜索标签
function removeSearchTag(tagId) {
    searchTags = searchTags.filter(tag => tag.id !== tagId);
    renderSearchTags();
    updateClearSearchButton();
    applySearchFilters();
}

// 渲染搜索标签
function renderSearchTags() {
    const container = document.getElementById('searchTags');

    if (searchTags.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = searchTags.map(tag => `
        <div class="search-tag">
            ${tag.type === 'category' ? '<i class="fas fa-folder"></i>' :
              tag.type === 'date' ? '<i class="fas fa-calendar"></i>' :
              '<i class="fas fa-hashtag"></i>'}
            <span>${escapeHtml(tag.label)}</span>
            <button class="search-tag-close" onclick="removeSearchTag(${tag.id})" aria-label="清除标签">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

// 应用搜索和标签筛选
function applySearchFilters() {
    let filtered = [...works];

    // 应用标签筛选
    searchTags.forEach(tag => {
        if (tag.type === 'category') {
            filtered = filtered.filter(w => w.main_category === tag.label);
        } else if (tag.type === 'date') {
            // 解析日期标签 (格式: 日期: YYYY-MM)
            const yearMonth = tag.label.replace('日期: ', '');
            const [year, month] = yearMonth.split('-');
            filtered = filtered.filter(work => {
                const date = new Date(work.publish_date || work.created_at);
                return date.getFullYear() === parseInt(year) && date.getMonth() === parseInt(month) - 1;
            });
        } else if (tag.type === 'tag') {
            filtered = filtered.filter(work =>
                work.tags && work.tags.some(t => t.toLowerCase() === tag.label.toLowerCase())
            );
        }
    });

    // 应用搜索框内容
    const searchQuery = document.getElementById('searchInput').value.trim().toLowerCase();
    if (searchQuery && !searchQuery.startsWith('分类:') && !searchQuery.startsWith('日期:')) {
        filtered = filtered.filter(work =>
            work.title.toLowerCase().includes(searchQuery) ||
            (work.summary && work.summary.toLowerCase().includes(searchQuery)) ||
            (work.ip_name && work.ip_name.toLowerCase().includes(searchQuery))
        );
    }

    if (currentPage === 'timeline') {
        renderFilteredTimeline(filtered);
    } else if (currentPage === 'exhibition') {
        const exhibited = filtered.filter(w => w.is_starred || w.is_pinned);
        renderFilteredExhibition(exhibited);
    }
}

// 打开筛选弹窗
function openFilterModal() {
    renderCommonTags();
    openModal('filterModal');
}

// 关闭筛选弹窗
function closeFilterModal() {
    closeModal(document.getElementById('filterModal'));
}

// 渲染常用标签
function renderCommonTags() {
    const container = document.getElementById('filterTagsList');
    const allTags = works.flatMap(w => w.tags || []);
    const tagCounts = {};
    allTags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });

    const commonTags = Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag]) => tag);

    container.innerHTML = commonTags.map(tag => `
        <button class="filter-tag-btn" onclick="applyQuickFilter('标签', '${escapeHtml(tag)}')">
            #${escapeHtml(tag)}
        </button>
    `).join('');
}

// 快速筛选
function applyQuickFilter(type, value) {
    if (type === '分类') {
        addSearchTag(value, 'category');
        closeFilterModal();
    } else if (type === '标签') {
        addSearchTag(value, 'tag');
        closeFilterModal();
    } else if (type === '日期') {
        handleTimeFilter(value);
    }
}

// 时间筛选处理
function handleTimeFilter(value) {
    const now = new Date();
    let filtered = [];

    if (value === '本月') {
        filtered = works.filter(work => {
            const date = new Date(work.publish_date || work.created_at);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
        addSearchTag(`日期: ${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, 'date');
    } else if (value === '近三月') {
        filtered = works.filter(work => {
            const date = new Date(work.publish_date || work.created_at);
            const threeMonthsAgo = new Date(now.setMonth(now.getMonth() - 3));
            return date >= threeMonthsAgo;
        });
        addSearchTag('近三个月', 'tag');
    } else if (value === '今年') {
        filtered = works.filter(work => {
            const date = new Date(work.publish_date || work.created_at);
            return date.getFullYear() === now.getFullYear();
        });
        addSearchTag(`今年 ${now.getFullYear()}`, 'tag');
    }

    closeFilterModal();
    renderFilteredTimeline(filtered);
}

// 清除所有筛选
function clearAllFilters() {
    searchTags = [];
    renderSearchTags();
    document.getElementById('searchInput').value = '';
    updateClearSearchButton();
    closeFilterModal();
    renderCurrentPage();
}

function renderFilteredTimeline(filteredWorks) {
    const container = document.getElementById('timelineContainer');

    if (filteredWorks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-search"></i></div>
                <p class="empty-text">未找到匹配的作品</p>
            </div>
        `;
        return;
    }

    // 复用 renderTimeline 的逻辑，使用横向布局
    const sortedWorks = [...filteredWorks].sort((a, b) => {
        const dateA = a.publish_date || a.created_at;
        const dateB = b.publish_date || b.created_at;
        return new Date(dateA) - new Date(dateB);
    });

    container.innerHTML = `
        <div class="horizontal-timeline">
            ${sortedWorks.map(work => `
                <div class="timeline-item-horizontal" onclick="showDetailModal('${work.id}')">
                    <div class="timeline-dot"></div>
                    <div class="timeline-card">
                        ${work.cover ? `
                            <div class="timeline-cover">
                                <img src="${work.cover}" alt="${escapeHtml(work.title)}">
                            </div>
                        ` : ''}
                        <div class="timeline-date">
                            <i class="fas fa-clock"></i>
                            ${formatDate(work.publish_date || work.created_at)}
                        </div>
                        <h4 class="timeline-title">${escapeHtml(work.title)}</h4>
                        ${work.summary ? `<div class="timeline-preview">${escapeHtml(work.summary)}</div>` : ''}
                        <div class="timeline-meta">
                            <span class="timeline-category"><i class="fas fa-folder"></i> ${escapeHtml(work.main_category)}</span>
                            <span class="timeline-category"><i class="fas fa-book"></i> ${escapeHtml(work.genre)}</span>
                            <div class="timeline-tags">
                                ${work.tags.map(tag => `<span class="timeline-tag" onclick="event.stopPropagation(); addSearchTag('${escapeHtml(tag)}', 'tag')">#${escapeHtml(tag)}</span>`).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function renderFilteredExhibition(filteredWorks) {
    const container = document.getElementById('exhibitionContainer');
    
    if (filteredWorks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-search"></i></div>
                <p class="empty-text">未找到匹配的展品</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredWorks.map(work => `
        <div class="exhibit-card" onclick="showDetailModal('${work.id}')">
            ${work.is_pinned ? `
                <div class="exhibit-badge">
                    <i class="fas fa-thumbtack"></i> 置顶
                </div>
            ` : work.is_starred ? `
                <div class="exhibit-badge">
                    <i class="fas fa-star"></i> 收藏
                </div>
            ` : ''}
            ${work.cover ? `
                <div class="exhibit-cover">
                    <img src="${work.cover}" alt="${escapeHtml(work.title)}">
                </div>
            ` : ''}
            <div class="exhibit-content">
                <h4 class="exhibit-title">${escapeHtml(work.title)}</h4>
                <p class="exhibit-preview">${escapeHtml(work.summary || work.content.substring(0, 100) + '...')}</p>
                <div class="exhibit-meta">
                    <span><i class="fas fa-clock"></i> ${formatDate(work.publish_date || work.created_at)}</span>
                    <span><i class="fas fa-folder"></i> ${escapeHtml(work.genre)}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function filterByCategory(category) {
    // 更新 URL hash 触发路由切换
    window.location.hash = 'timeline';
    // 延迟执行以确保 hash change 事件完成
    setTimeout(() => {
        addSearchTag(category, 'category');
    }, 0);
}

// === 工具函数 ===
function showLoading() {
    document.getElementById('loadingOverlay').classList.add('show');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('show');
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function groupByDate(docs) {
    const grouped = {};
    docs.forEach(doc => {
        const date = (doc.publish_date || doc.created_at).split('T')[0];
        if (!grouped[date]) {
            grouped[date] = [];
        }
        grouped[date].push(doc);
    });
    return grouped;
}

function formatDateTime(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// === 数据看板功能 ===
function switchDashboardView(view) {
    currentDashboardView = view;

    // 更新标签状态
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.view === view) {
            tab.classList.add('active');
        }
    });

    renderDashboard();
}

function renderDashboard() {
    const container = document.getElementById('dashboardContent');

    switch (currentDashboardView) {
        case 'calendar':
            renderCalendarView(container);
            break;
        case 'rhythm':
            renderRhythmView(container);
            break;
        case 'ip':
            renderIPView(container);
            break;
        case 'category':
            renderCategoryView(container);
            break;
        case 'timetravel':
            renderTimetravelView(container);
            break;
    }
}

// 创作日历视图
function renderCalendarView(container) {
    container.innerHTML = `
        <div class="calendar-view">
            <div class="calendar-header">
                <h2 class="calendar-title">年度视图</h2>
                <div class="zoom-controls">
                    <button class="zoom-btn" onclick="adjustCalendarZoom(-1)" title="缩小">
                        <i class="fas fa-search-minus"></i>
                    </button>
                    <span class="zoom-level">${getZoomLabel(currentCalendarZoom)}</span>
                    <button class="zoom-btn" onclick="adjustCalendarZoom(1)" title="放大">
                        <i class="fas fa-search-plus"></i>
                    </button>
                </div>
            </div>
            <div id="calendarContent"></div>
        </div>
    `;

    renderCalendarByZoom();
}

// 根据当前缩放级别渲染日历
function renderCalendarByZoom() {
    const container = document.getElementById('calendarContent');
    if (!container) return;

    const years = getYearlyData();

    if (!years || years.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-calendar-alt"></i></div>
                <p class="empty-text">暂无数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = years.map(year => `
        <div class="calendar-year-block" data-zoom="${currentCalendarZoom}">
            <div class="calendar-year-header">
                <h3 class="calendar-year-title">${year.year}</h3>
            </div>
            <div class="calendar-grid">
                ${year.months ? year.months.map(month => `
                    <div class="calendar-month-full" onclick="showMonthWorks('${year.year}-${String(month.index + 1).padStart(2, '0')}')">
                        <div class="calendar-month-header">
                            <p class="calendar-month-name">${month.name}</p>
                        </div>
                        <div class="calendar-month-body">
                            ${renderMonthWorks(year.year, month.index, currentCalendarZoom)}
                        </div>
                    </div>
                `).join('') : ''}
            </div>
        </div>
    `).join('');
}

// 年度视图
function renderYearlyCalendar(container) {
    const years = getYearlyData();

    if (!years || years.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-calendar-alt"></i></div>
                <p class="empty-text">暂无数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = years.map(year => `
        <div class="calendar-year-block">
            <div class="calendar-year-header">
                <h3 class="calendar-year-title">${year.year}</h3>
            </div>
            <div class="calendar-grid">
                ${year.quarters ? year.quarters.map(quarter => `
                    <div class="calendar-quarter-cell" onclick="showQuarterWorks('${year.year}', ${quarter.index})">
                        <p class="calendar-quarter-name">${quarter.name}</p>
                        <div class="calendar-density">
                            ${renderDensityDots(quarter.count || 0)}
                        </div>
                        <span class="calendar-count">${quarter.count || 0}</span>
                    </div>
                `).join('') : ''}
            </div>
        </div>
    `).join('');
}

// 季度视图
function renderQuarterlyCalendar(container) {
    const quarters = getQuarterlyData();

    if (!quarters || quarters.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-calendar-alt"></i></div>
                <p class="empty-text">暂无数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = quarters.map(quarter => `
        <div class="calendar-quarter">
            <div class="calendar-quarter-header">
                <h3 class="calendar-quarter-title">${quarter.name}</h3>
                <p class="calendar-quarter-year">${quarter.year}</p>
            </div>
            <div class="calendar-grid">
                ${quarter.months ? quarter.months.map(month => `
                    <div class="calendar-month" onclick="showMonthWorks('${quarter.year}-${String(month.index + 1).padStart(2, '0')}')">
                        <p class="calendar-month-name">${month.name}</p>
                        <div class="calendar-density">
                            ${renderDensityDots(month.count || 0)}
                        </div>
                        <span class="calendar-count">${month.count || 0}</span>
                    </div>
                `).join('') : ''}
            </div>
        </div>
    `).join('');
}

// 月度视图
function renderMonthlyCalendar(container) {
    const years = getYearlyData();

    if (!years || years.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-calendar-alt"></i></div>
                <p class="empty-text">暂无数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = years.map(year => `
        <div class="calendar-year-block">
            <div class="calendar-year-header">
                <h3 class="calendar-year-title">${year.year}</h3>
            </div>
            <div class="calendar-grid">
                ${year.months ? year.months.map(month => `
                    <div class="calendar-month-full" onclick="showMonthWorks('${year.year}-${String(month.index + 1).padStart(2, '0')}')">
                        <div class="calendar-month-header">
                            <p class="calendar-month-name">${month.name}</p>
                        </div>
                        <div class="calendar-month-body">
                            ${renderMonthWorks(year.year, month.index)}
                        </div>
                    </div>
                `).join('') : ''}
            </div>
        </div>
    `).join('');
}

// 渲染月度作品列表
function renderMonthWorks(year, monthIndex, zoomLevel = 1) {
    const monthWorks = works.filter(work => {
        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return false;

        return date.getFullYear() === year && date.getMonth() === monthIndex;
    });

    if (monthWorks.length === 0) {
        return '';
    }

    return monthWorks.map(work => {
        const date = new Date(work.publish_date || work.created_at);
        let contentHtml = '';

        // 根据缩放级别显示不同内容
        switch (zoomLevel) {
            case 1: // 紧凑模式：只显示日期和标题
                contentHtml = `
                    <span class="work-date">${date.toLocaleDateString('zh-CN', { day: 'numeric', month: 'short' })}</span>
                    <span class="work-title">${work.title}</span>
                `;
                break;
            case 2: // 标准模式：显示日期、标题和简要标签
                contentHtml = `
                    <div class="work-date">${date.toLocaleDateString('zh-CN', { day: 'numeric', month: 'short' })}</div>
                    <div class="work-title">${work.title}</div>
                    <div class="work-tags-mini">
                        ${work.tags && work.tags.length > 0 ? work.tags.slice(0, 2).map(tag => `<span class="work-tag-mini">${tag}</span>`).join('') : ''}
                    </div>
                `;
                break;
            case 3: // 详细模式：显示完整信息
                contentHtml = `
                    <div class="work-date">${date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                    <div class="work-title">${work.title}</div>
                    <div class="work-summary">${work.summary || ''}</div>
                    <div class="work-tags-mini">
                        ${work.tags && work.tags.length > 0 ? work.tags.map(tag => `<span class="work-tag-mini">${tag}</span>`).join('') : ''}
                    </div>
                `;
                break;
            default:
                contentHtml = `
                    <span class="work-date">${date.toLocaleDateString('zh-CN', { day: 'numeric', month: 'short' })}</span>
                    <span class="work-title">${work.title}</span>
                `;
        }

        return `
            <div class="calendar-work-item" onclick="showDetailModal('${work.id}')" data-zoom="${zoomLevel}">
                ${contentHtml}
            </div>
        `;
    }).join('');
}

function renderDensityDots(count) {
    if (count === 0) return '';
    const level = count <= 2 ? 'low' : count <= 4 ? 'medium' : 'high';
    return Array(Math.min(count, 6)).fill('<span class="density-dot"></span>').join('');
}

function getQuarterlyData() {
    const currentYear = new Date().getFullYear();
    const years = {};

    works.forEach(work => {
        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const year = date.getFullYear();
        const month = date.getMonth();
        const quarterIndex = Math.floor(month / 3);

        if (!years[year]) {
            years[year] = [
                { name: 'Q1', months: [{ name: '1月', index: 0, count: 0 }, { name: '2月', index: 1, count: 0 }, { name: '3月', index: 2, count: 0 }] },
                { name: 'Q2', months: [{ name: '4月', index: 3, count: 0 }, { name: '5月', index: 4, count: 0 }, { name: '6月', index: 5, count: 0 }] },
                { name: 'Q3', months: [{ name: '7月', index: 6, count: 0 }, { name: '8月', index: 7, count: 0 }, { name: '9月', index: 8, count: 0 }] },
                { name: 'Q4', months: [{ name: '10月', index: 9, count: 0 }, { name: '11月', index: 10, count: 0 }, { name: '12月', index: 11, count: 0 }] }
            ];
        }

        // 确保季度和月份索引有效
        if (years[year] && years[year][quarterIndex] && years[year][quarterIndex].months) {
            years[year][quarterIndex].months[month % 3].count++;
        }
    });

    const result = Object.entries(years)
        .sort(([a], [b]) => b - a)
        .slice(0, 1)
        .map(([year, quarters]) => ({
            year,
            quarters
        }))[0];

    return result ? result.quarters : [];
}

// 获取年度数据
function getYearlyData() {
    const years = {};

    works.forEach(work => {
        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const year = date.getFullYear();
        const month = date.getMonth();

        if (!years[year]) {
            years[year] = {
                year,
                count: 0,
                quarters: [
                    { name: 'Q1', count: 0 },
                    { name: 'Q2', count: 0 },
                    { name: 'Q3', count: 0 },
                    { name: 'Q4', count: 0 }
                ],
                months: Array.from({ length: 12 }, (_, i) => ({
                    name: `${i + 1}月`,
                    index: i,
                    count: 0
                }))
            };
        }

        years[year].count++;
        const quarterIndex = Math.floor(month / 3);

        // 确保索引有效
        if (years[year].quarters[quarterIndex]) {
            years[year].quarters[quarterIndex].count++;
        }
        if (years[year].months[month]) {
            years[year].months[month].count++;
        }
    });

    return Object.values(years).sort((a, b) => b.year - a.year);
}

// 设置日历时间尺度
// 调整日历缩放级别
function adjustCalendarZoom(delta) {
    currentCalendarZoom = Math.max(1, Math.min(3, currentCalendarZoom + delta));
    renderCalendarByZoom();
    updateZoomControls();
}

// 获取缩放级别标签
function getZoomLabel(zoom) {
    const labels = {
        1: '紧凑',
        2: '标准',
        3: '详细'
    };
    return labels[zoom] || '标准';
}

// 更新缩放控件显示
function updateZoomControls() {
    const zoomLevelSpan = document.querySelector('.zoom-level');
    if (zoomLevelSpan) {
        zoomLevelSpan.textContent = getZoomLabel(currentCalendarZoom);
    }
}

// 设置创作节奏时间尺度
function setRhythmScale(scale) {
    currentRhythmScale = scale;
    renderRhythmByScale();
    updateTimeScaleButtons('rhythm', scale);
    closeTimeScaleDropdown('rhythm');
}

// 设置IP脉络时间尺度
function setIPScale(scale) {
    currentIPScale = scale;
    renderIPByScale();
    updateTimeScaleButtons('ip', scale);
    closeTimeScaleDropdown('ip');
}

// 切换时间尺度下拉菜单
function toggleTimeScaleDropdown(view) {
    const dropdown = document.getElementById(`${view}TimeScaleDropdown`);
    if (!dropdown) return;

    dropdown.classList.toggle('expanded');
}

// 关闭时间尺度下拉菜单
function closeTimeScaleDropdown(view) {
    const dropdown = document.getElementById(`${view}TimeScaleDropdown`);
    if (!dropdown) return;

    dropdown.classList.remove('expanded');
}

// 更新时间尺度按钮状态
function updateTimeScaleButtons(view, scale) {
    // 更新下拉菜单项的激活状态
    document.querySelectorAll(`#${view}TimeScaleMenu .time-scale-item`).forEach(item => {
        item.classList.remove('active');
    });

    // 更新触发器显示的文本
    const trigger = document.querySelector(`#${view}TimeScaleDropdown .time-scale-trigger span:last-of-type`);
    if (trigger) {
        trigger.textContent = `${getScaleLabel(scale)}视图`;
    }

    // 更新菜单项激活状态
    const items = document.querySelectorAll(`#${view}TimeScaleMenu .time-scale-item`);
    items.forEach(item => {
        if (item.querySelector('span').textContent.includes(getScaleLabel(scale))) {
            item.classList.add('active');
        }
    });
}

// 获取时间尺度标签
function getScaleLabel(scale) {
    const labels = {
        'year': '年',
        'quarter': '季度',
        'month': '月'
    };
    return labels[scale] || '季度';
}

// 导出时间尺度设置函数到全局
window.setRhythmScale = setRhythmScale;
window.setIPScale = setIPScale;
window.toggleTimeScaleDropdown = toggleTimeScaleDropdown;
window.adjustCalendarZoom = adjustCalendarZoom;

// 创作节奏分析
function renderRhythmView(container) {
    container.innerHTML = `
        <div class="rhythm-view">
            <div id="rhythmContent"></div>
            <div class="time-scale-dropdown" id="rhythmTimeScaleDropdown">
                <div class="time-scale-trigger" onclick="toggleTimeScaleDropdown('rhythm')" title="切换时间尺度">
                    <i class="fas fa-chart-line"></i>
                    <span>${getScaleLabel(currentRhythmScale)}视图</span>
                    <i class="fas fa-chevron-down"></i>
                </div>
                <div class="time-scale-menu" id="rhythmTimeScaleMenu">
                    <div class="time-scale-item ${currentRhythmScale === 'year' ? 'active' : ''}" onclick="setRhythmScale('year')">
                        <i class="fas fa-calendar"></i>
                        <span>年度视图</span>
                    </div>
                    <div class="time-scale-item ${currentRhythmScale === 'quarter' ? 'active' : ''}" onclick="setRhythmScale('quarter')">
                        <i class="fas fa-calendar-week"></i>
                        <span>季度视图</span>
                    </div>
                    <div class="time-scale-item ${currentRhythmScale === 'month' ? 'active' : ''}" onclick="setRhythmScale('month')">
                        <i class="fas fa-calendar-day"></i>
                        <span>月度视图</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    renderRhythmByScale();
}

// 根据当前时间尺度渲染节奏视图
function renderRhythmByScale() {
    const container = document.getElementById('rhythmContent');
    if (!container) return;

    switch (currentRhythmScale) {
        case 'year':
            renderYearlyRhythm(container);
            break;
        case 'quarter':
            renderQuarterlyRhythm(container);
            break;
        case 'month':
            renderMonthlyRhythm(container);
            break;
    }
}

// 年度节奏视图
function renderYearlyRhythm(container) {
    const years = getYearlyRhythmData();
    const maxHeight = years.length > 0 ? Math.max(...years.map(y => y.count)) : 0;

    container.innerHTML = `
        <div class="rhythm-stats">
            <h3 style="margin-bottom: 1.5rem; font-family: var(--font-display); color: var(--color-primary);">创作节奏分析（年度）</h3>
            <div class="rhythm-chart-container">
                ${years.map(year => {
                    const heightPercent = maxHeight > 0 ? (year.count / maxHeight) * 200 : 0;
                    return `
                        <div class="rhythm-bar">
                            <div class="rhythm-bar-chart ${getYearColorClass(year.year)}" style="height: ${heightPercent}px;">
                                <div class="rhythm-bar-height"></div>
                            </div>
                            <p class="rhythm-bar-label">${year.year}</p>
                            <p class="rhythm-bar-value">${year.count}</p>
                        </div>
                    `;
                }).join('')}
            </div>
            <div class="rhythm-summary">
                <div class="summary-card">
                    <div class="summary-value">${works.length}</div>
                    <div class="summary-label">总作品数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${getTotalWordCount()}</div>
                    <div class="summary-label">总字数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${years.length}</div>
                    <div class="summary-label">活跃年份</div>
                </div>
            </div>
        </div>
    `;
}

// 季度节奏视图（原函数内容）
function renderQuarterlyRhythm(container) {
    const quarters = getQuarterlyStats();
    const maxHeight = quarters.length > 0 ? Math.max(...quarters.map(q => q.count)) : 0;

    container.innerHTML = `
        <div class="rhythm-stats">
            <h3 style="margin-bottom: 1.5rem; font-family: var(--font-display); color: var(--color-primary);">创作节奏分析（季度）</h3>
            <div class="rhythm-chart-container">
                ${quarters.map(quarter => {
                    const heightPercent = maxHeight > 0 ? (quarter.count / maxHeight) * 200 : 0;
                    return `
                        <div class="rhythm-bar">
                            <div class="rhythm-bar-chart ${getQuarterColorClass(quarter.index)}" style="height: ${heightPercent}px;">
                                <div class="rhythm-bar-height"></div>
                            </div>
                            <p class="rhythm-bar-label">${quarter.name}</p>
                            <p class="rhythm-bar-value">${quarter.count}</p>
                        </div>
                    `;
                }).join('')}
            </div>

            <div class="rhythm-summary">
                <div class="summary-card">
                    <div class="summary-value">${works.length}</div>
                    <div class="summary-label">总作品数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${getTotalWordCount()}</div>
                    <div class="summary-label">总字数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${getActiveQuarters()}</div>
                    <div class="summary-label">活跃季度</div>
                </div>
            </div>
        </div>
    `;
}

// 月度节奏视图
function renderMonthlyRhythm(container) {
    const months = getMonthlyRhythmData();
    const maxHeight = months.length > 0 ? Math.max(...months.map(m => m.count)) : 0;

    container.innerHTML = `
        <div class="rhythm-stats">
            <h3 style="margin-bottom: 1.5rem; font-family: var(--font-display); color: var(--color-primary);">创作节奏分析（月度）</h3>
            <div class="rhythm-chart-container rhythm-chart-monthly">
                ${months.map(month => {
                    const heightPercent = maxHeight > 0 ? (month.count / maxHeight) * 200 : 0;
                    return `
                        <div class="rhythm-bar rhythm-bar-month">
                            <div class="rhythm-bar-chart ${getMonthColorClass(month.index)}" style="height: ${heightPercent}px;">
                                <div class="rhythm-bar-height"></div>
                            </div>
                            <p class="rhythm-bar-label">${month.name}</p>
                            <p class="rhythm-bar-value">${month.count}</p>
                        </div>
                    `;
                }).join('')}
            </div>
            <div class="rhythm-summary">
                <div class="summary-card">
                    <div class="summary-value">${works.length}</div>
                    <div class="summary-label">总作品数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${getTotalWordCount()}</div>
                    <div class="summary-label">总字数</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${months.filter(m => m.count > 0).length}</div>
                    <div class="summary-label">活跃月份</div>
                </div>
            </div>
        </div>
    `;
}

// 获取年度节奏数据
function getYearlyRhythmData() {
    const years = {};
    works.forEach(work => {
        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const year = date.getFullYear();

        if (!years[year]) {
            years[year] = { year, count: 0 };
        }
        years[year].count++;
    });

    return Object.values(years).sort((a, b) => b.year - a.year);
}

// 获取月度节奏数据
function getMonthlyRhythmData() {
    const currentYear = new Date().getFullYear();
    const months = Array.from({ length: 12 }, (_, i) => ({
        name: `${i + 1}月`,
        index: i,
        count: 0
    }));

    works.forEach(work => {
        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        if (date.getFullYear() === currentYear) {
            const month = date.getMonth();
            if (months[month]) {
                months[month].count++;
            }
        }
    });

    return months;
}

// 获取年份颜色类
function getYearColorClass(year) {
    const colors = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5'];
    return colors[year % colors.length];
}

// 获取月份颜色类
function getMonthColorClass(monthIndex) {
    const colors = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5'];
    return colors[monthIndex % colors.length];
}

function getQuarterlyStats() {
    const stats = [];

    for (let i = 0; i < 4; i++) {
        const startMonth = i * 3;
        const endMonth = (i + 1) * 3;

        const quarterWorks = works.filter(work => {
            const date = new Date(work.publish_date || work.created_at);

            // 检查日期是否有效
            if (isNaN(date.getTime())) return false;

            const month = date.getMonth();
            return month >= startMonth && month < endMonth;
        });

        const count = quarterWorks.length;
        const wordCount = quarterWorks.reduce((sum, w) => sum + (w.content?.length || 0), 0);

        stats.push({
            index: i,
            name: `Q${i + 1}`,
            count,
            wordCount
        });
    }

    return stats;
}

function getQuarterColorClass(index) {
    const colors = ['primary', 'secondary', 'accent', 'primary'];
    return colors[index % colors.length];
}

function getTotalWordCount() {
    return works.reduce((sum, w) => sum + (w.content?.length || 0), 0);
}

function getActiveQuarters() {
    return getQuarterlyStats().filter(q => q.count > 0).length;
}

// IP脉络视图
function renderIPView(container) {
    container.innerHTML = `
        <div class="ip-view">
            <div id="ipContent"></div>
            <div class="time-scale-dropdown" id="ipTimeScaleDropdown">
                <div class="time-scale-trigger" onclick="toggleTimeScaleDropdown('ip')" title="切换时间尺度">
                    <i class="fas fa-project-diagram"></i>
                    <span>${getScaleLabel(currentIPScale)}视图</span>
                    <i class="fas fa-chevron-down"></i>
                </div>
                <div class="time-scale-menu" id="ipTimeScaleMenu">
                    <div class="time-scale-item ${currentIPScale === 'year' ? 'active' : ''}" onclick="setIPScale('year')">
                        <i class="fas fa-calendar"></i>
                        <span>年度视图</span>
                    </div>
                    <div class="time-scale-item ${currentIPScale === 'quarter' ? 'active' : ''}" onclick="setIPScale('quarter')">
                        <i class="fas fa-calendar-week"></i>
                        <span>季度视图</span>
                    </div>
                    <div class="time-scale-item ${currentIPScale === 'month' ? 'active' : ''}" onclick="setIPScale('month')">
                        <i class="fas fa-calendar-day"></i>
                        <span>月度视图</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    renderIPByScale();
}

// 根据当前时间尺度渲染IP视图
function renderIPByScale() {
    const container = document.getElementById('ipContent');
    if (!container) return;

    switch (currentIPScale) {
        case 'year':
            renderYearlyIP(container);
            break;
        case 'quarter':
            renderQuarterlyIP(container);
            break;
        case 'month':
            renderMonthlyIP(container);
            break;
    }
}

// 年度IP视图
function renderYearlyIP(container) {
    const ipGroups = getYearlyIPGroups();

    if (ipGroups.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-project-diagram"></i></div>
                <p class="empty-text">暂无IP数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="ip-timelines">
            ${ipGroups.map(ip => `
                <div class="ip-timeline">
                    <div class="ip-header">
                        <h3 class="ip-name">${escapeHtml(ip.name)}</h3>
                        <span class="ip-type">${ip.type}</span>
                    </div>
                    <div class="ip-progress">
                        ${ip.years.map(year => `
                            <div class="ip-quarter" onclick="showIPYearWorks('${ip.name}', '${year.year}')">
                                <p class="ip-quarter-label">${year.year}</p>
                                <div class="ip-quarter-works">
                                    ${year.workTitle ? `<div class="ip-quarter-work">${escapeHtml(year.workTitle)}</div>` : ''}
                                </div>
                                <div class="ip-quarter-count">${year.count}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// 季度IP视图（原函数内容）
function renderQuarterlyIP(container) {
    const ipGroups = getIPGroups();

    if (ipGroups.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-project-diagram"></i></div>
                <p class="empty-text">暂无IP数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="ip-timelines">
            ${ipGroups.map(ip => `
                <div class="ip-timeline">
                    <div class="ip-header">
                        <h3 class="ip-name">${escapeHtml(ip.name)}</h3>
                        <span class="ip-type">${ip.type}</span>
                    </div>
                    <div class="ip-progress">
                        ${ip.quarters.map(quarter => `
                            <div class="ip-quarter" onclick="showDetailModal('${quarter.workId}')">
                                <p class="ip-quarter-label">${quarter.name}</p>
                                <div class="ip-quarter-works">
                                    ${quarter.workTitle ? `<div class="ip-quarter-work">${escapeHtml(quarter.workTitle)}</div>` : ''}
                                </div>
                                <div class="ip-quarter-count">${quarter.count}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// 月度IP视图
function renderMonthlyIP(container) {
    const ipGroups = getMonthlyIPGroups();

    if (ipGroups.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-project-diagram"></i></div>
                <p class="empty-text">暂无IP数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="ip-timelines">
            ${ipGroups.map(ip => `
                <div class="ip-timeline">
                    <div class="ip-header">
                        <h3 class="ip-name">${escapeHtml(ip.name)}</h3>
                        <span class="ip-type">${ip.type}</span>
                    </div>
                    <div class="ip-progress ip-progress-monthly">
                        ${ip.months.map(month => `
                            <div class="ip-quarter ip-quarter-month" onclick="showIPMonthWorks('${ip.name}', '${month.year}-${String(month.index + 1).padStart(2, '0')}')">
                                <p class="ip-quarter-label">${month.year}-${String(month.index + 1).padStart(2, '0')}</p>
                                <div class="ip-quarter-works">
                                    ${month.workTitle ? `<div class="ip-quarter-work">${escapeHtml(month.workTitle)}</div>` : ''}
                                </div>
                                <div class="ip-quarter-count">${month.count}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function getIPGroups() {
    const ipMap = {};

    works.forEach(work => {
        if (!work.ip_name) return;

        const ipName = work.ip_name;
        if (!ipMap[ipName]) {
            ipMap[ipName] = {
                name: ipName,
                type: work.ip_type === '原创' ? '原创' : '同人',
                quarters: [
                    { name: 'Q1', count: 0, workTitle: '', workId: '' },
                    { name: 'Q2', count: 0, workTitle: '', workId: '' },
                    { name: 'Q3', count: 0, workTitle: '', workId: '' },
                    { name: 'Q4', count: 0, workTitle: '', workId: '' }
                ]
            };
        }

        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const month = date.getMonth();
        const quarterIndex = Math.floor(month / 3);

        if (ipMap[ipName].quarters[quarterIndex]) {
            ipMap[ipName].quarters[quarterIndex].count++;
            ipMap[ipName].quarters[quarterIndex].workTitle = work.title;
            ipMap[ipName].quarters[quarterIndex].workId = work.id;
        }
    });

    return Object.values(ipMap).sort((a, b) => {
        const aLast = a.quarters.findLast(q => q.count > 0);
        const bLast = b.quarters.findLast(q => q.count > 0);
        if (!aLast && !bLast) return 0;
        if (!aLast) return 1;
        if (!bLast) return -1;
        return 0;
    });
}

// 获取年度IP数据
function getYearlyIPGroups() {
    const ipMap = {};

    works.forEach(work => {
        if (!work.ip_name) return;

        const ipName = work.ip_name;
        if (!ipMap[ipName]) {
            ipMap[ipName] = {
                name: ipName,
                type: work.ip_type === '原创' ? '原创' : '同人',
                years: []
            };
        }

        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const year = date.getFullYear();
        let yearData = ipMap[ipName].years.find(y => y.year === year);

        if (!yearData) {
            yearData = { year, count: 0, workTitle: '', workId: '' };
            ipMap[ipName].years.push(yearData);
        }

        yearData.count++;
        yearData.workTitle = work.title;
        yearData.workId = work.id;
    });

    // 为每个IP补全所有年份
    const allYears = [...new Set(works.map(w => {
        const date = new Date(w.publish_date || w.created_at);
        return isNaN(date.getTime()) ? null : date.getFullYear();
    }).filter(year => year !== null))].sort();
    Object.values(ipMap).forEach(ip => {
        allYears.forEach(year => {
            if (!ip.years.find(y => y.year === year)) {
                ip.years.push({ year, count: 0, workTitle: '', workId: '' });
            }
        });
        ip.years.sort((a, b) => a.year - b.year);
    });

    return Object.values(ipMap).sort((a, b) => a.name.localeCompare(b.name));
}

// 获取月度IP数据
function getMonthlyIPGroups() {
    const ipMap = {};

    works.forEach(work => {
        if (!work.ip_name) return;

        const ipName = work.ip_name;
        if (!ipMap[ipName]) {
            ipMap[ipName] = {
                name: ipName,
                type: work.ip_type === '原创' ? '原创' : '同人',
                months: []
            };
        }

        const date = new Date(work.publish_date || work.created_at);

        // 检查日期是否有效
        if (isNaN(date.getTime())) return;

        const year = date.getFullYear();
        const month = date.getMonth();
        const monthKey = `${year}-${month}`;
        let monthData = ipMap[ipName].months.find(m => m.year === year && m.index === month);

        if (!monthData) {
            monthData = { year, index: month, count: 0, workTitle: '', workId: '' };
            ipMap[ipName].months.push(monthData);
        }

        monthData.count++;
        monthData.workTitle = work.title;
        monthData.workId = work.id;
    });

    return Object.values(ipMap).sort((a, b) => a.name.localeCompare(b.name));
}

// 分类分布图
function renderCategoryView(container) {
    const categoryData = getCategoryDistribution();

    container.innerHTML = `
        <div class="category-view">
            <div class="category-trend">
                <h3 style="margin-bottom: 1.5rem; font-family: var(--font-display); color: var(--color-primary);">分类分布趋势</h3>
                <div class="category-bars">
                    ${categoryData.map(cat => `
                        <div class="category-bar-group">
                            <h4 class="category-bar-group-title">${cat.name}</h4>
                            <div class="category-bar-container">
                                <span class="category-bar-label">${cat.name}</span>
                                <div class="category-bar">
                                    <div class="category-bar-fill ${cat.class}" style="width: ${cat.percent}%"></div>
                                    <span class="category-bar-value">${cat.count}</span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

function getCategoryDistribution() {
    const categories = {
        '工作文档': { count: 0, class: 'work' },
        '学习笔记': { count: 0, class: 'study' },
        '创作作品': { count: 0, class: 'create' }
    };

    works.forEach(work => {
        if (categories[work.main_category]) {
            categories[work.main_category].count++;
        }
    });

    const total = works.length || 1;
    return Object.entries(categories).map(([name, data]) => ({
        name,
        count: data.count,
        percent: total > 0 ? (data.count / total) * 100 : 0,
        class: data.class
    })).sort((a, b) => b.count - a.count);
}

// 时间穿越视图
function renderTimetravelView(container) {
    const worksByTimeTag = getWorksByTimeTag();

    if (worksByTimeTag.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-clock"></i></div>
                <p class="empty-text">暂无背景时间数据</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="timetravel-view">
            <div class="timetravel-header">
                <h2 class="timetravel-title">时间穿越</h2>
                <p class="timetravel-subtitle">按作品背景时间排列，穿越历史长河</p>
            </div>
            <div class="timetravel-river">
                ${worksByTimeTag.map((group, index) => `
                    <div class="timetravel-item">
                        <div class="timetravel-era">
                            <p class="timetravel-era-label">背景时间</p>
                            <p class="timetravel-era-value">${escapeHtml(group.timeTag || '未知')}</p>
                        </div>
                        ${group.works.map(work => `
                            <div class="timetravel-card" onclick="showDetailModal('${work.id}')">
                                <h4 class="timetravel-title">${escapeHtml(work.title)}</h4>
                                <p class="timetravel-meta">
                                    <i class="fas fa-folder"></i> ${work.main_category}
                                    <i class="fas fa-clock" style="margin-left: 1rem;"></i> ${formatDate(work.publish_date || work.created_at)}
                                </p>
                                <p class="timetravel-preview">${escapeHtml(work.summary || '暂无简介')}</p>
                            </div>
                        `).join('')}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function getWorksByTimeTag() {
    const timeGroups = {};

    works.forEach(work => {
        if (!work.is_fictional || !work.time_tag) return;

        const timeTag = work.time_tag;
        if (!timeGroups[timeTag]) {
            timeGroups[timeTag] = {
                timeTag,
                works: []
            };
        }

        timeGroups[timeTag].works.push(work);
    });

    return Object.values(timeGroups).sort((a, b) => {
        // 尝试解析时间标签排序
        const aDate = parseTimeTag(a.timeTag);
        const bDate = parseTimeTag(b.timeTag);
        if (aDate && bDate) {
            return aDate - bDate;
        }
        return a.timeTag.localeCompare(b.timeTag);
    });
}

function parseTimeTag(tag) {
    if (!tag) return null;

    // 尝试解析各种时间格式
    const patterns = [
        /^(\d{4})$/,
        /^(\d{4})-Q(\d)$/,
        /^(\d{4})-(\d{2})$/,
        /^(\d+)年(\d+)季度?$/,
        /^第(\d+)季/,
        /^(\d+)年$/
    ];

    for (const pattern of patterns) {
        const match = tag.match(pattern);
        if (match) {
            const year = parseInt(match[1]);
            const quarter = match[2] ? parseInt(match[2]) - 1 : 0;
            return new Date(year, quarter);
        }
    }

    return null;
}

function showMonthWorks(yearMonth) {
    // 更新 URL hash 触发路由切换
    window.location.hash = 'timeline';
    // 延迟执行以确保 hash change 事件完成
    setTimeout(() => {
        addSearchTag(`日期: ${yearMonth}`, 'date');
    }, 0);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function saveWorksToStorage() {
    localStorage.setItem(STORAGE_KEY_WORKS, JSON.stringify(works));
}

function saveChroniclesToStorage() {
    localStorage.setItem(STORAGE_KEY_CHRONICLES, JSON.stringify(chronicles));
}

// 显示IP年度作品
function showIPYearWorks(ipName, year) {
    window.location.hash = 'timeline';
    setTimeout(() => {
        addSearchTag(`IP: ${ipName}`, 'ip');
        addSearchTag(`日期: ${year}`, 'date');
    }, 0);
}

// 显示IP月度作品
function showIPMonthWorks(ipName, yearMonth) {
    window.location.hash = 'timeline';
    setTimeout(() => {
        addSearchTag(`IP: ${ipName}`, 'ip');
        addSearchTag(`日期: ${yearMonth}`, 'date');
    }, 0);
}

// === 全局函数暴露 ===
window.showDetailModal = showDetailModal;
window.selectRelatedWork = selectRelatedWork;
window.removeRelatedWork = removeRelatedWork;
window.removeSimpleTimelineEvent = removeSimpleTimelineEvent;
window.filterByCategory = filterByCategory;
window.openChronicleDetail = openChronicleDetail;
window.closeChronicleDetailModal = closeChronicleDetailModal;
window.openChronicleModal = openChronicleModal;
window.switchDashboardView = switchDashboardView;
window.showMonthWorks = showMonthWorks;
window.showIPYearWorks = showIPYearWorks;
window.showIPMonthWorks = showIPMonthWorks;
window.addSearchTag = addSearchTag;
window.removeSearchTag = removeSearchTag;
window.toggleCategoryFolder = toggleCategoryFolder;
window.applyQuickFilter = applyQuickFilter;
window.clearAllFilters = clearAllFilters;
window.clearSearchInput = clearSearchInput;

// === 智能导入模块 ===

// 导入状态
let importData = {
    url: '',
    content: '',
    extractedInfo: null
};

// 打开智能导入弹窗
function openImportModal() {
    document.getElementById('importModal').classList.add('show');
    checkApiKeyAndShowWarning();
    updateImportStep(1);
    clearImportForm();
}

// 关闭智能导入弹窗
function closeImportModal() {
    document.getElementById('importModal').classList.remove('show');
}

// 检查API Key并显示警告
function checkApiKeyAndShowWarning() {
    const warning = document.getElementById('aiConfigWarning');
    const apiKey = document.getElementById('aiApiKey')?.value?.trim();

    if (!apiKey) {
        warning.classList.remove('hidden');
    } else {
        warning.classList.add('hidden');
    }
}

// 滚动到AI配置区域
function scrollToAiConfig() {
    const configSection = document.querySelector('.import-config');
    if (configSection) {
        configSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.getElementById('aiApiKey').focus();
    }
}

// 更新导入步骤指示器
function updateImportStep(step) {
    const steps = document.querySelectorAll('.import-step-item[id^="importStepIndicator"]');
    steps.forEach((stepItem, index) => {
        if (index + 1 === step) {
            stepItem.classList.add('current');
        } else {
            stepItem.classList.remove('current');
        }
    });
}

// 清空导入表单
function clearImportForm() {
    document.getElementById('importUrl').value = '';
    document.getElementById('importContent').value = '';
    document.getElementById('importError').classList.add('hidden');
    importData = { url: '', content: '', extractedInfo: null };

    // 重置步骤状态
    document.getElementById('importStep1').classList.remove('hidden');
    document.getElementById('importStep2').classList.add('hidden');
    updateImportStep(1);
}

// 分析链接
async function analyzeUrl() {
    const url = document.getElementById('importUrl').value.trim();
    if (!url) {
        showToast('请输入链接');
        return;
    }

    // 检查API Key
    const apiKey = document.getElementById('aiApiKey')?.value?.trim();
    if (!apiKey) {
        showToast('请先配置AI API Key');
        scrollToAiConfig();
        return;
    }

    const btn = document.getElementById('btnAnalyzeUrl');
    btn.classList.add('loading');
    btn.disabled = true;
    hideImportError();

    try {
        // 尝试获取网页内容
        const content = await fetchWebContent(url);
        if (content && content.length > 0) {
            importData.url = url;
            importData.content = content;
            await analyzeContentWithAI(content);
        } else {
            showImportError('无法获取网页内容，建议：\n\n1. 直接复制粘贴文章内容到"粘贴内容"区域\n2. 尝试其他平台的链接（如知乎、豆瓣等）');
        }
    } catch (error) {
        console.error('分析链接失败:', error);
        showImportError('获取网页内容失败：' + error.message + '\n\n建议直接复制粘贴文章内容到下方文本框，这样可以避免CORS限制。');
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
    }
}

// 获取网页内容（通过API代理）
async function fetchWebContent(url) {
    showLoading();
    try {
        // 尝试使用多个代理服务
        const proxies = [
            'https://api.allorigins.win/get?url=',
            'https://api.codetabs.com/v1/proxy?quest=',
            'https://corsproxy.io/?'
        ];

        for (const proxy of proxies) {
            try {
                const response = await fetch(proxy + encodeURIComponent(url));
                const data = await response.json();
                if (data && data.contents) {
                    hideLoading();
                    return data.contents;
                }
            } catch (error) {
                console.log(`代理 ${proxy} 失败，尝试下一个...`);
                continue;
            }
        }

        hideLoading();
        throw new Error('无法通过代理获取网页内容');
    } catch (error) {
        hideLoading();
        console.error('获取网页内容失败:', error);
        throw new Error('获取网页内容失败，可能是CORS限制或网络问题。建议直接复制粘贴文章内容。');
    }
}

// 分析内容
async function analyzeContent() {
    const content = document.getElementById('importContent').value.trim();
    if (!content) {
        showToast('请输入内容');
        return;
    }

    // 检查API Key
    const apiKey = document.getElementById('aiApiKey')?.value?.trim();
    if (!apiKey) {
        showToast('请先配置AI API Key');
        scrollToAiConfig();
        return;
    }

    const btn = document.getElementById('btnAnalyzeContent');
    btn.classList.add('loading');
    btn.disabled = true;
    hideImportError();

    try {
        importData.content = content;
        await analyzeContentWithAI(content);
    } catch (error) {
        console.error('分析内容失败:', error);
        showImportError('分析失败: ' + error.message);
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
    }
}

// 使用AI分析内容
async function analyzeContentWithAI(content) {
    const aiProvider = document.getElementById('aiProvider').value;
    const apiKey = document.getElementById('aiApiKey').value;
    const generateSummary = document.getElementById('generateSummary').checked;

    if (!apiKey) {
        showImportError('请配置AI API Key');
        return;
    }

    showLoading();

    try {
        let extractedInfo;
        switch (aiProvider) {
            case 'openai':
                extractedInfo = await analyzeWithOpenAI(content, apiKey, generateSummary);
                break;
            case 'claude':
                extractedInfo = await analyzeWithClaude(content, apiKey, generateSummary);
                break;
            case 'tencent':
                extractedInfo = await analyzeWithTencent(content, apiKey, generateSummary);
                break;
            case 'deepseek':
                extractedInfo = await analyzeWithDeepSeek(content, apiKey, generateSummary);
                break;
        }

        importData.extractedInfo = extractedInfo;
        showImportPreview(extractedInfo);
        updateImportStep(3); // 进入确认步骤
    } catch (error) {
        console.error('AI分析失败:', error);
        showImportError('AI分析失败: ' + error.message);
    } finally {
        hideLoading();
    }
}

// 使用OpenAI分析
async function analyzeWithOpenAI(content, apiKey, generateSummary) {
    const prompt = buildAnalysisPrompt(content, generateSummary);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: '你是一个专业的文档分析助手，帮助用户提取和整理文档信息。' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.3
        })
    });

    const data = await response.json();
    if (data.error) {
        throw new Error(data.error.message);
    }

    return parseAIResponse(data.choices[0].message.content);
}

// 使用Claude分析
async function analyzeWithClaude(content, apiKey, generateSummary) {
    const prompt = buildAnalysisPrompt(content, generateSummary);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 4096,
            messages: [
                { role: 'user', content: prompt }
            ]
        })
    });

    const data = await response.json();
    if (data.error) {
        throw new Error(data.error.message);
    }

    return parseAIResponse(data.content[0].text);
}

// 使用腾讯混元分析
async function analyzeWithTencent(content, apiKey, generateSummary) {
    // 这里需要根据腾讯云的API文档实现
    // 由于API可能需要特殊配置，这里提供一个框架
    throw new Error('腾讯混元API需要额外配置，请使用其他AI服务');
}

// 使用DeepSeek分析
async function analyzeWithDeepSeek(content, apiKey, generateSummary) {
    const prompt = buildAnalysisPrompt(content, generateSummary);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
                { role: 'system', content: '你是一个专业的文档分析助手，帮助用户提取和整理文档信息。' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.3
        })
    });

    const data = await response.json();
    if (data.error) {
        throw new Error(data.error.message);
    }

    return parseAIResponse(data.choices[0].message.content);
}

// 构建分析提示词
function buildAnalysisPrompt(content, generateSummary) {
    let prompt = `请分析以下内容，提取关键信息并以JSON格式返回：

内容：
${content.substring(0, 8000)}

请提取以下信息（以JSON格式返回）：
{
    "title": "文档标题",
    "summary": "${generateSummary ? '简短的内容摘要（50-100字）' : ''}",
    "mainCategory": "主分类（工作文档/学习笔记/创作作品）",
    "genre": "体裁/形式",
    "genreConfidence": "体裁置信度（0-100）",
    "ipType": "IP类型（无IP/原创IP/同人创作/官方IP衍生）",
    "ipName": "IP名称",
    "tags": ["标签1", "标签2", "标签3"],
    "createDate": "创作日期推测（YYYY-MM-DD格式，无法确定则留空）",
    "isFictional": "是否架空时间线（是/否）",
    "timeTag": "时间标签",
    "timeAnalysis": {
        "creationTime": "创作时间推测",
        "mentionedTimePoints": ["内容中提及的时间点"],
        "timelineJudgment": "时间线初步判断"
    },
    "keySummary": "内容关键摘要（主要观点和核心信息）",
    "fullContent": "完整的原始内容"
}`;

    return prompt;
}

// 解析AI响应
function parseAIResponse(response) {
    try {
        // 尝试提取JSON
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
                ...parsed,
                fullContent: importData.content // 保留原始内容
            };
        }
        throw new Error('无法解析AI响应');
    } catch (error) {
        console.error('解析AI响应失败:', error);
        // 返回默认值
        return {
            title: '未命名作品',
            summary: '',
            mainCategory: '工作文档',
            genre: '其他',
            genreConfidence: 50,
            ipType: '无IP',
            ipName: '',
            tags: [],
            createDate: new Date().toISOString().split('T')[0],
            isFictional: '否',
            timeTag: '',
            timeAnalysis: {
                creationTime: '无法确定',
                mentionedTimePoints: [],
                timelineJudgment: '无明确时间线'
            },
            keySummary: '',
            fullContent: importData.content
        };
    }
}

// 显示导入预览
function showImportPreview(info) {
    // 切换到步骤2
    const step1 = document.getElementById('importStep1');
    const step2 = document.getElementById('importStep2');
    if (step1) step1.classList.add('hidden');
    if (step2) step2.classList.remove('hidden');

    // 填充表单
    document.getElementById('importTitle').value = info.title || '';
    document.getElementById('importSummary').value = info.summary || '';
    document.getElementById('importMainCategory').value = info.mainCategory || '工作文档';

    // 更体裁选项
    updateGenreOptions(info.mainCategory || '工作文档');
    document.getElementById('importGenre').value = info.genre || '其他';
    document.getElementById('genreConfidence').textContent = (info.genreConfidence || 50) + '%';

    // IP信息
    document.getElementById('importIPType').value = info.ipType || '';
    document.getElementById('importIPName').value = info.ipName || '';

    // 标签
    renderImportTags(info.tags || []);

    // 时间信息
    document.getElementById('importCreateDate').value = info.createDate || '';
    document.getElementById('importIsFictional').value = info.isFictional || '否';
    document.getElementById('importTimeTag').value = info.timeTag || '';

    // 时间分析
    renderTimeAnalysis(info.timeAnalysis || {});

    // 内容摘要
    document.getElementById('contentSummary').textContent = info.keySummary || '';

    // 完整内容
    document.getElementById('importFullContent').value = info.fullContent || '';
}

// 更体裁选项
function updateGenreOptions(mainCategory) {
    const genreSelect = document.getElementById('importGenre');
    genreSelect.innerHTML = '';
    const genres = genresByMainCategory[mainCategory] || [];
    genres.forEach(genre => {
        const option = document.createElement('option');
        option.value = genre;
        option.textContent = genre;
        genreSelect.appendChild(option);
    });
}

// 渲染导入标签
function renderImportTags(tags) {
    const container = document.getElementById('importTagsContainer');
    container.innerHTML = '';
    tags.forEach(tag => {
        const label = document.createElement('label');
        label.className = 'import-tag-checkbox';
        label.innerHTML = `
            <input type="checkbox" value="${tag}" checked>
            ${tag}
        `;
        container.appendChild(label);
    });
}

// 渲染时间分析
function renderTimeAnalysis(analysis) {
    const container = document.getElementById('timeAnalysis');
    container.innerHTML = '';

    if (analysis.creationTime) {
        container.innerHTML += `
            <div class="analysis-item">
                <span class="analysis-label">创作时间：</span>
                ${analysis.creationTime}
            </div>
        `;
    }

    if (analysis.mentionedTimePoints && analysis.mentionedTimePoints.length > 0) {
        container.innerHTML += `
            <div class="analysis-item">
                <span class="analysis-label">提及时间点：</span>
                ${analysis.mentionedTimePoints.join(', ')}
            </div>
        `;
    }

    if (analysis.timelineJudgment) {
        container.innerHTML += `
            <div class="analysis-item">
                <span class="analysis-label">时间线判断：</span>
                ${analysis.timelineJudgment}
            </div>
        `;
    }
}

// 返回步骤1
function backToImportStep1() {
    const step1 = document.getElementById('importStep1');
    const step2 = document.getElementById('importStep2');
    if (step1) step1.classList.remove('hidden');
    if (step2) step2.classList.add('hidden');
    updateImportStep(1);
}

// 显示导入错误
function showImportError(message) {
    const errorDiv = document.getElementById('importError');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

// 隐藏导入错误
function hideImportError() {
    document.getElementById('importError').classList.add('hidden');
}

// 保存导入的作品
async function saveImportedWork() {
    if (!importData.extractedInfo) {
        showToast('没有可保存的数据');
        return;
    }

    // 收集表单数据
    const workData = {
        title: document.getElementById('importTitle').value.trim() || '未命名作品',
        summary: document.getElementById('importSummary').value.trim(),
        mainCategory: document.getElementById('importMainCategory').value,
        genre: document.getElementById('importGenre').value,
        ipType: document.getElementById('importIPType').value || '',
        ipName: document.getElementById('importIPName').value.trim(),
        tags: Array.from(document.querySelectorAll('#importTagsContainer input:checked')).map(cb => cb.value),
        createDate: document.getElementById('importCreateDate').value,
        isFictional: document.getElementById('importIsFictional').value === '是',
        timeTag: document.getElementById('importTimeTag').value.trim(),
        content: document.getElementById('importFullContent').value,
        coverImage: null,
        relatedWorks: [],
        timelineEvents: [],
        inspiration: importData.url || '',
        derived: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (!workData.title) {
        showToast('请输入作品标题');
        return;
    }

    try {
        // 保存到本地存储
        workData.id = Date.now().toString();
        works.push(workData);
        saveWorksToStorage();

        showToast('作品导入成功');
        closeImportModal();
        renderCurrentPage();
    } catch (error) {
        console.error('保存失败:', error);
        showToast('保存失败: ' + error.message);
    }
}

// 设置智能导入事件监听
function setupImportEventListeners() {
    const btnImport = document.getElementById('btnImport');
    if (btnImport) {
        // 先移除可能存在的旧事件监听器
        const newBtnImport = btnImport.cloneNode(true);
        btnImport.parentNode.replaceChild(newBtnImport, btnImport);
        newBtnImport.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openImportModal();
        });
    }

    document.getElementById('btnCloseImport').addEventListener('click', closeImportModal);
    document.getElementById('importOverlay').addEventListener('click', closeImportModal);
    document.getElementById('btnAnalyzeUrl').addEventListener('click', analyzeUrl);
    document.getElementById('btnAnalyzeContent').addEventListener('click', analyzeContent);
    document.getElementById('btnBackImport').addEventListener('click', backToImportStep1);
    document.getElementById('btnCancelImport').addEventListener('click', closeImportModal);
    document.getElementById('btnSaveImport').addEventListener('click', saveImportedWork);

    // 监听主分类变化
    document.getElementById('importMainCategory').addEventListener('change', (e) => {
        updateGenreOptions(e.target.value);
    });
}

// 导出到全局
window.openImportModal = openImportModal;
window.closeImportModal = closeImportModal;
window.analyzeUrl = analyzeUrl;
window.analyzeContent = analyzeContent;
window.saveImportedWork = saveImportedWork;

// === API引导相关 ===

// 切换API引导显示
function toggleApiGuide() {
    const content = document.getElementById('apiGuideContent');
    const toggle = document.getElementById('apiGuideToggle');
    content.classList.toggle('hidden');
    toggle.classList.toggle('rotated');
}

// 更新AI服务提示
function updateAiProviderGuide() {
    const provider = document.getElementById('aiProvider').value;
    const hintElement = document.getElementById('apiKeyHint');
    const hints = {
        openai: '格式：sk-xxxxxxxx',
        claude: '格式：sk-ant-xxxxxxxx',
        deepseek: '格式：sk-xxxxxxxx'
    };
    hintElement.textContent = hints[provider] || '';
}

// API Key本地存储
function saveApiKey(provider, apiKey) {
    const key = `ai_api_key_${provider}`;
    localStorage.setItem(key, apiKey);
}

function loadApiKey(provider) {
    const key = `ai_api_key_${provider}`;
    return localStorage.getItem(key) || '';
}

// 初始化时加载保存的API Key
function initApiKeyConfig() {
    const providerSelect = document.getElementById('aiProvider');
    const apiKeyInput = document.getElementById('aiApiKey');

    if (providerSelect && apiKeyInput) {
        // 监听provider变化
        providerSelect.addEventListener('change', () => {
            const provider = providerSelect.value;
            const savedKey = loadApiKey(provider);
            apiKeyInput.value = savedKey;
            updateAiProviderGuide();
        });

        // 初始化
        const initialProvider = providerSelect.value;
        apiKeyInput.value = loadApiKey(initialProvider);
        updateAiProviderGuide();

        // 保存API Key
        apiKeyInput.addEventListener('blur', () => {
            const provider = providerSelect.value;
            saveApiKey(provider, apiKeyInput.value);
            checkApiKeyAndShowWarning();
        });

        // 输入时实时检查
        apiKeyInput.addEventListener('input', () => {
            checkApiKeyAndShowWarning();
        });
    }
}

// 导出到全局
window.toggleApiGuide = toggleApiGuide;
window.updateAiProviderGuide = updateAiProviderGuide;
window.checkApiKeyAndShowWarning = checkApiKeyAndShowWarning;
window.scrollToAiConfig = scrollToAiConfig;

// === 拖动编辑功能 ===

// 初始化所有拖动功能
function initSortable() {
    if (typeof Sortable === 'undefined') {
        console.warn('Sortable.js 未加载，拖动功能不可用');
        return;
    }
    
    // 初始化鱼骨图拖动
    initFishboneSortable();
}

// 初始化鱼骨图拖动功能
function initFishboneSortable() {
    const topBoneInputs = document.getElementById('topBoneInputs');
    const bottomBoneInputs = document.getElementById('bottomBoneInputs');
    
    if (topBoneInputs) {
        new Sortable(topBoneInputs, {
            animation: 150,
            handle: '.bone-drag-handle',
            ghostClass: 'bone-dragging',
            onEnd: function(evt) {
                console.log('鱼骨图-原因/背景 排序完成');
                // 拖动后自动更新数据
                updateChronicleBonesFromDOM();
            }
        });
    }
    
    if (bottomBoneInputs) {
        new Sortable(bottomBoneInputs, {
            animation: 150,
            handle: '.bone-drag-handle',
            ghostClass: 'bone-dragging',
            onEnd: function(evt) {
                console.log('鱼骨图-结果/影响 排序完成');
                // 拖动后自动更新数据
                updateChronicleBonesFromDOM();
            }
        });
    }
}

// 从DOM更新鱼骨图数据
function updateChronicleBonesFromDOM() {
    // 这个函数在拖动后自动被调用
    // 数据会在提交表单时从DOM中读取
    console.log('鱼骨图DOM已更新');
}

// 导出到全局
window.initSortable = initSortable;
window.initFishboneSortable = initFishboneSortable;
