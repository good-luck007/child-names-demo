/**
 * App - 儿童识字小报生成系统主应用
 * 纯前端单页面应用
 */

class LiteracyNewsletterApp {
  constructor() {
    this.apiKey = '';
    this.currentTheme = null;
    this.currentTitle = '';
    this.currentVocabularies = [];
    this.currentPrompt = '';
    this.history = [];
    this.HISTORY_KEY = 'literacyNewsletterHistory';
    this.MAX_HISTORY = 50;
    this.CUSTOM_VOCAB_KEY = 'literacyCustomVocab';
    this.CUSTOM_THEME_KEY = 'literacyCustomThemes';
    this.editMode = false;
    this.customVocabularies = this.loadCustomVocabularies();
    this.customThemes = this.loadCustomThemes();
  }

  /**
   * 初始化应用
   */
  async init() {
    // 先设置事件监听器（确保按钮始终可用）
    this.setupEventListeners();
    this.loadSavedApiKey();
    this.loadAIApiKeyStatus();
    this.loadHistory();
    this.renderHistory();

    // 加载词汇库
    try {
      await vocabDB.load();
      this.populateThemeSelector();
    } catch (error) {
      this.showError('加载词汇库失败：' + error.message);
    }
  }

  /**
   * 填充主题选择器
   */
  populateThemeSelector() {
    const themes = vocabDB.getThemes();
    const themeSelect = document.getElementById('themeSelect');
    themeSelect.innerHTML = '';

    // 添加默认主题
    themes.forEach(theme => {
      const option = document.createElement('option');
      option.value = theme.id;
      option.textContent = theme.name;
      themeSelect.appendChild(option);
    });

    // 添加自定义主题
    const customThemeIds = Object.keys(this.customThemes);
    if (customThemeIds.length > 0) {
      const separator = document.createElement('option');
      separator.disabled = true;
      separator.textContent = '─── 自定义主题 ───';
      themeSelect.appendChild(separator);

      customThemeIds.forEach(id => {
        const theme = this.customThemes[id];
        const option = document.createElement('option');
        option.value = id;
        option.textContent = '⭐ ' + theme.name;
        option.dataset.custom = 'true';
        themeSelect.appendChild(option);
      });
    }

    // 默认选择第一个主题
    if (themes.length > 0) {
      this.onThemeChange(themes[0].id);
    }
  }

  /**
   * 设置事件监听器
   */
  setupEventListeners() {
    console.log('Setting up event listeners...');

    // API Key 保存
    document.getElementById('saveApiKeyBtn').addEventListener('click', () => {
      this.saveApiKey();
    });

    // 主题选择
    document.getElementById('themeSelect').addEventListener('change', (e) => {
      this.onThemeChange(e.target.value);
    });

    // 标题选择
    document.getElementById('titleSelect').addEventListener('change', (e) => {
      this.currentTitle = e.target.value;
      document.getElementById('customTitle').value = '';
    });

    // 自定义标题
    document.getElementById('customTitle').addEventListener('input', (e) => {
      this.currentTitle = e.target.value;
      document.getElementById('titleSelect').value = '';
    });

    // 生成按钮
    document.getElementById('generateBtn').addEventListener('click', () => {
      this.generateNewsletter();
    });

    // 下载按钮
    document.getElementById('downloadBtn').addEventListener('click', () => {
      this.downloadImage();
    });

    // 重新生成按钮
    document.getElementById('regenerateBtn').addEventListener('click', () => {
      this.generateNewsletter();
    });

    // 清空历史按钮
    document.getElementById('clearHistoryBtn').addEventListener('click', () => {
      this.clearHistory();
    });

    // 关闭历史预览弹窗
    document.getElementById('closeHistoryPreview').addEventListener('click', () => {
      document.getElementById('historyPreviewModal').classList.add('hidden');
    });

    // 下载历史预览图片按钮
    document.getElementById('downloadHistoryPreviewBtn').addEventListener('click', () => {
      const imageUrl = document.getElementById('historyPreviewImage').src;
      const themeName = document.getElementById('historyPreviewTheme').textContent;
      const title = document.getElementById('historyPreviewTitle').textContent;
      this.downloadHistoryImage(imageUrl, themeName, title);
    });

    // 编辑词汇按钮
    const editVocabBtn = document.getElementById('editVocabBtn');
    console.log('editVocabBtn:', editVocabBtn);
    if (editVocabBtn) {
      editVocabBtn.addEventListener('click', () => {
        console.log('editVocabBtn clicked');
        this.toggleEditMode();
      });
    }

    // 添加词汇按钮
    const addVocabBtn = document.getElementById('addVocabBtn');
    if (addVocabBtn) {
      addVocabBtn.addEventListener('click', () => {
        this.addVocabulary();
      });
    }

    // 回车键添加词汇
    const newHanzi = document.getElementById('newHanzi');
    if (newHanzi) {
      newHanzi.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.addVocabulary();
      });
    }

    // 新建主题按钮
    const createThemeBtn = document.getElementById('createThemeBtn');
    console.log('createThemeBtn:', createThemeBtn);
    if (createThemeBtn) {
      createThemeBtn.addEventListener('click', () => {
        console.log('createThemeBtn clicked');
        this.openCreateThemeModal();
      });
    }

    // 关闭新建主题弹窗
    const closeCreateTheme = document.getElementById('closeCreateTheme');
    if (closeCreateTheme) {
      closeCreateTheme.addEventListener('click', () => {
        this.closeCreateThemeModal();
      });
    }

    const cancelCreateTheme = document.getElementById('cancelCreateTheme');
    if (cancelCreateTheme) {
      cancelCreateTheme.addEventListener('click', () => {
        this.closeCreateThemeModal();
      });
    }

    // 确认创建主题
    const confirmCreateTheme = document.getElementById('confirmCreateTheme');
    if (confirmCreateTheme) {
      confirmCreateTheme.addEventListener('click', () => {
        this.createCustomTheme();
      });
    }

    // 删除主题按钮
    const deleteThemeBtn = document.getElementById('deleteThemeBtn');
    if (deleteThemeBtn) {
      deleteThemeBtn.addEventListener('click', () => {
        this.deleteCurrentTheme();
      });
    }

    // AI API Key 保存按钮
    const saveAiApiKeyBtn = document.getElementById('saveAiApiKeyBtn');
    if (saveAiApiKeyBtn) {
      saveAiApiKeyBtn.addEventListener('click', () => {
        this.saveAIApiKey();
      });
    }

    // AI 生成词汇按钮
    const generateVocabBtn = document.getElementById('generateVocabBtn');
    if (generateVocabBtn) {
      generateVocabBtn.addEventListener('click', () => {
        this.generateAIVocabularies();
      });
    }

    console.log('Event listeners setup complete');
  }

  /**
   * 加载保存的 API Key
   */
  loadSavedApiKey() {
    const savedKey = localStorage.getItem('nanoBananaApiKey');
    if (savedKey) {
      this.apiKey = savedKey;
      document.getElementById('apiKeyInput').value = savedKey;
      document.getElementById('apiKeyStatus').textContent = 'API Key 已加载';
      document.getElementById('apiKeyStatus').className = 'text-sm text-green-500';
    }
  }

  /**
   * 保存 API Key
   */
  saveApiKey() {
    const key = document.getElementById('apiKeyInput').value.trim();
    if (!key) {
      this.showError('请输入 API Key');
      return;
    }
    this.apiKey = key;
    localStorage.setItem('nanoBananaApiKey', key);
    document.getElementById('apiKeyStatus').textContent = 'API Key 已保存';
    document.getElementById('apiKeyStatus').className = 'text-sm text-green-500';
  }

  /**
   * 加载 AI API Key 状态
   */
  loadAIApiKeyStatus() {
    if (aiVocabGenerator.hasApiKey()) {
      document.getElementById('aiApiKeyInput').value = aiVocabGenerator.apiKey;
      document.getElementById('aiApiKeyStatus').textContent = 'AI API Key 已配置';
      document.getElementById('aiApiKeyStatus').className = 'text-sm text-green-500';
    }
  }

  /**
   * 保存 AI API Key
   */
  saveAIApiKey() {
    const key = document.getElementById('aiApiKeyInput').value.trim();
    if (!key) {
      this.showError('请输入 AI API Key');
      return;
    }
    if (!key.startsWith('sk-')) {
      this.showError('通义千问 API Key 应该以 sk- 开头');
      return;
    }
    aiVocabGenerator.saveApiKey(key);
    document.getElementById('aiApiKeyStatus').textContent = 'AI API Key 已保存';
    document.getElementById('aiApiKeyStatus').className = 'text-sm text-green-500';
    this.showSuccess('AI API Key 配置成功！现在可以使用 AI 自动生成词汇功能');
  }

  /**
   * 使用 AI 生成词汇
   */
  async generateAIVocabularies() {
    const themeName = document.getElementById('newThemeName').value.trim();

    if (!themeName) {
      this.showError('请先输入主题名称');
      document.getElementById('newThemeName').focus();
      return;
    }

    if (!aiVocabGenerator.hasApiKey()) {
      this.showError('请先配置通义千问 API Key');
      return;
    }

    const overlay = document.getElementById('vocabGeneratingOverlay');
    const generateBtn = document.getElementById('generateVocabBtn');
    const textarea = document.getElementById('newThemeVocab');

    // 显示加载状态
    overlay.classList.remove('hidden');
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<svg class="w-3 h-3 mr-1 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> 生成中...';

    try {
      // 调用 AI 生成词汇
      const vocabularies = await aiVocabGenerator.generateVocabularies(themeName);

      // 格式化为文本
      const vocabText = vocabularies.map(v =>
        `${v.pinyin},${v.hanzi},${v.category}`
      ).join('\n');

      // 填充到文本框
      textarea.value = vocabText;

      // 自动生成主题ID（基于主题名称的拼音首字母或简化）
      const idInput = document.getElementById('newThemeId');
      if (!idInput.value) {
        // 简单的拼音转ID（使用拼音库或简化版）
        const simpleId = this.generateThemeIdFromName(themeName);
        idInput.value = simpleId;
      }

      // 自动生成推荐标题
      const titlesInput = document.getElementById('newThemeTitles');
      if (!titlesInput.value) {
        titlesInput.value = `《${themeName}》,《快乐${themeName}》,《${themeName}小报》`;
      }

      this.showSuccess(`AI 已生成 ${vocabularies.length} 个词汇，请检查后调整`);
    } catch (error) {
      this.showError('AI 生成失败：' + error.message);
    } finally {
      // 隐藏加载状态
      overlay.classList.add('hidden');
      generateBtn.disabled = false;
      generateBtn.innerHTML = '<svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg> AI 自动生成';
    }
  }

  /**
   * 根据主题名称生成简单的英文ID
   */
  generateThemeIdFromName(name) {
    // 简单的映射表（常见主题词）
    const commonMap = {
      '公园': 'park',
      '学校': 'school',
      '超市': 'supermarket',
      '医院': 'hospital',
      '动物园': 'zoo',
      '交通': 'traffic',
      '图书馆': 'library',
      '博物馆': 'museum',
      '游乐场': 'playground',
      '花园': 'garden',
      '厨房': 'kitchen',
      '卧室': 'bedroom',
      '浴室': 'bathroom',
      '海滩': 'beach',
      '森林': 'forest',
      '农场': 'farm'
    };

    // 检查是否包含常见词
    for (const [chinese, english] of Object.entries(commonMap)) {
      if (name.includes(chinese)) {
        return 'custom-' + english;
      }
    }

    // 默认生成：custom + 时间戳
    return 'custom-' + Date.now().toString(36);
  }

  /**
   * 主题选择变化处理
   */
  onThemeChange(themeId) {
    // 检查是否为自定义主题
    const isCustom = this.customThemes[themeId] !== undefined;

    // 显示/隐藏删除按钮
    const deleteBtn = document.getElementById('deleteThemeBtn');
    if (isCustom) {
      this.currentTheme = this.customThemes[themeId];
      deleteBtn.classList.remove('hidden');
    } else {
      this.currentTheme = vocabDB.getThemeById(themeId);
      deleteBtn.classList.add('hidden');
    }

    // 加载词汇（优先使用自定义词汇）
    const defaultVocabularies = isCustom
      ? this.currentTheme.vocabularies
      : vocabDB.getVocabularies(themeId);

    if (this.customVocabularies[themeId] && this.customVocabularies[themeId].length > 0) {
      this.currentVocabularies = [...this.customVocabularies[themeId]];
    } else {
      this.currentVocabularies = [...defaultVocabularies];
    }

    // 退出编辑模式
    if (this.editMode) {
      this.toggleEditMode();
    }

    // 更新标题选择器
    const titleSelect = document.getElementById('titleSelect');
    titleSelect.innerHTML = '<option value="">选择推荐标题...</option>';

    this.currentTheme.titles.forEach(title => {
      const option = document.createElement('option');
      option.value = title;
      option.textContent = title;
      titleSelect.appendChild(option);
    });

    // 默认选择第一个标题
    if (this.currentTheme.titles.length > 0) {
      this.currentTitle = this.currentTheme.titles[0];
      titleSelect.value = this.currentTitle;
    }

    // 显示词汇预览
    this.displayVocabularyPreview();
  }

  /**
   * 显示词汇预览
   */
  displayVocabularyPreview() {
    const previewContainer = document.getElementById('vocabularyPreview');
    previewContainer.innerHTML = '';

    // 更新词汇计数
    document.getElementById('vocabCount').textContent = `(${this.currentVocabularies.length} 个词语)`;

    // 显示提示
    document.getElementById('vocabHint').classList.remove('hidden');

    const categories = {
      role: { name: '角色', color: 'bg-blue-100 text-blue-700', tagColor: 'category-role' },
      facility: { name: '设施', color: 'bg-green-100 text-green-700', tagColor: 'category-facility' },
      item: { name: '物品', color: 'bg-yellow-100 text-yellow-700', tagColor: 'category-item' },
      environment: { name: '环境', color: 'bg-purple-100 text-purple-700', tagColor: 'category-environment' }
    };

    Object.entries(categories).forEach(([key, { name, color, tagColor }]) => {
      const words = this.currentVocabularies.filter(v => v.category === key);
      if (words.length > 0) {
        const categoryDiv = document.createElement('div');
        categoryDiv.className = 'mb-3';

        const categoryTitle = document.createElement('span');
        categoryTitle.className = `inline-block px-2 py-1 rounded text-sm font-medium mb-2 ${color}`;
        categoryTitle.textContent = `${name} (${words.length})`;

        const wordsContainer = document.createElement('div');
        wordsContainer.className = 'flex flex-wrap gap-2';

        words.forEach((word, index) => {
          const wordWrapper = document.createElement('div');
          wordWrapper.className = `vocab-tag-wrapper ${tagColor} ${this.editMode ? 'edit-mode' : ''}`;
          wordWrapper.dataset.index = this.currentVocabularies.indexOf(word);

          const wordTag = document.createElement('span');
          wordTag.className = 'vocabulary-tag';
          wordTag.textContent = `${word.pinyin} ${word.hanzi}`;

          wordWrapper.appendChild(wordTag);

          // 编辑模式下显示删除按钮
          if (this.editMode) {
            const deleteBtn = document.createElement('span');
            deleteBtn.className = 'vocab-delete-btn';
            deleteBtn.innerHTML = '×';
            deleteBtn.title = '删除此词汇';
            deleteBtn.addEventListener('click', () => this.deleteVocabulary(this.currentVocabularies.indexOf(word)));
            wordWrapper.appendChild(deleteBtn);
          }

          wordsContainer.appendChild(wordWrapper);
        });

        categoryDiv.appendChild(categoryTitle);
        categoryDiv.appendChild(wordsContainer);
        previewContainer.appendChild(categoryDiv);
      }
    });
  }

  /**
   * 切换编辑模式
   */
  toggleEditMode() {
    this.editMode = !this.editMode;
    const editBtn = document.getElementById('editVocabBtn');
    const addForm = document.getElementById('addVocabForm');

    if (this.editMode) {
      editBtn.classList.add('active');
      editBtn.innerHTML = `
        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
        </svg>
        完成编辑
      `;
      addForm.classList.remove('hidden');
    } else {
      editBtn.classList.remove('active');
      editBtn.innerHTML = `
        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
        </svg>
        编辑词汇
      `;
      addForm.classList.add('hidden');
      // 保存修改
      this.saveCustomVocabularies();
    }

    this.displayVocabularyPreview();
  }

  /**
   * 添加词汇
   */
  addVocabulary() {
    const pinyinInput = document.getElementById('newPinyin');
    const hanziInput = document.getElementById('newHanzi');
    const categorySelect = document.getElementById('newCategory');

    const pinyin = pinyinInput.value.trim();
    const hanzi = hanziInput.value.trim();
    const category = categorySelect.value;

    if (!pinyin || !hanzi) {
      this.showError('请输入拼音和汉字');
      return;
    }

    // 检查是否已存在
    const exists = this.currentVocabularies.some(
      v => v.pinyin === pinyin && v.hanzi === hanzi && v.category === category
    );

    if (exists) {
      this.showError('该词汇已存在');
      return;
    }

    // 添加词汇
    this.currentVocabularies.push({ pinyin, hanzi, category });

    // 清空输入框
    pinyinInput.value = '';
    hanziInput.value = '';

    // 刷新显示
    this.displayVocabularyPreview();

    // 保存到自定义词汇库
    this.saveCustomVocabularies();
  }

  /**
   * 删除词汇
   */
  deleteVocabulary(index) {
    if (confirm('确定要删除这个词汇吗？')) {
      this.currentVocabularies.splice(index, 1);
      this.displayVocabularyPreview();
      this.saveCustomVocabularies();
    }
  }

  /**
   * 加载自定义词汇
   */
  loadCustomVocabularies() {
    try {
      const saved = localStorage.getItem(this.CUSTOM_VOCAB_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('加载自定义词汇失败:', error);
      return {};
    }
  }

  /**
   * 保存自定义词汇
   */
  saveCustomVocabularies() {
    if (!this.currentTheme) return;

    const key = this.currentTheme.id;
    this.customVocabularies[key] = [...this.currentVocabularies];

    try {
      localStorage.setItem(this.CUSTOM_VOCAB_KEY, JSON.stringify(this.customVocabularies));
    } catch (error) {
      console.error('保存自定义词汇失败:', error);
    }
  }

  /**
   * 加载自定义主题
   */
  loadCustomThemes() {
    try {
      const saved = localStorage.getItem(this.CUSTOM_THEME_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('加载自定义主题失败:', error);
      return {};
    }
  }

  /**
   * 保存自定义主题
   */
  saveCustomThemes() {
    try {
      localStorage.setItem(this.CUSTOM_THEME_KEY, JSON.stringify(this.customThemes));
    } catch (error) {
      console.error('保存自定义主题失败:', error);
    }
  }

  /**
   * 打开创建主题弹窗
   */
  openCreateThemeModal() {
    document.getElementById('createThemeModal').classList.remove('hidden');
    // 清空表单
    document.getElementById('newThemeName').value = '';
    document.getElementById('newThemeId').value = '';
    document.getElementById('newThemeTitles').value = '';
    document.getElementById('newThemeVocab').value = '';
  }

  /**
   * 关闭创建主题弹窗
   */
  closeCreateThemeModal() {
    document.getElementById('createThemeModal').classList.add('hidden');
  }

  /**
   * 创建自定义主题
   */
  createCustomTheme() {
    const name = document.getElementById('newThemeName').value.trim();
    const id = document.getElementById('newThemeId').value.trim();
    const titlesStr = document.getElementById('newThemeTitles').value.trim();
    const vocabStr = document.getElementById('newThemeVocab').value.trim();

    // 验证输入
    if (!name) {
      this.showError('请输入主题名称');
      return;
    }
    if (!id) {
      this.showError('请输入主题ID');
      return;
    }
    // 验证ID格式（仅限字母、数字、连字符）
    if (!/^[a-z0-9-]+$/.test(id)) {
      this.showError('主题ID只能包含小写字母、数字和连字符');
      return;
    }
    // 检查ID是否已存在
    if (vocabDB.getThemeById(id) || this.customThemes[id]) {
      this.showError('该主题ID已存在，请使用其他ID');
      return;
    }

    // 解析标题
    const titles = titlesStr
      ? titlesStr.split(/[,，]/).map(t => t.trim()).filter(t => t)
      : [`《${name}》`];

    // 解析词汇
    const vocabularies = [];
    if (vocabStr) {
      const lines = vocabStr.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue; // 跳过空行和注释

        const parts = trimmed.split(/[，,]/);
        if (parts.length >= 2) {
          const pinyin = parts[0].trim();
          const hanzi = parts[1].trim();
          const category = parts[2] ? parts[2].trim() : 'item';

          if (pinyin && hanzi) {
            vocabularies.push({ pinyin, hanzi, category });
          }
        }
      }
    }

    // 创建主题
    const newTheme = {
      id,
      name,
      titles,
      vocabularies,
      isCustom: true
    };

    // 保存到自定义主题
    this.customThemes[id] = newTheme;
    this.saveCustomThemes();

    // 刷新主题选择器
    this.populateThemeSelector();

    // 选中新创建的主题
    document.getElementById('themeSelect').value = id;
    this.onThemeChange(id);

    // 关闭弹窗
    this.closeCreateThemeModal();

    this.showSuccess('主题创建成功！现在可以添加更多词汇了');
  }

  /**
   * 删除当前主题
   */
  deleteCurrentTheme() {
    if (!this.currentTheme || !this.currentTheme.isCustom) {
      return;
    }

    if (confirm(`确定要删除主题"${this.currentTheme.name}"吗？此操作不可恢复。`)) {
      const id = this.currentTheme.id;

      // 删除主题
      delete this.customThemes[id];
      this.saveCustomThemes();

      // 删除相关的自定义词汇
      delete this.customVocabularies[id];
      localStorage.setItem(this.CUSTOM_VOCAB_KEY, JSON.stringify(this.customVocabularies));

      // 刷新主题选择器
      this.populateThemeSelector();

      this.showSuccess('主题已删除');
    }
  }

  /**
   * 显示成功消息
   */
  showSuccess(message) {
    // 复用 errorContainer 但使用绿色样式
    const errorContainer = document.getElementById('errorContainer');
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorContainer.className = 'mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg';

    setTimeout(() => {
      errorContainer.classList.add('hidden');
      // 恢复默认样式
      errorContainer.className = 'hidden mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg';
    }, 3000);
  }

  /**
   * 生成识字小报
   */
  async generateNewsletter() {
    // 验证输入
    if (!this.apiKey) {
      this.showError('请先设置 API Key');
      return;
    }

    if (!this.currentTheme || !this.currentTitle) {
      this.showError('请选择主题和标题');
      return;
    }

    // 禁用生成按钮
    this.setGeneratingState(true);

    try {
      // 构建提示词
      this.currentPrompt = buildPrompt(this.currentTheme, this.currentTitle, this.currentVocabularies);

      // 显示提示词预览
      document.getElementById('promptPreview').textContent = this.currentPrompt;

      // 开始生成
      await this.startImageGeneration();
    } catch (error) {
      this.showError('生成失败：' + error.message);
      this.setGeneratingState(false);
    }
  }

  /**
   * 开始图片生成
   */
  async startImageGeneration() {
    const progressContainer = document.getElementById('progressContainer');
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');

    progressContainer.classList.remove('hidden');
    progressBar.style.width = '0%';
    progressText.textContent = '正在创建任务...';

    // 进度回调
    const onProgress = (state, data) => {
      console.log('Progress state:', state, 'data:', data);
      switch (state) {
        case 'created':
          progressText.textContent = `任务已创建 (ID: ${data.taskId})，正在生成中...`;
          progressBar.style.width = '20%';
          break;
        case 'waiting':
        case 'processing':
          progressText.textContent = '正在生成图片，请稍候...';
          progressBar.style.width = '50%';
          break;
        case 'success':
          progressBar.style.width = '100%';
          progressText.textContent = '生成完成！';
          // data.resultUrls 已在 API 中解析并传递
          const resultUrls = data.resultUrls || [];
          console.log('Result URLs:', resultUrls);
          this.displayResult(resultUrls);
          break;
      }
    };

    try {
      // 调用 API 生成图片
      const result = await nanoBananaAPI.generateImage(
        this.apiKey,
        this.currentPrompt,
        onProgress,
        { timeout: 300000 } // 5 分钟超时
      );

      console.log('Generation complete:', result);
    } catch (error) {
      console.error('Generation error:', error);
      this.showError('生成失败：' + error.message);
    } finally {
      this.setGeneratingState(false);
    }
  }

  /**
   * 显示生成结果
   */
  displayResult(resultUrls) {
    console.log('=== displayResult START ===');
    console.log('resultUrls:', resultUrls);
    console.log('resultUrls type:', typeof resultUrls);
    console.log('resultUrls length:', resultUrls ? resultUrls.length : 'N/A');

    const resultContainer = document.getElementById('resultContainer');
    const resultImage = document.getElementById('resultImage');

    console.log('resultContainer:', resultContainer);
    console.log('resultImage:', resultImage);

    if (!resultContainer || !resultImage) {
      console.error('Result DOM elements not found!');
      this.showError('页面元素加载错误');
      return;
    }

    if (resultUrls && resultUrls.length > 0) {
      const imageUrl = resultUrls[0];
      console.log('imageUrl:', imageUrl);
      console.log('Setting image source to:', imageUrl);

      // 显示提示词预览区域
      const promptPreviewContainer = document.getElementById('promptPreviewContainer');
      if (promptPreviewContainer) {
        console.log('Showing prompt preview');
        promptPreviewContainer.classList.remove('hidden');
      }

      // 先显示结果容器
      resultContainer.classList.remove('hidden');
      this.currentImageUrl = imageUrl;

      // 设置图片源
      resultImage.src = imageUrl;

      // 监听图片加载
      resultImage.onload = () => {
        console.log('Image loaded successfully');
        // 滚动到结果区域
        resultContainer.scrollIntoView({ behavior: 'smooth' });
        // 保存到历史记录
        console.log('Saving to history...');
        this.saveToHistory(imageUrl);
      };

      resultImage.onerror = (e) => {
        console.error('Image failed to load:', e);
        console.error('Image src:', resultImage.src);
        this.showError('图片加载失败，URL: ' + imageUrl);
      };

      // 检查图片是否已缓存
      if (resultImage.complete && resultImage.naturalHeight !== 0) {
        console.log('Image already loaded (cached)');
        resultContainer.scrollIntoView({ behavior: 'smooth' });
        this.saveToHistory(imageUrl);
      }

      console.log('=== displayResult END ===');
    } else {
      console.error('No result URLs provided or empty array');
      this.showError('未能获取生成的图片 (resultUrls为空)');
    }
  }
  /**
   * 保存到历史记录
   */
  saveToHistory(imageUrl) {
    const record = {
      id: Date.now(),
      themeId: this.currentTheme.id,
      themeName: this.currentTheme.name,
      title: this.currentTitle,
      imageUrl: imageUrl,
      timestamp: new Date().toLocaleString('zh-CN'),
      prompt: this.currentPrompt
    };

    // 添加到历史记录开头
    this.history.unshift(record);

    // 限制历史记录数量
    if (this.history.length > this.MAX_HISTORY) {
      this.history = this.history.slice(0, this.MAX_HISTORY);
    }

    // 保存到 localStorage
    this.saveHistory();
    this.renderHistory();
  }

  /**
   * 保存历史记录到 localStorage
   */
  saveHistory() {
    try {
      const historyJson = JSON.stringify(this.history);
      console.log('Saving history to localStorage:', this.history.length, 'records, size:', historyJson.length, 'chars');
      localStorage.setItem(this.HISTORY_KEY, historyJson);
      console.log('History saved successfully');

      // 验证保存是否成功
      const verify = localStorage.getItem(this.HISTORY_KEY);
      if (!verify) {
        console.error('History save verification failed - localStorage returned null');
        this.showError('历史记录保存失败，请检查浏览器存储设置');
      }
    } catch (error) {
      console.error('保存历史记录失败:', error);
      if (error.name === 'QuotaExceededError') {
        this.showError('浏览器存储空间不足，请清理缓存或删除部分历史记录');
      } else {
        this.showError('历史记录保存失败: ' + error.message);
      }
    }
  }

  /**
   * 从 localStorage 加载历史记录
   */
  loadHistory() {
    try {
      const savedHistory = localStorage.getItem(this.HISTORY_KEY);
      console.log('Loading history from localStorage:', savedHistory ? `${savedHistory.length} chars` : 'none');
      if (savedHistory) {
        this.history = JSON.parse(savedHistory);
        console.log('Loaded history records:', this.history.length);
      } else {
        this.history = [];
        console.log('No history found in localStorage');
      }
    } catch (error) {
      console.error('加载历史记录失败:', error);
      this.history = [];
    }
  }

  /**
   * 渲染历史记录
   */
  renderHistory() {
    const historyContainer = document.getElementById('historyList');
    const historySection = document.getElementById('historySection');

    console.log('renderHistory called, history.length:', this.history.length);

    if (!historyContainer || !historySection) {
      console.error('History DOM elements not found!');
      return;
    }

    if (this.history.length === 0) {
      historySection.classList.add('hidden');
      console.log('No history to display, hiding section');
      return;
    }

    historySection.classList.remove('hidden');
    historyContainer.innerHTML = '';

    console.log('Rendering', this.history.length, 'history items');

    this.history.forEach((record, index) => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item flex items-center gap-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors';

      // 转义单引号防止 JS 字符串问题
      const safeTitle = record.title.replace(/'/g, "\\'").replace(/"/g, '&quot;');
      const safeThemeName = record.themeName.replace(/'/g, "\\'").replace(/"/g, '&quot;');

      historyItem.innerHTML = `
        <div class="w-16 h-16 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden cursor-pointer" onclick="app.previewHistoryImage(${record.id})">
          <img src="${record.imageUrl}" alt="${safeTitle}" class="w-full h-full object-cover">
        </div>
        <div class="flex-1 min-w-0">
          <h3 class="font-medium text-gray-800 truncate">${record.title}</h3>
          <p class="text-sm text-gray-500">${record.themeName} · ${record.timestamp}</p>
        </div>
        <button onclick="app.downloadHistoryImage('${record.imageUrl}', '${safeThemeName}', '${safeTitle}')"
          class="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors">
          下载
        </button>
        <button onclick="app.deleteHistoryItem(${record.id})"
          class="p-1 text-gray-400 hover:text-red-500 transition-colors">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
          </svg>
        </button>
      `;

      historyContainer.appendChild(historyItem);
    });

    console.log('History rendering complete');
  }

  /**
   * 预览历史图片
   */
  previewHistoryImage(id) {
    const record = this.history.find(r => r.id === id);
    if (!record) return;

    const modal = document.getElementById('historyPreviewModal');
    const previewImage = document.getElementById('historyPreviewImage');
    const previewTitle = document.getElementById('historyPreviewTitle');
    const previewTheme = document.getElementById('historyPreviewTheme');
    const previewTime = document.getElementById('historyPreviewTime');

    previewImage.src = record.imageUrl;
    previewTitle.textContent = record.title;
    previewTheme.textContent = record.themeName;
    previewTime.textContent = record.timestamp;

    modal.classList.remove('hidden');
  }

  /**
   * 下载历史图片
   */
  async downloadHistoryImage(imageUrl, themeName, title) {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `识字小报-${themeName}-${title.replace(/[<>:"/\\|?*]/g, '')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      // 如果 CORS 限制，直接在新标签页打开
      window.open(imageUrl, '_blank');
    }
  }

  /**
   * 删除单条历史记录
   */
  deleteHistoryItem(id) {
    this.history = this.history.filter(r => r.id !== id);
    this.saveHistory();
    this.renderHistory();
  }

  /**
   * 清空历史记录
   */
  clearHistory() {
    if (confirm('确定要清空所有历史记录吗？')) {
      this.history = [];
      this.saveHistory();
      this.renderHistory();
    }
  }

  /**
   * 下载图片
   */
  async downloadImage() {
    if (!this.currentImageUrl) return;

    try {
      const response = await fetch(this.currentImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `识字小报-${this.currentTheme.name}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      // 如果 CORS 限制，直接在新标签页打开
      window.open(this.currentImageUrl, '_blank');
    }
  }

  /**
   * 设置生成状态
   */
  setGeneratingState(isGenerating) {
    const generateBtn = document.getElementById('generateBtn');
    const regenerateBtn = document.getElementById('regenerateBtn');

    if (isGenerating) {
      generateBtn.disabled = true;
      generateBtn.textContent = '生成中...';
      regenerateBtn.disabled = true;
      document.getElementById('resultContainer').classList.add('hidden');
    } else {
      generateBtn.disabled = false;
      generateBtn.textContent = '生成识字小报';
      regenerateBtn.disabled = false;
    }
  }

  /**
   * 显示错误消息
   */
  showError(message) {
    const errorContainer = document.getElementById('errorContainer');
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorContainer.classList.remove('hidden');

    // 3 秒后自动隐藏
    setTimeout(() => {
      errorContainer.classList.add('hidden');
    }, 5000);
  }
}

// 初始化应用
const app = new LiteracyNewsletterApp();

// DOM 加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});

// 确保页面完全加载后历史记录正确显示
window.addEventListener('load', () => {
  console.log('Window fully loaded, re-rendering history');
  setTimeout(() => {
    app.loadHistory();
    app.renderHistory();
  }, 100);
});
