/**
 * 微信 draft/add 接口测试脚本
 * 验证个人订阅号是否能通过 API 创建草稿
 *
 * 运行方式：npx tsx scripts/test-wechat-draft.ts
 */

import * as dotenv from 'dotenv'
import * as path from 'path'

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '..', '.env.local') })

const APP_ID = process.env.WECHAT_APP_ID
const APP_SECRET = process.env.WECHAT_APP_SECRET

if (!APP_ID || !APP_SECRET) {
  console.error('❌ 缺少环境变量：请在 .env.local 中配置 WECHAT_APP_ID 和 WECHAT_APP_SECRET')
  process.exit(1)
}

const BASE_URL = 'https://api.weixin.qq.com/cgi-bin'

interface TokenResponse {
  access_token: string
  expires_in: number
  errcode?: number
  errmsg?: string
}

interface DraftResponse {
  media_id: string
  errcode?: number
  errmsg?: string
}

async function getAccessToken(): Promise<string> {
  const url = `${BASE_URL}/token?grant_type=client_credential&appid=${APP_ID}&secret=${APP_SECRET}`
  console.log('📍 正在获取 access_token...')
  console.log(`   URL: ${url.replace(APP_SECRET!, '***SECRET***')}`)

  const res = await fetch(url)
  const data: TokenResponse = await res.json()

  if (data.errcode) {
    throw new Error(`获取 access_token 失败：[${data.errcode}] ${data.errmsg}`)
  }

  console.log(`✅ access_token 获取成功（有效期 ${data.expires_in} 秒）`)
  console.log(`   token: ${data.access_token.substring(0, 20)}...`)
  return data.access_token
}

// 生成 900x383 橙色 PNG（微信推荐封面尺寸）
async function getTestImageBuffer(): Promise<Buffer> {
  const sharp = (await import('sharp')).default
  return sharp({
    create: {
      width: 900,
      height: 383,
      channels: 3,
      background: { r: 201, g: 100, b: 66 }, // 陶土橙 #c96442
    },
  })
    .png()
    .toBuffer()
}

async function uploadThumbImage(accessToken: string): Promise<string> {
  const url = `${BASE_URL}/material/add_material?access_token=${accessToken}&type=image`
  console.log('\n📍 正在上传测试封面图...')

  // 用原生 Web FormData + Blob（Node.js 18+ 支持）
  const form = new FormData()
  const imageBuffer = await getTestImageBuffer()
  form.append('media', new Blob([new Uint8Array(imageBuffer)], { type: 'image/png' }), 'test-cover.png')

  const res = await fetch(url, {
    method: 'POST',
    body: form,
  })

  const data = await res.json()

  if (data.errcode) {
    throw new Error(`上传封面图失败：[${data.errcode}] ${data.errmsg}`)
  }

  console.log(`✅ 封面图上传成功！media_id: ${data.media_id}`)
  return data.media_id
}

async function saveDraft(accessToken: string, thumbMediaId: string): Promise<string> {
  const url = `${BASE_URL}/draft/add?access_token=${accessToken}`
  console.log('\n📍 正在创建测试草稿...')

  const testArticle = {
    articles: [
      {
        title: '【测试】Agent 系统草稿同步测试',
        author: '内容助手',
        digest: '这是一条来自 Agent 系统的测试草稿，验证 draft/add 接口可用性。',
        content: '<p>这是一个测试草稿。</p><p>如果你在公众号后台草稿箱看到了这篇文章，说明 API 接口可用！</p>',
        content_source_url: '',
        thumb_media_id: thumbMediaId, // 封面图素材 ID
        need_open_comment: 0,
        only_fans_can_comment: 0,
      },
    ],
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testArticle),
  })

  const data: DraftResponse = await res.json()

  if (data.errcode) {
    throw new Error(`创建草稿失败：[${data.errcode}] ${data.errmsg}`)
  }

  console.log(`✅ 草稿创建成功！media_id: ${data.media_id}`)
  return data.media_id
}

async function deleteDraft(accessToken: string, mediaId: string): Promise<void> {
  const url = `${BASE_URL}/draft/delete?access_token=${accessToken}`
  console.log('\n📍 正在清理测试草稿...')

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ media_id: mediaId }),
  })

  const data = await res.json()

  if (data.errcode) {
    console.log(`⚠️  清理测试草稿失败（不影响测试结果）：[${data.errcode}] ${data.errmsg}`)
    return
  }

  console.log('✅ 测试草稿已清理')
}

async function main() {
  console.log('========================================')
  console.log('  微信 draft/add 接口可用性测试')
  console.log('========================================\n')

  try {
    // Step 1: 获取 access_token
    const token = await getAccessToken()

    // Step 2: 上传测试封面图（微信草稿必须要有封面图）
    const thumbMediaId = await uploadThumbImage(token)

    // Step 3: 创建草稿
    const mediaId = await saveDraft(token, thumbMediaId)

    // Step 4: 清理测试草稿和封面图
    await deleteDraft(token, mediaId)

    console.log('\n========================================')
    console.log('  ✅ 测试通过！draft/add 接口可用')
    console.log('  结论：个人订阅号可以通过 API 创建草稿')
    console.log('  后续可接入 Agent 系统的草稿同步功能')
    console.log('========================================\n')
  } catch (err) {
    console.log('\n========================================')
    console.log('  ❌ 测试失败')
    console.log(`  错误：${(err as Error).message}`)
    console.log('========================================\n')

    // 常见错误码说明
    const msg = (err as Error).message
    if (msg.includes('40164')) {
      console.log('💡 错误 40164：IP 不在白名单中')
      console.log('   解决：公众号后台 → 设置与开发 → 基本配置 → IP 白名单 → 添加你的公网 IP')
      console.log('   查询公网 IP：https://ip.me')
    } else if (msg.includes('40001')) {
      console.log('💡 错误 40001：AppSecret 不正确')
      console.log('   解决：检查 .env.local 中的 WECHAT_APP_SECRET 是否正确')
    } else if (msg.includes('40013')) {
      console.log('💡 错误 40013：AppID 不正确')
      console.log('   解决：检查 .env.local 中的 WECHAT_APP_ID 是否正确')
    } else if (msg.includes('48001')) {
      console.log('💡 错误 48001：API 功能未授权')
      console.log('   说明：个人订阅号可能不支持此接口，需要升级为认证服务号')
    }
  }
}

main()
