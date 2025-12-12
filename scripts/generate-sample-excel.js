// Script to generate a sample Excel file for testing
const XLSX = require('xlsx');
const path = require('path');

// Sample data with different read counts to test the dual funnel logic
const sampleData = [
  {
    '公众号': '36氪',
    '标题': 'AI 大模型的商业化之路：从技术到产品',
    '阅读数': 800,
    '点赞数': 50,
    '文章链接': 'https://36kr.com/article/1'
  },
  {
    '公众号': '虎嗅APP',
    '标题': '2025年内容创作的10大趋势预测',
    '阅读数': 5000,
    '点赞数': 300,
    '文章链接': 'https://huxiu.com/article/2'
  },
  {
    '公众号': '人人都是产品经理',
    '标题': '如何打造爆款短视频：从0到100万播放',
    '阅读数': 25000,
    '点赞数': 1500,
    '文章链接': 'https://woshipm.com/article/3'
  },
  {
    '公众号': '产品沉思录',
    '标题': 'B2B SaaS 产品的增长策略',
    '阅读数': 3500,
    '点赞数': 200,
    '文章链接': 'https://pmthinking.com/article/4'
  },
  {
    '公众号': 'InfoQ',
    '标题': '微服务架构设计最佳实践',
    '阅读数': 15000,
    '点赞数': 800,
    '文章链接': 'https://infoq.cn/article/5'
  },
  {
    '公众号': '混沌大学',
    '标题': '创新者的窘境：如何突破增长瓶颈',
    '阅读数': 45000,
    '点赞数': 2800,
    '文章链接': 'https://hundun.cn/article/6'
  }
];

// Create a new workbook
const wb = XLSX.utils.book_new();

// Convert data to worksheet
const ws = XLSX.utils.json_to_sheet(sampleData);

// Set column widths
ws['!cols'] = [
  { wch: 15 },  // 公众号
  { wch: 50 },  // 标题
  { wch: 10 },  // 阅读数
  { wch: 10 },  // 点赞数
  { wch: 30 }   // 文章链接
];

// Add worksheet to workbook
XLSX.utils.book_append_sheet(wb, ws, '爆款选题');

// Write to file
const outputPath = path.join(__dirname, '..', '示例-爆款选题.xlsx');
XLSX.writeFile(wb, outputPath);

console.log(`✅ 示例 Excel 文件已生成: ${outputPath}`);
console.log('\n📊 数据说明:');
console.log('- 共 6 条记录');
console.log('- 阅读数 ≤1000: 1 条（仅导入）');
console.log('- 阅读数 1000-20000: 3 条（抓取素材）');
console.log('- 阅读数 >20000: 2 条（触发AI创作）');
console.log('\n📝 使用方法:');
console.log('1. 启动开发服务器: npm run dev');
console.log('2. 访问 http://localhost:3000/topics');
console.log('3. 点击「上传 Excel」按钮');
console.log('4. 选择生成的 示例-爆款选题.xlsx 文件');
console.log('5. 点击「确认导入」');
