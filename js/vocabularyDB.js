/**
 * VocabularyDB - 词汇库加载器
 * 从 themes.json 加载主题和词汇数据
 */
class VocabularyDB {
  constructor() {
    this.themes = [];
    this.loaded = false;
  }

  /**
   * 从 data/themes.json 加载数据
   * @returns {Promise<void>}
   */
  async load() {
    if (this.loaded) return;

    try {
      const response = await fetch('data/themes.json');
      if (!response.ok) {
        throw new Error(`Failed to load themes.json: ${response.status}`);
      }
      const data = await response.json();
      this.themes = data.themes || [];
      this.loaded = true;
    } catch (error) {
      console.error('Error loading vocabulary database:', error);
      throw error;
    }
  }

  /**
   * 获取所有主题列表
   * @returns {Array} 主题数组
   */
  getThemes() {
    return this.themes;
  }

  /**
   * 根据ID获取主题
   * @param {string} id - 主题ID
   * @returns {Object|null} 主题对象或null
   */
  getThemeById(id) {
    return this.themes.find(t => t.id === id) || null;
  }

  /**
   * 获取指定主题的词汇列表
   * @param {string} themeId - 主题ID
   * @returns {Array} 词汇数组
   */
  getVocabularies(themeId) {
    const theme = this.getThemeById(themeId);
    return theme ? theme.vocabularies : [];
  }

  /**
   * 根据分类获取词汇
   * @param {string} themeId - 主题ID
   * @param {string} category - 分类 (role, facility, item, environment)
   * @returns {Array} 词汇数组
   */
  getVocabulariesByCategory(themeId, category) {
    const vocabularies = this.getVocabularies(themeId);
    return vocabularies.filter(v => v.category === category);
  }

  /**
   * 格式化词汇为字符串（拼音 + 汉字）
   * @param {Object} vocabulary - 词汇对象
   * @returns {string} 格式化后的字符串
   */
  formatVocabulary(vocabulary) {
    return `${vocabulary.pinyin} ${vocabulary.hanzi}`;
  }

  /**
   * 格式化词汇列表
   * @param {Array} vocabularies - 词汇数组
   * @returns {string} 逗号分隔的字符串
   */
  formatVocabularyList(vocabularies) {
    return vocabularies.map(v => this.formatVocabulary(v)).join(', ');
  }
}

// 导出单例实例
const vocabDB = new VocabularyDB();
