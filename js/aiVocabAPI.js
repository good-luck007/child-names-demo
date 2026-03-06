/**
 * AI Vocabulary Generator - AI词汇生成器
 * 使用通义千问API根据主题名称生成词汇
 */

const AI_VOCAB_API_KEY = 'aiVocabApiKey';

class AIVocabGenerator {
  constructor() {
    this.baseUrl = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    this.model = 'qwen-plus'; // 使用 qwen-plus 模型，性价比高
    this.apiKey = this.loadApiKey();
  }

  /**
   * 加载API Key
   */
  loadApiKey() {
    return localStorage.getItem(AI_VOCAB_API_KEY) || '';
  }

  /**
   * 保存API Key
   */
  saveApiKey(key) {
    localStorage.setItem(AI_VOCAB_API_KEY, key);
    this.apiKey = key;
  }

  /**
   * 清除API Key
   */
  clearApiKey() {
    localStorage.removeItem(AI_VOCAB_API_KEY);
    this.apiKey = '';
  }

  /**
   * 根据主题名称生成词汇
   * @param {string} themeName - 主题名称
   * @param {Function} onProgress - 进度回调
   * @returns {Promise<Array>} 词汇数组
   */
  async generateVocabularies(themeName, onProgress = null) {
    if (!this.apiKey) {
      throw new Error('请先设置AI API Key');
    }

    if (!themeName || themeName.trim() === '') {
      throw new Error('请输入主题名称');
    }

    if (onProgress) onProgress('preparing');

    const prompt = this.buildPrompt(themeName);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的儿童教育内容创作者，擅长为5-9岁儿童创作识字学习材料。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `API Error: ${response.status}`);
      }

      if (onProgress) onProgress('generating');

      const data = await response.json();
      const content = data.choices[0].message.content;

      // 解析AI返回的词汇
      const vocabularies = this.parseVocabularies(content);

      if (onProgress) onProgress('done');

      return vocabularies;
    } catch (error) {
      console.error('AI vocabulary generation error:', error);
      throw error;
    }
  }

  /**
   * 构建提示词
   */
  buildPrompt(themeName) {
    return `请为儿童识字小报主题"${themeName}"生成15-20个适合5-9岁儿童学习的中文词汇。

要求：
1. 词汇分为4类：role(角色/人物)、facility(设施/建筑)、item(物品/物品)、environment(环境/背景)
2. 每类词汇数量建议：
   - role: 2-3个
   - facility: 3-4个
   - item: 6-8个
   - environment: 3-5个
3. 每个词汇包含：拼音（带声调）和汉字

**请严格按照以下JSON格式输出，不要输出其他内容：**
[
  {"pinyin": "拼音", "hanzi": "汉字", "category": "role"},
  {"pinyin": "拼音", "hanzi": "汉字", "category": "facility"},
  ...
]

注意：
- 拼音必须包含正确的声调符号
- category 只能是：role、facility、item、environment 之一
- 只输出JSON数组，不要有其他文字`;
  }

  /**
   * 解析AI返回的词汇
   */
  parseVocabularies(content) {
    try {
      // 尝试直接解析JSON
      const vocabularies = JSON.parse(content);

      // 验证格式
      if (!Array.isArray(vocabularies)) {
        throw new Error('返回格式不是数组');
      }

      // 验证每个词汇项
      return vocabularies.filter(v => {
        return v.pinyin && v.hanzi && v.category &&
          ['role', 'facility', 'item', 'environment'].includes(v.category);
      });
    } catch (error) {
      // 如果解析失败，尝试提取JSON部分
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          const vocabularies = JSON.parse(jsonMatch[0]);
          return vocabularies.filter(v => {
            return v.pinyin && v.hanzi && v.category &&
              ['role', 'facility', 'item', 'environment'].includes(v.category);
          });
        } catch (e) {
          console.error('Failed to parse extracted JSON:', e);
        }
      }

      throw new Error('AI返回的内容格式不正确，请重试');
    }
  }

  /**
   * 检查API Key是否已设置
   */
  hasApiKey() {
    return !!this.apiKey;
  }
}

// 导出单例实例
const aiVocabGenerator = new AIVocabGenerator();
