import type { Platform } from '../types';

export const PLATFORMS: Platform[] = [
  {
    code: 'wechat',
    name: '微信公众号',
    color: '#07C160',
    icon: 'MessageCircle',
    description: '微信公众号内容创作与发布平台',
    enabled: true,
    apiFields: [
      {
        key: 'appId',
        label: 'AppID（应用ID）',
        placeholder: 'your-wechat-app-id',
        helpText:
          '登录微信公众平台（mp.weixin.qq.com）→ 开发 → 基本配置 → 开发者ID(AppID)',
        required: true,
      },
      {
        key: 'appSecret',
        label: 'AppSecret（应用密钥）',
        placeholder: '请输入AppSecret',
        helpText:
          '登录微信公众平台 → 开发 → 基本配置 → 开发者密码(AppSecret) → 点击"重置"获取（仅显示一次，请妥善保管）',
        secret: true,
        required: true,
      },
      {
        key: 'serverUrl',
        label: '服务器地址（URL）',
        placeholder: 'https://your-domain.com/api/wechat/callback',
        helpText:
          '你的服务器接口地址，用于接收微信消息推送。登录微信公众平台 → 开发 → 基本配置 → 服务器配置 → 填写服务器地址',
      },
      {
        key: 'token',
        label: 'Token（令牌）',
        placeholder: '请输入自定义Token',
        helpText:
          '用于验证服务器地址的有效性。登录微信公众平台 → 开发 → 基本配置 → 服务器配置 → Token（自定义，提交时用于校验）',
      },
      {
        key: 'encodingAESKey',
        label: '消息加解密密钥（EncodingAESKey）',
        placeholder: '43位字符的加解密密钥',
        helpText:
          '登录微信公众平台 → 开发 → 基本配置 → 服务器配置 → 消息加解密密钥（可随机生成）',
      },
      {
        key: 'jsApiDomain',
        label: 'JS接口安全域名',
        placeholder: 'your-domain.com',
        helpText:
          '调用微信 JS-SDK 的安全域名。登录微信公众平台 → 公众号设置 → 功能设置 → JS接口安全域名（最多配置3个，每行一个）',
        multiline: true,
      },
      {
        key: 'oauthDomain',
        label: '网页授权域名',
        placeholder: 'your-domain.com',
        helpText:
          '网页授权获取用户基本信息。登录微信公众平台 → 公众号设置 → 功能设置 → 网页授权域名（需下载校验文件并放到服务器根目录）',
      },
    ],
    apiValues: {},
    notes: [
      'IP白名单：登录微信公众平台 → 开发 → 基本配置 → IP白名单，添加调用 API 的服务器公网 IP（可通过 https://ifconfig.me 查询）',
      '微信认证：如需使用高级接口（如用户授权、模板消息等），需先完成微信认证（缴费300元/年）',
    ],
  },
  {
    code: 'toutiao',
    name: '今日头条',
    color: '#FF0000',
    icon: 'Newspaper',
    description: '今日头条资讯内容分发平台',
    enabled: true,
    apiFields: [
      {
        key: 'appId',
        label: 'AppID（应用ID）',
        placeholder: 'tt1234567890',
        helpText:
          '登录头条开放平台（open.toutiao.com）→ 应用管理 → 创建应用 → 获取 AppID',
      },
      {
        key: 'appSecret',
        label: 'AppSecret（应用密钥）',
        placeholder: '请输入AppSecret',
        helpText:
          '登录头条开放平台 → 应用管理 → 应用详情 → 应用凭证 → AppSecret（创建应用时生成，请妥善保管）',
        secret: true,
      },
      {
        key: 'channel',
        label: '频道 ID（Channel）',
        placeholder: '请输入频道ID',
        helpText:
          '登录头条开放平台 → 内容管理 → 频道列表 → 获取对应频道的 Channel ID',
      },
    ],
    apiValues: {},
  },
  {
    code: 'baijiahao',
    name: '百家号',
    color: '#2932E1',
    icon: 'PenTool',
    description: '百度百家号内容创作平台',
    enabled: true,
    apiFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        placeholder: '请输入API Key',
        helpText:
          '登录百度开发者中心（developer.baidu.com）→ 应用管理 → 创建应用 → 关联"百家号API"服务 → 获取 API Key',
      },
      {
        key: 'secretKey',
        label: 'Secret Key',
        placeholder: '请输入Secret Key',
        helpText:
          '登录百度开发者中心 → 应用管理 → 应用详情 → 应用凭证 → Secret Key（用于 OAuth2.0 鉴权，请妥善保管）',
        secret: true,
      },
      {
        key: 'appId',
        label: 'AppID（应用ID）',
        placeholder: '请输入AppID',
        helpText:
          '登录百度开发者中心 → 应用管理 → 应用详情 → 应用凭证 → AppID',
      },
    ],
    apiValues: {},
  },
  {
    code: 'pengpai',
    name: '企鹅号',
    color: '#FF6A00',
    icon: 'Bird',
    description: '腾讯企鹅号内容分发平台',
    enabled: true,
    apiFields: [
      {
        key: 'appId',
        label: 'AppID（应用ID）',
        placeholder: '请输入AppID',
        helpText:
          '登录腾讯内容开放平台（om.qq.com）→ 权限管理 → 开发者设置 → 获取 AppID',
      },
      {
        key: 'appKey',
        label: 'AppKey（应用Key）',
        placeholder: '请输入AppKey',
        helpText:
          '登录腾讯内容开放平台 → 权限管理 → 开发者设置 → 获取 AppKey',
      },
      {
        key: 'appSecret',
        label: 'AppSecret（应用密钥）',
        placeholder: '请输入AppSecret',
        helpText:
          '登录腾讯内容开放平台 → 权限管理 → 开发者设置 → 获取 AppSecret（用于接口鉴权，请妥善保管）',
        secret: true,
      },
    ],
    apiValues: {},
  },
];

export function getPlatformByCode(code: string): Platform | undefined {
  return PLATFORMS.find((p) => p.code === code);
}

/** 热点数据来源平台 */
export const HOT_TOPIC_SOURCES = [
  { code: 'weibo', name: '微博热搜', color: '#E6162D' },
  { code: 'toutiao', name: '头条热榜', color: '#FF0000' },
  { code: 'baidu', name: '百度热搜', color: '#2932E1' },
  { code: 'zhihu', name: '知乎热榜', color: '#0066FF' },
  { code: 'bilibili', name: 'B站热门', color: '#00A1D6' },
] as const;

export function getHotTopicSourceByCode(code: string): typeof HOT_TOPIC_SOURCES[number] | undefined {
  return HOT_TOPIC_SOURCES.find((s) => s.code === code);
}
