export enum TokenTagsEnum {
    NEW_TOKEN = 'new_token',
    LAUNCH_PLATFORM = 'launch_platform',
    GOLD_LABEL = 'gold_label',
    SMART_MONEY_BUY = 'smart_money_buy',
    DEV_CLEARANCE = 'dev_clearance',
    DEV_SIGNIFICANT_REDUCTION_HOLDINGS = 'dev_significant_reduction_holdings',
    DEV_SLIGHTLY_REDUCED_HOLDINGS = 'dev_sightly_reduced_holdings',
    DEV_BUY = 'dev_buy',
    DEV_FULL_HOLDINGS = 'dev_full_holdings',
    LOW_LIQUIDITY = 'low_liquidity',
    TRADING_VOLUME_INCREASED_SHARPLY = 'trading_volume_increased_sharply',
    TRADING_VOLUME_DECREASED_SHARPLY = 'trading_volume_decreased_sharply',
    FIRE_COUNT = 'fire_count',
    XSTOCKS = 'xstocks',
    DEX_SCREENER = 'dexscreener',
    HOLDER_TOP10_PERCENT = 'holder_top10_percent',
    SNIPER_HOLDER_PERCENT = 'sniper_holder_percent',
    DEV_HOLDER_PERCENT = 'dev_holder_percent',
}
export interface MarketsSocialInfo {
    webSite: string[];
    youtube: string;
    twitter: string;
    discord: string;
    tiktok: string;
    facebook: string;
    reddit: string;
    telegram: string;
    instagram: string;
    medium: string;
    email: string;
}
interface PairVolumeUsd {
    m5: number;
    h1: number;
    h6: number;
    h24: number;
    bv5m: number;
    sv5m: number;
    bv1h: number;
    sv1h: number;
    bv6h: number;
    sv6h: number;
    bv24h: number;
    sv24h: number;
}

interface TxNs {
    m5: { buys: number; sells: number };
    h1: { buys: number; sells: number };
    h6: { buys: number; sells: number };
    h24: { buys: number; sells: number };
}
interface Transactions {
    m5: { buys: number; buyers: number; sells: number; sellers: number };
    m15: { buys: number; buyers: number; sells: number; sellers: number };
    m30: { buys: number; buyers: number; sells: number; sellers: number };
    h1: { buys: number; buyers: number; sells: number; sellers: number };
    h24: { buys: number; buyers: number; sells: number; sellers: number };
    h6: { buys: number; buyers: number; sells: number; sellers: number };
}
interface PricePercentage {
    m5: number;
    h1: number;
    h6: number;
    h24: number;
}
export interface TokenInfoPairVO {
    network: string;
    pair: string;
    address: string;
    poolCreatedAt: number;
    dex: string;
    dexAlias: string;
    dexLogo: string;
    baseTokenSymbol: string;
    baseTokenAddress: string;
    quoteTokenSymbol: string;
    quoteTokenAddress: string;
    reserveInUsd: number;
    baseTokenPriceUsd: string;
    quoteTokenPriceUsd: string;
    fdvUsd: number;
    marketCapUsd: number;
    pairVolumeUsd: PairVolumeUsd;
    duration: string;
    txNs: TxNs;
    transactions: Transactions;
    pricePercentage: PricePercentage;
    liquidityUsd: number;
    liquidityBase: number;
    liquidityQuote: number;
    dataExists: boolean;
}
export interface TokenInfoResp {
    favorite: boolean;
    favoriteId: number;
    symbol: string;
    network: string;
    name: string;
    networkLogo: string;
    socials: MarketsSocialInfo;
    blockChainSearchUrl: string;
    tokenType: 'dex' | 'pump' | 'moonshot';
    pairVO: TokenInfoPairVO;
    tokenUserSupportCount: number;
    tokenUserUnsupportCount: number;
    userSupportStatus: number | null; //  1支持 0 不支持，null 则为未设置
    inner: boolean; // 是否内盘
    baseTop10Percent: number; // top10持币百分比
    baseHolders: number; // 持币地址数
    decimals: number; // 代币精度
    topPools: string; //
    curveProcess: number; // 进度
    networkSymbol: string;
    totalSupply: number; // 总供应量
    logo: string;
    address: string;
    poolAddress: string;
    fdvUsd: number;
    goldLabel: boolean; // 是否为MoonX推荐
    cto: boolean; // 是否社区接管
    devStatus: number; // 代币DEV状态(见shared/types/token.ts)
    burnPercentage: number; // 烧池子比例
    riskType: number; // 是否白名单
    riskItem: string; // 风险类型
    devClearance: boolean; // 是否已清仓
    header: string; // 头图
    tokenTags: {
      tag: TokenTagsEnum;
      value: any;
    }[];
    devAddress: string; // 开发者地址
  }