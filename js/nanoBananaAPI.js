/**
 * NanoBananaAPI - Nano Banana Pro API 封装
 * 用于创建绘图任务和查询任务状态
 */

const API_BASE_URL = 'https://api.kie.ai/api/v1/jobs';
const MODEL_NAME = 'nano-banana-pro';

/**
 * Nano Banana Pro API 类
 */
class NanoBananaAPI {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.model = MODEL_NAME;
  }

  /**
   * 创建绘图任务
   * @param {string} apiKey - API 密钥
   * @param {string} prompt - 提示词
   * @param {Object} options - 可选参数
   * @param {string} options.aspect_ratio - 宽高比 (默认: "3:4")
   * @param {string} options.resolution - 分辨率 (默认: "2K")
   * @param {string} options.output_format - 输出格式 (默认: "png")
   * @returns {Promise<Object>} 包含 taskId 的响应对象
   */
  async createTask(apiKey, prompt, options = {}) {
    const {
      aspect_ratio = '3:4',  // A4 竖版
      resolution = '2K',
      output_format = 'png'
    } = options;

    const requestBody = {
      model: this.model,
      input: {
        prompt,
        image_input: [],
        aspect_ratio,
        resolution,
        output_format
      }
    };

    try {
      const response = await fetch(`${this.baseUrl}/createTask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.code !== 200) {
        throw new Error(`API Error: ${data.msg || 'Unknown error'}`);
      }

      return data.data;
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  /**
   * 查询任务状态
   * @param {string} taskId - 任务 ID
   * @param {string} apiKey - API 密钥
   * @returns {Promise<Object>} 任务状态信息
   */
  async queryTask(taskId, apiKey) {
    try {
      const response = await fetch(`${this.baseUrl}/recordInfo?taskId=${taskId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      const data = await response.json();

      if (data.code !== 200) {
        throw new Error(`API Error: ${data.msg || 'Unknown error'}`);
      }

      return data.data;
    } catch (error) {
      console.error('Error querying task:', error);
      throw error;
    }
  }

  /**
   * 轮询任务状态直到完成
   * @param {string} taskId - 任务 ID
   * @param {string} apiKey - API 密钥
   * @param {Function} onProgress - 进度回调函数 (state, data) => void
   * @param {number} timeout - 超时时间（毫秒，默认 5 分钟）
   * @param {number} interval - 轮询间隔（毫秒，默认 1 秒）
   * @returns {Promise<Object>} 完成后的任务数据
   */
  async pollTaskStatus(taskId, apiKey, onProgress = null, timeout = 300000, interval = 1000) {
    const startTime = Date.now();
    let pollCount = 0;

    return new Promise((resolve, reject) => {
      const poll = async () => {
        pollCount++;
        console.log(`[${new Date().toLocaleTimeString()}] Poll #${pollCount} for task ${taskId}`);

        // 检查超时
        const elapsed = Date.now() - startTime;
        if (elapsed > timeout) {
          console.error(`Polling timeout after ${elapsed}ms and ${pollCount} polls`);
          reject(new Error(`Task polling timeout (${timeout/1000}秒)`));
          return;
        }

        try {
          const data = await this.queryTask(taskId, apiKey);
          console.log(`Task state: ${data.state}, data:`, data);

          // 检查任务状态
          if (data.state === 'success') {
            console.log('Task completed successfully!');
            // 解析结果
            const resultJson = JSON.parse(data.resultJson || '{}');
            console.log('Parsed resultJson:', resultJson);
            // 创建包含已解析结果的新数据对象
            const enrichedData = {
              ...data,
              resultUrls: resultJson.resultUrls || []
            };
            // 通知进度（使用包含resultUrls的数据）
            if (onProgress) {
              onProgress('success', enrichedData);
            }
            resolve({
              state: 'success',
              resultUrls: enrichedData.resultUrls,
              costTime: data.costTime,
              completeTime: data.completeTime
            });
          } else if (data.state === 'fail') {
            console.error('Task failed:', data.failMsg);
            reject(new Error(`Task failed: ${data.failMsg || 'Unknown error'}`));
          } else {
            // 通知进度（waiting 或 processing 状态）
            if (onProgress) {
              onProgress(data.state, data);
            }
            // 继续轮询
            console.log(`Task still ${data.state}, polling again in ${interval}ms...`);
            setTimeout(poll, interval);
          }
        } catch (error) {
          console.error('Error during polling:', error);
          reject(error);
        }
      };

      // 开始轮询
      poll();
    });
  }

  /**
   * 一站式生成图片
   * @param {string} apiKey - API 密钥
   * @param {string} prompt - 提示词
   * @param {Function} onProgress - 进度回调函数
   * @param {Object} options - 可选参数
   * @returns {Promise<Object>} 生成结果
   */
  async generateImage(apiKey, prompt, onProgress = null, options = {}) {
    // 创建任务
    const { taskId } = await this.createTask(apiKey, prompt, options);

    // 通知任务创建
    if (onProgress) {
      onProgress('created', { taskId });
    }

    // 轮询任务状态
    const result = await this.pollTaskStatus(taskId, apiKey, onProgress, options.timeout);

    return result;
  }
}

// 导出单例实例
const nanoBananaAPI = new NanoBananaAPI();
