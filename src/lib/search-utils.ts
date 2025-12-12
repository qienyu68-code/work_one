/**
 * 清理HTML标签
 * 例如: '<em class="highlight">文字</em>' -> '文字'
 */
export function stripHtmlTags(html: string): string {
    if (!html) return ''
    return html.replace(/<[^>]*>/g, '')
}

/**
 * 解析阅读量字符串为数字
 * 例如:
 * - "阅读 10万+" -> 100000
 * - "阅读 6.7万" -> 67000
 * - "阅读 3982" -> 3982
 */
export function parseReadCount(text: string): number {
    if (!text) return 0

    const match = text.match(/阅读\s*([\d.]+)万?\+?/)
    if (!match) return 0

    const num = parseFloat(match[1])
    if (text.includes('万')) {
        return Math.floor(num * 10000)
    }
    return Math.floor(num)
}

/**
 * 提取阅读量（从tag数组中）
 */
export function extractReadCount(tags?: Array<{ title: string; type: number }>): number {
    if (!tags || tags.length === 0) return 0

    // 查找type=2的tag，它包含阅读量信息
    const readTag = tags.find(tag => tag.type === 2)
    if (!readTag) return 0

    return parseReadCount(readTag.title)
}
